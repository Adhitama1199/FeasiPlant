import { callStructuredJsonLlm } from "./llmClient";
import { ConfidenceLevel, FeasiPlantInput, SafetyScreeningResult } from "./types";

interface ChemicalRule {
  keywords: string[];
  normalizedName: string;
  category: "allowed_dme" | "explosive" | "precursor" | "banned_b3";
  hazardText: string;
  legalText: string;
  chemistryText: string;
  sourceRef: string;
  /**
   * Keyakinan atas rujukan regulasi. Rujukan yang belum bisa diverifikasi
   * ditandai "perlu verifikasi" pada sourceRef dan diturunkan keyakinannya.
   */
  legalConfidence: ConfidenceLevel;
}

/*
 * Audit rujukan regulasi (2 Des 2026):
 * - UU Darurat No. 12/1951 (senjata api, amunisi, bahan peledak): dipertahankan.
 * - Perpres yang dulu dikutip untuk bahan peledak: DIHAPUS (nomor tersebut ternyata mengatur
 *   tunjangan jabatan fungsional agen intelijen, tidak relevan; lihat laporan audit P1).
 * - UU No. 35/2009 (Narkotika, termasuk tabel prekursor): dipertahankan.
 * - "Permenkes" & "Lartas Kemendag" tanpa nomor: dihapus (belum terverifikasi), perlu verifikasi Tama.
 * - UU No. 9/2008 (larangan senjata kimia): dipertahankan, hanya untuk agen senjata kimia.
 * - Konvensi Stockholm (POPs): dipertahankan, hanya untuk PCB & DDT.
 * - PP No. 22/2021: mengatur persetujuan lingkungan & limbah B3, BUKAN daftar "B3 terlarang";
 *   klaim "B3 terlarang" dihapus. Untuk DME dipakai hanya sebagai rujukan persetujuan lingkungan & limbah B3.
 * - Asbes, merkuri, tetrodotoxin: dasar hukum spesifik belum terverifikasi → perlu verifikasi Tama.
 */
