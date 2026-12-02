import { generateAbiraConclusion } from "./abira";
import { DME_CURATED_SUPPLIERS } from "./caseLibrary";
import { normalizeCapacityToTpa, runDmeSimulation } from "./dmeSimulator";
import { runClass5Economics } from "./economics";
import { runGeneralProductSimulation, shortFeedName } from "./generalSimulator";
import { searchScientificLiterature } from "./literature";
import { scorePlantLocations } from "./locationScorer";
import { runSafetyAndLegalScreener } from "./screener";
import { AgentStepLog, FeasiPlantInput, FeasiPlantResult } from "./types";

export async function runFeasiPlantPipeline(
  input: FeasiPlantInput
): Promise<FeasiPlantResult> {
  const capacityTpa = Math.round(
    normalizeCapacityToTpa(input.capacityValue, input.capacityUnit)
  );
  const projectId = `FP-${new Date()
    .toISOString()
    .slice(2, 10)
    .replace(/-/g, "")}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;

  // Step 2: Safety & Legality Screener FIRST
  const safety = await runSafetyAndLegalScreener(input);

  if (!safety.passed) {
    const conclusion = await generateAbiraConclusion({
      productName: input.productName,
      capacityTpa,
      safety,
      simulation: null,
      economics: null,
      locations: null,
    });

    return {
      projectId,
      generatedAtIso: new Date().toISOString(),
      input,
      capacityTpa,
      safety,
      agentLogs: [
        {
          id: "safety",
          title: "Saringan keselamatan & legalitas",
          subtitle: "Dihentikan pada langkah 2 sesuai kebijakan keselamatan FeasiPlant",
          status: "failed",
          logCommand: `screener.check("${input.productName}") → REJECTED`,
        },
      ],
      literature: {
        query: "",
        papers: [],
        badge: {
          source: "Dihentikan di tahap saringan",
          confidence: "tinggi",
          isExampleData: false,
        },
      },
      suppliers: [],
      simulation: null,
      economics: null,
      locations: null,
      conclusion,
      epcReferral: {
        available: false,
        disclosureText:
          "Tidak tersedia rujukan EPC untuk ide produk yang ditolak pada saringan keselamatan & legalitas.",
        contacts: [],
      },
    };
  }

  // Step 4: Literature Search (Semantic Scholar -> OpenAlex Live -> Curated Cache)
  const lit = await searchScientificLiterature(input.productName);

  // Branch A: Calibrated DME Case (Tier 1)
  if (safety.simulationTier === "calibrated_dme") {
    const simulation = await runDmeSimulation({
      ...input,
      productName: safety.productNormalized,
    });
    const economics = runClass5Economics(simulation);
    const locations = scorePlantLocations({
      hubKey: "bontang",
      supplierName: DME_CURATED_SUPPLIERS[0].supplierName,
      material: "metanol",
      isDmeRpCase: true,
    });

    const agentLogs: AgentStepLog[] = [
      {
        id: "case_library",
        title: "Pustaka kasus",
        subtitle: "Rute dehidrasi metanol dipilih dari pustaka terkurasi (Tier 1)",
        status: "done",
        logCommand: 'pustaka_kasus → "DME dari dehidrasi metanol"',
      },
      {
        id: "literature",
        title: "Riset literatur",
        subtitle: `${lit.papers.length} paper kinetika & kondisi operasi ditemukan (${lit.liveSourceLabel})`,
        status: "done",
        logCommand: `literature.search("${lit.query}")`,
      },
      {
        id: "simulation",
        title:
          simulation.engineMode === "dwsim_mcp_live"
            ? "Simulasi DWSIM (Live)"
            : "Solver proses yang dikalibrasi terhadap pra-rancangan & DWSIM",
        subtitle: `Mengisi parameter template: ${simulation.massBalance.freshFeedKgPerHr.toLocaleString(
          "id-ID"
        )} kg/jam, ${simulation.reactorTempC} °C, ${simulation.reactorPressureBar} bar`,
        status: "done",
        logCommand:
          simulation.engineMode === "dwsim_mcp_live"
            ? "dwsim_mcp.solve()"
            : `rp_calibrated_solver.solve(T=${simulation.reactorTempC}C, P=${simulation.reactorPressureBar}bar)`,
      },
      {
        id: "tech_check",
        title: "Pemeriksaan teknik",
        subtitle: simulation.validityCheck.hasWarning
          ? "Neraca massa tertutup ✓ · Ada peringatan rentang validitas model"
          : "Neraca massa tertutup ✓ & dalam rentang validitas model",
        status: "done",
        logCommand: `check_mass_balance() → diff=${simulation.massBalance.diffPct}%`,
      },
      {
        id: "economics",
        title: "Ekonomi",
        subtitle: "Rentang biaya Kelas 5 AACE + sensitivitas ±20%",
        status: "done",
        logCommand: `econ.class5_aace(cap=${capacityTpa} TPA)`,
      },
      {
        id: "location",
        title: "Lokasi",
        subtitle: "Skor kawasan industri dengan bobot terbuka (jarak ke pemasok metanol)",
        status: "done",
        logCommand: `location.score(supplier="metanol", top="${locations.candidates[0]?.name}")`,
      },
      {
        id: "report",
        title: "Laporan",
        subtitle: "Ringkasan web + PDF bergaya Technical Spec dari satu data hasil",
        status: "done",
        logCommand: `report.compile("${projectId}")`,
      },
    ];

    const conclusion = await generateAbiraConclusion({
      productName: safety.productNormalized,
      capacityTpa,
      safety,
      simulation,
      economics,
      locations,
    });

    return {
      projectId,
      generatedAtIso: new Date().toISOString(),
      input,
      capacityTpa,
      safety,
      agentLogs,
      literature: {
        query: lit.query,
        papers: lit.papers,
        badge: {
          source: lit.liveSourceLabel,
          confidence: "tinggi",
          isExampleData: false,
        },
      },
      suppliers: DME_CURATED_SUPPLIERS,
      simulation,
      economics,
      locations,
      conclusion,
      epcReferral: {
        available: true,
        disclosureText:
          "Disclosure rujukan: Daftar kontak di bawah adalah contoh direktori tahap prototipe tanpa komisi rujukan komersial. Kesimpulan kelayakan FeasiPlant tidak pernah dipengaruhi oleh rujukan.",
        contacts: [
          {
            name: "Konsultan Teknik Proses Petrokimia (Pra-FEED)",
            specialty: "Verifikasi simulasi DWSIM/Aspen, PFD, & evaluasi HAZOP awal",
            region: "Kalimantan Timur / Jakarta",
            contactHint: "process-review@feasiplant-demo.id (contoh)",
          },
          {
            name: "Mitra EPC & Integrasi Kawasan Industri",
            specialty: "Estimasi biaya Kelas 3–4 dan perizinan kawasan industri (KIE Bontang)",
            region: "Bontang / Surabaya",
            contactHint: "epc-partner@feasiplant-demo.id (contoh)",
          },
        ],
      },
    };
  }

  // Branch B: Tier 2 — General Multi-Product Stoichiometric-Thermodynamic + AI Explorer
  const general = await runGeneralProductSimulation(input);
  // P6: jarak dihitung ke pemasok bahan baku utama template aktif; tanpa data pemasok → tidak diskor.
  const locations = scorePlantLocations(
    general.spec.hasSupplierData
      ? {
          hubKey: general.spec.primaryFeed.supplierHubKey,
          supplierName: general.spec.primaryFeed.supplierName,
          material: shortFeedName(general.spec.primaryFeed.name),
          isDmeRpCase: false,
        }
      : null
  );
  const locationScored = locations.scored !== false;

  const normalizedSafety = {
    ...safety,
    productNormalized: general.spec.productNormalized,
  };

  const agentLogs: AgentStepLog[] = [
    {
      id: "case_library",
      title: "Pustaka kasus & pemilihan rute",
      subtitle: `${general.spec.routeTitle} (${
        general.spec.fromAiProvider
          ? `Parameter AI ${general.spec.fromAiProvider}`
          : "Template Stoikiometri"
      })`,
      status: "done",
      logCommand: `route_selector → "${general.spec.reactionEquation}"`,
    },
    {
      id: "literature",
      title: "Riset literatur",
      subtitle: `${lit.papers.length} referensi ditemukan (${lit.liveSourceLabel})`,
      status: "done",
      logCommand: `literature.search("${lit.query}")`,
    },
    {
      id: "simulation",
      title: "Simulasi stoikiometri & neraca energi",
      subtitle: `Umpan ${general.simulation.massBalance.freshFeedKgPerHr.toLocaleString(
        "id-ID"
      )} kg/jam · ${general.simulation.reactorTempC} °C · ${
        general.simulation.reactorPressureBar
      } bar`,
      status: "done",
      logCommand: `stoich_thermo_solver.solve(conv=${general.simulation.methanolConversionSinglePassPct}%)`,
    },
    {
      id: "tech_check",
      title: "Pemeriksaan teknik",
      subtitle: `Kekekalan massa terverifikasi (selisih ${general.simulation.massBalance.diffPct}%) · Mode Eksplorasi`,
      status: "done",
      logCommand: `verify_mass_closure() → diff=${general.simulation.massBalance.diffPct}%`,
    },
    {
      id: "economics",
      title: "Ekonomi",
      subtitle: "Rentang biaya Kelas 5 AACE + sensitivitas ±20% (Data Contoh)",
      status: "done",
      logCommand: `econ.class5_aace(cap=${capacityTpa} TPA)`,
    },
    {
      id: "location",
      title: "Lokasi",
      subtitle: locationScored
        ? `Skor kawasan industri mengacu jarak ke pemasok ${locations.supplierMaterial ?? "bahan baku utama"} (${general.spec.primaryFeed.supplierLocation})`
        : "Skor lokasi belum dihitung untuk produk ini (data pemasok template belum tersedia)",
      status: locationScored ? "done" : "skipped",
      logCommand: locationScored
        ? `location.score(supplier="${locations.supplierMaterial}", top="${locations.candidates[0]?.name}")`
        : "location.score() → SKIPPED (no supplier data)",
    },
    {
      id: "report",
      title: "Laporan",
      subtitle: "Ringkasan web + PDF Technical Spec berlabel tingkat keyakinan",
      status: "done",
      logCommand: `report.compile("${projectId}")`,
    },
  ];

  const conclusion = await generateAbiraConclusion({
    productName: general.spec.productNormalized,
    capacityTpa,
    safety: normalizedSafety,
    simulation: general.simulation,
    economics: general.economics,
    locations,
  });

  return {
    projectId,
    generatedAtIso: new Date().toISOString(),
    input,
    capacityTpa,
    safety: normalizedSafety,
    agentLogs,
    literature: {
      query: lit.query,
      papers: lit.papers,
      badge: {
        source: lit.liveSourceLabel,
        confidence: lit.usedLiveApi ? "sedang" : "rendah",
        isExampleData: false,
      },
    },
    suppliers: general.suppliers,
    simulation: general.simulation,
    economics: general.economics,
    locations,
    conclusion,
    epcReferral: {
      available: true,
      disclosureText:
        "Disclosure rujukan: Daftar kontak di bawah adalah contoh direktori tahap prototipe tanpa komisi rujukan komersial. Kesimpulan kelayakan FeasiPlant tidak pernah dipengaruhi oleh rujukan.",
      contacts: [
        {
          name: "Konsultan Teknik Proses Kimia (Pembuatan Flowsheet DWSIM/Aspen)",
          specialty: `Penyusunan simulasi rigorous & uji laboratorium untuk ${general.spec.productNormalized}`,
          region: "Indonesia (Jakarta / Bandung / Surabaya)",
          contactHint: "process-review@feasiplant-demo.id (contoh)",
        },
        {
          name: "Mitra EPC & Perizinan Industri Kimia",
          specialty: "Estimasi CAPEX Kelas 3–4, AMDAL, dan pemilihan kawasan industri",
          region: general.spec.primaryFeed.supplierLocation,
          contactHint: "epc-partner@feasiplant-demo.id (contoh)",
        },
      ],
    },
  };
}
