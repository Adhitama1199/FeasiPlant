/**
 * Satu-satunya sumber asumsi jam operasi tahunan FeasiPlant.
 * Dipakai untuk konversi kapasitas → kg/jam, pendapatan, biaya bahan baku,
 * dan utilitas, sehingga volume jual selalu sama dengan kapasitas input.
 * Basis: RP DME (330 hari operasi × 24 jam).
 */
export const OPERATING_DAYS_PER_YEAR = 330;
export const OPERATING_HOURS_PER_DAY = 24;
export const OPERATING_HOURS_PER_YEAR = OPERATING_DAYS_PER_YEAR * OPERATING_HOURS_PER_DAY; // 7.920

export function operatingHoursLabel(): string {
  return `${OPERATING_DAYS_PER_YEAR} hari × ${OPERATING_HOURS_PER_DAY} jam = ${OPERATING_HOURS_PER_YEAR.toLocaleString(
    "id-ID"
  )} jam/tahun`;
}
