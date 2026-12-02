import { SupplierEntry } from "./types";

/**
 * Curated engineering & economic baseline extracted from:
 * "Pra-Rancangan Pabrik Dimetil Eter Menggunakan Metode Dehidrasi Metanol
 *  Dengan Kapasitas Produksi 27.000 Ton/Tahun" (I Wayan Adhitama Nugraha).
 */
export const DME_RP_BASELINE = {
  caseId: "dme_methanol_dehydration",
  title: "Dimetil Eter (DME) via Dehidrasi Metanol",
  catalyst: "Alumina Silika (Al₂O₃·SiO₂)",
  reactorType: "Fixed Bed Reactor Multi Tube (R-01)",
  operatingDaysPerYear: 330,
  operatingHoursPerDay: 24,
  operatingHoursPerYear: 7920,
  baselineCapacityTpa: 27000,
  // Stream 1: Fresh Methanol Feed
  freshFeedKgPerHr: 4796.85,
  freshFeedKmolPerHr: 150.0,
  freshFeedPurityWt: { CH3OH: 0.9992, H2O: 0.0008, CH3OCH3: 0.0 },
  // Stream 21: Methanol Recycle from D-21
  recycleKgPerHr: 738.4476,
  recycleKmolPerHr: 22.7479,
  recyclePurityWt: { CH3OH: 0.9335, H2O: 0.0055, CH3OCH3: 0.061 },
  // Stream 5: Reactor Feed
  reactorFeedKgPerHr: 5535.2975,
  reactorFeedKmolPerHr: 172.7479,
  reactorTempC: 285,
  reactorPressureBar: 12, // 1200 kPa
  singlePassConversionPct: 86.55,
  catalystMassKg: 6339.845,
  // Stream 9: DME Product
  dmeProductKgPerHr: 3434.9521,
  dmeProductKmolPerHr: 74.9229,
  dmePurityWtPct: 99.28,
  dmeProductCompWt: { CH3OH: 0.007, H2O: 0.0002, CH3OCH3: 0.9928 },
  // Stream 24: Wastewater bottom D-21
  wastewaterKgPerHr: 1361.8979,
  wastewaterCompWt: { CH3OH: 0.0176, H2O: 0.9824, CH3OCH3: 0.0 },
  // Energy Duties (kW)
  dutiesKw: {
    vaporizerE01: 1593.0254,
    heaterE02: 394.1288,
    reactorCoolingR01: 345.7252,
    distillation1Reboiler: 503.7115,
    distillation2Reboiler: 514.7845,
  },
  utilitiesBaseline: {
    coolingWaterKgPerHr: 129219.9109,
    steamKgPerHr: 4717.0583,
  },
  // Kinetic & operating validity ranges
  bercicLevec1992: {
    citation: "Berčič & Levec (1992), Ind. Eng. Chem. Res.",
    tempRangeC: [290, 360] as [number, number],
    pressureRangeBar: [1.5, 2.0] as [number, number],
  },
  aluminaSilicaWindow: {
    citation: "Tinjauan Pustaka RP DME (Katalis Al₂O₃·SiO₂)",
    tempRangeC: [233, 303] as [number, number],
    pressureRangeBar: [10.0, 16.0] as [number, number],
  },
  // Economic Baseline (2030 projection, CEPCI 2030 = 1004.32)
  economicsBaseline: {
    methanolPriceRpPerKg: 6653,
    dmePriceRpPerKg: 21400,
    grossMarginPerKgDmeRp: 12143.65,
    cepci2024: 800,
    cepci2030Forecast: 1004.32,
    equipmentCostRp: 15478333251,
    directCostRp: 55721999704,
    indirectCostRp: 22288799881,
    fciRp: 78010799585,
    wciRp: 13768906127,
    additionalCostRp: 6770600000,
    tciRp: 98550305712,
    annualProductionCostRp: 581539986472,
    annualRevenueRp: 633590100000,
    paybackYears: 2.75,
    roiPct: 32.02,
    irrPct: 34.37,
    bepPct: 46.36,
  },
};

export const DME_CURATED_SUPPLIERS: SupplierEntry[] = [
  {
    supplierName: "PT Kaltim Methanol Industri (KMI)",
    material: "Metanol Grade Industri (CH₃OH ≥ 99,85% wt)",
    location: "Kawasan Industri Bontang, Kalimantan Timur",
    puritySpec: "Basis RP: 99,92% wt CH₃OH, 0,08% wt H₂O",
    referencePriceText: "Rp 6.653 / kg (acuan RP)",
    badge: {
      source: "Kurasi RP DME · Tabel MKK & Lokasi",
      confidence: "tinggi",
      isExampleData: false,
    },
  },
  {
    supplierName: "Terminal Impor / Distributor Metanol (Jawa Barat / Banten)",
    material: "Metanol Impor Industri (Bulk Tanker)",
    location: "Pelabuhan Merak / Ciwandan, Cilegon",
    puritySpec: "≥ 99,85% wt CH₃OH (IMPCA standard)",
    referencePriceText: "± Rp 6.900 – 7.800 / kg (estimasi contoh)",
    badge: {
      source: "Tabel Kurasi Tim · Pasar Regional",
      confidence: "sedang",
      isExampleData: true,
    },
  },
];
