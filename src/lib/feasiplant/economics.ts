import { DME_METHANOL_PRICE_BADGE, DME_PRICE_BADGE, DME_RP_BASELINE } from "./caseLibrary";
import { OPERATING_DAYS_PER_YEAR } from "./constants";
import { buildPriceRiskWarning, isLossScenario } from "./priceRisk";
import { DmeSimulationResult, EconomicsResult, SensitivityScenario } from "./types";

const TO_BILLION = 1_000_000_000;

/**
 * Class 5 AACE economic evaluator scaled from the RP DME 27,000 TPA baseline.
 * - CAPEX: six-tenths rule.
 * - Revenue (P3): volume jual = kapasitas input × harga DME basis ekonomi RP 2030
 *   (Rp 23.466,30/kg = Total Revenue RP ÷ 27.000 t), pada konstanta jam operasi yang sama
 *   dengan laju umpan, bahan baku, dan utilitas (7.920 jam/th).
 * - OPEX mengikuti pembagian biaya RP (diverifikasi ke PDF RP):
 *   bahan baku (Tabel 9.15) dan biaya berubah lain → linear dengan laju umpan segar;
 *   biaya tetap (Tabel 9.14) dan overhead/administrasi sisanya → skala 0,6 seperti CAPEX.
 * - BEP mengikuti metode RP: biaya tetap ÷ (penjualan − biaya berubah).
 * - Faktor pajak/non-operasi & depresiasi dikalibrasi dari RP (ROI 32,02 %, payback 2,75 th,
 *   IRR 34,37 %), sehingga titik RP 27.000 TPA mereproduksi angka RP.
 */

const base = DME_RP_BASELINE.economicsBaseline;
/** Harga metanol efektif basis ekonomi RP 2030: Tabel 9.15 ÷ (umpan segar × 7.920 jam) ≈ Rp 7.617/kg. */
const METHANOL_PRICE_RP_PER_KG =
  base.rawMaterialCostRp / (DME_RP_BASELINE.freshFeedKgPerHr * DME_RP_BASELINE.operatingHoursPerYear);
const RP_OTHER_VARIABLE_RP = base.variableCostRp - base.rawMaterialCostRp; // ≈ 112,36 M
const RP_FIXED_RP = base.fixedCostRp; // ≈ 107,49 M
const RP_OVERHEAD_RP = base.annualProductionCostRp - base.variableCostRp - base.fixedCostRp; // ≈ 72,30 M
const RP_GROSS_PROFIT_RP = base.annualRevenueRp - base.annualProductionCostRp; // ≈ 52,05 M
const RP_NET_PROFIT_RP = (base.roiPct / 100) * base.tciRp; // ≈ 31,56 M
const NET_PROFIT_FACTOR = RP_NET_PROFIT_RP / RP_GROSS_PROFIT_RP; // ≈ 0,606 (pajak & biaya non-operasi)
const RP_CASHFLOW_RP = base.tciRp / base.paybackYears; // ≈ 35,84 M
const DEPRECIATION_FRACTION_OF_FCI = (RP_CASHFLOW_RP - RP_NET_PROFIT_RP) / base.fciRp; // ≈ 5,5 %
const IRR_TO_ROI = base.irrPct / base.roiPct; // ≈ 1,073

