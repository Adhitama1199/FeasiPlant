import { LocationCandidate, LocationRecommendationResult } from "./types";

interface IndustrialEstateSeed {
  id: string;
  name: string;
  province: string;
  lat: number;
  lon: number;
  portAccessScore: number;
  utilityReadinessScore: number;
  landEcosystemScore: number;
  highlights: string;
  isRpBasis?: boolean;
}

export type SupplierHubKey = "bontang" | "cilegon" | "gresik" | "batang";

/** Titik wilayah pemasok (netral produk); nama pemasok spesifik datang dari template aktif. */
const SUPPLIER_HUBS: Record<SupplierHubKey, { name: string; lat: number; lon: number }> = {
  bontang: {
    name: "Bontang, Kalimantan Timur",
    lat: 0.175,
    lon: 117.482,
  },
  cilegon: {
    name: "Merak–Cilegon, Banten",
    lat: -6.002,
    lon: 105.998,
  },
  gresik: {
    name: "Gresik / Surabaya, Jawa Timur",
    lat: -7.115,
    lon: 112.608,
  },
  batang: {
    name: "Koridor Industri Jawa Tengah",
    lat: -6.965,
    lon: 109.903,
  },
};

export interface LocationSupplierRef {
  hubKey: SupplierHubKey;
  /** Pemasok bahan baku utama milik template aktif. */
  supplierName: string;
  /** Bahan baku utama, mis. "metanol" atau "H₂". */
  material: string;
  isDmeRpCase: boolean;
}

const INDUSTRIAL_ESTATES: IndustrialEstateSeed[] = [
  {
    id: "kie-bontang",
    name: "Kaltim Industrial Estate (KIE), Bontang",
    province: "Kalimantan Timur",
    lat: 0.1819,
    lon: 117.4819,
    portAccessScore: 90,
    utilityReadinessScore: 92,
    landEcosystemScore: 88,
    highlights:
      "Dekat sumber gas alam dan klaster industri petrokimia Kalimantan Timur; utilitas air dan pelabuhan khusus tersedia.",
    isRpBasis: true,
  },
  {
    id: "jiipe-gresik",
    name: "JIIPE (Java Integrated Industrial & Port Estate), Gresik",
    province: "Jawa Timur",
    lat: -7.115,
    lon: 112.608,
    portAccessScore: 95,
    utilityReadinessScore: 90,
    landEcosystemScore: 85,
    highlights:
      "Pelabuhan laut dalam terintegrasi & dekat klaster kimia/oleokimia serta konsumen industri Jawa Timur.",
  },
  {
    id: "kiec-cilegon",
    name: "Krakatau Industrial Estate Cilegon (KIEC)",
    province: "Banten",
    lat: -6.002,
    lon: 105.998,
    portAccessScore: 92,
    utilityReadinessScore: 89,
    landEcosystemScore: 86,
    highlights:
      "Klaster petrokimia terbesar di Indonesia Barat dekat pelabuhan Ciwandan/Merak & konsumen industri Jabodetabek.",
  },
  {
    id: "kit-batang",
    name: "Kawasan Industri Terpadu (KIT) Batang",
    province: "Jawa Tengah",
    lat: -6.965,
    lon: 109.903,
    portAccessScore: 82,
    utilityReadinessScore: 85,
    landEcosystemScore: 84,
    highlights:
      "Kawasan strategis nasional dengan ketersediaan lahan luas & insentif investasi manufaktur kimia.",
  },
];

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

const WEIGHTS = {
  feedstockProximity: 0.4,
  portAccess: 0.25,
  utilityReadiness: 0.25,
  landEcosystem: 0.1,
};

/**
 * Skor lokasi berbobot. Jarak bahan baku dihitung ke pemasok bahan baku utama
 * milik template aktif. Jika template tidak punya data pemasok (ref = null),
 * skor tidak dihitung (tidak memakai data DME sebagai pengganti).
 */
export function scorePlantLocations(
  ref: LocationSupplierRef | null
): LocationRecommendationResult {
  const weights = WEIGHTS;

  if (!ref || !SUPPLIER_HUBS[ref.hubKey]) {
    return {
      weights,
      scored: false,
      notScoredReason:
        "Skor lokasi belum dihitung untuk produk ini: template belum punya data pemasok bahan baku utama.",
      candidates: [],
      badge: {
        source: "Belum dihitung · data pemasok template belum tersedia",
        confidence: "rendah",
        isExampleData: true,
      },
    };
  }

  const hub = SUPPLIER_HUBS[ref.hubKey];
  const isDmeRpCase = ref.isDmeRpCase;

  const candidates: LocationCandidate[] = INDUSTRIAL_ESTATES.map(
    (estate): LocationCandidate => {
      const distanceKm = haversineKm(estate.lat, estate.lon, hub.lat, hub.lon);
      const feedstockScore = Math.max(
        35,
        Math.round(100 * Math.exp(-distanceKm / 1200))
      );

      const weightedScore = Number(
        (
          feedstockScore * weights.feedstockProximity +
          estate.portAccessScore * weights.portAccess +
          estate.utilityReadinessScore * weights.utilityReadiness +
          estate.landEcosystemScore * weights.landEcosystem
        ).toFixed(1)
      );

      const isVerifiedBasis = Boolean(isDmeRpCase && estate.isRpBasis);

      return {
        id: estate.id,
        name: estate.name,
        province: estate.province,
        lat: estate.lat,
        lon: estate.lon,
        distanceToSupplierKm: Number(distanceKm.toFixed(1)),
        portAccessScore: estate.portAccessScore,
        utilityReadinessScore: estate.utilityReadinessScore,
        landEcosystemScore: estate.landEcosystemScore,
        feedstockScore,
        weightedScore,
        highlights: isVerifiedBasis
          ? `${estate.highlights} Basis lokasi RP DME (dekat pemasok metanol PT KMI).`
          : estate.highlights,
        badge: {
          source: isVerifiedBasis
            ? "Kurasi RP DME (Bontang) + Kemenperin"
            : "Daftar KI Kemenperin (skor contoh)",
          confidence: isVerifiedBasis ? "tinggi" : "sedang",
          isExampleData: !isVerifiedBasis,
        },
      };
    }
  ).sort((a, b) => b.weightedScore - a.weightedScore);

  return {
    weights,
    scored: true,
    supplierReferenceName: `${ref.supplierName} (${hub.name})`,
    supplierMaterial: ref.material,
    candidates,
    badge: {
      source: isDmeRpCase
        ? "Model Skoring Berbobot FeasiPlant (KIE Bontang = basis RP)"
        : `Skoring Berbobot Kawasan Industri (acuan pemasok ${ref.material}: ${ref.supplierName})`,
      confidence: "sedang",
      isExampleData: true,
    },
  };
}
