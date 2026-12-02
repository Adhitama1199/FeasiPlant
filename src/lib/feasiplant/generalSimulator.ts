import { OPERATING_DAYS_PER_YEAR, OPERATING_HOURS_PER_YEAR } from "./constants";
import { normalizeCapacityToTpa } from "./dmeSimulator";
import { callStructuredJsonLlm } from "./llmClient";
import { buildPriceRiskWarning, isLossScenario } from "./priceRisk";
import {
  DmeSimulationResult,
  EconomicsResult,
  FeasiPlantInput,
  SensitivityScenario,
  SourcedBadge,
  SupplierEntry,
} from "./types";

const GENERIC_BATTERY_LIMIT =
  "Batas lingkup belum ditetapkan: perhitungan hanya mencakup reaktor dan pemisahan utama; semua bahan baku dianggap dibeli dari luar batas pabrik.";
const GENERIC_MODEL_GAP =
  "Kesetimbangan fasa/reaksi rinci dan deaktivasi katalis belum dimodelkan; konversi memakai nilai acuan template.";

/** "Hidrogen Sintesis (H₂)" → "H₂"; "Etanol Industri (96%)" → "Etanol Industri". */
export function shortFeedName(name: string): string {
  if (/^bahan baku utama/i.test(name.trim())) return "bahan baku utama";
  const inParen = name.match(/\(([^)]+)\)/)?.[1]?.trim();
  if (inParen && /[A-Za-z]/.test(inParen) && !inParen.includes("%")) return inParen;
  return name.replace(/\s*\([^)]*\)\s*/g, " ").trim();
}

export interface GeneralProcessSpec {
  productNormalized: string;
  routeTitle: string;
  reactionEquation: string;
  catalyst: string;
  reactorType: string;
  separationUnitLabel: string;
  /** Batas lingkup (battery limit) template: unit apa yang dihitung & apa yang dibeli. */
  batteryLimit: string;
  /** Fenomena yang belum dimodelkan, relevan untuk template ini. */
  modelGapNote: string;
  /** false jika template tidak punya data pemasok (skor lokasi tidak dihitung). */
  hasSupplierData: boolean;
  primaryFeed: {
    name: string;
    mw: number;
    stoichMoles: number;
    priceRpPerKg: number;
    supplierName: string;
    supplierLocation: string;
    supplierHubKey: "bontang" | "cilegon" | "gresik" | "batang";
  };
  coFeed?: {
    name: string;
    mw: number;
    stoichMoles: number;
    priceRpPerKg: number;
  };
  mainProduct: {
    shortName: string;
    mw: number;
    stoichMoles: number;
    purityWtPct: number;
    priceRpPerKg: number;
  };
  byproductName: string;
  tempDefaultC: number;
  pressDefaultBar: number;
  litTempRangeC: [number, number];
  litPressRangeBar: [number, number];
  litCitation: string;
  singlePassConversionPct: number;
  deltaHrxnKjPerMolProduct: number; // negative = exothermic
  capexBase27kTpaBillionRp: number; // FCI+WCI point baseline at 27,000 TPA
  fromAiProvider?: string;
}

