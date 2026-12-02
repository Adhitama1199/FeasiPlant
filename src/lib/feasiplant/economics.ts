import { DME_RP_BASELINE } from "./caseLibrary";
import { DmeSimulationResult, EconomicsResult, SensitivityScenario } from "./types";

const TO_BILLION = 1_000_000_000;

/**
 * Class 5 AACE economic evaluator scaled from the RP DME 27,000 TPA baseline.
 * - CAPEX: six-tenths rule.
 * - Feedstock: linear with fresh methanol flow.
 * - Other OPEX: blend of linear (utilities) and capex-linked (fixed) costs.
 * - Profit/cash-flow factors are calibrated so the RP point reproduces
 *   ROI 32,02 %, payback 2,75 th and IRR 34,37 % exactly.
 */

const base = DME_RP_BASELINE.economicsBaseline;
const RP_GROSS_PROFIT_RP = base.annualRevenueRp - base.annualProductionCostRp; // ≈ 52,05 M
const RP_NET_PROFIT_RP = (base.roiPct / 100) * base.tciRp; // ≈ 31,56 M
const NET_PROFIT_FACTOR = RP_NET_PROFIT_RP / RP_GROSS_PROFIT_RP; // ≈ 0,606 (pajak & biaya non-operasi)
const RP_CASHFLOW_RP = base.tciRp / base.paybackYears; // ≈ 35,84 M
const DEPRECIATION_FRACTION_OF_FCI = (RP_CASHFLOW_RP - RP_NET_PROFIT_RP) / base.fciRp; // ≈ 5,5 %
const IRR_TO_ROI = base.irrPct / base.roiPct; // ≈ 1,073

