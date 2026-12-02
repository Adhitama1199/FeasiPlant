import { LiteraturePaper } from "./types";

const CURATED_DME_PAPERS: LiteraturePaper[] = [
  {
    paperId: "curated-bercic-1992",
    title:
      "Intrinsic and global reaction rate of methanol dehydration over gamma-alumina pellets",
    authors: ["G. Berčič", "J. Levec"],
    year: 1992,
    venue: "Industrial & Engineering Chemistry Research",
    citationCount: 410,
    url: "https://doi.org/10.1021/ie00004a010",
    abstractSnippet:
      "Kinetika intrinsik dehidrasi metanol menjadi dimetil eter pada katalis γ-Al₂O₃ pada kisaran suhu 290–360 °C dan tekanan 1,5–2 bar.",
    fromLiveApi: false,
  },
  {
    paperId: "curated-azizi-2014",
    title:
      "Dimethyl ether: A review of technologies and production challenges",
    authors: ["Z. Azizi", "M. Rezaeimanesh", "T. Tohidian", "M. R. Rahimpour"],
    year: 2014,
    venue: "Chemical Engineering and Processing: Process Intensification",
    citationCount: 680,
    url: "https://doi.org/10.1016/j.cep.2014.06.007",
    abstractSnippet:
      "Tinjauan komparatif rute sintesis langsung (syngas) dan sintesis tidak langsung (dehidrasi metanol) menggunakan reaktor fixed-bed.",
    fromLiveApi: false,
  },
  {
    paperId: "curated-rp-dme-2026",
    title:
      "Pra-Rancangan Pabrik Dimetil Eter Menggunakan Metode Dehidrasi Metanol Kapasitas 27.000 Ton/Tahun",
    authors: ["I Wayan Adhitama Nugraha"],
    year: 2026,
    venue: "Dokumen Kurasi Internal Tim (Sidang RP)",
    url: undefined,
    abstractSnippet:
      "Basis neraca massa & energi pabrik DME berkatalis alumina silika (285 °C, 12 bar, konversi 86,55%, kemurnian DME 99,28%) dengan recycle metanol.",
    fromLiveApi: false,
  },
];

export async function searchScientificLiterature(productName: string): Promise<{
  query: string;
  papers: LiteraturePaper[];
  usedLiveApi: boolean;
}> {
  const isDme = /dme|dimetil|dimethyl/i.test(productName);
  const query = isDme
    ? "methanol dehydration dimethyl ether kinetics alumina"
    : `${productName} chemical process synthesis kinetics`;

  const apiKey = process.env.SEMANTIC_SCHOLAR_API_KEY?.trim();
  const headers: Record<string, string> = {
    Accept: "application/json",
  };
  if (apiKey) {
    headers["x-api-key"] = apiKey;
  }

  try {
    const url = `https://api.semanticscholar.org/graph/v1/paper/search?query=${encodeURIComponent(
      query
    )}&limit=3&fields=title,authors,year,venue,citationCount,url,abstract`;

    const res = await fetch(url, {
      headers,
      signal: AbortSignal.timeout(4500),
      next: { revalidate: 3600 },
    });

    if (res.ok) {
      const json = await res.json();
      const apiPapers: LiteraturePaper[] = (json?.data ?? []).map(
        (p: {
          paperId?: string;
          title?: string;
          authors?: Array<{ name?: string }>;
          year?: number;
          venue?: string;
          citationCount?: number;
          url?: string;
          abstract?: string;
        }) => ({
          paperId: p.paperId ?? `ss-${Math.random().toString(36).slice(2, 8)}`,
          title: p.title ?? "Untitled Paper",
          authors: (p.authors ?? []).slice(0, 3).map((a) => a.name ?? "Unknown"),
          year: p.year ?? null,
          venue: p.venue || "Semantic Scholar",
          citationCount: p.citationCount,
          url: p.url,
          abstractSnippet: p.abstract ? `${p.abstract.slice(0, 175)}...` : undefined,
          fromLiveApi: true,
        })
      );

      if (apiPapers.length > 0) {
        return {
          query,
          papers: isDme ? [CURATED_DME_PAPERS[0], ...apiPapers.slice(0, 2), CURATED_DME_PAPERS[2]] : apiPapers,
          usedLiveApi: true,
        };
      }
    }
  } catch {
    // Graceful fallback to curated local cache if Semantic Scholar rate-limits or times out
  }

  return {
    query,
    papers: isDme
      ? CURATED_DME_PAPERS
      : [
          {
            paperId: "curated-generic",
            title: `Studi literatur proses untuk "${productName}" belum ter-cache`,
            authors: ["Pustaka FeasiPlant"],
            year: 2026,
            venue: "Cache Lokal (Semantic Scholar sedang tidak terjangkau)",
            abstractSnippet:
              "Tambahkan SEMANTIC_SCHOLAR_API_KEY atau periksa koneksi untuk mengambil abstrak terbaru secara langsung.",
            fromLiveApi: false,
          },
        ],
    usedLiveApi: false,
  };
}