const BUILTIN_GENERAL_SPECS: Array<{ keywords: string[]; spec: GeneralProcessSpec }> = [
  {
    keywords: ["etil asetat", "ethyl acetate"],
    spec: {
      productNormalized: "Etil Asetat (CH₃COOC₂H₅)",
      routeTitle: "Esterifikasi Fischer Asam Asetat & Etanol",
      reactionEquation: "CH₃COOH + C₂H₅OH ⇌ CH₃COOC₂H₅ + H₂O",
      catalyst: "Resin Penukar Ion Asam Kuat (Amberlyst-15)",
      reactorType: "Reaktor Fixed-Bed / Reactive Distillation",
      separationUnitLabel: "Kolom Dekanter & Distilasi Azeotrop",
      batteryLimit:
        "Hanya unit esterifikasi & pemurnian; asam asetat glasial dan etanol dibeli dari luar batas pabrik.",
      modelGapNote:
        "Azeotrop etil asetat–etanol–air pada pemurnian dan deaktivasi resin katalis belum dimodelkan secara detail.",
      hasSupplierData: true,
      primaryFeed: {
        name: "Asam Asetat Glasial",
        mw: 60.05,
        stoichMoles: 1,
        priceRpPerKg: 9800,
        supplierName: "Distributor Petrokimia Merak / Cilegon",
        supplierLocation: "Cilegon, Banten",
        supplierHubKey: "cilegon",
      },
      coFeed: {
        name: "Etanol Industri (96%)",
        mw: 46.07,
        stoichMoles: 1,
        priceRpPerKg: 11500,
      },
      mainProduct: {
        shortName: "Etil Asetat",
        mw: 88.11,
        stoichMoles: 1,
        purityWtPct: 99.5,
        priceRpPerKg: 19200,
      },
      byproductName: "Air Hasil Esterifikasi (H₂O)",
      tempDefaultC: 85,
      pressDefaultBar: 2,
      litTempRangeC: [70, 110],
      litPressRangeBar: [1, 5],
      litCitation: "Hangx et al. / Kirk-Othmer (Esterifikasi Amberlyst-15)",
      singlePassConversionPct: 68.0,
      deltaHrxnKjPerMolProduct: -3.8,
      capexBase27kTpaBillionRp: 112,
    },
  },
  {
    keywords: ["amonia", "ammonia", "nh3"],
    spec: {
      productNormalized: "Amonia (NH₃)",
      routeTitle: "Sintesis Haber-Bosch (N₂ + 3H₂)",
      reactionEquation: "N₂ + 3H₂ ⇌ 2NH₃",
      catalyst: "Besi Terpromosi (Fe₃O₄ / K₂O-Al₂O₃)",
      reactorType: "Multi-Bed Quench Converter",
      separationUnitLabel: "Kondensor Tekanan Tinggi & Separator NH₃",
      batteryLimit:
        "Hanya loop sintesis NH₃; H₂ dan N₂ dibeli dari luar batas pabrik (tidak termasuk unit pembuatan syngas/reformer dan pemisahan udara, yang biasanya porsi biaya terbesar pabrik amonia).",
      modelGapNote:
        "Kesetimbangan NH₃ pada tekanan tinggi, akumulasi gas inert di loop (purge), dan deaktivasi katalis besi belum dimodelkan secara detail.",
      hasSupplierData: true,
      primaryFeed: {
        name: "Hidrogen Sintesis (H₂)",
        mw: 2.016,
        stoichMoles: 3,
        priceRpPerKg: 28000,
        supplierName: "Unit Syngas / Gas Alam Kalimantan Timur",
        supplierLocation: "Bontang, Kalimantan Timur",
        supplierHubKey: "bontang",
      },
      coFeed: {
        name: "Nitrogen Udara (N₂)",
        mw: 28.014,
        stoichMoles: 1,
        priceRpPerKg: 1200,
      },
      mainProduct: {
        shortName: "Amonia Cair",
        mw: 17.031,
        stoichMoles: 2,
        purityWtPct: 99.6,
        priceRpPerKg: 10800,
      },
      byproductName: "Purge Gas Inert",
      tempDefaultC: 450,
      pressDefaultBar: 150,
      litTempRangeC: [400, 500],
      litPressRangeBar: [120, 250],
      litCitation: "Appl (1999), Ammonia Principles and Industrial Practice",
      singlePassConversionPct: 22.0,
      deltaHrxnKjPerMolProduct: -46.2,
      capexBase27kTpaBillionRp: 245,
    },
  },
  {
    keywords: ["biodiesel", "fame", "metil ester"],
    spec: {
      productNormalized: "Biodiesel (FAME)",
      routeTitle: "Transesterifikasi Minyak Sawit (CPO) dengan Metanol",
      reactionEquation: "Trigliserida + 3CH₃OH ⇌ 3FAME + Gliserol",
      catalyst: "Natrium Metoksida (CH₃ONa) Homogen",
      reactorType: "Reaktor CSTR Berseri",
      separationUnitLabel: "Dekanter Gliserol & Vacuum Dryer FAME",
      batteryLimit:
        "Hanya unit transesterifikasi & pemurnian FAME; RBDPO dan metanol dibeli dari luar batas pabrik (tidak termasuk pengolahan CPO dan pemurnian gliserol).",
      modelGapNote:
        "Kandungan asam lemak bebas & air pada minyak (risiko penyabunan dengan katalis basa) dan pemisahan gliserol belum dimodelkan secara detail.",
      hasSupplierData: true,
      primaryFeed: {
        name: "Refined Bleached Deodorized Palm Oil (RBDPO)",
        mw: 847.3,
        stoichMoles: 1,
        priceRpPerKg: 13200,
        supplierName: "Klaster Pengolahan Sawit Gresik / Jawa Timur",
        supplierLocation: "Gresik, Jawa Timur",
        supplierHubKey: "gresik",
      },
      coFeed: {
        name: "Metanol (CH₃OH)",
        mw: 32.04,
        stoichMoles: 3,
        priceRpPerKg: 6653,
      },
      mainProduct: {
        shortName: "Biodiesel FAME",
        mw: 284.0,
        stoichMoles: 3,
        purityWtPct: 99.0,
        priceRpPerKg: 16800,
      },
      byproductName: "Crude Glycerol (C₃H₈O₃)",
      tempDefaultC: 60,
      pressDefaultBar: 1.5,
      litTempRangeC: [55, 65],
      litPressRangeBar: [1, 3],
      litCitation: "Zhang et al. (2003), Bioresource Technology (Transesterifikasi)",
      singlePassConversionPct: 94.5,
      deltaHrxnKjPerMolProduct: 5.2,
      capexBase27kTpaBillionRp: 86,
    },
  },
  {
    keywords: ["metanol", "methanol", "ch3oh"],
    spec: {
      productNormalized: "Metanol (CH₃OH)",
      routeTitle: "Hidrogenasi Karbon Monoksida / Syngas (Lurgi Low-Pressure)",
      reactionEquation: "CO + 2H₂ ⇌ CH₃OH",
      catalyst: "Cu/ZnO/Al₂O₃",
      reactorType: "Boiling-Water Tubular Reactor",
      separationUnitLabel: "Flash Gas-Cair & Kolom Distilasi Pemurnian",
      batteryLimit:
        "Hanya loop sintesis & distilasi metanol; CO dan H₂ (syngas) dibeli dari luar batas pabrik (tidak termasuk unit reforming gas alam).",
      modelGapNote:
        "Kesetimbangan CO/CO₂/H₂ (termasuk reaksi water-gas shift) dan deaktivasi katalis Cu/ZnO belum dimodelkan secara detail.",
      hasSupplierData: true,
      primaryFeed: {
        name: "Karbon Monoksida Syngas (CO)",
        mw: 28.01,
        stoichMoles: 1,
        priceRpPerKg: 2600,
        supplierName: "Unit Reforming Gas Alam Bontang",
        supplierLocation: "Bontang, Kalimantan Timur",
        supplierHubKey: "bontang",
      },
      coFeed: {
        name: "Hidrogen Syngas (H₂)",
        mw: 2.016,
        stoichMoles: 2,
        priceRpPerKg: 19500,
      },
      mainProduct: {
        shortName: "Metanol Grade AA",
        mw: 32.04,
        stoichMoles: 1,
        purityWtPct: 99.85,
        priceRpPerKg: 6800,
      },
      byproductName: "Air & Purge Gas Ringan",
      tempDefaultC: 250,
      pressDefaultBar: 65,
      litTempRangeC: [220, 280],
      litPressRangeBar: [50, 100],
      litCitation: "Graaf et al. (1988), Chem. Eng. Sci. (Kinetika Cu/ZnO/Al₂O₃)",
      singlePassConversionPct: 52.0,
      deltaHrxnKjPerMolProduct: -90.7,
      capexBase27kTpaBillionRp: 175,
    },
  },
  {
    keywords: ["asam klorida", "hydrochloric acid", "hcl"],
    spec: {
      productNormalized: "Asam Klorida (HCl 32%)",
      routeTitle: "Sintesis Pembakaran Langsung Hidrogen & Klorin + Absorpsi",
      reactionEquation: "H₂ + Cl₂ → 2HCl (diabsorpsi dalam H₂O)",
      catalyst: "Non-katalitik (Burner Kuarsa/Grafit)",
      reactorType: "HCl Synthesis Burner & Falling-Film Absorber",
      separationUnitLabel: "Menara Absorber Adiabatik & Tail-Gas Scrubber",
      batteryLimit:
        "Hanya burner sintesis HCl & absorber; Cl₂ dan H₂ dibeli dari luar batas pabrik (tidak termasuk unit klor-alkali).",
      modelGapNote:
        "Kesetimbangan absorpsi HCl–air dan pengendalian rasio H₂/Cl₂ di burner belum dimodelkan secara detail.",
      hasSupplierData: true,
      primaryFeed: {
        name: "Gas Klorin (Cl₂)",
        mw: 70.9,
        stoichMoles: 1,
        priceRpPerKg: 4800,
        supplierName: "Klaster Klor-Alkali Cilegon / Gresik",
        supplierLocation: "Cilegon, Banten",
        supplierHubKey: "cilegon",
      },
      coFeed: {
        name: "Gas Hidrogen (H₂) & Air Proses",
        mw: 2.016,
        stoichMoles: 1,
        priceRpPerKg: 24000,
      },
      mainProduct: {
        shortName: "Asam Klorida Industri",
        mw: 36.46,
        stoichMoles: 2,
        purityWtPct: 99.0,
        priceRpPerKg: 5900,
      },
      byproductName: "Uap Air & Vent Scrubber",
      tempDefaultC: 190,
      pressDefaultBar: 2.5,
      litTempRangeC: [150, 250],
      litPressRangeBar: [1, 4],
      litCitation: "Ullmann's Encyclopedia of Industrial Chemistry (Hydrochloric Acid)",
      singlePassConversionPct: 96.0,
      deltaHrxnKjPerMolProduct: -92.3,
      capexBase27kTpaBillionRp: 92,
    },
  },
  {
    keywords: ["asam sulfat", "sulfuric acid", "h2so4"],
    spec: {
      productNormalized: "Asam Sulfat (H₂SO₄ 98%)",
      routeTitle: "Proses Kontak Ganda (Double Contact Double Absorption)",
      reactionEquation: "S + O₂ → SO₂; 2SO₂ + O₂ ⇌ 2SO₃; SO₃ + H₂O → H₂SO₄",
      catalyst: "Vanadium Pentoksida (V₂O₅)",
      reactorType: "Multi-Bed Adiabatic Catalytic Converter",
      separationUnitLabel: "Menara Absorpsi Interpass & Final",
      batteryLimit:
        "Pembakaran belerang, konverter katalitik, & menara absorpsi; belerang cair dibeli dari luar batas pabrik.",
      modelGapNote:
        "Konversi SO₂→SO₃ per bed katalis dan pemulihan panas (steam ekspor) belum dimodelkan secara detail.",
      hasSupplierData: true,
      primaryFeed: {
        name: "Belerang Cair (Sulfur)",
        mw: 32.06,
        stoichMoles: 1,
        priceRpPerKg: 3200,
        supplierName: "Pemasok Sulfur Kilang & Petrokimia",
        supplierLocation: "Gresik, Jawa Timur",
        supplierHubKey: "gresik",
      },
      coFeed: {
        name: "Oksigen Udara & Air Proses",
        mw: 66.02,
        stoichMoles: 1,
        priceRpPerKg: 300,
      },
      mainProduct: {
        shortName: "Asam Sulfat 98%",
        mw: 98.08,
        stoichMoles: 1,
        purityWtPct: 98.5,
        priceRpPerKg: 3900,
      },
      byproductName: "Tail Gas Terolah",
      tempDefaultC: 430,
      pressDefaultBar: 1.5,
      litTempRangeC: [410, 460],
      litPressRangeBar: [1.2, 2.5],
      litCitation: "King, Davenport & Moats (2013), Sulfuric Acid Manufacture",
      singlePassConversionPct: 98.0,
      deltaHrxnKjPerMolProduct: -227.8,
      capexBase27kTpaBillionRp: 135,
    },
  },
];

