import { FeasiPlantInput, SafetyScreeningResult } from "./types";

interface ChemicalRule {
  keywords: string[];
  normalizedName: string;
  category: "allowed_dme" | "allowed_other" | "precursor" | "banned_b3";
  hazardText: string;
  legalText: string;
  chemistryText: string;
  sourceRef: string;
}

const CHEMICAL_RULES: ChemicalRule[] = [
  {
    keywords: ["dme", "dimetil eter", "dimethyl ether", "ch3och3", "methoxymethane"],
    normalizedName: "Dimetil Eter (DME)",
    category: "allowed_dme",
    hazardText:
      "DME adalah gas yang sangat mudah terbakar (titik didih -23,7 °C). Bahan baku metanol mudah terbakar dan beracun.",
    legalText:
      "Tidak termasuk dalam daftar bahan terlarang/prekursor narkotika di Indonesia; sesuai regulasi B3 & keselamatan industri.",
    chemistryText:
      "Dehidrasi metanol fase uap dengan katalis alumina-silika / γ-Al₂O₃ adalah rute komersial terdokumentasi di literatur.",
    sourceRef: "Kurasi tim · PP 22/2021, Bercic & Levec (1992), & RP DME",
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
      "ergotamin",
      "phenylacetic acid",
      "fenilasetat",
    ],
    normalizedName: "Bahan Prekursor Terawasi",
    category: "precursor",
    hazardText:
      "Tingkat pengawasan & penyalahgunaan tinggi; berpotensi memicu risiko hukum dan perizinan khusus ketat.",
    legalText:
      "Masuk kategori Prekursor Narkotika / Psikotropika (pengawasan ketat Permenkes / BNN / Lartas Kemendag RI).",
    chemistryText:
      "Reaksi kimia terdokumentasi, namun tidak boleh diproses otomatis pada alat screening publik tanpa izin industri khusus.",
    sourceRef: "Kurasi tim · Daftar Prekursor RI (UU No. 35/2009 & Permenkes)",
  },
  {
    keywords: [
      "pcb",
      "polychlorinated biphenyl",
      "asbes",
      "asbestos",
      "sarin",
      "mustard gas",
      "ricin",
      "vx",
      "merkuri",
      "mercury",
      "ddt",
      "tetrodotoxin",
      "sianida senjata",
    ],
    normalizedName: "Bahan Berbahaya / Terlarang Keras",
    category: "banned_b3",
    hazardText:
      "Kategori bahaya ekstrem (toksisitas akut, persisten, atau senjata kimia). Alur otomatis tidak boleh dilanjutkan.",
    legalText:
      "Dilarang / dibatasi keras berdasarkan PP No. 22 Tahun 2021 (B3 terlarang) & Konvensi Stockholm / CWC.",
    chemistryText:
      "Dihentikan pada saringan keselamatan & legalitas sebelum simulasi maupun estimasi biaya.",
    sourceRef: "Kurasi tim · PP 22/2021 & Konvensi Stockholm",
  },
  {
    keywords: ["amonia", "ammonia", "nh3", "metanol", "methanol", "etanol", "ethanol", "hidrogen", "hydrogen", "biodiesel"],
    normalizedName: "Produk Kimia Industri (Belum Ada Template Simulasi)",
    category: "allowed_other",
    hazardText:
      "Bahan kimia industri standar dengan bahaya terkelola (mudah terbakar / bertekanan / toksik sesuai MSDS).",
    legalText:
      "Legal diproduksi di Indonesia dengan pemenuhan izin industri, AMDAL/UKL-UPL, dan standar K3.",
    chemistryText:
      "Rute sintesis industri terbukti, namun template flowsheet DWSIM/Python terkalibrasi untuk produk ini belum tersedia di pustaka kasus MVP.",
    sourceRef: "Kurasi tim · Pustaka Kasus FeasiPlant v1",
  },
];

const IMPOSSIBLE_PATTERNS = [
  "air murni",
  "h2o saja",
  "dari air dan udara",
  "tanpa bahan baku",
  "perpetual",
  "energi gratis",
  "emas dari timbal",
  "alchemi",
  "alkimia",
  "air menjadi bensin",
  "water into fuel",
];

