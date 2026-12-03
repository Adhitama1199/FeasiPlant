import React, { useState } from "react";
import { FeasiPlantResult } from "@/lib/feasiplant/types";
import { AbiraBubble } from "./BrandAssets";
import { SourcedTags } from "./SourcedBadges";

interface Screen05ConclusionProps {
  result: FeasiPlantResult;
  onBack: () => void;
  onDownloadPdf: () => void;
  onTogglePdfPreview: () => void;
  showPdfPreview: boolean;
  onResetNewProject: () => void;
}

export function Screen05Conclusion({
  result,
  onBack,
  onDownloadPdf,
  onTogglePdfPreview,
  showPdfPreview,
  onResetNewProject,
}: Screen05ConclusionProps) {
  const [activeTab, setActiveTab] = useState<"none" | "econ" | "loc" | "epc">(
    "none"
  );

  const { economics, locations, conclusion, epcReferral } = result;

  const productLabel = economics?.productLabel ?? "produk";
  const paybackNotReached = economics ? economics.paybackPointYears >= 99 : false;
  const hasBaseValues = economics?.baseRoiPct !== undefined;
  const locationScored =
    !!locations && locations.scored !== false && locations.candidates.length > 0;
  const hoursPerDay =
    economics?.operatingHoursPerYear && economics?.operatingDaysPerYear
      ? Math.round(economics.operatingHoursPerYear / economics.operatingDaysPerYear)
      : null;

  const badgeToneClass =
    conclusion.verdictTone === "feasible_needs_engineer"
      ? "bg-[#e3f5ec] text-[#1e7a57] border-[#b9e6d2]"
      : conclusion.verdictTone === "rejected"
      ? "bg-[#fef2f2] text-[#b91c1c] border-[#fecaca]"
      : "bg-[#fef3c7] text-[#92400e] border-[#fcd34d]";

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[28px] font-bold text-[#1b1f1e]">
          Ringkasan screening: {result.safety.productNormalized}{" "}
          {result.capacityTpa.toLocaleString("id-ID")} ton/tahun
        </h1>
        <span className="rounded-[6px] border border-[#dee1df] bg-white px-3 py-1 text-[12px] font-mono text-[#5f6462]">
          ID: {result.projectId}
        </span>
      </div>

      {/* Main Honest Conclusion Card */}
      <div className="rounded-[14px] border border-[#dee1df] bg-white p-6">
        <span
          className={`inline-flex items-center rounded-full border px-3.5 py-1 text-[12px] font-bold uppercase tracking-wider ${badgeToneClass}`}
        >
          {conclusion.verdictBadge}
        </span>

        <div className="mt-4">
          <AbiraBubble
            message={conclusion.narrative}
            tone={
              conclusion.verdictTone === "rejected"
                ? "danger"
                : conclusion.verdictTone === "caution"
                ? "warn"
                : "mint"
            }
          />
        </div>

        <ul className="mt-4 space-y-1.5 text-[13.5px] text-[#5f6462]">
          {conclusion.reasons.map((r, i) => (
            <li key={i} className="flex gap-2">
              <span className="font-bold text-[#1e7a57]">•</span>
              <span>{r}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* 3 Metric Cards matching Figma */}
      {economics && locations && (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {/* TCI */}
          <div className="flex flex-col justify-between rounded-[14px] border border-[#dee1df] bg-white p-5">
            <div>
              <p className="text-[13px] font-medium text-[#5f6462]">
                Estimasi investasi (TCI)
              </p>
              <p className="mt-1.5 text-[24px] font-bold text-[#1b1f1e]">
                Rp {economics.tciRangeClass5BillionRp[0].toLocaleString("id-ID")} s.d.{" "}
                {economics.tciRangeClass5BillionRp[1].toLocaleString("id-ID")} miliar
              </p>
              <p className="mt-1 text-[12.5px] text-[#5f6462]">
                Titik tengah: Rp {economics.tciPointBillionRp.toLocaleString("id-ID")} M · Kelas 5 AACE (−50% s.d. +100%: Rp{" "}
                {economics.tciAaceExtremeBillionRp[0]}–{economics.tciAaceExtremeBillionRp[1]} M)
              </p>
              {economics.batteryLimit && (
                <p className="mt-1.5 text-[12px] text-[#5f6462]">
                  <span className="font-semibold text-[#1b1f1e]">Batas pabrik:</span>{" "}
                  {economics.batteryLimit}
                </p>
              )}
            </div>
            <div className="mt-4 flex flex-col gap-2">
              <SourcedTags badge={economics.badge} />
              <button
                type="button"
                onClick={() => setActiveTab(activeTab === "econ" ? "none" : "econ")}
                className="text-left text-[12.5px] font-semibold text-[#1e7a57] hover:underline"
              >
                {activeTab === "econ"
                  ? "Tutup rincian ekonomi ▲"
                  : "Lihat rincian CAPEX/OPEX & sensitivitas ▼"}
              </button>
            </div>
          </div>

          {/* Payback + Sensitivity */}
          <div className="flex flex-col justify-between rounded-[14px] border border-[#dee1df] bg-white p-5">
            <div>
              <p className="text-[13px] font-medium text-[#5f6462]">
                Periode pengembalian &amp; IRR
              </p>
              <p className="mt-1.5 text-[24px] font-bold text-[#1b1f1e]">
                {paybackNotReached
                  ? "Tidak balik modal"
                  : `±${economics.paybackPointYears.toLocaleString("id-ID")} tahun`}
              </p>
              <p className="mt-1 text-[12.5px] text-[#5f6462]">
                {paybackNotReached
                  ? "Pada harga dasar, biaya produksi melampaui pendapatan."
                  : `Pada harga dasar · rentang ${economics.paybackRangeYears[0]}–${economics.paybackRangeYears[1]} tahun ${
                      economics.rangeBasisNote ? "(hanya ketidakpastian TCI)" : ""
                    }`}
              </p>
              <p className="mt-1 text-[12.5px] text-[#5f6462]">
                {hasBaseValues
                  ? `IRR: ${economics.baseIrrPct}% · ROI: ${economics.baseRoiPct}%`
                  : `IRR: ${economics.irrRangePct[0]}%–${economics.irrRangePct[1]}% · ROI: ${economics.roiRangePct[0]}%–${economics.roiRangePct[1]}%`}{" "}
                · BEP:{" "}
                {economics.bepReached === false ? "tidak tercapai" : `${economics.bepPct}%`}
              </p>
              {economics.priceRiskWarning && (
                <p className="mt-2 rounded-[8px] border border-[#fcd34d] bg-[#fffbeb] px-3 py-2 text-[12.5px] font-semibold text-[#92400e]">
                  ⚠ {economics.priceRiskWarning}
                </p>
              )}
            </div>
            <div className="mt-4 flex flex-col gap-2">
              <SourcedTags
                badge={{
                  source: `Model Kelas 5 FeasiPlant (sensitivitas harga ${productLabel} ±20%)`,
                  confidence: economics.badge.confidence,
                  isExampleData: economics.badge.isExampleData,
                }}
              />
              <button
                type="button"
                onClick={() => setActiveTab(activeTab === "econ" ? "none" : "econ")}
                className="text-left text-[12.5px] font-semibold text-[#1e7a57] hover:underline"
              >
                {activeTab === "econ"
                  ? "Tutup tabel sensitivitas ▲"
                  : "Lihat tabel sensitivitas ±20% ▼"}
              </button>
            </div>
          </div>

          {/* Locations */}
          <div className="flex flex-col justify-between rounded-[14px] border border-[#dee1df] bg-white p-5">
            <div>
              <p className="text-[13px] font-medium text-[#5f6462]">
                Kandidat lokasi
              </p>
              {locationScored ? (
                <>
                  <p className="mt-1.5 text-[22px] font-bold text-[#1b1f1e]">
                    {locations.candidates[0]?.name}
                  </p>
                  <p className="mt-1 text-[12.5px] text-[#5f6462]">
                    Skor {locations.candidates[0]?.weightedScore}/100 ·{" "}
                    {locations.candidates.length} kawasan industri dengan bobot terbuka
                    {locations.supplierMaterial
                      ? ` · jarak ke pemasok ${locations.supplierMaterial}`
                      : ""}
                  </p>
                </>
              ) : (
                <>
                  <p className="mt-1.5 text-[18px] font-bold text-[#1b1f1e]">
                    Skor lokasi belum dihitung untuk produk ini
                  </p>
                  <p className="mt-1 text-[12.5px] text-[#5f6462]">
                    {locations.notScoredReason ??
                      "Template belum punya data pemasok bahan baku utama."}
                  </p>
                </>
              )}
            </div>
            <div className="mt-4 flex flex-col gap-2">
              <SourcedTags badge={locations.badge} />
              {locationScored && (
                <button
                  type="button"
                  onClick={() => setActiveTab(activeTab === "loc" ? "none" : "loc")}
                  className="text-left text-[12.5px] font-semibold text-[#1e7a57] hover:underline"
                >
                  {activeTab === "loc"
                    ? "Tutup perbandingan lokasi ▲"
                    : "Lihat bobot & peringkat kawasan industri ▼"}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Expandable Detail Panels */}
      {activeTab === "econ" && economics && (
        <div className="rounded-[14px] border border-[#dee1df] bg-white p-5">
          <h3 className="text-[16px] font-bold text-[#1b1f1e]">
            Rincian Ekonomi Kelas 5 &amp; Analisis Sensitivitas (±20%)
          </h3>
          <div className="mt-3 grid grid-cols-2 gap-3 text-[13px] sm:grid-cols-4">
            <div className="rounded-[8px] bg-[#f8f9f8] p-3">
              <p className="text-[#5f6462]">Harga Peralatan</p>
              <p className="font-bold">Rp {economics.equipmentCostBillionRp} M</p>
            </div>
            <div className="rounded-[8px] bg-[#f8f9f8] p-3">
              <p className="text-[#5f6462]">FCI + WCI + Tambahan</p>
              <p className="font-bold">
                Rp {economics.fciBillionRp} + {economics.wciBillionRp} +{" "}
                {economics.additionalCostBillionRp} M
              </p>
            </div>
            <div className="rounded-[8px] bg-[#f8f9f8] p-3">
              <p className="text-[#5f6462]">Biaya Produksi / thn</p>
              <p className="font-bold">
                Rp {economics.annualProductionCostBillionRp} M
              </p>
            </div>
            <div className="rounded-[8px] bg-[#f8f9f8] p-3">
              <p className="text-[#5f6462]">Pendapatan Dasar / thn</p>
              <p className="font-bold">Rp {economics.annualRevenueBillionRp} M</p>
            </div>
          </div>

          {(economics.operatingHoursPerYear || economics.productPriceRpPerKg !== undefined) && (
            <div className="mt-3 space-y-2 rounded-[8px] bg-[#f8f9f8] p-3 text-[12.5px] text-[#5f6462]">
              {economics.operatingHoursPerYear && (
                <p>
                  <span className="font-semibold text-[#1b1f1e]">Basis jam operasi:</span>{" "}
                  {economics.operatingDaysPerYear && hoursPerDay
                    ? `${economics.operatingDaysPerYear} hari × ${hoursPerDay} jam = `
                    : ""}
                  {economics.operatingHoursPerYear.toLocaleString("id-ID")} jam/tahun (dipakai
                  sama untuk laju umpan, bahan baku, utilitas, dan pendapatan)
                  {economics.annualSalesTonnes !== undefined &&
                    ` · Volume jual: ${economics.annualSalesTonnes.toLocaleString("id-ID")} ton/tahun`}
                </p>
              )}
              {economics.productPriceRpPerKg !== undefined && (
                <div className="flex flex-wrap items-center gap-2">
                  <span>
                    <span className="font-semibold text-[#1b1f1e]">Harga jual {productLabel}:</span>{" "}
                    Rp {economics.productPriceRpPerKg.toLocaleString("id-ID")}/kg
                  </span>
                  {economics.productPriceBadge && (
                    <SourcedTags badge={economics.productPriceBadge} />
                  )}
                </div>
              )}
              {economics.feedPriceNote && (
                <div className="flex flex-wrap items-center gap-2">
                  <span>
                    <span className="font-semibold text-[#1b1f1e]">Harga bahan baku:</span>{" "}
                    {economics.feedPriceNote}
                  </span>
                  {economics.feedPriceBadge && <SourcedTags badge={economics.feedPriceBadge} />}
                </div>
              )}
              {economics.rangeBasisNote && <p>{economics.rangeBasisNote}</p>}
            </div>
          )}

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead>
                <tr className="border-b border-[#dee1df] text-[#5f6462]">
                  <th className="py-2 pr-3">Skenario Sensitivitas</th>
                  <th className="py-2 pr-3">Pendapatan (Rp M/thn)</th>
                  <th className="py-2 pr-3">Payback (thn)</th>
                  <th className="py-2 pr-3">ROI (%)</th>
                  <th className="py-2 pr-3">IRR (%)</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eef0ef]">
                {economics.sensitivity.map((s) => (
                  <tr key={s.label}>
                    <td className="py-2 pr-3 font-medium text-[#1b1f1e]">
                      {s.label}
                    </td>
                    <td className="py-2 pr-3">{s.annualRevenueBillionRp}</td>
                    <td className="py-2 pr-3">
                      {s.paybackYears >= 90 ? "> 20 (rugi)" : s.paybackYears}
                    </td>
                    <td className="py-2 pr-3">{s.roiPct}%</td>
                    <td className="py-2 pr-3">{s.irrPct}%</td>
                    <td className="py-2">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          s.viable && !s.isLoss
                            ? "bg-[#e3f5ec] text-[#1e7a57]"
                            : "bg-[#fef2f2] text-[#b91c1c]"
                        }`}
                      >
                        {s.isLoss ? "Rugi" : s.viable ? "Menarik" : "Risiko tinggi"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-[12px] text-[#5f6462]">{economics.costIndexNote}</p>
        </div>
      )}

      {activeTab === "loc" && locations && locationScored && (
        <div className="rounded-[14px] border border-[#dee1df] bg-white p-5">
          <h3 className="text-[16px] font-bold text-[#1b1f1e]">
            Peringkat Kandidat Kawasan Industri (Bobot Transparan)
          </h3>
          <p className="mt-1 text-[13px] text-[#5f6462]">
            Bobot perhitungan: Kedekatan Bahan Baku{" "}
            <strong>{locations.weights.feedstockProximity * 100}%</strong> · Akses
            Pelabuhan <strong>{locations.weights.portAccess * 100}%</strong> ·
            Kesiapan Utilitas{" "}
            <strong>{locations.weights.utilityReadiness * 100}%</strong> · Lahan
            &amp; Ekosistem{" "}
            <strong>{locations.weights.landEcosystem * 100}%</strong>.
            {locations.supplierReferenceName && (
              <>
                {" "}Acuan jarak bahan baku: <strong>{locations.supplierReferenceName}</strong>.
              </>
            )}
          </p>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead>
                <tr className="border-b border-[#dee1df] text-[#5f6462]">
                  <th className="py-2 pr-3">Kawasan Industri</th>
                  <th className="py-2 pr-3">
                    Jarak ke pemasok{locations.supplierMaterial ? ` ${locations.supplierMaterial}` : ""}
                  </th>
                  <th className="py-2 pr-3">Skor Total</th>
                  <th className="py-2">Catatan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eef0ef]">
                {locations.candidates.map((c) => (
                  <tr key={c.id}>
                    <td className="py-2.5 pr-3 font-semibold text-[#1b1f1e]">
                      {c.name}
                    </td>
                    <td className="py-2.5 pr-3">{c.distanceToSupplierKm} km</td>
                    <td className="py-2.5 pr-3 font-bold text-[#1e7a57]">
                      {c.weightedScore}
                    </td>
                    <td className="py-2.5 text-[#5f6462]">
                      {c.highlights}{" "}
                      {c.badge.isExampleData && (
                        <span className="ml-1 rounded bg-[#fef3c7] px-1.5 py-0.5 text-[10.5px] font-semibold text-[#92400e]">
                          Data contoh
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === "epc" && epcReferral.available && (
        <div className="rounded-[14px] border border-[#dee1df] bg-white p-5">
          <h3 className="text-[16px] font-bold text-[#1b1f1e]">
            Kontak Konsultan Insinyur Proses &amp; Mitra EPC
          </h3>
          <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
            {epcReferral.contacts.map((c) => (
              <div
                key={c.name}
                className="rounded-[10px] border border-[#dee1df] bg-[#f8f9f8] p-4"
              >
                <p className="text-[14px] font-bold text-[#1b1f1e]">{c.name}</p>
                <p className="mt-1 text-[13px] text-[#5f6462]">{c.specialty}</p>
                <p className="mt-1.5 text-[12px] font-medium text-[#1e7a57]">
                  Wilayah: {c.region} · {c.contactHint}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Yang belum kami ketahui */}
      <div className="rounded-[14px] border border-[#dee1df] bg-white p-5">
        <h2 className="text-[16px] font-bold text-[#1b1f1e]">
          Yang belum kami ketahui
        </h2>
        <ul className="mt-3 space-y-2 text-[14px] text-[#5f6462]">
          {conclusion.unknowns.map((item, idx) => (
            <li key={idx} className="flex gap-2">
              <span className="font-bold text-[#1b1f1e]">•</span>
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Action Buttons matching Figma */}
      <div className="flex flex-wrap items-center gap-3">
        {result.simulation && (
          <button
            type="button"
            onClick={onBack}
            className="rounded-[10px] border border-[#dee1df] bg-white px-5 py-3 text-[14px] font-semibold text-[#1b1f1e] hover:bg-[#f3f4f2]"
          >
            ← Kembali ke hasil teknik
          </button>
        )}
        <button
          type="button"
          onClick={onTogglePdfPreview}
          className="rounded-[10px] border border-[#dee1df] bg-white px-5 py-3 text-[14px] font-semibold text-[#1b1f1e] hover:bg-[#f3f4f2]"
        >
          {showPdfPreview ? "Tutup pratinjau dokumen TS" : "Pratinjau laporan TS"}
        </button>
        {epcReferral.available && (
          <button
            type="button"
            onClick={() => setActiveTab(activeTab === "epc" ? "none" : "epc")}
            className="rounded-[10px] border border-[#dee1df] bg-white px-5 py-3 text-[14px] font-semibold text-[#1b1f1e] hover:bg-[#f3f4f2]"
          >
            Hubungi insinyur / EPC
          </button>
        )}
        <button
          type="button"
          onClick={onDownloadPdf}
          className="rounded-[10px] bg-[#1b1f1e] px-5 py-3 text-[14px] font-semibold text-white hover:bg-[#2d3331]"
        >
          📄 Unduh laporan PDF (Gaya TS)
        </button>
        <button
          type="button"
          onClick={onResetNewProject}
          className="rounded-[10px] border border-[#b9e6d2] bg-[#e3f5ec] px-4 py-3 text-[14px] font-semibold text-[#1e7a57] hover:bg-[#d2efe0]"
        >
          + Uji ide lain
        </button>
      </div>

      {/* Referral Disclosure */}
      <p className="text-[12.5px] text-[#5f6462]">{epcReferral.disclosureText}</p>
    </div>
  );
}