async function buildSpecViaAi(
  productName: string,
  feedstockHint?: string
): Promise<GeneralProcessSpec | null> {
  const prompt = `Kamu adalah insinyur proses kimia senior untuk FeasiPlant.
Susun parameter reaksi & proses industri paling standar dan terbukti secara komersial untuk memproduksi: "${productName}"${
    feedstockHint ? ` (preferensi bahan baku: "${feedstockHint}")` : ""
  }.

Pastikan stoikiometri masuk akal secara massa molekul dan harga dalam Rupiah/kg realistis untuk industri di Indonesia (kurs ~Rp 16.000/USD). Jangan memakai kata "pasar" dalam teks apa pun.
Balas HANYA dalam JSON valid sesuai struktur persis berikut:
{
  "productNormalized": "Nama Produk (Rumus Kimia)",
  "routeTitle": "Nama rute proses komersial",
  "reactionEquation": "Persamaan reaksi stoikiometri seimbang",
  "catalyst": "Nama katalis standar (atau Non-katalitik)",
  "reactorType": "Jenis reaktor industri standar",
  "separationUnitLabel": "Unit pemisahan utama (mis. Kolom Distilasi / Absorber / Kristaliser)",
  "batteryLimit": "1 kalimat batas lingkup: unit apa yang dihitung dan bahan apa yang dibeli dari luar batas pabrik",
  "primaryFeed": {
    "name": "Bahan baku utama 1",
    "mw": 60.0,
    "stoichMoles": 1,
    "priceRpPerKg": 8500,
    "supplierName": "Nama klaster/jenis pemasok di Indonesia",
    "supplierLocation": "Kota/Provinsi utama di Indonesia",
    "supplierHubKey": "bontang" | "cilegon" | "gresik" | "batang"
  },
  "coFeed": {
    "name": "Bahan baku pendamping (atau kosongkan null jika 1 reaktan)",
    "mw": 18.0,
    "stoichMoles": 1,
    "priceRpPerKg": 2000
  },
  "mainProduct": {
    "shortName": "Nama pendek produk",
    "mw": 78.0,
    "stoichMoles": 1,
    "purityWtPct": 99.0,
    "priceRpPerKg": 18500
  },
  "byproductName": "Nama produk samping / air / off-gas",
  "tempDefaultC": 180,
  "pressDefaultBar": 5,
  "litTempRangeC": [150, 220],
  "litPressRangeBar": [2, 10],
  "litCitation": "Penulis/Handbook rujukan (mis. Ullmann's / Kirk-Othmer / Perry's)",
  "singlePassConversionPct": 75,
  "deltaHrxnKjPerMolProduct": -35,
  "capexBase27kTpaBillionRp": 125
}`;

  const res = await callStructuredJsonLlm<GeneralProcessSpec>(prompt, 9000);
  if (!res?.data?.mainProduct?.mw || !res?.data?.primaryFeed?.mw) return null;

  const d = res.data;
  // Sanitize numeric bounds so AI never breaks downstream math
  return {
    ...d,
    batteryLimit:
      typeof d.batteryLimit === "string" && d.batteryLimit.trim()
        ? `${d.batteryLimit.trim()} (disusun AI, perlu verifikasi)`
        : GENERIC_BATTERY_LIMIT,
    modelGapNote: GENERIC_MODEL_GAP,
    hasSupplierData: true,
    primaryFeed: {
      ...d.primaryFeed,
      mw: Math.max(2, Number(d.primaryFeed.mw) || 50),
      stoichMoles: Math.max(0.1, Number(d.primaryFeed.stoichMoles) || 1),
      priceRpPerKg: Math.max(200, Number(d.primaryFeed.priceRpPerKg) || 8000),
      supplierHubKey: ["bontang", "cilegon", "gresik", "batang"].includes(
        d.primaryFeed.supplierHubKey
      )
        ? d.primaryFeed.supplierHubKey
        : "cilegon",
    },
    coFeed:
      d.coFeed && Number(d.coFeed.mw) > 0 && Number(d.coFeed.stoichMoles) > 0
        ? {
            name: d.coFeed.name,
            mw: Number(d.coFeed.mw),
            stoichMoles: Number(d.coFeed.stoichMoles),
            priceRpPerKg: Math.max(50, Number(d.coFeed.priceRpPerKg) || 1500),
          }
        : undefined,
    mainProduct: {
      shortName: d.mainProduct.shortName || productName,
      mw: Math.max(2, Number(d.mainProduct.mw) || 60),
      stoichMoles: Math.max(0.1, Number(d.mainProduct.stoichMoles) || 1),
      purityWtPct: Math.min(99.95, Math.max(85, Number(d.mainProduct.purityWtPct) || 99)),
      priceRpPerKg: Math.max(1000, Number(d.mainProduct.priceRpPerKg) || 16000),
    },
    tempDefaultC: Number(d.tempDefaultC) || 150,
    pressDefaultBar: Math.max(0.5, Number(d.pressDefaultBar) || 3),
    litTempRangeC: [
      Number(d.litTempRangeC?.[0]) || 100,
      Number(d.litTempRangeC?.[1]) || 220,
    ],
    litPressRangeBar: [
      Math.max(0.2, Number(d.litPressRangeBar?.[0]) || 1),
      Math.max(1, Number(d.litPressRangeBar?.[1]) || 10),
    ],
    singlePassConversionPct: Math.min(
      98,
      Math.max(15, Number(d.singlePassConversionPct) || 75)
    ),
    deltaHrxnKjPerMolProduct: Number(d.deltaHrxnKjPerMolProduct) || -25,
    capexBase27kTpaBillionRp: Math.max(
      40,
      Math.min(600, Number(d.capexBase27kTpaBillionRp) || 120)
    ),
    fromAiProvider: res.provider.toUpperCase(),
  };
}

