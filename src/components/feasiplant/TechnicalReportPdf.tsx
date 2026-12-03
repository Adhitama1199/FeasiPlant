import React from "react";
import { FeasiPlantResult } from "@/lib/feasiplant/types";
import { FeasiPlantLogo } from "./BrandAssets";

interface TechnicalReportPdfProps {
  result: FeasiPlantResult;
}

/**
 * Technical Specification style report adapted from industrial TS datasheets
 * (structured header grid, emerald section headers, zebra-striped tables,
 *  Document Scope & Disclaimer, BFD box, and single-source-of-truth data).
 */
export function TechnicalReportPdf({ result }: TechnicalReportPdfProps) {
  const { safety, simulation, economics, locations, conclusion, literature } = result;
  const dateFormatted = new Date(result.generatedAtIso).toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
  const isDme =
    simulation?.engineMode === "python_calibrated_rp" ||
    simulation?.engineMode === "dwsim_mcp_live";
  const productLabel =
    economics?.productLabel ?? simulation?.productShortName ?? safety.productNormalized;
  const locationScored =
    !!locations && locations.scored !== false && locations.candidates.length > 0;

  return (
    <div className="mx-auto min-w-[680px] max-w-[900px] bg-white text-[11.5px] leading-[1.45] text-[#1b1f1e] print:min-w-0">
      {/* Industrial TS Document Header Grid */}
      <table className="w-full border-collapse border border-[#1b1f1e]">
        <tbody>
          <tr>
            <td rowSpan={2} className="w-[190px] border border-[#1b1f1e] p-3 align-middle">
              <div className="flex items-center gap-2">
                <FeasiPlantLogo className="h-7 w-7" />
                <div>
                  <p className="text-[14px] font-bold text-[#1b1f1e]">FeasiPlant</p>
                  <p className="text-[9.5px] text-[#5f6462]">Pre-Feasibility Screener</p>
                </div>
              </div>
            </td>
            <td className="border border-[#1b1f1e] px-3 py-1.5 font-semibold text-[12px]">
              Laporan Screening Awal Pabrik Kimia — {safety.productNormalized}
            </td>
            <td className="w-[210px] border border-[#1b1f1e] px-3 py-1.5">
              Document ID: <strong>{result.projectId}</strong>
            </td>
          </tr>
          <tr>
            <td className="border border-[#1b1f1e] px-3 py-1.5 text-[#5f6462]">
              Kapasitas: {result.capacityTpa.toLocaleString("id-ID")} ton/tahun ·{" "}
              {simulation
                ? isDme
                  ? "Basis Kurasi RP & AACE Kelas 5"
                  : "Mode Eksplorasi & AACE Kelas 5"
                : "Saringan Keselamatan"}
            </td>
            <td className="border border-[#1b1f1e] px-3 py-1.5">
              Rev: 1.0 · Tanggal: {dateFormatted}
            </td>
          </tr>
        </tbody>
      </table>

      {/* Title Banner */}
      <div className="mt-4 bg-[#1e7a57] px-4 py-2 text-center text-[13px] font-bold uppercase tracking-wide text-white">
        FEASIPLANT — TECHNICAL &amp; ECONOMIC SCREENING SPECIFICATION
      </div>

      {/* Document Scope & Disclaimer (inspired by Repligen TS p.3) */}
      <div className="mt-4 print-break-inside-avoid">
        <h2 className="text-[12.5px] font-bold text-[#1e7a57]">
          Document Scope &amp; Engineering Disclaimer
        </h2>
        <p className="mt-1 text-[#374151]">
          Dokumen ini dihasilkan secara otomatis dari satu sumber data terstruktur (
          <code>{result.projectId}</code>) sebagai laporan screening kelayakan awal
          (setara ketelitian <strong>AACE Class 5</strong>, akurasi −50% s.d. +100%).
          FeasiPlant bukan pengganti insinyur proses berlisensi maupun kajian Front-End
          Engineering Design (FEED). Setiap angka menyertakan label sumber dan tingkat
          keyakinan.
        </p>
      </div>

      {/* Section 1: Summary & Conclusion */}
      <div className="mt-4 print-break-inside-avoid">
        <div className="bg-[#1e7a57] px-3 py-1 text-[11.5px] font-bold text-white">
          1. Ringkasan Eksekutif &amp; Kesimpulan Abira
        </div>
        <table className="w-full border-collapse border border-[#dee1df]">
          <tbody>
            <tr className="bg-white">
              <td className="w-[220px] border border-[#dee1df] px-3 py-1.5 font-semibold">
                Status Kesimpulan
              </td>
              <td className="border border-[#dee1df] px-3 py-1.5 font-bold text-[#1e7a57]">
                {conclusion.verdictBadge}
              </td>
            </tr>
            <tr className="bg-[#f3f4f2]">
              <td className="border border-[#dee1df] px-3 py-1.5 font-semibold">
                Produk &amp; Kapasitas
              </td>
              <td className="border border-[#dee1df] px-3 py-1.5">
                {safety.productNormalized} — {result.capacityTpa.toLocaleString("id-ID")}{" "}
                ton/tahun (
                {simulation
                  ? `${simulation.operatingHoursPerYear.toLocaleString("id-ID")} jam operasi/tahun`
                  : "-"}
                )
              </td>
            </tr>
            <tr className="bg-white">
              <td className="border border-[#dee1df] px-3 py-1.5 font-semibold">
                Ringkasan Abira
              </td>
              <td className="border border-[#dee1df] px-3 py-1.5">
                {conclusion.narrative}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Section 2: Safety & Legality */}
      <div className="mt-4 print-break-inside-avoid">
        <div className="bg-[#1e7a57] px-3 py-1 text-[11.5px] font-bold text-white">
          2. Saringan Keselamatan, Legalitas Indonesia &amp; Validitas Kimia
        </div>
        <table className="w-full border-collapse border border-[#dee1df]">
          <thead>
            <tr className="bg-[#e3f5ec] text-left text-[#1b1f1e]">
              <th className="border border-[#dee1df] px-3 py-1.5">Aspek Saringan</th>
              <th className="w-[105px] border border-[#dee1df] px-3 py-1.5">Status</th>
              <th className="border border-[#dee1df] px-3 py-1.5">Keterangan &amp; Sumber</th>
            </tr>
          </thead>
          <tbody>
            {safety.cards.map((c, idx) => (
              <tr key={c.id} className={idx % 2 === 0 ? "bg-white" : "bg-[#f3f4f2]"}>
                <td className="border border-[#dee1df] px-3 py-1.5 font-semibold">
                  {c.title}
                </td>
                <td className="border border-[#dee1df] px-3 py-1.5 font-bold">
                  {c.statusLabel}
                </td>
                <td className="border border-[#dee1df] px-3 py-1.5">
                  {c.summary}{" "}
                  <span className="text-[#5f6462]">[Sumber: {c.badge.source}]</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Section 3 & 4: Process Simulation & BFD */}
      {simulation && (
        <>
          <div className="mt-4 print-break-inside-avoid">
            <div className="bg-[#1e7a57] px-3 py-1 text-[11.5px] font-bold text-white">
              3. Parameter Operasi, Pemeriksaan Teknik &amp; Neraca Massa
            </div>
            <table className="w-full border-collapse border border-[#dee1df]">
              <thead>
                <tr className="bg-[#e3f5ec] text-left">
                  <th className="border border-[#dee1df] px-3 py-1.5">Parameter Proses</th>
                  <th className="border border-[#dee1df] px-3 py-1.5">Nilai Terhitung</th>
                  <th className="border border-[#dee1df] px-3 py-1.5">Validitas / Sumber</th>
                </tr>
              </thead>
              <tbody>
                <tr className="bg-white">
                  <td className="border border-[#dee1df] px-3 py-1.5 font-semibold">
                    {isDme ? "Kondisi Reaktor (R-01)" : "Kondisi Reaktor"}
                  </td>
                  <td className="border border-[#dee1df] px-3 py-1.5">
                    {simulation.reactorTempC} °C, {simulation.reactorPressureBar} bar ·
                    Konversi 1-lintas: {simulation.methanolConversionSinglePassPct}%
                  </td>
                  <td className="border border-[#dee1df] px-3 py-1.5">
                    {simulation.validityCheck.hasWarning
                      ? isDme
                        ? "Peringatan: di luar rentang B&L (1992)"
                        : "Peringatan: di luar rentang model literatur"
                      : "Dalam rentang model"}
                  </td>
                </tr>
                <tr className="bg-[#f3f4f2]">
                  <td className="border border-[#dee1df] px-3 py-1.5 font-semibold">
                    Neraca Massa Sistem
                  </td>
                  <td className="border border-[#dee1df] px-3 py-1.5">
                    Masuk: {simulation.massBalance.freshFeedKgPerHr.toLocaleString("id-ID")}{" "}
                    kg/jam · Keluar:{" "}
                    {simulation.massBalance.totalOutKgPerHr.toLocaleString("id-ID")} kg/jam
                    (selisih {simulation.massBalance.diffPct}%)
                  </td>
                  <td className="border border-[#dee1df] px-3 py-1.5">
                    {simulation.massBalance.isClosed ? "Tertutup ✓" : "Tidak tertutup"} ·{" "}
                    {simulation.badge.source}
                  </td>
                </tr>
                <tr className="bg-white">
                  <td className="border border-[#dee1df] px-3 py-1.5 font-semibold">
                    {isDme ? "Produk Utama DME (Aliran 9)" : `Produk Utama ${productLabel}`}
                  </td>
                  <td className="border border-[#dee1df] px-3 py-1.5">
                    {simulation.massBalance.dmeProductKgPerHr.toLocaleString("id-ID")}{" "}
                    kg/jam (kemurnian {simulation.overallDmePurityWtPct}% berat)
                  </td>
                  <td className="border border-[#dee1df] px-3 py-1.5">
                    {simulation.enableRecycle
                      ? `${isDme ? "Recycle CH₃OH" : "Recycle umpan"}: ${simulation.massBalance.recycleKgPerHr.toLocaleString(
                          "id-ID"
                        )} kg/jam`
                      : "Once-through (tanpa recycle)"}
                  </td>
                </tr>
                <tr className="bg-[#f3f4f2]">
                  <td className="border border-[#dee1df] px-3 py-1.5 font-semibold">
                    Utilitas Utama
                  </td>
                  <td className="border border-[#dee1df] px-3 py-1.5">
                    Steam: {simulation.energyDutiesKw.totalSteamKgPerHr.toLocaleString("id-ID")}{" "}
                    kg/jam · Air Pendingin:{" "}
                    {simulation.energyDutiesKw.totalCoolingWaterKgPerHr.toLocaleString("id-ID")}{" "}
                    kg/jam
                  </td>
                  <td className="border border-[#dee1df] px-3 py-1.5">
                    {isDme
                      ? "Skala dari neraca energi RP DME"
                      : "Neraca energi template Mode Eksplorasi (Data contoh)"}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="mt-4 print-break-inside-avoid">
            <div className="bg-[#1e7a57] px-3 py-1 text-[11.5px] font-bold text-white">
              4. Block Flow Diagram (Typical)
            </div>
            <div className="border border-[#dee1df] p-3">
              <div className="flex items-center justify-between gap-2 text-center">
                {simulation.bfd.nodes.map((node, i) => (
                  <React.Fragment key={node.id}>
                    <div className="flex-1 rounded border border-[#1b1f1e] bg-[#f8f9f8] px-2 py-2">
                      <p className="text-[9.5px] font-bold text-[#1e7a57]">
                        {node.code}
                      </p>
                      <p className="font-bold text-[10.5px]">{node.label}</p>
                      <p className="text-[9.5px] text-[#5f6462]">{node.sublabel}</p>
                    </div>
                    {i < simulation.bfd.nodes.length - 1 && (
                      <span className="font-bold text-[#1e7a57]">→</span>
                    )}
                  </React.Fragment>
                ))}
              </div>
              <p className="mt-2 text-[10.5px] text-[#5f6462]">
                {simulation.bfd.footnote}
              </p>
            </div>
          </div>
        </>
      )}

      {/* Section 5: Economics & Sensitivity */}
      {economics && (
        <div className="mt-4 print-break-inside-avoid">
          <div className="bg-[#1e7a57] px-3 py-1 text-[11.5px] font-bold text-white">
            5. Evaluasi Ekonomi Kelas 5 AACE &amp; Analisis Sensitivitas (±20%)
          </div>
          <table className="w-full border-collapse border border-[#dee1df]">
            <tbody>
              <tr className="bg-white">
                <td className="w-[220px] border border-[#dee1df] px-3 py-1.5 font-semibold">
                  Rentang TCI (Kelas 5)
                </td>
                <td className="border border-[#dee1df] px-3 py-1.5">
                  <strong>
                    Rp {economics.tciRangeClass5BillionRp[0]} s.d.{" "}
                    {economics.tciRangeClass5BillionRp[1]} miliar
                  </strong>{" "}
                  (titik tengah Rp {economics.tciPointBillionRp} M; batas AACE −50%/+100%: Rp{" "}
                  {economics.tciAaceExtremeBillionRp[0]}–{economics.tciAaceExtremeBillionRp[1]} M)
                </td>
                <td className="w-[150px] border border-[#dee1df] px-3 py-1.5">
                  {economics.badge.isExampleData ? "Estimasi skala (Contoh)" : "Kurasi RP"}
                </td>
              </tr>
              <tr className="bg-[#f3f4f2]">
                <td className="border border-[#dee1df] px-3 py-1.5 font-semibold">
                  Payback / ROI / IRR / BEP
                </td>
                <td className="border border-[#dee1df] px-3 py-1.5">
                  {economics.paybackPointYears >= 99 ? (
                    <>Payback: tidak balik modal pada harga dasar</>
                  ) : (
                    <>
                      Payback (harga dasar): <strong>±{economics.paybackPointYears} thn</strong>{" "}
                      (rentang {economics.paybackRangeYears[0]}–{economics.paybackRangeYears[1]}{" "}
                      thn, ketidakpastian TCI)
                    </>
                  )}{" "}
                  ·{" "}
                  {economics.baseRoiPct !== undefined
                    ? `ROI: ${economics.baseRoiPct}% · IRR: ${economics.baseIrrPct}%`
                    : `ROI: ${economics.roiRangePct[0]}–${economics.roiRangePct[1]}% · IRR: ${economics.irrRangePct[0]}–${economics.irrRangePct[1]}%`}{" "}
                  · BEP:{" "}
                  {economics.bepReached === false ? "tidak tercapai" : `${economics.bepPct}%`}
                  {economics.priceRiskWarning && (
                    <span className="mt-1 block font-semibold text-[#92400e]">
                      ⚠ {economics.priceRiskWarning}
                    </span>
                  )}
                </td>
                <td className="border border-[#dee1df] px-3 py-1.5">
                  Sensitivitas harga {productLabel} ±20%
                </td>
              </tr>
              {economics.productPriceRpPerKg !== undefined && (
                <tr className="bg-white">
                  <td className="border border-[#dee1df] px-3 py-1.5 font-semibold">
                    Basis Harga &amp; Jam Operasi
                  </td>
                  <td className="border border-[#dee1df] px-3 py-1.5">
                    Harga jual {productLabel}: Rp{" "}
                    {economics.productPriceRpPerKg.toLocaleString("id-ID")}/kg
                    {economics.feedPriceNote ? ` · Bahan baku: ${economics.feedPriceNote}` : ""}
                    {economics.operatingHoursPerYear
                      ? ` · ${economics.operatingHoursPerYear.toLocaleString("id-ID")} jam/tahun`
                      : ""}
                    {economics.annualSalesTonnes !== undefined
                      ? ` · volume jual ${economics.annualSalesTonnes.toLocaleString("id-ID")} t/th`
                      : ""}
                  </td>
                  <td className="border border-[#dee1df] px-3 py-1.5">
                    {economics.productPriceBadge?.source ?? "Data contoh"}
                  </td>
                </tr>
              )}
              {economics.batteryLimit && (
                <tr className="bg-[#f3f4f2]">
                  <td className="border border-[#dee1df] px-3 py-1.5 font-semibold">
                    Batas Pabrik (Battery Limit)
                  </td>
                  <td colSpan={2} className="border border-[#dee1df] px-3 py-1.5">
                    {economics.batteryLimit}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
          <p className="mt-1.5 text-[10px] text-[#5f6462]">{economics.costIndexNote}</p>
        </div>
      )}

      {/* Section 6: Locations, Literature & Unknowns */}
      <div className="mt-4 print-break-inside-avoid">
        <div className="bg-[#1e7a57] px-3 py-1 text-[11.5px] font-bold text-white">
          6. Kandidat Lokasi, Rujukan Literatur &amp; Hal yang Belum Diketahui
        </div>
        <table className="w-full border-collapse border border-[#dee1df]">
          <tbody>
            {locations && (
              <tr className="bg-white">
                <td className="w-[220px] border border-[#dee1df] px-3 py-1.5 font-semibold">
                  Kandidat Lokasi Teratas
                </td>
                <td className="border border-[#dee1df] px-3 py-1.5">
                  {locationScored
                    ? locations.candidates
                        .slice(0, 3)
                        .map(
                          (c, idx) =>
                            `${idx + 1}. ${c.name} (skor ${c.weightedScore}/100, ${c.distanceToSupplierKm} km ke pemasok ${
                              locations.supplierMaterial ?? "bahan baku"
                            })`
                        )
                        .join(" · ")
                    : locations.notScoredReason ??
                      "Skor lokasi belum dihitung untuk produk ini."}
                </td>
              </tr>
            )}
            <tr className="bg-[#f3f4f2]">
              <td className="border border-[#dee1df] px-3 py-1.5 font-semibold">
                Referensi Ilmiah Utama
              </td>
              <td className="border border-[#dee1df] px-3 py-1.5">
                {literature.papers
                  .slice(0, 3)
                  .map((p) => `${p.title} (${p.year ?? "n.d."})`)
                  .join(" | ") || "-"}
              </td>
            </tr>
            <tr className="bg-white">
              <td className="border border-[#dee1df] px-3 py-1.5 font-semibold">
                Yang Belum Kami Ketahui
              </td>
              <td className="border border-[#dee1df] px-3 py-1.5">
                <ul className="list-disc pl-4 space-y-0.5">
                  {conclusion.unknowns.map((u, i) => (
                    <li key={i}>{u}</li>
                  ))}
                </ul>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* TS Footer */}
      <div className="mt-4 flex items-center justify-between border-t border-[#1b1f1e] pt-2 text-[10px] text-[#5f6462]">
        <span>
          {result.projectId} · {result.epcReferral.disclosureText}
        </span>
        <span className="shrink-0 pl-3">
          FeasiPlant Screening Report · Designed by Sinnu Group (Tama)
        </span>
      </div>
    </div>
  );
}
