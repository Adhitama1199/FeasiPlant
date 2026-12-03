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

  const fmt = (n: number) => n.toLocaleString("id-ID");
  const productLabel = economics.productLabel ?? (isDmeCalibrated ? "DME" : productName);
  const priceRiskWarning = economics.priceRiskWarning ?? null;
  const batteryLimit = economics.batteryLimit ?? simulation.batteryLimit;
  const locationScored =
    !!locations && locations.scored !== false && locations.candidates.length > 0;
  const topLocation = locationScored ? locations?.candidates[0] : undefined;
  const baseRoi = economics.baseRoiPct ?? economics.roiRangePct[1];
  const profitable = economics.paybackPointYears < 99 && baseRoi > 0;
  const priceText =
    economics.productPriceRpPerKg !== undefined
      ? ` ${productLabel} Rp ${fmt(Math.round(economics.productPriceRpPerKg))}/kg`
      : "";
  // Harga berlabel "Data contoh" kecuali badge sumbernya menyatakan lain (mis. basis RP DME).
  const priceIsExample = economics.productPriceBadge?.isExampleData !== false;
  const priceCaveat = priceIsExample
    ? "Harga jual yang dipakai masih Data contoh"
    : "Harga jual mengikuti basis ekonomi RP 2030 yang sumber harga USD-nya belum diverifikasi";

  const unknowns: string[] = isDmeCalibrated
    ? [
        "Konstanta kinetika Berčič & Levec (1992) belum diverifikasi langsung ke eksperimen katalis komersial spesifik yang akan dibeli.",
        simulation.validityCheck.hasWarning
          ? `Kondisi reaktor (${simulation.reactorTempC} °C, ${simulation.reactorPressureBar} bar) berada di luar sebagian rentang model literatur pembanding, sehingga konversi ${simulation.methanolConversionSinglePassPct}% wajib dicek ulang oleh insinyur proses.`
          : "Sensitivitas deaktivasi katalis jangka panjang (fouling/coking) belum dimodelkan.",
        priceIsExample
          ? `Harga jual DME${priceText ? priceText.replace(` ${productLabel}`, "") : ""} masih Data contoh (sumber harga belum diverifikasi); harga jual DME domestik dan kontrak harga jangka panjang metanol dapat menggeser IRR secara signifikan.`
          : `Harga jual DME${priceText ? priceText.replace(` ${productLabel}`, "") : ""} mengikuti basis ekonomi RP 2030 (pendapatan RP ÷ kapasitas ≈ USD 1,30/kg); sumber angka USD tersebut belum terverifikasi, dan harga DME domestik serta kontrak metanol jangka panjang dapat menggeser IRR secara signifikan.`,
        "Harga peralatan memakai skala CEPCI proyeksi 2030 dari basis 27.000 TPA; penawaran vendor lokal dan biaya lahan aktual kawasan industri belum diverifikasi.",
        ...(batteryLimit ? [`Batas pabrik (battery limit): ${batteryLimit}`] : []),
      ]
    : [
        `Simulasi ${productName} saat ini menggunakan Mode Eksplorasi Stoikiometri-Termodinamika (belum dikalibrasi dengan flowsheet rigorous DWSIM/Aspen).`,
        simulation.modelGapNote ??
          "Kesetimbangan fasa non-ideal dan deaktivasi katalis belum dimodelkan secara detail.",
        "Harga bahan baku dan produk adalah Data contoh (kisaran indikatif template FeasiPlant, sumber belum diverifikasi); kontrak pasokan aktual sangat menentukan margin kotor.",
        ...(batteryLimit ? [`Batas pabrik (battery limit): ${batteryLimit}`] : []),
        "Biaya pengolahan limbah spesifik dan perizinan AMDAL/B3 wajib dikaji oleh konsultan insinyur proses.",
        ...(locations?.scored === false
          ? [
              "Skor lokasi belum dihitung untuk produk ini karena template belum punya data pemasok bahan baku utama.",
            ]
          : []),
      ];

  const economicsReason = profitable
    ? `Pada kapasitas ${fmt(capacityTpa)} ton/tahun dan harga dasar${priceText}, TCI Kelas 5 diperkirakan Rp ${economics.tciRangeClass5BillionRp[0]}–${economics.tciRangeClass5BillionRp[1]} miliar dengan periode pengembalian ±${economics.paybackPointYears} tahun (rentang ${economics.paybackRangeYears[0]}–${economics.paybackRangeYears[1]} tahun hanya mencerminkan ketidakpastian TCI, bukan harga).`
    : `Pada harga dasar${priceText}, biaya bahan baku & operasi (Rp ${economics.annualProductionCostBillionRp} M/thn) melampaui/mendekati pendapatan (Rp ${economics.annualRevenueBillionRp} M/thn), sehingga berisiko tidak balik modal tanpa optimasi rute/harga.`;

  const locationReason = topLocation
    ? `Kandidat lokasi teratas: ${topLocation.name} (skor ${topLocation.weightedScore}/100; jarak dihitung ke pemasok ${locations?.supplierMaterial ?? "bahan baku utama"}).`
    : locations?.scored === false
    ? "Skor lokasi belum dihitung untuk produk ini (template belum punya data pemasok bahan baku utama)."
    : "Kandidat lokasi memerlukan kajian logistik bahan baku.";

  const baseReasons: string[] = [
    ...(priceRiskWarning ? [priceRiskWarning] : []),
    `Neraca massa tertutup (selisih ${simulation.massBalance.diffPct}%) menghasilkan ${fmt(
      simulation.massBalance.dmeProductKgPerHr
    )} kg/jam produk (${simulation.overallDmePurityWtPct}% berat) dari ${fmt(
      simulation.massBalance.freshFeedKgPerHr
    )} kg/jam umpan segar.`,
    economicsReason,
    locationReason,
  ];

  const verdictBadge = !profitable
    ? "BERISIKO EKONOMI · PERLU KAJIAN ULANG INSINYUR"
    : isDmeCalibrated
    ? priceRiskWarning
      ? "TAMPAK LAYAK DI HARGA DASAR · SENSITIF HARGA · PERLU DICEK INSINYUR"
      : "TAMPAK LAYAK · PERLU DICEK INSINYUR"
    : priceRiskWarning
    ? "EKSPLORASI AWAL · SENSITIF HARGA · WAJIB KALIBRASI DWSIM & INSINYUR"
    : "EKSPLORASI AWAL · WAJIB KALIBRASI DWSIM & INSINYUR";

  const verdictTone: AbiraConclusion["verdictTone"] =
    profitable && isDmeCalibrated && !priceRiskWarning
      ? "feasible_needs_engineer"
      : "caution";

  const riskSentence = priceRiskWarning ? ` Perhatian: ${priceRiskWarning}` : "";

  const fallbackNarrative = !profitable
    ? `Secara teknis stoikiometri ${productName} dapat dijalankan, namun pada harga dasar Kelas 5 margin keuntungannya sangat tipis/negatif (biaya produksi Rp ${economics.annualProductionCostBillionRp} M/thn vs pendapatan Rp ${economics.annualRevenueBillionRp} M/thn). Perlu dicek insinyur untuk mencari rute atau sumber bahan baku yang lebih ekonomis.`
    : isDmeCalibrated
    ? `Ide pabrik ${productName} kapasitas ${fmt(
        capacityTpa
      )} ton/tahun tampak layak secara awal pada harga dasar${priceText} (skala Kelas 5, payback ±${economics.paybackPointYears} tahun).${riskSentence} ${priceCaveat}, jadi hasil ini perlu dicek insinyur dan divalidasi pada tahap pra-FEED.`
    : `Screening eksplorasi awal untuk ${productName} (${fmt(
        capacityTpa
      )} ton/tahun) menunjukkan TCI Kelas 5 Rp ${economics.tciRangeClass5BillionRp[0]}–${economics.tciRangeClass5BillionRp[1]} miliar dengan payback ±${economics.paybackPointYears} tahun pada harga dasar Data contoh.${riskSentence} Hasil ini belum terkalibrasi flowsheet DWSIM dan wajib diperiksa insinyur proses.`;

  const sensitivityLines = economics.sensitivity
    .map(
      (s) =>
        `  • ${s.label}: payback ${s.paybackYears >= 99 ? "tidak balik modal" : `${s.paybackYears} th`}, ROI ${s.roiPct}%${s.isLoss ? " → RUGI" : ""}`
    )
    .join("\n");

  const groundedPrompt = `Kamu adalah Abira, asisten screening awal pabrik kimia FeasiPlant yang jujur, ramah, dan tidak pernah melebih-lebihkan kelayakan.
Berdasarkan DATA TERHITUNG berikut (JANGAN mengubah atau mengarang angka apa pun di luar data ini):
- Produk: ${productName}, kapasitas ${capacityTpa} ton/tahun
- Mode simulasi: ${isDmeCalibrated ? "Solver proses yang dikalibrasi terhadap pra-rancangan (RP DME) & DWSIM" : `Eksplorasi Stoikiometri (${simulation.routeTitle ?? "umum"}, belum terkalibrasi DWSIM)`}
- Neraca massa: selisih ${simulation.massBalance.diffPct}%, produk keluar ${simulation.massBalance.dmeProductKgPerHr} kg/jam (${simulation.overallDmePurityWtPct}%), umpan segar ${simulation.massBalance.freshFeedKgPerHr} kg/jam
- TCI Kelas 5: Rp ${economics.tciRangeClass5BillionRp[0]} s.d. ${economics.tciRangeClass5BillionRp[1]} miliar
- Harga dasar produk:${priceText || " (tidak tersedia)"} — ${economics.productPriceBadge?.source ?? "Data contoh, sumber harga belum diverifikasi"}
- Biaya produksi: Rp ${economics.annualProductionCostBillionRp} M/thn; Pendapatan: Rp ${economics.annualRevenueBillionRp} M/thn
- Payback pada harga dasar: ${profitable ? `${economics.paybackPointYears} tahun (rentang ${economics.paybackRangeYears[0]}–${economics.paybackRangeYears[1]} tahun hanya ketidakpastian TCI)` : "Tidak balik modal (rugi operasi)"}; ROI dasar: ${baseRoi}%
- Sensitivitas ±20%:
${sensitivityLines}
- Peringatan risiko harga: ${priceRiskWarning ?? "tidak ada skenario rugi"}
- Lokasi: ${topLocation ? `${topLocation.name} (skor ${topLocation.weightedScore}/100)` : "skor lokasi belum dihitung"}

Aturan: JANGAN memakai kata "pasar". Jika ada skenario sensitivitas yang RUGI, kamu WAJIB menyebutkan skenario rugi itu secara eksplisit.

Tuliskan HANYA JSON valid:
{"narrative": "2-3 kalimat kesimpulan jujur Abira dalam bahasa Indonesia yang mudah dipahami, menegaskan batas keyakinan data dan perlunya pemeriksaan insinyur"}`;

  const aiNarrative = await callStructuredJsonLlm<{ narrative?: string }>(
    groundedPrompt,
    6500
  );

  // Penjaga: narasi AI tidak boleh memuat "pasar" dan wajib menyebut risiko rugi bila ada.
  const aiText = aiNarrative?.data?.narrative?.trim();
  if (aiNarrative && aiText && !/pasar/i.test(aiText)) {
    const guardedNarrative =
      priceRiskWarning && !/rugi/i.test(aiText) ? `${aiText}${riskSentence}` : aiText;
    return {
      verdictBadge,
      verdictTone,
      narrative: guardedNarrative,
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