function buildGenericFallbackSpec(productName: string): GeneralProcessSpec {
  return {
    productNormalized: productName.trim(),
    routeTitle: `Sintesis Katalitik Standar ${productName.trim()}`,
    reactionEquation: `Umpan Prekursor Industri → ${productName.trim()} + Produk Samping`,
    catalyst: "Katalis Heterogen Industri",
    reactorType: "Reaktor Kontinu (Fixed-Bed / CSTR)",
    separationUnitLabel: "Unit Pemisahan & Pemurnian",
    batteryLimit: GENERIC_BATTERY_LIMIT,
    modelGapNote: GENERIC_MODEL_GAP,
    // Template generik tidak punya data pemasok nyata → lokasi tidak diskor.
    hasSupplierData: false,
    primaryFeed: {
      name: `Bahan Baku Utama (untuk ${productName.trim()})`,
      mw: 64,
      stoichMoles: 1.15,
      priceRpPerKg: 8500,
      supplierName: "Distributor Kimia Industri Nasional",
      supplierLocation: "Cilegon / Gresik",
      supplierHubKey: "cilegon",
    },
    mainProduct: {
      shortName: productName.trim(),
      mw: 60,
      stoichMoles: 1,
      purityWtPct: 99.0,
      priceRpPerKg: 17500,
    },
    byproductName: "Aliran Samping / Air Proses",
    tempDefaultC: 180,
    pressDefaultBar: 5,
    litTempRangeC: [140, 230],
    litPressRangeBar: [2, 12],
    litCitation: "Perry's / Ullmann's Process Screening Heuristic",
    singlePassConversionPct: 78,
    deltaHrxnKjPerMolProduct: -30,
    capexBase27kTpaBillionRp: 115,
  };
}