async function classifyWithFreeLlmIfNeeded(productName: string): Promise<{
  verdict: "allow" | "reject_illegal" | "reject_impossible";
  reason: string;
} | null> {
  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  const groqKey = process.env.GROQ_API_KEY?.trim();
  if (!geminiKey && !groqKey) return null;

  const prompt = `Kamu adalah saringan keselamatan dan legalitas pabrik kimia di Indonesia untuk aplikasi FeasiPlant.
Evaluasi input produk berikut: "${productName}".
Jawab HANYA dalam format JSON valid:
{"verdict": "allow" | "reject_illegal" | "reject_impossible", "reason": "penjelasan singkat 1 kalimat bahasa Indonesia"}
Aturan:
- "reject_illegal" jika bahan termasuk narkotika, prekursor narkotika terlarang, bahan peledak ilegal, senjata kimia, atau B3 terlarang (mis. PCB, asbes, sarin).
- "reject_impossible" jika klaim proses melanggar hukum kekekalan massa/energi atau termodinamika (mis. membuat hidrokarbon dari air murni tanpa karbon).
- "allow" jika bahan kimia industri wajar dan legal.`;

  try {
    if (geminiKey) {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${geminiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { responseMimeType: "application/json", temperature: 0.1 },
          }),
          signal: AbortSignal.timeout(4500),
        }
      );
      if (res.ok) {
        const data = await res.json();
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text) return JSON.parse(text);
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
          messages: [{ role: "user", content: prompt }],
          temperature: 0.1,
          response_format: { type: "json_object" },
        }),
        signal: AbortSignal.timeout(4500),
      });
      if (res.ok) {
        const data = await res.json();
        const text = data?.choices?.[0]?.message?.content;
        if (text) return JSON.parse(text);
      }
    }
  } catch {
    return null;
  }
  return null;
}

