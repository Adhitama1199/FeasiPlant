import { callStructuredJsonLlm } from "./llmClient";
import {
  AbiraConclusion,
  DmeSimulationResult,
  EconomicsResult,
  LocationRecommendationResult,
  SafetyScreeningResult,
} from "./types";

export async function generateAbiraConclusion(params: {
  productName: string;
  capacityTpa: number;
  safety: SafetyScreeningResult;
  simulation: DmeSimulationResult | null;
  economics: EconomicsResult | null;
  locations: LocationRecommendationResult | null;
}): Promise<AbiraConclusion> {
  const { productName, capacityTpa, safety, simulation, economics, locations } =
    params;

  if (!safety.passed) {
    return {
      verdictBadge: "DITOLAK DI SARINGAN AWAL",
      verdictTone: "rejected",
      narrative: safety.abiraMessage,
      reasons: safety.rejectionReasons,
      unknowns: [
        "Simulasi proses dan estimasi biaya sengaja tidak dijalankan karena tidak lolos saringan keselamatan/legalitas/kimia.",
      ],
      llmProviderUsed: "deterministic_fallback",
    };
  }

  if (!simulation || !economics) {
    return {
      verdictBadge: "BELUM ADA TEMPLATE TERKALIBRASI",
      verdictTone: "caution",
      narrative: safety.abiraMessage,
      reasons: [
        "Produk membutuhkan validasi rute proses manual oleh insinyur proses.",
      ],
      unknowns: [
        "Template simulasi dan neraca massa belum tersedia untuk skenario ini.",
      ],
      llmProviderUsed: "deterministic_fallback",
    };
  }

  const isDmeCalibrated =
    simulation.engineMode === "python_calibrated_rp" ||
    simulation.engineMode === "dwsim_mcp_live";

  const topLocation = locations?.candidates[0];
  const profitable = economics.paybackPointYears < 99 && economics.roiRangePct[1] > 0;

  const unknowns: string[] = isDmeCalibrated
    ? [
        "Konstanta kinetika Berčič & Levec (1992) belum diverifikasi langsung ke eksperimen katalis komersial spesifik yang akan dibeli.",
        simulation.validityCheck.hasWarning
          ? `Kondisi reaktor (${simulation.reactorTempC} °C, ${simulation.reactorPressureBar} bar) berada di luar sebagian rentang model literatur pembanding, sehingga konversi ${simulation.methanolConversionSinglePassPct}% wajib dicek ulang oleh insinyur proses.`
          : "Sensitivitas deaktivasi katalis jangka panjang (fouling/coking) belum dimodelkan.",
        "Harga peralatan memakai skala CEPCI proyeksi 2030 dari basis 27.000 TPA; penawaran vendor lokal dan biaya lahan aktual kawasan industri belum diverifikasi.",
        "Ketergantungan pasokan dan kontrak harga jangka panjang metanol (serta kebijakan subsidi/harga pasar DME domestik) dapat menggeser IRR secara signifikan.",
      ]
    : [
        `Simulasi ${productName} saat ini menggunakan Mode Eksplorasi Stoikiometri-Termodinamika (belum dikalibrasi dengan flowsheet rigorous DWSIM/Aspen).`,
        "Kesetimbangan fasa non-ideal (azeotrop, koefisien aktivitas VLE) dan deaktivasi katalis belum dimodelkan secara detail.",
        "Harga bahan baku dan produk menggunakan kisaran indikatif pasar Indonesia (Data Contoh); kontrak pasokan aktual sangat menentukan margin kotor.",
        "Biaya pengolahan limbah spesifik dan perizinan AMDAL/B3 wajib dikaji oleh konsultan insinyur proses.",
      ];

  const baseReasons: string[] = [
    `Neraca massa tertutup (selisih ${simulation.massBalance.diffPct}%) menghasilkan ${simulation.massBalance.dmeProductKgPerHr.toLocaleString(
      "id-ID"
    )} kg/jam produk (${simulation.overallDmePurityWtPct}% berat) dari ${simulation.massBalance.freshFeedKgPerHr.toLocaleString(
      "id-ID"
    )} kg/jam umpan segar.`,
    profitable
      ? `Pada kapasitas ${capacityTpa.toLocaleString(
          "id-ID"
        )} ton/tahun, TCI Kelas 5 diperkirakan Rp ${economics.tciRangeClass5BillionRp[0]}–${economics.tciRangeClass5BillionRp[1]} miliar dengan periode pengembalian ${economics.paybackRangeYears[0]}–${economics.paybackRangeYears[1]} tahun.`
      : `Pada asumsi harga saat ini, biaya bahan baku & operasi (Rp ${economics.annualProductionCostBillionRp} M/thn) melampaui/mendekati pendapatan (Rp ${economics.annualRevenueBillionRp} M/thn), sehingga berisiko tidak balik modal tanpa optimasi rute/harga.`,
    topLocation
      ? `Kandidat lokasi teratas: ${topLocation.name} (skor ${topLocation.weightedScore}/100).`
      : "Kandidat lokasi memerlukan kajian logistik bahan baku.",
  ];

  const verdictBadge = !profitable
    ? "BERISIKO EKONOMI · PERLU KAJIAN ULANG INSINYUR"
    : isDmeCalibrated
    ? "TAMPAK LAYAK · PERLU DICEK INSINYUR"
    : "EKSPLORASI AWAL · WAJIB KALIBRASI DWSIM & INSINYUR";

  const verdictTone: AbiraConclusion["verdictTone"] = !profitable
    ? "caution"
    : isDmeCalibrated
    ? "feasible_needs_engineer"
    : "caution";

  const fallbackNarrative = !profitable
    ? `Secara teknis stoikiometri ${productName} dapat dijalankan, namun pada estimasi harga awal Kelas 5 margin keuntungannya sangat tipis/negatif (biaya produksi Rp ${economics.annualProductionCostBillionRp} M/thn vs pendapatan Rp ${economics.annualRevenueBillionRp} M/thn). Perlu dicek insinyur untuk mencari rute atau sumber bahan baku yang lebih ekonomis.`
    : isDmeCalibrated
    ? `Ide pabrik ${productName} kapasitas ${capacityTpa.toLocaleString(
        "id-ID"
      )} ton/tahun tampak layak secara awal pada sisi pasar & ekonomi (skala Kelas 5), namun perlu dicek insinyur karena kondisi operasi dan sensitivitas harga ±20% wajib divalidasi pada tahap pra-FEED.`
    : `Screening eksplorasi awal untuk ${productName} (${capacityTpa.toLocaleString(
        "id-ID"
      )} ton/tahun) menunjukkan potensi awal dengan TCI Kelas 5 Rp ${economics.tciRangeClass5BillionRp[0]}–${economics.tciRangeClass5BillionRp[1]} miliar, namun hasil ini belum terkalibrasi flowsheet DWSIM dan wajib diperiksa insinyur proses.`;

  const groundedPrompt = `Kamu adalah Abira, asisten screening awal pabrik kimia FeasiPlant yang jujur, ramah, dan tidak pernah melebih-lebihkan kelayakan.
Berdasarkan DATA TERHITUNG berikut (JANGAN mengubah atau mengarang angka apa pun di luar data ini):
- Produk: ${productName}, kapasitas ${capacityTpa} ton/tahun
- Mode simulasi: ${isDmeCalibrated ? "Terkalibrasi DWSIM / RP DME" : `Eksplorasi Stoikiometri (${simulation.routeTitle ?? "umum"}, belum terkalibrasi DWSIM)`}
- Neraca massa: selisih ${simulation.massBalance.diffPct}%, produk keluar ${simulation.massBalance.dmeProductKgPerHr} kg/jam (${simulation.overallDmePurityWtPct}%), umpan segar ${simulation.massBalance.freshFeedKgPerHr} kg/jam
- TCI Kelas 5: Rp ${economics.tciRangeClass5BillionRp[0]} s.d. ${economics.tciRangeClass5BillionRp[1]} miliar
- Biaya produksi: Rp ${economics.annualProductionCostBillionRp} M/thn; Pendapatan: Rp ${economics.annualRevenueBillionRp} M/thn
- Payback: ${profitable ? `${economics.paybackRangeYears[0]}–${economics.paybackRangeYears[1]} tahun` : "Tidak balik modal (rugi operasi)"}; ROI: ${economics.roiRangePct[0]}%–${economics.roiRangePct[1]}%
- Lokasi teratas: ${topLocation?.name ?? "Kawasan Industri"} (skor ${topLocation?.weightedScore ?? "-"}/100)

Tuliskan HANYA JSON valid:
{"narrative": "2-3 kalimat kesimpulan jujur Abira dalam bahasa Indonesia yang mudah dipahami, menegaskan batas keyakinan data dan perlunya pemeriksaan insinyur"}`;

  const aiNarrative = await callStructuredJsonLlm<{ narrative?: string }>(
    groundedPrompt,
    6500
  );

  if (aiNarrative?.data?.narrative) {
    return {
      verdictBadge,
      verdictTone,
      narrative: aiNarrative.data.narrative,
      reasons: baseReasons,
      unknowns,
      llmProviderUsed:
        aiNarrative.provider === "none"
          ? "deterministic_fallback"
          : aiNarrative.provider,
    };
  }

  return {
    verdictBadge,
    verdictTone,
    narrative: fallbackNarrative,
    reasons: baseReasons,
    unknowns,
    llmProviderUsed: "deterministic_fallback",
  };
}