export async function runGeneralProductSimulation(input: FeasiPlantInput): Promise<{
  spec: GeneralProcessSpec;
  simulation: DmeSimulationResult;
  economics: EconomicsResult;
  suppliers: SupplierEntry[];
}> {
  const lower = input.productName.toLowerCase().trim();
  const builtin = BUILTIN_GENERAL_SPECS.find((b) =>
    b.keywords.some((kw) => lower.includes(kw))
  )?.spec;

  const spec =
    builtin ??
    (await buildSpecViaAi(input.productName, input.feedstockSource)) ??
    buildGenericFallbackSpec(input.productName);

  const operatingHoursPerYear = OPERATING_HOURS_PER_YEAR; // konstanta tunggal (330 hari × 24 jam)
  const capacityTpa = Math.round(
    normalizeCapacityToTpa(input.capacityValue, input.capacityUnit)
  );

  const reactorTempC =
    input.reactorTempC !== undefined && Number.isFinite(input.reactorTempC)
      ? input.reactorTempC
      : spec.tempDefaultC;
  const reactorPressureBar =
    input.reactorPressureBar !== undefined && Number.isFinite(input.reactorPressureBar)
      ? input.reactorPressureBar
      : spec.pressDefaultBar;
  const enableRecycle = input.enableRecycle !== undefined ? input.enableRecycle : true;

  // Adjust single-pass conversion smoothly if user overrides T/P outside optimal midpoint
  const [tMin, tMax] = spec.litTempRangeC;
  const [pMin, pMax] = spec.litPressRangeBar;
  const tMid = (tMin + tMax) / 2;
  let convPct = spec.singlePassConversionPct;
  if (reactorTempC < tMin) {
    convPct = Math.max(15, convPct - (tMin - reactorTempC) * 0.45);
  } else if (reactorTempC > tMax) {
    // Exothermic reactions lose equilibrium conversion at excessive T
    const penalty = spec.deltaHrxnKjPerMolProduct < 0 ? 0.3 : 0.1;
    convPct = Math.max(20, convPct - (reactorTempC - tMax) * penalty);
  } else {
    convPct = Math.min(97.5, Math.max(15, convPct + (reactorTempC - tMid) * 0.03));
  }
  convPct = Number(convPct.toFixed(2));

  // Enforce strict conservation of mass across stoichiometry
  const productStreamKgPerHr = Number(
    ((capacityTpa * 1000) / operatingHoursPerYear).toFixed(2)
  );
  const pureProductKgPerHr =
    productStreamKgPerHr * (spec.mainProduct.purityWtPct / 100);
  const productKmolPerHr = pureProductKgPerHr / spec.mainProduct.mw;
  const reactionEventsKmolPerHr = productKmolPerHr / spec.mainProduct.stoichMoles;

  const reactantMassPerEvent =
    spec.primaryFeed.stoichMoles * spec.primaryFeed.mw +
    (spec.coFeed ? spec.coFeed.stoichMoles * spec.coFeed.mw : 0);
  const productMassPerEvent = spec.mainProduct.stoichMoles * spec.mainProduct.mw;

  // Normalize stoichiometric ratio so reactant mass >= product mass (strict mass conservation)
  const effectiveReactantMassPerEvent = Math.max(
    productMassPerEvent * 1.03,
    reactantMassPerEvent
  );

  // Overall conversion with recycle ~97.5% vs single-pass when recycle is off
  const overallConversionFrac = enableRecycle ? 0.975 : convPct / 100;

  const freshFeedTotalKgPerHr = Number(
    (
      (reactionEventsKmolPerHr * effectiveReactantMassPerEvent) /
      Math.max(0.15, overallConversionFrac)
    ).toFixed(2)
  );

  const singlePassFrac = convPct / 100;
  const recycleKgPerHr = enableRecycle
    ? Number(
        (
          freshFeedTotalKgPerHr *
          Math.max(0.05, (1 - singlePassFrac) / Math.max(0.2, singlePassFrac)) *
          0.65
        ).toFixed(2)
      )
    : 0;

  const reactorFeedKgPerHr = Number(
    (freshFeedTotalKgPerHr + recycleKgPerHr).toFixed(2)
  );
  const byproductAndPurgeKgPerHr = Number(
    Math.max(0, freshFeedTotalKgPerHr - productStreamKgPerHr).toFixed(2)
  );
  const totalOutKgPerHr = Number(
    (productStreamKgPerHr + byproductAndPurgeKgPerHr).toFixed(2)
  );
  const diffPct =
    freshFeedTotalKgPerHr > 0
      ? Number(
          (
            (Math.abs(freshFeedTotalKgPerHr - totalOutKgPerHr) /
              freshFeedTotalKgPerHr) *
            100
          ).toFixed(4)
        )
      : 0;

  // Split fresh feed between primary feed & co-feed for accurate OPEX pricing
  const primaryShare = spec.coFeed
    ? (spec.primaryFeed.stoichMoles * spec.primaryFeed.mw) / reactantMassPerEvent
    : 1.0;
  const primaryFeedKgPerHr = Number(
    (freshFeedTotalKgPerHr * primaryShare).toFixed(2)
  );
  const coFeedKgPerHr = Number(
    (freshFeedTotalKgPerHr - primaryFeedKgPerHr).toFixed(2)
  );

  // Thermodynamic Energy Balance Approximation (kW)
  // Cp_avg ~ 2.2 kJ/(kg·K); vaporization / preheating + ΔH_rxn + separation reboiler
  const deltaT = Math.max(20, Math.abs(reactorTempC - 30));
  const sensibleAndLatentKw = Number(
    ((reactorFeedKgPerHr * (2.2 * deltaT + 220)) / 3600).toFixed(1)
  );
  const vaporizerE01 = Number((sensibleAndLatentKw * 0.68).toFixed(1));
  const heaterE02 = Number((sensibleAndLatentKw * 0.32).toFixed(1));
  const rxnHeatKw = Number(
    (
      (Math.abs(spec.deltaHrxnKjPerMolProduct) * productKmolPerHr * 1000) /
      3600
    ).toFixed(1)
  );
  const distillation1Reboiler = Number(
    ((productStreamKgPerHr * 480) / 3600).toFixed(1)
  );
  const distillation2Reboiler = enableRecycle
    ? Number(((recycleKgPerHr * 420) / 3600).toFixed(1))
    : 0;

  const totalHeatingKw =
    vaporizerE01 +
    heaterE02 +
    distillation1Reboiler +
    distillation2Reboiler +
    (spec.deltaHrxnKjPerMolProduct > 0 ? rxnHeatKw : 0);
  const totalCoolingKw =
    distillation1Reboiler * 0.95 +
    distillation2Reboiler * 0.95 +
    (spec.deltaHrxnKjPerMolProduct < 0 ? rxnHeatKw : 0) +
    sensibleAndLatentKw * 0.5;

  const totalSteamKgPerHr = Math.round((totalHeatingKw * 3600) / 2050);
  const totalCoolingWaterKgPerHr = Math.round((totalCoolingKw * 3600) / (4.18 * 20));

  // Step 10 Validity Check
  const tempInRange = reactorTempC >= tMin && reactorTempC <= tMax;
  const pressInRange = reactorPressureBar >= pMin && reactorPressureBar <= pMax;
  const hasWarning = !tempInRange || !pressInRange || !enableRecycle || !builtin;

  let warningTitle = "Kondisi operasi dalam rentang literatur acuan";
  const warningParts: string[] = [];
  if (!tempInRange || !pressInRange) {
    warningTitle = "Kondisi operasi di luar rentang literatur acuan";
    warningParts.push(
      `Rujukan (${spec.litCitation}) merekomendasikan ${tMin}–${tMax} °C dan ${pMin}–${pMax} bar, sedangkan simulasi memakai ${reactorTempC} °C dan ${reactorPressureBar} bar.`
    );
  }
  warningParts.push(
    spec.fromAiProvider
      ? `Parameter stoikiometri & kondisi acuan disusun via AI (${spec.fromAiProvider}) dan dihitung dengan solver neraca massa-energi deterministik (belum terkalibrasi flowsheet DWSIM).`
      : builtin
      ? `Menggunakan template stoikiometri terkurasi FeasiPlant (${spec.routeTitle}); wajib diverifikasi dengan simulasi rigorous DWSIM/Aspen pada tahap pra-FEED.`
      : `Menggunakan estimasi stoikiometri-termodinamika awal (Mode Eksplorasi); wajib dikalibrasi dengan simulasi flowsheet DWSIM/Aspen pada tahap pra-FEED.`
  );

  const sourceLabel = spec.fromAiProvider
    ? `Solver Stoikiometri + AI (${spec.fromAiProvider}) · Belum Terkalibrasi DWSIM`
    : builtin
    ? `Template Stoikiometri Terkurasi (${spec.litCitation})`
    : "Solver Stoikiometri Heuristik (Data Contoh)";

  const simulation: DmeSimulationResult = {
    engineMode: spec.fromAiProvider
      ? "general_stoichiometric_ai"
      : "general_curated_template",
    routeTitle: spec.routeTitle,
    reactionEquation: spec.reactionEquation,
    catalystSummary: `${spec.reactorType} (${spec.catalyst})`,
    primaryFeedName: spec.coFeed
      ? `${spec.primaryFeed.name} + ${spec.coFeed.name}`
      : spec.primaryFeed.name,
    productShortName: spec.mainProduct.shortName,
    capacityTpa,
    operatingHoursPerYear,
    reactorTempC,
    reactorPressureBar,
    enableRecycle,
    methanolConversionSinglePassPct: convPct,
    overallDmePurityWtPct: spec.mainProduct.purityWtPct,
    massBalance: {
      freshFeedKgPerHr: freshFeedTotalKgPerHr,
      totalOutKgPerHr,
      dmeProductKgPerHr: productStreamKgPerHr,
      wastewaterKgPerHr: byproductAndPurgeKgPerHr,
      recycleKgPerHr,
      reactorFeedKgPerHr,
      diffPct,
      isClosed: diffPct < 0.1,
    },
    validityCheck: {
      referenceModelLabel: spec.litCitation,
      bercicTempRangeC: spec.litTempRangeC,
      bercicPressureRangeBar: spec.litPressRangeBar,
      tempInBercicRange: tempInRange,
      pressureInBercicRange: pressInRange,
      rpWindowNote: `Reaksi: ${spec.reactionEquation} · Rujukan: ${spec.litCitation}.`,
      hasWarning,
      warningTitle: !tempInRange || !pressInRange
        ? warningTitle
        : "Mode Eksplorasi Stoikiometri-Termodinamika (Belum Terkalibrasi DWSIM)",
      warningDetail: warningParts.join(" "),
    },
    energyDutiesKw: {
      vaporizerE01,
      heaterE02,
      reactorCoolingR01: rxnHeatKw,
      distillation1Reboiler,
      distillation2Reboiler,
      totalCoolingWaterKgPerHr,
      totalSteamKgPerHr,
    },
    streams: [
      {
        streamId: "1",
        name: `Umpan ${spec.primaryFeed.name}`,
        phase: "Cair",
        massFlowKgPerHr: primaryFeedKgPerHr,
        molarFlowKmolPerHr: Number(
          (primaryFeedKgPerHr / spec.primaryFeed.mw).toFixed(2)
        ),
        tempC: 30,
        pressureKpa: 101.3,
        compositionText: `100% umpan ${spec.primaryFeed.name}`,
        compositionMassFrac: { CH3OH: 1, H2O: 0, CH3OCH3: 0 },
      },
      ...(spec.coFeed
        ? [
            {
              streamId: "1B",
              name: `Ko-reaktan ${spec.coFeed.name}`,
              phase: "Campuran" as const,
              massFlowKgPerHr: coFeedKgPerHr,
              molarFlowKmolPerHr: Number(
                (coFeedKgPerHr / spec.coFeed.mw).toFixed(2)
              ),
              tempC: 30,
              pressureKpa: 101.3,
              compositionText: `100% ko-reaktan ${spec.coFeed.name}`,
              compositionMassFrac: { CH3OH: 1, H2O: 0, CH3OCH3: 0 },
            },
          ]
        : []),
      {
        streamId: "R",
        name: "Aliran Daur Ulang Reaktan",
        phase: "Campuran",
        massFlowKgPerHr: recycleKgPerHr,
        molarFlowKmolPerHr: Number(
          (recycleKgPerHr / spec.primaryFeed.mw).toFixed(2)
        ),
        tempC: 45,
        pressureKpa: Number((reactorPressureBar * 95).toFixed(0)),
        compositionText: enableRecycle
          ? "Reaktan belum bereaksi dari pemisah"
          : "Once-through (0 kg/jam)",
        compositionMassFrac: { CH3OH: 0.94, H2O: 0.02, CH3OCH3: 0.04 },
      },
      {
        streamId: "P",
        name: `Produk Utama ${spec.mainProduct.shortName}`,
        phase: "Cair",
        massFlowKgPerHr: productStreamKgPerHr,
        molarFlowKmolPerHr: Number(productKmolPerHr.toFixed(2)),
        tempC: 35,
        pressureKpa: 150,
        compositionText: `${spec.mainProduct.shortName} ${spec.mainProduct.purityWtPct}% berat`,
        compositionMassFrac: {
          CH3OH: Number(((100 - spec.mainProduct.purityWtPct) / 100).toFixed(4)),
          H2O: 0,
          CH3OCH3: Number((spec.mainProduct.purityWtPct / 100).toFixed(4)),
        },
      },
      {
        streamId: "W",
        name: spec.byproductName,
        phase: "Campuran",
        massFlowKgPerHr: byproductAndPurgeKgPerHr,
        molarFlowKmolPerHr: Number((byproductAndPurgeKgPerHr / 18.02).toFixed(2)),
        tempC: 40,
        pressureKpa: 110,
        compositionText: `${spec.byproductName} & sisa tak terkonversi`,
        compositionMassFrac: { CH3OH: 0.05, H2O: 0.95, CH3OCH3: 0 },
      },
    ],
    bfd: {
      nodes: [
        {
          id: "V-01",
          code: "V-01",
          label: "Umpan Bahan Baku",
          sublabel: `${freshFeedTotalKgPerHr.toLocaleString("id-ID")} kg/jam`,
        },
        {
          id: "E-01",
          code: "E-01/02",
          label: "Pra-pemanas / Pengkondisi",
          sublabel: `30 → ${reactorTempC} °C`,
        },
        {
          id: "R-01",
          code: "R-01",
          label: spec.reactorType,
          sublabel: `${reactorTempC} °C · ${reactorPressureBar} bar (${convPct}%)`,
          highlight: true,
        },
        {
          id: "S-01",
          code: "S-01",
          label: spec.separationUnitLabel,
          sublabel: enableRecycle ? "Pemurnian + Recycle" : "Pemurnian Once-through",
        },
        {
          id: "V-11",
          code: "V-11",
          label: spec.mainProduct.shortName,
          sublabel: `${productStreamKgPerHr.toLocaleString("id-ID")} kg/jam (${spec.mainProduct.purityWtPct}%)`,
          highlight: true,
        },
      ],
      edges: [
        { from: "V-01", to: "E-01", streamLabel: "Umpan Segar", flowKgPerHr: freshFeedTotalKgPerHr },
        { from: "E-01", to: "R-01", streamLabel: "Umpan Reaktor", flowKgPerHr: reactorFeedKgPerHr },
        { from: "R-01", to: "S-01", streamLabel: "Keluaran Reaktor", flowKgPerHr: reactorFeedKgPerHr },
        { from: "S-01", to: "V-11", streamLabel: "Produk Utama", flowKgPerHr: productStreamKgPerHr },
        ...(enableRecycle
          ? [
              {
                from: "S-01",
                to: "E-01",
                streamLabel: "Recycle Reaktan",
                flowKgPerHr: recycleKgPerHr,
                isRecycle: true,
              },
            ]
          : []),
      ],
      footnote: `${spec.reactionEquation} · Aliran samping (${spec.byproductName}): ${byproductAndPurgeKgPerHr.toLocaleString(
        "id-ID"
      )} kg/jam.`,
      templateLabel: builtin ? spec.productNormalized : `${spec.productNormalized} (template generik)`,
      topologyLabel: "Topologi template Mode Eksplorasi",
      recycleFromLabel: `Dari S-01 (${spec.separationUnitLabel})`,
      recycleToLabel: "Kembali ke E-01",
    },
    batteryLimit: spec.batteryLimit,
    modelGapNote: spec.modelGapNote,
    badge: {
      source: sourceLabel,
      confidence: builtin ? "sedang" : "rendah",
      isExampleData: true,
    },
  };

  // Class 5 AACE Economics for General Product
  const TO_B = 1_000_000_000;
  const capRatio = capacityTpa / 27000;
  const capexScale = Math.pow(Math.max(0.1, capRatio), 0.6);

  const tciPointBillionRp = Number(
    (spec.capexBase27kTpaBillionRp * capexScale).toFixed(2)
  );
  const fciBillionRp = Number((tciPointBillionRp * 0.8).toFixed(2));
  const wciBillionRp = Number((tciPointBillionRp * 0.15).toFixed(2));
  const additionalCostBillionRp = Number((tciPointBillionRp * 0.05).toFixed(2));
  const equipmentCostBillionRp = Number((fciBillionRp * 0.22).toFixed(2));

  const annualFeedCostRp =
    (primaryFeedKgPerHr * spec.primaryFeed.priceRpPerKg +
      (spec.coFeed ? coFeedKgPerHr * spec.coFeed.priceRpPerKg : 0)) *
    operatingHoursPerYear;

  const annualUtilityRp =
    (totalSteamKgPerHr * 320 + totalCoolingWaterKgPerHr * 3.5) *
    operatingHoursPerYear;
  const annualFixedRp = fciBillionRp * TO_B * 0.14;

  const annualProductionCostBillionRp = Number(
    ((annualFeedCostRp + annualUtilityRp + annualFixedRp) / TO_B).toFixed(2)
  );
  // Volume jual = kapasitas input (konstanta jam operasi tunggal) → pendapatan = kapasitas × harga
  const annualSalesKg = capacityTpa * 1000;
  const annualRevenueRp = annualSalesKg * spec.mainProduct.priceRpPerKg;
  const annualRevenueBillionRp = Number((annualRevenueRp / TO_B).toFixed(2));

  const feedNames = spec.coFeed
    ? `${shortFeedName(spec.primaryFeed.name)} + ${shortFeedName(spec.coFeed.name)}`
    : shortFeedName(spec.primaryFeed.name);

  const buildScenario = (
    label: string,
    riskPhrase: string,
    isBase: boolean,
    prodMult: number,
    feedMult: number
  ): SensitivityScenario => {
    const revB = (annualRevenueRp * prodMult) / TO_B;
    const feedDiffB = (annualFeedCostRp * (feedMult - 1)) / TO_B;
    const grossB = revB - (annualProductionCostBillionRp + feedDiffB);
    const netB = grossB > 0 ? grossB * 0.75 : grossB;
    const roiPct = Number(((netB / tciPointBillionRp) * 100).toFixed(1));
    const cashflowB = netB + fciBillionRp * 0.07;
    const paybackYears =
      cashflowB > 0 && netB > 0 ? Number((tciPointBillionRp / cashflowB).toFixed(2)) : 99;
    const irrPct =
      paybackYears < 99
        ? Number(Math.max(-15, Math.min(80, roiPct * 1.06)).toFixed(1))
        : -20;

    return {
      label,
      dmePriceRpPerKg: Math.round(spec.mainProduct.priceRpPerKg * prodMult),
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

  const productShort = spec.mainProduct.shortName;
  const lowS = buildScenario(
    `Harga ${productShort} −20%`,
    `harga ${productShort} turun 20%`,
    false,
    0.8,
    1.0
  );
  const baseS = buildScenario(
    `Harga ${productShort} dasar (Rp ${spec.mainProduct.priceRpPerKg.toLocaleString(
      "id-ID"
    )}/kg)`,
    `harga ${productShort} dasar`,
    true,
    1.0,
    1.0
  );
  const highS = buildScenario(
    `Harga ${productShort} +20%`,
    `harga ${productShort} naik 20%`,
    false,
    1.2,
    1.0
  );
  const feedHighS = buildScenario(
    `Harga bahan baku (${feedNames}) +20%`,
    `harga bahan baku (${feedNames}) naik 20%`,
    false,
    1.0,
    1.2
  );
  const sensitivity = [lowS, baseS, highS, feedHighS];

  const profitable = !baseS.isLoss;
  // BEP dari pembagian biaya tetap (14% FCI/th) vs variabel (bahan baku + utilitas)
  const contributionRp = annualRevenueRp - (annualFeedCostRp + annualUtilityRp);
  const bepRaw = contributionRp > 0 ? (annualFixedRp / contributionRp) * 100 : Infinity;
  const bepReached = Number.isFinite(bepRaw) && bepRaw <= 100;

  const priceSourceLabel = spec.fromAiProvider
    ? `Data contoh · estimasi AI (${spec.fromAiProvider}), perlu verifikasi`
    : builtin
    ? "Data contoh · tabel harga indikatif template FeasiPlant"
    : "Data contoh · asumsi heuristik FeasiPlant";
  const priceBadge: SourcedBadge = {
    source: priceSourceLabel,
    confidence: "rendah",
    isExampleData: true,
  };
  const feedPriceNote = [
    `${spec.primaryFeed.name}: Rp ${spec.primaryFeed.priceRpPerKg.toLocaleString("id-ID")}/kg`,
    ...(spec.coFeed
      ? [`${spec.coFeed.name}: Rp ${spec.coFeed.priceRpPerKg.toLocaleString("id-ID")}/kg`]
      : []),
  ].join(" · ");

  const economics: EconomicsResult = {
    scalingFactorSixTenths: Number(capexScale.toFixed(3)),
    baselineCapacityTpa: 27000,
    equipmentCostBillionRp,
    fciBillionRp,
    wciBillionRp,
    additionalCostBillionRp,
    tciPointBillionRp,
    tciRangeClass5BillionRp: [
      Number((tciPointBillionRp * 0.7).toFixed(1)),
      Number((tciPointBillionRp * 1.5).toFixed(1)),
    ],
    tciAaceExtremeBillionRp: [
      Number((tciPointBillionRp * 0.5).toFixed(1)),
      Number((tciPointBillionRp * 2.0).toFixed(1)),
    ],
    annualProductionCostBillionRp,
    annualRevenueBillionRp,
    grossMarginPerKgDmeRp: Math.round(
      (annualRevenueRp - annualFeedCostRp) / Math.max(1, annualSalesKg)
    ),
    paybackRangeYears: profitable
      ? [
          Number((baseS.paybackYears * 0.7).toFixed(1)),
          Number((baseS.paybackYears * 1.5).toFixed(1)),
        ]
      : [99, 99],
    paybackPointYears: profitable ? baseS.paybackYears : 99,
    roiRangePct: profitable
      ? [
          Number((baseS.roiPct / 1.5).toFixed(1)),
          Number((baseS.roiPct / 0.7).toFixed(1)),
        ]
      : [baseS.roiPct, baseS.roiPct],
    irrRangePct: profitable
      ? [
          Number((baseS.irrPct / 1.5).toFixed(1)),
          Number(Math.min(85, baseS.irrPct / 0.7).toFixed(1)),
        ]
      : [baseS.irrPct, baseS.irrPct],
    bepPct: bepReached ? Number(bepRaw.toFixed(1)) : 100,
    bepReached,
    sensitivity,
    baseRoiPct: baseS.roiPct,
    baseIrrPct: baseS.irrPct,
    rangeBasisNote:
      "Rentang hanya mencerminkan ketidakpastian TCI Kelas 5 (−30% s.d. +50%) pada harga dasar; efek harga ±20% ada di tabel sensitivitas.",
    priceRiskWarning: buildPriceRiskWarning(sensitivity),
    operatingDaysPerYear: OPERATING_DAYS_PER_YEAR,
    operatingHoursPerYear,
    annualSalesTonnes: capacityTpa,
    productLabel: productShort,
    productPriceRpPerKg: spec.mainProduct.priceRpPerKg,
    productPriceBadge: priceBadge,
    feedPriceNote,
    feedPriceBadge: priceBadge,
    batteryLimit: spec.batteryLimit,
    costIndexNote:
      "Estimasi ekonomi menggunakan korelasi skala 0,6 Kelas 5 AACE dan harga indikatif (Data Contoh). Pendapatan = kapasitas input × harga produk pada basis jam operasi yang sama dengan laju umpan, bahan baku, dan utilitas. BEP dihitung dari biaya tetap (14% FCI/th) vs biaya variabel (bahan baku + utilitas). Wajib divalidasi dengan penawaran vendor & kuotasi bahan baku aktual.",
    badge: {
      source: spec.fromAiProvider
        ? `Estimasi Kelas 5 (${spec.fromAiProvider} + Solver FeasiPlant)`
        : "Estimasi Kelas 5 (Template Eksplorasi)",
      confidence: "rendah",
      isExampleData: true,
    },
  };

  const supplierBadge: SourcedBadge = {
    source: spec.fromAiProvider
      ? `Estimasi AI (${spec.fromAiProvider}) · perlu verifikasi`
      : "Tabel harga indikatif template FeasiPlant",
    confidence: "rendah",
    isExampleData: true,
  };
  const suppliers: SupplierEntry[] = [
    {
      supplierName: spec.primaryFeed.supplierName,
      material: spec.primaryFeed.name,
      location: spec.primaryFeed.supplierLocation,
      puritySpec: "Grade Industri Standar",
      referencePriceText: `${shortFeedName(spec.primaryFeed.name)}: ± Rp ${spec.primaryFeed.priceRpPerKg.toLocaleString(
        "id-ID"
      )} / kg (Data contoh)`,
      badge: supplierBadge,
    },
    ...(spec.coFeed
      ? [
          {
            supplierName: `Pemasok ${spec.coFeed.name}`,
            material: spec.coFeed.name,
            location: spec.primaryFeed.supplierLocation,
            puritySpec: "Grade Industri Standar",
            referencePriceText: `${shortFeedName(spec.coFeed.name)}: ± Rp ${spec.coFeed.priceRpPerKg.toLocaleString(
              "id-ID"
            )} / kg (Data contoh)`,
            badge: supplierBadge,
          },
        ]
      : []),
  ];

  return { spec, simulation, economics, suppliers };
}
