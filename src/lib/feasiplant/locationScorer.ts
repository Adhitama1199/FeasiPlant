import { LocationCandidate, LocationRecommendationResult } from "./types";

interface IndustrialEstateSeed {
  id: string;
  name: string;
  province: string;
  lat: number;
  lon: number;
  portAccessScore: number; // 0-100
  utilityReadinessScore: number; // 0-100
  landEcosystemScore: number; // 0-100
  highlights: string;
  isRpBasis?: boolean;
}

// PT Kaltim Methanol Industri (Bontang) coordinates from RP slide
const SUPPLIER_KMI = { lat: 0.175, lon: 117.482 };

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
      "Berdampingan langsung dengan PT Kaltim Methanol Industri (~0,8 km); utilitas air & kawasan petrokimia tersedia.",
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
      "Pelabuhan laut dalam terintegrasi & dekat pasar LPG/industri Jawa Timur; metanol perlu pasokan kapal tanker.",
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
      "Klaster petrokimia utama Jawa Barat-Banten dekat pelabuhan Merak/Ciwandan dan pusat konsumsi LPG Jabodetabek.",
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
      "Kawasan strategis nasional dengan ketersediaan lahan luas & insentif investasi; perlu logistik metanol via pelabuhan.",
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

export function scorePlantLocations(): LocationRecommendationResult {
  const weights = {
    feedstockProximity: 0.4,
    portAccess: 0.25,
    utilityReadiness: 0.25,
    landEcosystem: 0.1,
  };

  const candidates: LocationCandidate[] = INDUSTRIAL_ESTATES.map((estate): LocationCandidate => {
    const distanceKm = haversineKm(
      estate.lat,
      estate.lon,
      SUPPLIER_KMI.lat,
      SUPPLIER_KMI.lon
    );
    // Score feedstock proximity: 100 at <5 km, decays smoothly with shipping distance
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
      highlights: estate.highlights,
      badge: {
        source: estate.isRpBasis
          ? "Kurasi RP DME (Bontang) + Kemenperin"
          : "Daftar KI Kemenperin (skor contoh)",
        confidence: estate.isRpBasis ? "tinggi" : "sedang",
        isExampleData: !estate.isRpBasis,
      },
    };
  }).sort((a, b) => b.weightedScore - a.weightedScore);

  return {
    weights,
    candidates,
    badge: {
      source: "Model Skoring Berbobot FeasiPlant (KIE Bontang = basis RP)",
      confidence: "sedang",
      isExampleData: true,
    },
  };
}