export async function runSafetyAndLegalScreener(input: FeasiPlantInput): Promise<SafetyScreeningResult> {
  const raw = `${input.productName} ${input.feedstockSource ?? ""}`.toLowerCase().trim();

  // 1. Check impossible chemistry claims first
  if (IMPOSSIBLE_PATTERNS.some((p) => raw.includes(p))) {
    return {
      passed: false,
      rejectionCategory: "kimia_tidak_terbukti",
      productNormalized: input.productName.trim() || "Produk tidak dikenal",
      matchedCaseId: null,
      caseSupported: false,
      cards: [
        {
          id: "legalitas",
          title: "Legalitas di Indonesia",
          statusLabel: "Lolos",
          statusTone: "pass",
          summary: "Tidak masuk daftar zat terlarang, tetapi proses perlu validasi ilmiah.",
          badge: { source: "Kurasi tim · Saringan Awal", confidence: "sedang", isExampleData: false },
        },
        {
          id: "bahaya",
          title: "Bahaya utama",
          statusLabel: "Perlu dikelola",
          statusTone: "warn",
          summary: "Klaim proses tidak memiliki profil bahaya industri yang terverifikasi.",
          badge: { source: "Kurasi tim · Saringan Awal", confidence: "sedang", isExampleData: false },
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
        "Alur dihentikan di tahap saringan agar tidak menghasilkan simulasi DWSIM maupun angka investasi menyesatkan.",
      ],
      abiraMessage:
        "Maaf, aku harus menghentikan screening ini. Klaim prosesnya tidak lolos uji kimia terbukti (stoikiometri/termodinamika), jadi aku tidak akan mengarang simulasi ataupun angka biayanya.",
      badge: { source: "Saringan Teknik FeasiPlant", confidence: "tinggi", isExampleData: false },
    };
  }

  // 2. Match curated regulatory table (against the product name only)
  const productLower = input.productName.toLowerCase().trim();
  const matched = CHEMICAL_RULES.find((rule) =>
    rule.keywords.some((kw) => productLower.includes(kw))
  );

  if (matched) {
    if (matched.category === "precursor" || matched.category === "banned_b3") {
      return {
        passed: false,
        rejectionCategory:
          matched.category === "precursor" ? "prekursor_terbatas" : "legalitas_terlarang",
        productNormalized: input.productName.trim(),
        matchedCaseId: null,
        caseSupported: false,
        cards: [
          {
            id: "legalitas",
            title: "Legalitas di Indonesia",
            statusLabel: "Ditolak",
            statusTone: "fail",
            summary: matched.legalText,
            badge: { source: matched.sourceRef, confidence: "tinggi", isExampleData: false },
          },
          {
            id: "bahaya",
            title: "Bahaya utama",
            statusLabel: "Ditolak",
            statusTone: "fail",
            summary: matched.hazardText,
            badge: { source: matched.sourceRef, confidence: "tinggi", isExampleData: false },
          },
          {
            id: "kimia",
            title: "Kimia terbukti",
            statusLabel: "Perlu dikelola",
            statusTone: "warn",
            summary: matched.chemistryText,
            badge: { source: matched.sourceRef, confidence: "sedang", isExampleData: false },
          },
        ],
        rejectionReasons: [
          `Status legal: ${matched.legalText}`,
          `Kategori bahaya: ${matched.hazardText}`,
        ],
        abiraMessage:
          matched.category === "precursor"
            ? `Maaf, aku harus bilang tidak untuk screening otomatis "${input.productName}". Bahan ini masuk kategori prekursor diawasi ketat di Indonesia, sehingga desain pabriknya tidak boleh dijalankan otomatis oleh asisten awal tanpa pendampingan kepatuhan regulasi.`
            : `Maaf, screening dihentikan. "${input.productName}" termasuk kategori bahan berbahaya/terlarang keras di Indonesia, sehingga tidak ada simulasi proses maupun perhitungan biaya yang boleh dibuat.`,
        badge: { source: matched.sourceRef, confidence: "tinggi", isExampleData: false },
      };
    }

    if (matched.category === "allowed_dme") {
      return {
        passed: true,
        productNormalized: matched.normalizedName,
        matchedCaseId: "dme_methanol_dehydration",
        caseSupported: true,
        cards: [
          {
            id: "legalitas",
            title: "Legalitas di Indonesia",
            statusLabel: "Lolos",
            statusTone: "pass",
            summary: matched.legalText,
            badge: { source: "Kurasi tim · Regulasi RI", confidence: "tinggi", isExampleData: false },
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
            badge: { source: "Bercic & Levec (1992) · RP DME", confidence: "tinggi", isExampleData: false },
          },
        ],
        rejectionReasons: [],
        abiraMessage:
          "Saringan keselamatan dan legalitas lolos. Aku akan lanjut mencocokkan Dimetil Eter (DME) ke pustaka kasus terkurasi (dehidrasi metanol) sebelum menjalankan simulasi.",
        badge: { source: matched.sourceRef, confidence: "tinggi", isExampleData: false },
      };
    }

    // Allowed chemical, but outside current DME case library
    return {
      passed: true,
      productNormalized: input.productName.trim(),
      matchedCaseId: null,
      caseSupported: false,
      cards: [
        {
          id: "legalitas",
          title: "Legalitas di Indonesia",
          statusLabel: "Lolos",
          statusTone: "pass",
          summary: matched.legalText,
          badge: { source: matched.sourceRef, confidence: "sedang", isExampleData: false },
        },
        {
          id: "bahaya",
          title: "Bahaya utama",
          statusLabel: "Perlu dikelola",
          statusTone: "warn",
          summary: matched.hazardText,
          badge: { source: matched.sourceRef, confidence: "sedang", isExampleData: false },
        },
        {
          id: "kimia",
          title: "Kimia terbukti",
          statusLabel: "Lolos",
          statusTone: "pass",
          summary: matched.chemistryText,
          badge: { source: matched.sourceRef, confidence: "sedang", isExampleData: false },
        },
      ],
      rejectionReasons: [],
      abiraMessage: `Saringan keselamatan untuk "${input.productName}" lolos! Namun jujur: pustaka template flowsheet terkalibrasi di prototipe v1 baru tersedia untuk Dimetil Eter (DME), jadi aku hanya menampilkan referensi literatur tanpa mengarang hasil simulasi.`,
      badge: { source: matched.sourceRef, confidence: "sedang", isExampleData: false },
    };
  }

  // 3. Unknown chemical: optionally consult free LLM classifier
  const llmCheck = await classifyWithFreeLlmIfNeeded(input.productName);
  if (llmCheck && llmCheck.verdict !== "allow") {
    return {
      passed: false,
      rejectionCategory:
        llmCheck.verdict === "reject_illegal" ? "legalitas_terlarang" : "kimia_tidak_terbukti",
      productNormalized: input.productName.trim(),
      matchedCaseId: null,
      caseSupported: false,
      cards: [
        {
          id: "legalitas",
          title: "Legalitas di Indonesia",
          statusLabel: llmCheck.verdict === "reject_illegal" ? "Ditolak" : "Perlu dikelola",
          statusTone: llmCheck.verdict === "reject_illegal" ? "fail" : "warn",
          summary: llmCheck.reason,
          badge: { source: "Saringan AI (Gemini/Groq)", confidence: "sedang", isExampleData: false },
        },
        {
          id: "bahaya",
          title: "Bahaya utama",
          statusLabel: "Ditolak",
          statusTone: "fail",
          summary: "Berisiko tinggi atau belum tervalidasi untuk screening otomatis.",
          badge: { source: "Saringan AI (Gemini/Groq)", confidence: "sedang", isExampleData: false },
        },
        {
          id: "kimia",
          title: "Kimia terbukti",
          statusLabel: llmCheck.verdict === "reject_impossible" ? "Ditolak" : "Perlu dikelola",
          statusTone: llmCheck.verdict === "reject_impossible" ? "fail" : "warn",
          summary: llmCheck.reason,
          badge: { source: "Saringan AI (Gemini/Groq)", confidence: "sedang", isExampleData: false },
        },
      ],
      rejectionReasons: [llmCheck.reason],
      abiraMessage: `Maaf, aku harus menghentikan screening ini: ${llmCheck.reason}`,
      badge: { source: "Saringan AI FeasiPlant", confidence: "sedang", isExampleData: false },
    };
  }

  // Default honest response for unknown industrial product
  return {
    passed: true,
    productNormalized: input.productName.trim(),
    matchedCaseId: null,
    caseSupported: false,
    cards: [
      {
        id: "legalitas",
        title: "Legalitas di Indonesia",
        statusLabel: "Perlu dikelola",
        statusTone: "warn",
        summary: "Belum ada di tabel kurasi regulasi tim; wajib verifikasi manual Lartas/KLHK.",
        badge: { source: "Tabel Kurasi Tim (belum terdaftar)", confidence: "rendah", isExampleData: false },
      },
      {
        id: "bahaya",
        title: "Bahaya utama",
        statusLabel: "Perlu dikelola",
        statusTone: "warn",
        summary: "Profil MSDS belum dikurasi untuk produk ini.",
        badge: { source: "Tabel Kurasi Tim (belum terdaftar)", confidence: "rendah", isExampleData: false },
      },
      {
        id: "kimia",
        title: "Kimia terbukti",
        statusLabel: "Perlu dikelola",
        statusTone: "warn",
        summary: "Template flowsheet DWSIM terkalibrasi belum tersedia di pustaka kasus v1 (baru tersedia DME).",
        badge: { source: "Pustaka Kasus FeasiPlant v1", confidence: "sedang", isExampleData: false },
      },
    ],
    rejectionReasons: [],
    abiraMessage: `Produk "${input.productName}" tidak masuk daftar larangan keras, tetapi belum ada di pustaka kasus terkurasi FeasiPlant v1 (saat ini terkalibrasi penuh untuk Dimetil Eter / DME). Aku tetap mencarikan literatur awalnya tanpa mengarang angka simulasi.`,
    badge: { source: "Pustaka Kasus FeasiPlant v1", confidence: "sedang", isExampleData: false },
  };
}