export function runClass5Economics(sim: DmeSimulationResult): EconomicsResult {
  const baseCap = DME_RP_BASELINE.baselineCapacityTpa;
  const capRatio = sim.capacityTpa / baseCap;
  const capexScale = Math.pow(Math.max(0.1, capRatio), 0.6);

  const equipmentCostBillionRp = Number(((base.equipmentCostRp * capexScale) / TO_BILLION).toFixed(2));
  const fciBillionRp = Number(((base.fciRp * capexScale) / TO_BILLION).toFixed(2));
  const wciBillionRp = Number(((base.wciRp * capexScale) / TO_BILLION).toFixed(2));
  const additionalCostBillionRp = Number(
    ((base.additionalCostRp * Math.pow(capRatio, 0.35)) / TO_BILLION).toFixed(2)
  );
  const tciPointBillionRp = Number((fciBillionRp + wciBillionRp + additionalCostBillionRp).toFixed(2));

  // Practical screening band (−30 % / +50 %) and full AACE Class 5 band (−50 % / +100 %)
  const tciRangeClass5BillionRp: [number, number] = [
    Number((tciPointBillionRp * 0.7).toFixed(1)),
    Number((tciPointBillionRp * 1.5).toFixed(1)),
  ];
  const tciAaceExtremeBillionRp: [number, number] = [
    Number((tciPointBillionRp * 0.5).toFixed(1)),
    Number((tciPointBillionRp * 2.0).toFixed(1)),
  ];

  // OPEX
  const feedScale = sim.massBalance.freshFeedKgPerHr / DME_RP_BASELINE.freshFeedKgPerHr;
  const annualMethanolCostRp =
    sim.massBalance.freshFeedKgPerHr * sim.operatingHoursPerYear * base.methanolPriceRpPerKg;
  const baseMethanolCostRp =
    DME_RP_BASELINE.freshFeedKgPerHr * DME_RP_BASELINE.operatingHoursPerYear * base.methanolPriceRpPerKg;
  const baseOtherOpexRp = base.annualProductionCostRp - baseMethanolCostRp;
  const otherOpexRp = baseOtherOpexRp * (0.55 * feedScale + 0.45 * capexScale);
  const annualProductionCostBillionRp = Number(((annualMethanolCostRp + otherOpexRp) / TO_BILLION).toFixed(2));

  // Revenue scales with DME output
  const annualRevenueBillionRp = Number(((base.annualRevenueRp * capRatio) / TO_BILLION).toFixed(2));
  const annualDmeKg = sim.massBalance.dmeProductKgPerHr * sim.operatingHoursPerYear;

  const computeScenario = (
    label: string,
    dmePriceMultiplier: number,
    methanolPriceMultiplier: number
  ): SensitivityScenario => {
    const revB = annualRevenueBillionRp * dmePriceMultiplier;
    const methDiffB = (annualMethanolCostRp * (methanolPriceMultiplier - 1)) / TO_BILLION;
    const grossProfitB = revB - (annualProductionCostBillionRp + methDiffB);
    const netProfitB = grossProfitB > 0 ? grossProfitB * NET_PROFIT_FACTOR : grossProfitB;
    const roiPct = Number(((netProfitB / tciPointBillionRp) * 100).toFixed(1));
    const cashflowB = netProfitB + fciBillionRp * DEPRECIATION_FRACTION_OF_FCI;
    const paybackYears = cashflowB > 0 ? Number((tciPointBillionRp / cashflowB).toFixed(2)) : 99;
    const irrPct = cashflowB > 0 ? Number(Math.max(-15, Math.min(85, roiPct * IRR_TO_ROI)).toFixed(1)) : -20;
    return {
      label,
      dmePriceRpPerKg: Math.round(base.dmePriceRpPerKg * dmePriceMultiplier),
      annualRevenueBillionRp: Number(revB.toFixed(2)),
      paybackYears,
      roiPct,
      irrPct,
      viable: paybackYears <= 5 && roiPct >= 11,
    };
  };

  const lowPrice = computeScenario("Harga DME −20% (Rp 17.120/kg)", 0.8, 1.0);
  const baseCase = computeScenario("Harga DME dasar (Rp 21.400/kg)", 1.0, 1.0);
  const highPrice = computeScenario("Harga DME +20% (Rp 25.680/kg)", 1.2, 1.0);
  const highMethanol = computeScenario("Harga metanol +20% (bahan baku)", 1.0, 1.2);

  const isExactRpPoint = Math.abs(sim.capacityTpa - baseCap) < 50 && sim.enableRecycle;
  const paybackPoint = isExactRpPoint ? base.paybackYears : baseCase.paybackYears;
  const roiPoint = isExactRpPoint ? base.roiPct : baseCase.roiPct;
  const irrPoint = isExactRpPoint ? base.irrPct : baseCase.irrPct;

  // Ranges follow the Class 5 TCI band (TCI −30 % … +50 %) at base prices.
  // Price sensitivity is shown separately in the scenario table.
  const profitable = baseCase.paybackYears < 99;
  const paybackRangeYears: [number, number] = profitable
    ? [Number((paybackPoint * 0.7).toFixed(1)), Number((paybackPoint * 1.5).toFixed(1))]
    : [99, 99];
  const roiRangePct: [number, number] = [
    Number((roiPoint / 1.5).toFixed(1)),
    Number((roiPoint / 0.7).toFixed(1)),
  ];
  const irrRangePct: [number, number] = [
    Number((irrPoint / 1.5).toFixed(1)),
    Number(Math.min(85, irrPoint / 0.7).toFixed(1)),
  ];

  // BEP: fixed-cost share of (revenue − variable cost), anchored to the RP value
  const bepPct = isExactRpPoint
    ? base.bepPct
    : Number(Math.min(95, Math.max(15, base.bepPct * (capexScale / Math.max(0.2, capRatio)))).toFixed(1));

  const grossMarginPerKgDmeRp = Number(
    ((annualRevenueBillionRp * TO_BILLION - annualMethanolCostRp) / Math.max(1, annualDmeKg)).toFixed(0)
  );

  return {
    scalingFactorSixTenths: Number(capexScale.toFixed(3)),
    baselineCapacityTpa: baseCap,
    equipmentCostBillionRp,
    fciBillionRp,
    wciBillionRp,
    additionalCostBillionRp,
    tciPointBillionRp,
    tciRangeClass5BillionRp,
    tciAaceExtremeBillionRp,
    annualProductionCostBillionRp,
    annualRevenueBillionRp,
    grossMarginPerKgDmeRp,
    paybackRangeYears,
    paybackPointYears: Number(paybackPoint.toFixed(2)),
    roiRangePct,
    irrRangePct,
    bepPct,
    sensitivity: [lowPrice, baseCase, highPrice, highMethanol],
    costIndexNote:
      "Rentang payback/ROI/IRR mengikuti ketidakpastian TCI Kelas 5 (−30% s.d. +50%) pada harga dasar; efek harga DME/metanol ±20% ditampilkan di tabel sensitivitas. Basis harga alat memakai data RP DME (proyeksi CEPCI 2030 = 1.004,32). CEPCI berlisensi, sehingga untuk penggunaan komersial akan diganti indeks publik terbuka (mis. FRED PPI).",
    badge: {
      source: isExactRpPoint
        ? "Evaluasi Ekonomi RP DME 27.000 TPA + rentang Kelas 5"
        : "Skala 0,6 dari basis RP DME 27.000 TPA (Kelas 5)",
      confidence: isExactRpPoint ? "sedang" : "rendah",
      isExampleData: !isExactRpPoint,
    },
  };
}