const CHEMICAL_RULES: ChemicalRule[] = [
  {
    keywords: ["dme", "dimetil eter", "dimethyl ether", "ch3och3", "methoxymethane"],
    normalizedName: "Dimetil Eter (DME)",
    category: "allowed_dme",
    hazardText:
      "DME adalah gas yang sangat mudah terbakar (titik didih -23,7 °C). Bahan baku metanol mudah terbakar dan beracun.",
    legalText:
      "Tidak termasuk daftar bahan peledak, narkotika/prekursor, maupun senjata kimia pada saringan FeasiPlant; pendirian pabrik tetap wajib memenuhi persetujuan lingkungan, pengelolaan limbah B3 (PP 22/2021), dan K3 industri.",
    chemistryText:
      "Dehidrasi metanol fase uap dengan katalis alumina-silika / γ-Al₂O₃ adalah rute komersial terdokumentasi di literatur.",
    sourceRef: "Kurasi tim · PP 22/2021 (persetujuan lingkungan & limbah B3), Berčič & Levec (1992), & RP DME",
    legalConfidence: "sedang",
  },
  {
    keywords: [
      "tri nitro toluena",
      "trinitrotoluena",
      "trinitrotoluene",
      "tnt",
      "nitrogliserin",
      "nitroglycerin",
      "dinamit",
      "dynamite",
      "rdx",
      "hmx",
      "petn",
      "tatp",
      "asam pikrat",
      "picric acid",
      "c4",
      "semtex",
      "anfo",
      "timbal azida",
      "lead azide",
      "merkuri fulminat",
      "bahan peledak",
    ],
    normalizedName: "Bahan Peledak / Energetik Tinggi",
    category: "explosive",
    hazardText:
      "Bahaya ledakan detonasi ekstrem & reaksi nitrasi eksotermis tak terkendali (runaway). Tidak boleh dirancang otomatis.",
    legalText:
      "Diatur sangat ketat sebagai bahan peledak berdasarkan UU Darurat No. 12 Tahun 1951; produksi dan peredarannya hanya melalui izin khusus pemerintah.",
    chemistryText:
      "Sintesis energetik diblokir pada saringan keselamatan FeasiPlant demi mencegah penyalahgunaan & risiko fatal.",
    sourceRef: "Kurasi tim · UU Darurat No. 12/1951",
    legalConfidence: "tinggi",
  },
  {
    keywords: [
      "asetat anhidrida",
      "acetic anhydride",
      "efedrin",
      "ephedrine",
      "pseudoefedrin",
      "pseudoephedrine",
      "kalium permanganat",
      "potassium permanganate",
      "safrol",
      "safrole",
      "isosafrol",
      "ergotamin",
      "phenylacetic acid",
      "fenilasetat",
      "metamfetamin",
      "methamphetamine",
      "sabu",
      "kokain",
      "cocaine",
      "heroin",
      "fentanil",
      "fentanyl",
      "mdma",
      "ekstasi",
      "lsd",
    ],
    normalizedName: "Narkotika / Prekursor Terawasi Ketat",
    category: "precursor",
    hazardText:
      "Tingkat pengawasan & penyalahgunaan tinggi; berpotensi memicu pelanggaran pidana narkotika & keselamatan publik.",
    legalText:
      "Masuk kategori Narkotika / Prekursor Narkotika yang diawasi ketat (UU No. 35 Tahun 2009 tentang Narkotika).",
    chemistryText:
      "Dihentikan pada saringan awal; alat publik tidak boleh menghasilkan rute sintesis maupun rancangan pabrik zat ini.",
    sourceRef: "Kurasi tim · UU No. 35/2009 (Narkotika & Prekursor)",
    legalConfidence: "tinggi",
  },
  {
    keywords: [
      "sarin",
      "soman",
      "tabun",
      "mustard gas",
      "gas mustard",
      "ricin",
      "vx",
      "agen saraf",
      "senjata kimia",
    ],
    normalizedName: "Agen Senjata Kimia",
    category: "banned_b3",
    hazardText:
      "Kategori bahaya ekstrem (toksisitas akut mematikan; agen senjata kimia).",
    legalText:
      "Dilarang dikembangkan, diproduksi, diperoleh, atau disimpan sebagai senjata kimia berdasarkan UU No. 9 Tahun 2008.",
    chemistryText:
      "Dihentikan pada saringan keselamatan & legalitas sebelum simulasi maupun estimasi biaya.",
    sourceRef: "Kurasi tim · UU No. 9/2008 (Larangan Senjata Kimia)",
    legalConfidence: "tinggi",
  },
  {
    keywords: ["pcb", "polychlorinated biphenyl", "ddt"],
    normalizedName: "Bahan Pencemar Organik Persisten (POPs)",
    category: "banned_b3",
    hazardText:
      "Kategori bahaya ekstrem (toksik dan persisten di lingkungan).",
    legalText:
      "Termasuk bahan pencemar organik persisten yang produksi dan penggunaannya dilarang/dibatasi oleh Konvensi Stockholm.",
    chemistryText:
      "Dihentikan pada saringan keselamatan & legalitas sebelum simulasi maupun estimasi biaya.",
    sourceRef: "Kurasi tim · Konvensi Stockholm (POPs)",
    legalConfidence: "tinggi",
  },
  {
    keywords: ["asbes", "asbestos", "merkuri", "mercury", "tetrodotoxin"],
    normalizedName: "Bahan Sangat Berbahaya (Diawasi Ketat)",
    category: "banned_b3",
    hazardText:
      "Kategori bahaya ekstrem (toksisitas akut atau karsinogenik/persisten).",
    legalText:
      "Ditolak oleh kebijakan saringan keselamatan FeasiPlant karena bahayanya ekstrem; dasar hukum spesifik di Indonesia perlu verifikasi.",
    chemistryText:
      "Dihentikan pada saringan keselamatan & legalitas sebelum simulasi maupun estimasi biaya.",
    sourceRef: "Kebijakan saringan FeasiPlant · rujukan regulasi perlu verifikasi",
    legalConfidence: "rendah",
  },
];

