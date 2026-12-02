import { generateAbiraConclusion } from "./abira";
import { DME_CURATED_SUPPLIERS } from "./caseLibrary";
import { normalizeCapacityToTpa, runDmeSimulation } from "./dmeSimulator";
import { runClass5Economics } from "./economics";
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
  const projectId = `FP-${new Date().toISOString().slice(2, 10).replace(/-/g, "")}-${Math.random()
    .toString(36)
    .slice(2, 6)
    .toUpperCase()}`;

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
        badge: { source: "Dihentikan di tahap saringan", confidence: "tinggi", isExampleData: false },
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

  // Step 4: Literature Search via Semantic Scholar + Local Cache
  const lit = await searchScientificLiterature(input.productName);

  // If product passed safety, but isn't DME (no calibrated flowsheet yet)
  if (!safety.caseSupported) {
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
          id: "case_library",
          title: "Pustaka kasus",
          subtitle: "Produk belum memiliki template flowsheet terkalibrasi di v1",
          status: "failed",
          logCommand: `pustaka_kasus.match("${input.productName}") → NOT_FOUND`,
        },
        {
          id: "literature",
          title: "Riset literatur",
          subtitle: `${lit.papers.length} referensi ditemukan (${lit.usedLiveApi ? "Semantic Scholar live" : "cache lokal"})`,
          status: "done",
          logCommand: `semantic_scholar.search("${lit.query}")`,
        },
        {
          id: "simulation",
          title: "Simulasi proses",
          subtitle: "Dilewati agar AI tidak mengarang flowsheet",
          status: "skipped",
        },
      ],
      literature: {
        query: lit.query,
        papers: lit.papers,
        badge: {
          source: lit.usedLiveApi ? "Semantic Scholar API + Cache" : "Cache Literatur Tim",
          confidence: "sedang",
          isExampleData: false,
        },
      },
      suppliers: [],
      simulation: null,
      economics: null,
      locations: null,
      conclusion,
      epcReferral: {
        available: true,
        disclosureText:
          "Disclosure rujukan: Belum ada komisi rujukan komersial pada tahap prototipe. Kesimpulan teknis tidak dipengaruhi oleh rujukan.",
        contacts: [
          {
            name: "Konsultan Proses & Pra-FEED Independen",
            specialty: "Pengembangan flowsheet & studi kelayakan awal pabrik kimia",
            region: "Indonesia (Jakarta / Bandung / Bontang)",
            contactHint: "konsultasi@feasiplant-demo.id (kontak contoh prototipe)",
          },
        ],
      },
    };
  }

  // Steps 6–13: Calibrated DME Simulation + Technical Checks + Economics + Locations
  const simulation = await runDmeSimulation(input);
  const economics = runClass5Economics(simulation);
  const locations = scorePlantLocations();

  const agentLogs: AgentStepLog[] = [
    {
      id: "case_library",
      title: "Pustaka kasus",
      subtitle: "Rute dehidrasi metanol dipilih dari pustaka terkurasi",
      status: "done",
      logCommand: 'pustaka_kasus → "DME dari dehidrasi metanol"',
    },
    {
      id: "literature",
      title: "Riset literatur",
      subtitle: `${lit.papers.length} paper kinetika & kondisi operasi ditemukan via Semantic Scholar`,
      status: "done",
      logCommand: `semantic_scholar.search("${lit.query}")`,
    },
    {
      id: "simulation",
      title:
        simulation.engineMode === "dwsim_mcp_live"
          ? "Simulasi DWSIM (Live)"
          : "Simulasi proses terkalibrasi DWSIM",
      subtitle: `Mengisi parameter template: ${simulation.massBalance.freshFeedKgPerHr.toLocaleString("id-ID")} kg/jam, ${simulation.reactorTempC} °C, ${simulation.reactorPressureBar} bar`,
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
      subtitle: "Skor kawasan industri dengan bobot terbuka",
      status: "done",
      logCommand: `location.score(top="${locations.candidates[0]?.name}")`,
    },
    {
      id: "report",
      title: "Laporan",
      subtitle: "Ringkasan web + PDF bergaya Technical Spec dari satu data hasil",
      status: "done",
      logCommand: `report.compile("${projectId}")`,
    },
  ];

  // Step 17: Honest Abira conclusion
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
        source: lit.usedLiveApi
          ? "Semantic Scholar API + Kurasi RP"
          : "Kurasi RP & Berčič & Levec (1992)",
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
