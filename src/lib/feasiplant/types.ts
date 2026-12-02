export type ConfidenceLevel = "tinggi" | "sedang" | "rendah";

export interface SourcedBadge {
  source: string;
  confidence: ConfidenceLevel;
  isExampleData: boolean;
}

export interface FeasiPlantInput {
  productName: string;
  capacityValue: number;
  capacityUnit: "ton/tahun" | "kg/jam" | "ton/hari";
  processRoute?: "dehidrasi_metanol_alumina_silika" | "otomatis";
  reactorTempC?: number;
  reactorPressureBar?: number;
  enableRecycle?: boolean;
  feedstockSource?: string;
}

export interface SafetyCheckCard {
  id: "legalitas" | "bahaya" | "kimia";
  title: string;
  statusLabel: "Lolos" | "Perlu dikelola" | "Ditolak";
  statusTone: "pass" | "warn" | "fail";
  summary: string;
  badge: SourcedBadge;
}

export interface SafetyScreeningResult {
  passed: boolean;
  rejectionCategory?:
    | "legalitas_terlarang"
    | "prekursor_terbatas"
    | "bahan_peledak"
    | "kimia_tidak_terbukti";
  productNormalized: string;
  matchedCaseId: string | null;
  caseSupported: boolean;
  simulationTier: "calibrated_dme" | "general_stoichiometric" | "none";
  cards: SafetyCheckCard[];
  rejectionReasons: string[];
  abiraMessage: string;
  badge: SourcedBadge;
}

export interface LiteraturePaper {
  paperId: string;
  title: string;
  authors: string[];
  year: number | null;
  venue?: string;
  citationCount?: number;
  url?: string;
  abstractSnippet?: string;
  fromLiveApi: boolean;
  apiSource?: "Semantic Scholar Live" | "OpenAlex Live" | "Kurasi Tim";
}

export interface SupplierEntry {
  supplierName: string;
  material: string;
  location: string;
  puritySpec: string;
  referencePriceText: string;
  badge: SourcedBadge;
}

export interface LocationCandidate {
  id: string;
  name: string;
  province: string;
  lat: number;
  lon: number;
  distanceToSupplierKm: number;
  portAccessScore: number;
  utilityReadinessScore: number;
  landEcosystemScore: number;
  feedstockScore: number;
  weightedScore: number;
  highlights: string;
  badge: SourcedBadge;
}

export interface LocationRecommendationResult {
  weights: {
    feedstockProximity: number;
    portAccess: number;
    utilityReadiness: number;
    landEcosystem: number;
  };
  supplierReferenceName?: string;
  candidates: LocationCandidate[];
  badge: SourcedBadge;
}

export interface StreamSummary {
  streamId: string;
  name: string;
  phase: "Cair" | "Uap" | "Gas" | "Campuran";
  massFlowKgPerHr: number;
  molarFlowKmolPerHr: number;
  tempC: number;
  pressureKpa: number;
  compositionText?: string;
  compositionMassFrac: {
    CH3OH: number;
    H2O: number;
    CH3OCH3: number;
  };
}

export interface BfdNode {
  id: string;
  code: string;
  label: string;
  sublabel: string;
  highlight?: boolean;
}

export interface BfdEdge {
  from: string;
  to: string;
  streamLabel: string;
  flowKgPerHr: number;
  isRecycle?: boolean;
}

export interface DmeSimulationResult {
  engineMode:
    | "python_calibrated_rp"
    | "dwsim_mcp_live"
    | "general_stoichiometric_ai"
    | "general_curated_template";
  routeTitle?: string;
  reactionEquation?: string;
  catalystSummary?: string;
  primaryFeedName?: string;
  productShortName?: string;
  capacityTpa: number;
  operatingHoursPerYear: number;
  reactorTempC: number;
  reactorPressureBar: number;
  enableRecycle: boolean;
  methanolConversionSinglePassPct: number;
  overallDmePurityWtPct: number;
  massBalance: {
    freshFeedKgPerHr: number;
    totalOutKgPerHr: number;
    dmeProductKgPerHr: number;
    wastewaterKgPerHr: number;
    recycleKgPerHr: number;
    reactorFeedKgPerHr: number;
    diffPct: number;
    isClosed: boolean;
  };
  validityCheck: {
    referenceModelLabel?: string;
    bercicTempRangeC: [number, number];
    bercicPressureRangeBar: [number, number];
    tempInBercicRange: boolean;
    pressureInBercicRange: boolean;
    rpWindowNote: string;
    hasWarning: boolean;
    warningTitle: string;
    warningDetail: string;
  };
  energyDutiesKw: {
    vaporizerE01: number;
    heaterE02: number;
    reactorCoolingR01: number;
    distillation1Reboiler: number;
    distillation2Reboiler: number;
    totalCoolingWaterKgPerHr: number;
    totalSteamKgPerHr: number;
  };
  streams: StreamSummary[];
  bfd: {
    nodes: BfdNode[];
    edges: BfdEdge[];
    footnote: string;
  };
  badge: SourcedBadge;
}

export interface SensitivityScenario {
  label: string;
  dmePriceRpPerKg: number;
  annualRevenueBillionRp: number;
  paybackYears: number;
  roiPct: number;
  irrPct: number;
  viable: boolean;
}

export interface EconomicsResult {
  scalingFactorSixTenths: number;
  baselineCapacityTpa: number;
  equipmentCostBillionRp: number;
  fciBillionRp: number;
  wciBillionRp: number;
  additionalCostBillionRp: number;
  tciPointBillionRp: number;
  tciRangeClass5BillionRp: [number, number];
  tciAaceExtremeBillionRp: [number, number];
  annualProductionCostBillionRp: number;
  annualRevenueBillionRp: number;
  grossMarginPerKgDmeRp: number;
  paybackRangeYears: [number, number];
  paybackPointYears: number;
  roiRangePct: [number, number];
  irrRangePct: [number, number];
  bepPct: number;
  sensitivity: SensitivityScenario[];
  costIndexNote: string;
  badge: SourcedBadge;
}

export interface AgentStepLog {
  id: string;
  title: string;
  subtitle: string;
  status: "done" | "running" | "waiting" | "skipped" | "failed";
  logCommand?: string;
}

export interface AbiraConclusion {
  verdictBadge: string;
  verdictTone: "feasible_needs_engineer" | "caution" | "rejected";
  narrative: string;
  reasons: string[];
  unknowns: string[];
  llmProviderUsed:
    | "gemini"
    | "groq"
    | "openai"
    | "anthropic"
    | "openrouter"
    | "deterministic_fallback";
}

export interface FeasiPlantResult {
  projectId: string;
  generatedAtIso: string;
  input: FeasiPlantInput;
  capacityTpa: number;
  safety: SafetyScreeningResult;
  agentLogs: AgentStepLog[];
  literature: {
    query: string;
    papers: LiteraturePaper[];
    badge: SourcedBadge;
  };
  suppliers: SupplierEntry[];
  simulation: DmeSimulationResult | null;
  economics: EconomicsResult | null;
  locations: LocationRecommendationResult | null;
  conclusion: AbiraConclusion;
  epcReferral: {
    available: boolean;
    disclosureText: string;
    contacts: Array<{
      name: string;
      specialty: string;
      region: string;
      contactHint: string;
    }>;
  };
}