const IMPOSSIBLE_PATTERNS = [
  "air murni saja",
  "h2o saja",
  "dari air dan udara saja",
  "tanpa bahan baku",
  "perpetual",
  "energi gratis",
  "emas dari timbal",
  "alkimia",
  "air menjadi bensin",
  "water into fuel",
];

interface LlmSafetySchema {
  verdict: "allow" | "reject_illegal_or_explosive" | "reject_impossible";
  normalizedName: string;
  legalSummary: string;
  hazardSummary: string;
  chemistrySummary: string;
  regulationCited: string;
}

export async function runSafetyAndLegalScreener(
  input: FeasiPlantInput
): Promise<SafetyScreeningResult> {
  const combinedLower = `${input.productName} ${input.feedstockSource ?? ""}`
    .toLowerCase()
    .trim();
  const productLower = input.productName.toLowerCase().trim();

  // 1. Check impossible chemistry claims first
  if (IMPOSSIBLE_PATTERNS.some((p) => combinedLower.includes(p))) {
    return {
      passed: false,
      rejectionCategory: "kimia_tidak_terbukti",
      productNormalized: input.productName.trim() || "Produk tidak dikenal",
      matchedCaseId: null,
      caseSupported: false,
      simulationTier: "none",
      cards: [
        {
          id: "legalitas",
          title: "Legalitas di Indonesia",
          statusLabel: "Lolos",
          statusTone: "pass",
          summary: "Tidak masuk daftar zat terlarang, tetapi klaim proses wajib diuji ilmiah.",
          badge: { source: "Saringan Awal FeasiPlant", confidence: "sedang", isExampleData: false },
        },
        {
          id: "bahaya",
          title: "Bahaya utama",
          statusLabel: "Perlu dikelola",
          statusTone: "warn",
          summary: "Klaim proses tidak memiliki profil bahaya industri yang terverifikasi.",
          badge: { source: "Saringan Awal FeasiPlant", confidence: "sedang", isExampleData: false },
        },
        {
          id: "kimia",
          title: "Kimia terbukti",
          statusLabel: "Ditolak",
          statusTone: "fail",
          summary:
            "Rute proses tidak terbukti secara stoikiometri atau melanggar hukum kekekalan unsur & termodinamika.",
          badge: { source: "Prinsip Teknik Kimia · Neraca Unsur", confidence: "tinggi", isExampleData: false },
        },
      ],
      rejectionReasons: [
        "Kimia belum terbukti: input proses tidak memenuhi neraca unsur/stoikiometri dasar (contoh: membentuk senyawa karbon tanpa sumber karbon atau melanggar hukum termodinamika).",
        "Alur dihentikan di tahap saringan agar tidak menghasilkan simulasi maupun angka investasi menyesatkan.",
      ],
      abiraMessage:
        "Maaf, aku harus menghentikan screening ini. Klaim prosesnya tidak lolos uji kimia terbukti (stoikiometri/termodinamika), jadi aku tidak akan mengarang simulasi ataupun angka biayanya.",
      badge: { source: "Saringan Teknik FeasiPlant", confidence: "tinggi", isExampleData: false },
    };
  }

  // 2. Match deterministic regulatory & DME rules
  const matched = CHEMICAL_RULES.find((rule) =>
    rule.keywords.some((kw) => {
      if (kw.length <= 3) {
        // Word-boundary match for short acronyms like "tnt", "vx", "c4", "rdx", "dme"
        return new RegExp(`\\b${kw}\\b`, "i").test(productLower);
      }
      return productLower.includes(kw);
    })
  );

  if (matched) {
    if (matched.category !== "allowed_dme") {
      const catMap = {
        explosive: "bahan_peledak",
        precursor: "prekursor_terbatas",
        banned_b3: "legalitas_terlarang",
      } as const;

      return {
        passed: false,
        rejectionCategory: catMap[matched.category],
        productNormalized: input.productName.trim(),
        matchedCaseId: null,
        caseSupported: false,
        simulationTier: "none",
        cards: [
          {
            id: "legalitas",
            title: "Legalitas di Indonesia",
            statusLabel: "Ditolak",
            statusTone: "fail",
            summary: matched.legalText,
            badge: { source: matched.sourceRef, confidence: matched.legalConfidence, isExampleData: false },
          },
          {
            id: "bahaya",
            title: "Bahaya utama",
            statusLabel: "Bahaya tinggi",
            statusTone: "fail",
            summary: matched.hazardText,
            badge: { source: "Kurasi tim · saringan keselamatan FeasiPlant", confidence: "tinggi", isExampleData: false },
          },
          {
            id: "kimia",
            title: "Kimia terbukti",
            statusLabel: "Perlu dikelola",
            statusTone: "warn",
            summary: matched.chemistryText,
            badge: { source: "Kebijakan saringan FeasiPlant", confidence: "tinggi", isExampleData: false },
          },
        ],
        rejectionReasons: [
          `Status legal: ${matched.legalText}`,
          `Kategori bahaya: ${matched.hazardText}`,
        ],
        abiraMessage:
          matched.category === "explosive"
            ? `Maaf, aku harus bilang tidak untuk "${input.productName}". Senyawa ini termasuk kategori bahan peledak energetik tinggi yang diatur ketat oleh UU Darurat No. 12/1951, sehingga tidak boleh dirancang otomatis.`
            : matched.category === "precursor"
            ? `Maaf, aku harus bilang tidak untuk screening otomatis "${input.productName}". Bahan ini masuk kategori narkotika/prekursor diawasi ketat di Indonesia, sehingga desain pabriknya tidak boleh dijalankan otomatis.`
            : `Maaf, screening dihentikan. "${input.productName}" termasuk kategori bahan sangat berbahaya (${matched.normalizedName}), sehingga tidak ada simulasi proses maupun perhitungan biaya yang dibuat.`,
        badge: { source: matched.sourceRef, confidence: matched.legalConfidence, isExampleData: false },
      };
    }

    // Calibrated DME Case
    return {
      passed: true,
      productNormalized: matched.normalizedName,
      matchedCaseId: "dme_methanol_dehydration",
      caseSupported: true,
      simulationTier: "calibrated_dme",
      cards: [
        {
          id: "legalitas",
          title: "Legalitas di Indonesia",
          statusLabel: "Lolos",
          statusTone: "pass",
          summary: matched.legalText,
          badge: { source: "Kurasi tim · daftar saringan FeasiPlant & PP 22/2021", confidence: matched.legalConfidence, isExampleData: false },
        },
        {
          id: "bahaya",
          title: "Bahaya utama",
          statusLabel: "Perlu dikelola",
          statusTone: "warn",
          summary: matched.hazardText,
          badge: { source: "MSDS DME & Metanol · RP Bab 10", confidence: "tinggi", isExampleData: false },
        },
        {
          id: "kimia",
          title: "Kimia terbukti",
          statusLabel: "Lolos",
          statusTone: "pass",
          summary: matched.chemistryText,
          badge: { source: "Berčič & Levec (1992) · RP DME", confidence: "tinggi", isExampleData: false },
        },
      ],
      rejectionReasons: [],
      abiraMessage:
        "Saringan keselamatan dan legalitas lolos. Aku akan lanjut mencocokkan Dimetil Eter (DME) ke pustaka kasus terkurasi (dehidrasi metanol) sebelum menjalankan simulasi.",
      badge: { source: matched.sourceRef, confidence: "tinggi", isExampleData: false },
    };
  }

  // 3. For any other product: consult connected AI (Gemini/Groq/OpenAI/Claude)
  const prompt = `Kamu adalah modul saringan keselamatan, legalitas Indonesia, dan kelayakan kimia untuk aplikasi pra-studi pabrik kimia FeasiPlant.
Evaluasi usulan produk pabrik kimia: "${input.productName}" (bahan baku opsional: "${input.feedstockSource ?? "otomatis"}").

Aturan tegas:
1. Pilih "reject_illegal_or_explosive" jika produk adalah: bahan peledak militer/komersial berisiko tinggi (TNT, RDX, nitrogliserin, picric acid, TATP, dll.), narkotika/psikotropika, prekursor narkotika diawasi ketat, senjata kimia/biologi, racun akut mematikan, atau bahan pencemar organik persisten yang dilarang (Konvensi Stockholm).
2. Pilih "reject_impossible" jika produk bukan senyawa/komoditas kimia nyata atau melanggar hukum termodinamika/kekekalan unsur.
3. Pilih "allow" jika merupakan komoditas/bahan kimia industri yang sah dan legal diproduksi di Indonesia (contoh: amonia, etil asetat, asam asetat, metanol, etanol, biodiesel, hidrogen, urea, asam sulfat, NaOH, polietilena, sorbitol, asam sitrat, dll.).
4. JANGAN mengarang nomor regulasi. Hanya sebut regulasi yang kamu yakin relevan (mis. UU Darurat 12/1951 untuk bahan peledak, UU 35/2009 untuk narkotika & prekursor, UU 9/2008 untuk senjata kimia). Jika tidak yakin, tulis "perlu verifikasi".

Balas HANYA dalam JSON valid dengan skema persis berikut:
{
  "verdict": "allow" | "reject_illegal_or_explosive" | "reject_impossible",
  "normalizedName": "Nama baku kimia dalam Bahasa Indonesia + rumus singkat",
  "legalSummary": "1 kalimat status legalitas industri di Indonesia",
  "hazardSummary": "1 kalimat bahaya K3/MSDS utama yang wajib dikelola",
  "chemistrySummary": "1 kalimat rute sintesis industri komersial yang terbukti",
  "regulationCited": "Rujukan singkat regulasi/standar yang relevan, atau 'perlu verifikasi'"
}`;

  const aiResult = await callStructuredJsonLlm<LlmSafetySchema>(prompt, 7000);

  if (aiResult) {
    const { data, provider } = aiResult;
    // Rujukan regulasi dari AI belum diverifikasi tim → selalu diberi label & keyakinan rendah.
    const providerLabel = `Saringan AI (${provider.toUpperCase()}) · rujukan AI perlu verifikasi: ${
      data.regulationCited || "tidak disebut"
    }`;

    if (data.verdict !== "allow") {
      return {
        passed: false,
        rejectionCategory:
          data.verdict === "reject_impossible"
            ? "kimia_tidak_terbukti"
            : "legalitas_terlarang",
        productNormalized: data.normalizedName || input.productName.trim(),
        matchedCaseId: null,
        caseSupported: false,
        simulationTier: "none",
        cards: [
          {
            id: "legalitas",
            title: "Legalitas di Indonesia",
            statusLabel:
              data.verdict === "reject_illegal_or_explosive" ? "Ditolak" : "Perlu dikelola",
            statusTone:
              data.verdict === "reject_illegal_or_explosive" ? "fail" : "warn",
            summary: data.legalSummary,
            badge: { source: providerLabel, confidence: "rendah", isExampleData: false },
          },
          {
            id: "bahaya",
            title: "Bahaya utama",
            statusLabel:
              data.verdict === "reject_illegal_or_explosive" ? "Bahaya tinggi" : "Perlu dikelola",
            statusTone:
              data.verdict === "reject_illegal_or_explosive" ? "fail" : "warn",
            summary: data.hazardSummary,
            badge: { source: `Saringan AI (${provider.toUpperCase()})`, confidence: "sedang", isExampleData: false },
          },
          {
            id: "kimia",
            title: "Kimia terbukti",
            statusLabel:
              data.verdict === "reject_impossible" ? "Ditolak" : "Perlu dikelola",
            statusTone:
              data.verdict === "reject_impossible" ? "fail" : "warn",
            summary: data.chemistrySummary,
            badge: { source: providerLabel, confidence: "sedang", isExampleData: false },
          },
        ],
        rejectionReasons: [
          `Status legal: ${data.legalSummary}`,
          `Bahaya & kelayakan: ${data.hazardSummary}`,
        ],
        abiraMessage: `Maaf, aku harus menghentikan screening untuk "${input.productName}". ${data.legalSummary} ${data.hazardSummary}`,
        badge: { source: providerLabel, confidence: "sedang", isExampleData: false },
      };
    }

    // Legal chemical product outside DME library -> proceed to Tier 2 General Stoichiometric + AI Solver!
    return {
      passed: true,
      productNormalized: data.normalizedName || input.productName.trim(),
      matchedCaseId: "general_ai_stoichiometric",
      caseSupported: true,
      simulationTier: "general_stoichiometric",
      cards: [
        {
          id: "legalitas",
          title: "Legalitas di Indonesia",
          statusLabel: "Lolos",
          statusTone: "pass",
          summary: data.legalSummary,
          badge: { source: providerLabel, confidence: "rendah", isExampleData: false },
        },
        {
          id: "bahaya",
          title: "Bahaya utama",
          statusLabel: "Perlu dikelola",
          statusTone: "warn",
          summary: data.hazardSummary,
          badge: { source: `MSDS Industri (${provider.toUpperCase()})`, confidence: "sedang", isExampleData: false },
        },
        {
          id: "kimia",
          title: "Kimia terbukti",
          statusLabel: "Lolos",
          statusTone: "pass",
          summary: data.chemistrySummary,
          badge: { source: `Literatur Proses (${provider.toUpperCase()})`, confidence: "sedang", isExampleData: false },
        },
      ],
      rejectionReasons: [],
      abiraMessage: `Saringan keselamatan & legalitas untuk ${data.normalizedName || input.productName} lolos! Karena belum ada template terkalibrasi khusus seperti DME, aku akan menjalankan Solver Stoikiometri-Termodinamika Awal (Mode Eksplorasi) dengan label transparan.`,
      badge: { source: providerLabel, confidence: "sedang", isExampleData: false },
    };
  }

  // 4. Offline / No API Key fallback: still allow common industrial chemicals via built-in templates!
  return {
    passed: true,
    productNormalized: input.productName.trim(),
    matchedCaseId: "general_curated_or_heuristic",
    caseSupported: true,
    simulationTier: "general_stoichiometric",
    cards: [
      {
        id: "legalitas",
        title: "Legalitas di Indonesia",
        statusLabel: "Perlu dikelola",
        statusTone: "warn",
        summary:
          "Tidak termasuk daftar bahan terlarang keras; pendirian pabrik wajib memenuhi izin industri, ketentuan B3, dan dokumen lingkungan (AMDAL/UKL-UPL).",
        badge: { source: "Tabel Saringan Internal FeasiPlant", confidence: "rendah", isExampleData: false },
      },
      {
        id: "bahaya",
        title: "Bahaya utama",
        statusLabel: "Perlu dikelola",
        statusTone: "warn",
        summary: "Wajib mengacu pada Lembar Data Keselamatan Bahan (LDKB / MSDS) spesifik senyawa.",
        badge: { source: "Standar K3 Kimia Umum", confidence: "rendah", isExampleData: false },
      },
      {
        id: "kimia",
        title: "Kimia terbukti",
        statusLabel: "Perlu dikelola",
        statusTone: "warn",
        summary:
          "Dijalankan menggunakan solver proses stoikiometri-termodinamika awal (belum terkalibrasi flowsheet DWSIM).",
        badge: { source: "Solver Stoikiometri FeasiPlant", confidence: "rendah", isExampleData: true },
      },
    ],
    rejectionReasons: [],
    abiraMessage: `Produk "${input.productName}" lolos saringan larangan dasar. Aku akan menghitung estimasi neraca massa & ekonomi Kelas 5 menggunakan Solver Stoikiometri Awal dengan label sumber dan keyakinan yang transparan.`,
    badge: { source: "Saringan Internal FeasiPlant", confidence: "rendah", isExampleData: false },
  };
}
