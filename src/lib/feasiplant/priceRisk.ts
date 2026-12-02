import { SensitivityScenario } from "./types";

/**
 * Peringatan risiko harga yang berlaku umum untuk produk apa pun:
 * jika skenario mana pun di tabel sensitivitas menghasilkan rugi,
 * peringatan dibuat otomatis dari frasa risiko skenario tersebut.
 */
export function buildPriceRiskWarning(sensitivity: SensitivityScenario[]): string | null {
  const base = sensitivity.find((s) => s.isBase);
  if (base?.isLoss) {
    return "Rugi pada harga dasar: biaya produksi melampaui pendapatan.";
  }
  const lossPhrases = sensitivity
    .filter((s) => !s.isBase && s.isLoss)
    .map((s) => s.riskPhrase ?? s.label);
  if (lossPhrases.length === 0) return null;
  return `Sangat sensitif harga: rugi jika ${lossPhrases.join(" atau ")}.`;
}

/** Laba bersih negatif atau arus kas tidak pernah positif = rugi. */
export function isLossScenario(roiPct: number, paybackYears: number): boolean {
  return roiPct < 0 || paybackYears >= 99;
}
