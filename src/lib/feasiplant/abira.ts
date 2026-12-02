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
  const { productName, capacityTpa, safety, simulation, economics, locations } = params;

  // 1. Rejected at Safety/Legality Screener (Step 2 -> 02b)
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

  // 2. Passed safety, but no calibrated flowsheet in case library
  if (!safety.caseSupported || !simulation || !economics) {
    return {
      verdictBadge: "BELUM ADA TEMPLATE TERKALIBRASI",
      verdictTone: "caution",
      narrative: safety.abiraMessage,
      reasons: [
        "Produk lolos saringan keselamatan/legalitas awal, namun pustaka kasus FeasiPlant v1 baru memiliki template simulasi terkalibrasi untuk Dimetil Eter (DME).",
        "Sesuai prinsip jujur FeasiPlant, AI tidak boleh mengarang flowsheet maupun angka neraca massa/biaya dari nol.",
      ],
      unknowns: [
        "Template flowsheet DWSIM dan data kinetika terkurasi untuk produk ini belum ditambahkan ke pustaka kasus.",
        "Estimasi CAPEX/OPEX belum dapat dihitung tanpa neraca massa & spesifikasi alat yang terverifikasi.",
      ],
      llmProviderUsed: "deterministic_fallback",
    };
  }

  // 3. Calibrated DME case
  const topLocation = locations?.candidates[0];
  const unknowns: string[] = [
    "Konstanta kinetika Berčič & Levec (1992) belum diverifikasi langsung ke eksperimen katalis komersial spesifik yang akan dibeli.",
    simulation.validityCheck.hasWarning
      ? `Kondisi reaktor (${simulation.reactorTempC} °C, ${simulation.reactorPressureBar} bar) berada di luar sebagian rentang model literatur pembanding, sehingga konversi ${simulation.methanolConversionSinglePassPct}% wajib dicek ulang oleh insinyur proses.`
      : "Sensitivitas deaktivasi katalis jangka panjang (fouling/coking) belum dimodelkan.",
    "Harga peralatan memakai skala CEPCI proyeksi 2030 dari basis 27.000 TPA; penawaran vendor lokal dan biaya lahan aktual kawasan industri belum diverifikasi.",
    "Ketergantungan pasokan dan kontrak harga jangka panjang metanol (serta kebijakan subsidi/harga pasar DME domestik) dapat menggeser IRR secara signifikan.",
  ];

  const baseReasons: string[] = [
    `Neraca massa tertutup (selisih ${simulation.massBalance.diffPct}%) dengan produksi DME ${simulation.massBalance.dmeProductKgPerHr.toLocaleString(
      "id-ID"
    )} kg/jam pada kemurnian ${simulation.overallDmePurityWtPct}% berat.`,
    `Pada kapasitas ${capacityTpa.toLocaleString(
      "id-ID"
    )} ton/tahun, TCI Kelas 5 diperkirakan di rentang Rp ${economics.tciRangeClass5BillionRp[0]}–${economics.tciRangeClass5BillionRp[1]} miliar dengan periode pengembalian ${economics.paybackRangeYears[0]}–${economics.paybackRangeYears[1]} tahun.`,
    topLocation
      ? `Kandidat lokasi teratas adalah ${topLocation.name} (skor ${topLocation.weightedScore}/100) karena berjarak ${topLocation.distanceToSupplierKm} km dari pemasok metanol PT Kaltim Methanol Industri.`
      : "Kandidat lokasi memerlukan kajian rantai pasok metanol.",
  ];

  const fallbackNarrative = simulation.validityCheck.hasWarning
    ? `Ide pabrik ${productName} kapasitas ${capacityTpa.toLocaleString(
        "id-ID"
      )} ton/tahun tampak layak secara awal pada sisi pasar & ekonomi (skala Kelas 5), namun perlu dicek insinyur karena tekanan/suhu operasi melewati rentang validitas salah satu korelasi kinetika dan sensitif terhadap fluktuasi harga DME ±20%.`
    : `Ide pabrik ${productName} kapasitas ${capacityTpa.toLocaleString(
        "id-ID"
      )} ton/tahun tampak layak untuk dilanjutkan ke kajian pra-FEED oleh insinyur proses, dengan catatan angka ekonomi masih berada pada ketelitian Kelas 5 AACE.`;

  // Try free-tier Gemini or Groq for natural-language summary strictly grounded in JSON facts
  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  const groqKey = process.env.GROQ_API_KEY?.trim();

  if (geminiKey || groqKey) {
    const groundedPrompt = `Kamu adalah Abira, asisten screening awal pabrik kimia FeasiPlant yang jujur, ramah, dan tidak pernah melebih-lebihkan kelayakan.
Berdasarkan DATA TERHITUNG berikut (JANGAN mengubah atau mengarang angka apa pun di luar data ini):
- Produk: ${productName}, kapasitas ${capacityTpa} ton/tahun
- Neraca massa: selisih ${simulation.massBalance.diffPct}%, DME keluar ${simulation.massBalance.dmeProductKgPerHr} kg/jam, kemurnian ${simulation.overallDmePurityWtPct}%
- Peringatan validitas model: ${simulation.validityCheck.hasWarning ? simulation.validityCheck.warningDetail : "Tidak ada"}
- TCI Kelas 5: Rp ${economics.tciRangeClass5BillionRp[0]} s.d. ${economics.tciRangeClass5BillionRp[1]} miliar (titik tengah Rp ${economics.tciPointBillionRp} miliar)
- Payback: ${economics.paybackRangeYears[0]} s.d. ${economics.paybackRangeYears[1]} tahun; ROI: ${economics.roiRangePct[0]}%–${economics.roiRangePct[1]}%; IRR: ${economics.irrRangePct[0]}%–${economics.irrRangePct[1]}%
- Lokasi teratas: ${topLocation?.name ?? "KIE Bontang"} (skor ${topLocation?.weightedScore ?? "-"}/100)

Tuliskan HANYA JSON valid:
{"narrative": "2-3 kalimat kesimpulan jujur Abira dalam bahasa Indonesia yang mudah dipahami non-insinyur, menyebut bahwa kesimpulan terbaik hanyalah tampak layak dan perlu dicek insinyur"}`;

    try {
      if (geminiKey) {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${geminiKey}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              contents: [{ parts: [{ text: groundedPrompt }] }],
              generationConfig: { responseMimeType: "application/json", temperature: 0.2 },
            }),
            signal: AbortSignal.timeout(5000),
          }
        );
        if (res.ok) {
          const data = await res.json();
          const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text;
          if (raw) {
            const parsed = JSON.parse(raw);
            if (parsed?.narrative) {
              return {
                verdictBadge: "TAMPAK LAYAK · PERLU DICEK INSINYUR",
                verdictTone: "feasible_needs_engineer",
                narrative: parsed.narrative,
                reasons: baseReasons,
                unknowns,
                llmProviderUsed: "gemini",
              };
            }
          }
        }
      }
      if (groqKey) {
        const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${groqKey}`,
          },
          body: JSON.stringify({
            model: "llama-3.3-70b-versatile",
            messages: [{ role: "user", content: groundedPrompt }],
            temperature: 0.2,
            response_format: { type: "json_object" },
          }),
          signal: AbortSignal.timeout(5000),
        });
        if (res.ok) {
          const data = await res.json();
          const raw = data?.choices?.[0]?.message?.content;
          if (raw) {
            const parsed = JSON.parse(raw);
            if (parsed?.narrative) {
              return {
                verdictBadge: "TAMPAK LAYAK · PERLU DICEK INSINYUR",
                verdictTone: "feasible_needs_engineer",
                narrative: parsed.narrative,
                reasons: baseReasons,
                unknowns,
                llmProviderUsed: "groq",
              };
            }
          }
        }
      }
    } catch {
      // Fall through cleanly to deterministic narrative
    }
  }

  return {
    verdictBadge: "TAMPAK LAYAK · PERLU DICEK INSINYUR",
    verdictTone: "feasible_needs_engineer",
    narrative: fallbackNarrative,
    reasons: baseReasons,
    unknowns,
    llmProviderUsed: "deterministic_fallback",
  };
}