const fmtRp = (n: number) => Math.round(n).toLocaleString("id-ID");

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

  // OPEX (jam operasi = sim.operatingHoursPerYear, konstanta tunggal) dengan pembagian biaya RP
  const feedScale = sim.massBalance.freshFeedKgPerHr / DME_RP_BASELINE.freshFeedKgPerHr;
  const annualMethanolCostRp =
    sim.massBalance.freshFeedKgPerHr * sim.operatingHoursPerYear * METHANOL_PRICE_RP_PER_KG;
  const otherOpexVariableRp = RP_OTHER_VARIABLE_RP * feedScale;
  const otherOpexFixedRp = RP_FIXED_RP * capexScale;
  const overheadRp = RP_OVERHEAD_RP * capexScale;
  const annualProductionCostBillionRp = Number(
    ((annualMethanolCostRp + otherOpexVariableRp + otherOpexFixedRp + overheadRp) / TO_BILLION).toFixed(2)
  );

  // Revenue (P3): volume jual = kapasitas input pada basis jam operasi yang sama
  const priceRpPerKg = base.dmePriceRpPerKg;
  const annualSalesKg = sim.capacityTpa * 1000;
  const annualRevenueRp = annualSalesKg * priceRpPerKg;
  const annualRevenueBillionRp = Number((annualRevenueRp / TO_BILLION).toFixed(2));

  const computeScenario = (
    label: string,
    riskPhrase: string,
    isBase: boolean,
    dmePriceMultiplier: number,
    methanolPriceMultiplier: number
  ): SensitivityScenario => {
    const revB = (annualRevenueRp * dmePriceMultiplier) / TO_BILLION;
    const methDiffB = (annualMethanolCostRp * (methanolPriceMultiplier - 1)) / TO_BILLION;
    const grossProfitB = revB - (annualProductionCostBillionRp + methDiffB);
    const netProfitB = grossProfitB > 0 ? grossProfitB * NET_PROFIT_FACTOR : grossProfitB;
    const roiRaw = (netProfitB / tciPointBillionRp) * 100;
    const roiPct = Number(roiRaw.toFixed(2));
    const cashflowB = netProfitB + fciBillionRp * DEPRECIATION_FRACTION_OF_FCI;
    const paybackYears =
      cashflowB > 0 && netProfitB > 0 ? Number((tciPointBillionRp / cashflowB).toFixed(2)) : 99;
    const irrPct =
      paybackYears < 99 ? Number(Math.max(-15, Math.min(85, roiRaw * IRR_TO_ROI)).toFixed(2)) : -20;
    return {
      label,
      dmePriceRpPerKg: Math.round(priceRpPerKg * dmePriceMultiplier),
      annualRevenueBillionRp: Number(revB.toFixed(2)),
      paybackYears,
      roiPct,
      irrPct,
      viable: paybackYears <= 5 && roiPct >= 11,
      isBase,
      isLoss: isLossScenario(roiPct, paybackYears),
      riskPhrase,
    };
  };

  const lowPrice = computeScenario(
    `Harga DME −20% (Rp ${fmtRp(priceRpPerKg * 0.8)}/kg)`,
    "harga DME turun 20%",
    false,
    0.8,
    1.0
  );
  const baseCase = computeScenario(
    `Harga DME dasar (Rp ${fmtRp(priceRpPerKg)}/kg)`,
    "harga DME dasar",
    true,
    1.0,
    1.0
  );
  const highPrice = computeScenario(
    `Harga DME +20% (Rp ${fmtRp(priceRpPerKg * 1.2)}/kg)`,
    "harga DME naik 20%",
    false,
    1.2,
    1.0
  );
  const highMethanol = computeScenario(
    "Harga metanol +20% (bahan baku)",
    "harga metanol naik 20%",
    false,
    1.0,
    1.2
  );
  const sensitivity = [lowPrice, baseCase, highPrice, highMethanol];

  const isExactRpPoint = Math.abs(sim.capacityTpa - baseCap) < 50 && sim.enableRecycle;

  // Kartu utama menampilkan nilai pada harga dasar. Rentang hanya mencerminkan
  // ketidakpastian TCI Kelas 5 (−30 % … +50 %) pada harga dasar.
  const profitable = !baseCase.isLoss;
  const paybackPoint = profitable ? baseCase.paybackYears : 99;
  const paybackRangeYears: [number, number] = profitable
    ? [Number((paybackPoint * 0.7).toFixed(1)), Number((paybackPoint * 1.5).toFixed(1))]
    : [99, 99];
  const roiRangePct: [number, number] = profitable
    ? [Number((baseCase.roiPct / 1.5).toFixed(1)), Number((baseCase.roiPct / 0.7).toFixed(1))]
    : [baseCase.roiPct, baseCase.roiPct];
  const irrRangePct: [number, number] = profitable
    ? [Number((baseCase.irrPct / 1.5).toFixed(1)), Number(Math.min(85, baseCase.irrPct / 0.7).toFixed(1))]
    : [baseCase.irrPct, baseCase.irrPct];

  // BEP metode RP (Tabel 9.14–9.15): biaya tetap ÷ (penjualan − biaya berubah)
  const contributionRp = annualRevenueRp - (annualMethanolCostRp + otherOpexVariableRp);
  const bepRaw = contributionRp > 0 ? (otherOpexFixedRp / contributionRp) * 100 : Infinity;
  const bepReached = Number.isFinite(bepRaw) && bepRaw <= 100;
  const bepPct = bepReached ? Number(bepRaw.toFixed(2)) : 100;

  const grossMarginPerKgDmeRp = Number(
    ((annualRevenueRp - annualMethanolCostRp) / Math.max(1, annualSalesKg)).toFixed(0)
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
    bepReached,
    sensitivity,
    baseRoiPct: baseCase.roiPct,
    baseIrrPct: baseCase.irrPct,
    rangeBasisNote:
      "Rentang hanya mencerminkan ketidakpastian TCI Kelas 5 (−30% s.d. +50%) pada harga dasar; efek harga ±20% ada di tabel sensitivitas.",
    priceRiskWarning: buildPriceRiskWarning(sensitivity),
    operatingDaysPerYear: OPERATING_DAYS_PER_YEAR,
    operatingHoursPerYear: sim.operatingHoursPerYear,
    annualSalesTonnes: Math.round(annualSalesKg / 1000),
    productLabel: "DME",
    productPriceRpPerKg: priceRpPerKg,
    productPriceBadge: DME_PRICE_BADGE,
    feedPriceNote: `Metanol Rp ${fmtRp(METHANOL_PRICE_RP_PER_KG)}/kg (basis ekonomi RP 2030; acuan Tabel 1.3: Rp ${fmtRp(
      base.methanolPriceMkkRpPerKg
    )}/kg)`,
    feedPriceBadge: DME_METHANOL_PRICE_BADGE,
    batteryLimit: sim.batteryLimit ?? DME_RP_BASELINE.batteryLimit,
    costIndexNote:
      `Pendapatan = kapasitas input × harga DME basis ekonomi RP 2030 (Rp ${fmtRp(
        priceRpPerKg
      )}/kg = pendapatan RP Rp 633,59 M ÷ 27.000 t ≈ USD 1,30 × kurs Rp 18.051), pada jam operasi yang sama dengan laju umpan, bahan baku, dan utilitas. Biaya mengikuti pembagian RP: bahan baku & biaya berubah lain (Tabel 9.15) ikut laju umpan; biaya tetap (Tabel 9.14) dan overhead/administrasi berskala 0,6. BEP memakai metode RP: biaya tetap ÷ (penjualan − biaya berubah). Harga Tabel 1.3 (DME Rp 21.400/kg, metanol Rp 6.653/kg; 2025–2026) hanya acuan margin kotor, bukan basis ekonomi. Basis harga alat memakai data RP DME (proyeksi CEPCI 2030 = 1.004,32). CEPCI berlisensi, sehingga untuk penggunaan komersial akan diganti indeks publik terbuka (mis. FRED PPI).`,
    badge: {
      source: isExactRpPoint
        ? "Evaluasi Ekonomi RP DME 27.000 TPA + rentang Kelas 5"
        : "Skala 0,6 dari basis RP DME 27.000 TPA (Kelas 5)",
      confidence: isExactRpPoint ? "sedang" : "rendah",
      isExampleData: !isExactRpPoint,
    },
  };
}
