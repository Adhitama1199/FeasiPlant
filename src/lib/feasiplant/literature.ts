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
    apiSource: "Kurasi Tim",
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
    apiSource: "Kurasi Tim",
  },
  {
    paperId: "curated-rp-dme-2026",
    title:
      "Pra-Rancangan Pabrik Dimetil Eter Menggunakan Metode Dehidrasi Metanol Kapasitas 27.000 Ton/Tahun",
    authors: ["I Wayan Adhitama Nugraha"],
    year: 2026,
    venue: "Dokumen Kurasi Internal Tim (Sidang RP)",
    abstractSnippet:
      "Basis neraca massa & energi pabrik DME berkatalis alumina silika (285 °C, 12 bar, konversi 86,55%, kemurnian DME 99,28%) dengan recycle metanol.",
    fromLiveApi: false,
    apiSource: "Kurasi Tim",
  },
];

function reconstructOpenAlexAbstract(
  inverted?: Record<string, number[]> | null
): string | undefined {
  if (!inverted) return undefined;
  const words: string[] = [];
  for (const [word, positions] of Object.entries(inverted)) {
    for (const pos of positions) {
      words[pos] = word;
    }
  }
  const text = words.filter(Boolean).join(" ").trim();
  return text ? `${text.slice(0, 180)}...` : undefined;
}

export async function searchScientificLiterature(productName: string): Promise<{
  query: string;
  papers: LiteraturePaper[];
  usedLiveApi: boolean;
  liveSourceLabel: string;
}> {
  const isDme = /\bdme\b|dimetil|dimethyl ether/i.test(productName);
  const cleanName = productName.replace(/\(.*?\)/g, "").trim();
  const query = isDme
    ? "methanol dehydration dimethyl ether kinetics alumina"
    : `${cleanName} industrial chemical synthesis process kinetics`;

  // 1. Try Semantic Scholar first (especially if SEMANTIC_SCHOLAR_API_KEY is set)
  const ssKey = process.env.SEMANTIC_SCHOLAR_API_KEY?.trim();
  try {
    const headers: Record<string, string> = { Accept: "application/json" };
    if (ssKey) headers["x-api-key"] = ssKey;

    const ssUrl = `https://api.semanticscholar.org/graph/v1/paper/search?query=${encodeURIComponent(
      query
    )}&limit=3&fields=title,authors,year,venue,citationCount,url,abstract`;

    const res = await fetch(ssUrl, {
      headers,
      signal: AbortSignal.timeout(3500),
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
          apiSource: "Semantic Scholar Live" as const,
        })
      );

      if (apiPapers.length > 0) {
        return {
          query,
          papers: isDme
            ? [CURATED_DME_PAPERS[0], ...apiPapers.slice(0, 2), CURATED_DME_PAPERS[2]]
            : apiPapers,
          usedLiveApi: true,
          liveSourceLabel: "Semantic Scholar API Live",
        };
      }
    }
  } catch {
    // Fall through to OpenAlex
  }

  // 2. Fallback to OpenAlex API (100% free, no API key required, high rate limits from Vercel!)
  try {
    const oaUrl = `https://api.openalex.org/works?search=${encodeURIComponent(
      query
    )}&per-page=3&mailto=research@feasiplant.app`;

    const oaRes = await fetch(oaUrl, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(4500),
      next: { revalidate: 3600 },
    });

    if (oaRes.ok) {
      const oaJson = await oaRes.json();
      const oaPapers: LiteraturePaper[] = (oaJson?.results ?? []).map(
        (w: {
          id?: string;
          display_name?: string;
          publication_year?: number;
          cited_by_count?: number;
          doi?: string;
          primary_location?: { source?: { display_name?: string } };
          authorships?: Array<{ author?: { display_name?: string } }>;
          abstract_inverted_index?: Record<string, number[]>;
        }) => ({
          paperId: w.id ?? `oa-${Math.random().toString(36).slice(2, 8)}`,
          title: w.display_name ?? "Scientific Article",
          authors: (w.authorships ?? [])
            .slice(0, 3)
            .map((a) => a.author?.display_name ?? "Author"),
          year: w.publication_year ?? null,
          venue: w.primary_location?.source?.display_name || "OpenAlex Indexed Journal",
          citationCount: w.cited_by_count,
          url: w.doi || w.id,
          abstractSnippet: reconstructOpenAlexAbstract(w.abstract_inverted_index),
          fromLiveApi: true,
          apiSource: "OpenAlex Live" as const,
        })
      );

      if (oaPapers.length > 0) {
        return {
          query,
          papers: isDme
            ? [CURATED_DME_PAPERS[0], ...oaPapers.slice(0, 2), CURATED_DME_PAPERS[2]]
            : oaPapers,
          usedLiveApi: true,
          liveSourceLabel: isDme
            ? "OpenAlex Live + Kurasi RP"
            : "OpenAlex Scientific Index (Live)",
        };
      }
    }
  } catch {
    // Fall through to local cache
  }

  return {
    query,
    papers: isDme
      ? CURATED_DME_PAPERS
      : [
          {
            paperId: "curated-perry",
            title: `Perry's Chemical Engineers' Handbook — Process Screening Reference for ${cleanName}`,
            authors: ["D. W. Green", "M. Z. Southard"],
            year: 2019,
            venue: "McGraw-Hill Education (Rujukan Umum Teknik Kimia)",
            fromLiveApi: false,
            apiSource: "Kurasi Tim",
          },
        ],
    usedLiveApi: false,
    liveSourceLabel: "Kurasi Tim",
  };
}
