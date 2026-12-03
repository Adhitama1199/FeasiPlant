import React from "react";
import { DmeSimulationResult, FeasiPlantResult } from "@/lib/feasiplant/types";
import { BlockFlowDiagram } from "./BlockFlowDiagram";
import { SourcedTags } from "./SourcedBadges";

interface Screen04ResultsProps {
  result: FeasiPlantResult;
  simulation: DmeSimulationResult;
  onBack: () => void;
  onNext: () => void;
}

export function Screen04Results({
  result,
  simulation,
  onBack,
  onNext,
}: Screen04ResultsProps) {
  const { massBalance, validityCheck, energyDutiesKw } = simulation;
  const isDme =
    simulation.engineMode === "python_calibrated_rp" ||
    simulation.engineMode === "dwsim_mcp_live";

  const productLabel = simulation.productShortName || "DME";

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-[28px] font-bold text-[#1b1f1e]">
          Hasil simulasi &amp; pemeriksaan teknik
        </h1>
        <p className="mt-1 text-[15px] text-[#5f6462]">
          {simulation.engineMode === "dwsim_mcp_live"
            ? "Angka di bawah diambil langsung dari DWSIM MCP, bukan dari tebakan AI."
            : isDme
            ? "Angka di bawah dihitung deterministik oleh solver proses yang dikalibrasi terhadap pra-rancangan (RP DME) & DWSIM (bukan tebakan AI)."
            : `Neraca massa & energi dihitung deterministik oleh Solver Stoikiometri-Termodinamika untuk rute: ${
                simulation.routeTitle ?? result.safety.productNormalized
              }.`}
        </p>
      </div>

      {/* Step 10 Validity Warning Banner */}
      {validityCheck.hasWarning ? (
        <div className="flex items-start gap-3.5 rounded-[14px] border border-[#fcd34d] bg-[#fffbeb] px-5 py-4">
          <span className="text-[22px] leading-none text-[#d97706]">⚠</span>
          <div>
            <p className="text-[15px] font-bold text-[#92400e]">
              {validityCheck.warningTitle}
            </p>
            <p className="mt-1 text-[13.5px] leading-[1.45] text-[#78350f]">
              {validityCheck.warningDetail}
            </p>
          </div>
        </div>
      ) : (
        <div className="flex items-start gap-3.5 rounded-[14px] border border-[#6acca4] bg-[#e3f5ec] px-5 py-4">
          <span className="text-[18px] font-bold text-[#1e7a57]">✓</span>
          <div>
            <p className="text-[15px] font-bold text-[#1e7a57]">
              {validityCheck.warningTitle}
            </p>
            <p className="mt-0.5 text-[13.5px] text-[#1b1f1e]">
              {validityCheck.warningDetail}
            </p>
          </div>
        </div>
      )}

      {/* 3 Main Engineering Cards matching Figma */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        {/* Card 1: Neraca massa */}
        <div className="flex flex-col justify-between rounded-[14px] border border-[#dee1df] bg-white p-5">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[16px] font-bold text-[#1b1f1e]">
                Neraca massa
              </h2>
              <span className="rounded-full bg-[#e3f5ec] px-2.5 py-0.5 text-[12px] font-semibold text-[#1e7a57]">
                {massBalance.isClosed ? "Tertutup ✓" : "Periksa selisih"}
              </span>
            </div>

            <div className="mt-4 divide-y divide-[#eef0ef] text-[14px]">
              <div className="flex items-center justify-between py-2.5">
                <span className="text-[#5f6462]">Masuk (umpan segar)</span>
                <span className="font-semibold text-[#1b1f1e]">
                  {massBalance.freshFeedKgPerHr.toLocaleString("id-ID")} kg/jam
                </span>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <span className="text-[#5f6462]">Keluar (produk + samping)</span>
                <span className="font-semibold text-[#1b1f1e]">
                  {massBalance.totalOutKgPerHr.toLocaleString("id-ID")} kg/jam
                </span>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <span className="text-[#5f6462]">Selisih</span>
                <span className="font-semibold text-[#1e7a57]">
                  {massBalance.diffPct} %
                </span>
              </div>
            </div>
          </div>

          <div className="mt-4">
            <SourcedTags badge={simulation.badge} />
          </div>
        </div>

        {/* Card 2: Konversi */}
        <div className="flex flex-col justify-between rounded-[14px] border border-[#dee1df] bg-white p-5">
          <div>
            <h2 className="text-[16px] font-bold text-[#1b1f1e]">
              {isDme ? "Konversi metanol" : "Konversi reaktor (1-lintas)"}
            </h2>
            <p className="mt-2 text-[40px] font-bold leading-tight text-[#1b1f1e]">
              {simulation.methanolConversionSinglePassPct} %
            </p>
            <p className="mt-1.5 text-[13px] text-[#5f6462]">
              {simulation.catalystSummary ?? "Reaktor Fixed Bed R-01 (Al₂O₃·SiO₂)"},{" "}
              {simulation.enableRecycle
                ? `dengan daur ulang ${massBalance.recycleKgPerHr.toLocaleString(
                    "id-ID"
                  )} kg/jam.`
                : "1 kali lintas (tanpa daur ulang)."}
            </p>
            <p className="mt-1.5 text-[12.5px] font-medium text-[#1e7a57]">
              Kemurnian {productLabel}: {simulation.overallDmePurityWtPct}% berat (
              {massBalance.dmeProductKgPerHr.toLocaleString("id-ID")} kg/jam)
            </p>
          </div>
          <div className="mt-4">
            <SourcedTags badge={simulation.badge} />
          </div>
        </div>

        {/* Card 3: Kondisi operasi vs rentang model */}
        <div className="flex flex-col justify-between rounded-[14px] border border-[#dee1df] bg-white p-5">
          <div>
            <h2 className="text-[16px] font-bold text-[#1b1f1e]">
              Kondisi operasi vs rentang model
            </h2>
            <div className="mt-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-[12.5px] text-[#5f6462]">Suhu reaktor</p>
                  <p className="text-[16px] font-bold text-[#1b1f1e]">
                    {simulation.reactorTempC} °C
                  </p>
                </div>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[12px] font-semibold ${
                    validityCheck.tempInBercicRange
                      ? "bg-[#e3f5ec] text-[#1e7a57]"
                      : "bg-[#fef3c7] text-[#92400e]"
                  }`}
                >
                  {validityCheck.tempInBercicRange
                    ? "Dalam rentang literatur"
                    : isDme
                    ? "Di luar B&L (dalam RP)"
                    : "Di luar rentang literatur"}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-[12.5px] text-[#5f6462]">Tekanan reaktor</p>
                  <p className="text-[16px] font-bold text-[#1b1f1e]">
                    {simulation.reactorPressureBar} bar
                  </p>
                </div>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[12px] font-semibold ${
                    validityCheck.pressureInBercicRange
                      ? "bg-[#e3f5ec] text-[#1e7a57]"
                      : "bg-[#fef3c7] text-[#92400e]"
                  }`}
                >
                  {validityCheck.pressureInBercicRange
                    ? "Dalam rentang literatur"
                    : "Di luar rentang literatur"}
                </span>
              </div>
            </div>
            <p className="mt-3 text-[12px] text-[#5f6462]">
              {validityCheck.rpWindowNote}
            </p>
          </div>
          <div className="mt-4">
            <SourcedTags
              badge={{
                source:
                  validityCheck.referenceModelLabel ||
                  "Berčič & Levec (1992) + RP DME",
                confidence: isDme ? "tinggi" : "sedang",
                isExampleData: !isDme,
              }}
            />
          </div>
        </div>
      </div>

      {/* Block Flow Diagram */}
      <BlockFlowDiagram
        nodes={simulation.bfd.nodes}
        edges={simulation.bfd.edges}
        footnote={simulation.bfd.footnote}
        templateLabel={simulation.bfd.templateLabel ?? (isDme ? "DME (RP)" : undefined)}
        topologyLabel={
          simulation.bfd.topologyLabel ?? (isDme ? "Topologi RP / DWSIM Terstruktur" : undefined)
        }
        recycleFromLabel={
          simulation.bfd.recycleFromLabel ?? (isDme ? "Dari Kolom D-21" : undefined)
        }
        recycleToLabel={
          simulation.bfd.recycleToLabel ?? (isDme ? "Kembali ke Mixing Point (E-01)" : undefined)
        }
      />

      {/* Compact Stream & Energy Summary */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="rounded-[14px] border border-[#dee1df] bg-white p-5">
          <h3 className="text-[15px] font-bold text-[#1b1f1e]">
            Ringkasan Aliran Utama (Neraca Massa)
          </h3>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-[12.5px]">
              <thead>
                <tr className="border-b border-[#dee1df] text-[#5f6462]">
                  <th className="py-2 pr-2">Aliran</th>
                  <th className="py-2 pr-2">Laju (kg/jam)</th>
                  <th className="py-2 pr-2">T (°C)</th>
                  <th className="py-2">Komposisi utama</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eef0ef]">
                {simulation.streams.map((s) => (
                  <tr key={s.streamId}>
                    <td className="py-2 pr-2 font-medium text-[#1b1f1e]">
                      {s.streamId} · {s.name}
                    </td>
                    <td className="py-2 pr-2">
                      {s.massFlowKgPerHr.toLocaleString("id-ID")}
                    </td>
                    <td className="py-2 pr-2">{s.tempC}</td>
                    <td className="py-2 text-[#5f6462]">
                      {s.compositionText ??
                        `CH₃OH ${(s.compositionMassFrac.CH3OH * 100).toFixed(
                          1
                        )}% · DME ${(
                          s.compositionMassFrac.CH3OCH3 * 100
                        ).toFixed(1)}% · H₂O ${(
                          s.compositionMassFrac.H2O * 100
                        ).toFixed(1)}%`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-[14px] border border-[#dee1df] bg-white p-5">
          <h3 className="text-[15px] font-bold text-[#1b1f1e]">
            Beban Energi &amp; Utilitas Utama + Bahan Baku
          </h3>
          <div className="mt-3 grid grid-cols-2 gap-3 text-[13px]">
            <div className="rounded-[8px] bg-[#f8f9f8] p-3">
              <p className="text-[#5f6462]">Pra-pemanas / Penguap</p>
              <p className="font-bold text-[#1b1f1e]">
                {energyDutiesKw.vaporizerE01.toLocaleString("id-ID")} kW
              </p>
            </div>
            <div className="rounded-[8px] bg-[#f8f9f8] p-3">
              <p className="text-[#5f6462]">Heater Umpan</p>
              <p className="font-bold text-[#1b1f1e]">
                {energyDutiesKw.heaterE02.toLocaleString("id-ID")} kW
              </p>
            </div>
            <div className="rounded-[8px] bg-[#f8f9f8] p-3">
              <p className="text-[#5f6462]">Kebutuhan Steam Total</p>
              <p className="font-bold text-[#1b1f1e]">
                {energyDutiesKw.totalSteamKgPerHr.toLocaleString("id-ID")} kg/jam
              </p>
            </div>
            <div className="rounded-[8px] bg-[#f8f9f8] p-3">
              <p className="text-[#5f6462]">Air Pendingin Total</p>
              <p className="font-bold text-[#1b1f1e]">
                {energyDutiesKw.totalCoolingWaterKgPerHr.toLocaleString("id-ID")}{" "}
                kg/jam
              </p>
            </div>
          </div>
          {result.suppliers.map((sup) => (
            <div
              key={`${sup.supplierName}-${sup.material}`}
              className="mt-3 rounded-[8px] border border-[#eef0ef] p-3 text-[12.5px]"
            >
              <p className="font-semibold text-[#1b1f1e]">
                Pemasok Bahan Baku Acuan: {sup.supplierName}
              </p>
              <p className="text-[#5f6462]">
                {sup.material} · {sup.location} · {sup.referencePriceText}
              </p>
              <div className="mt-1.5">
                <SourcedTags badge={sup.badge} />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={onBack}
          className="rounded-[10px] border border-[#dee1df] bg-white px-5 py-3 text-[14px] font-semibold text-[#1b1f1e] hover:bg-[#f3f4f2]"
        >
          ← Kembali ke progres agen
        </button>
        <button
          type="button"
          onClick={onNext}
          className="rounded-[10px] bg-[#1b1f1e] px-5 py-3 text-[14px] font-semibold text-white hover:bg-[#2d3331]"
        >
          Lihat kesimpulan jujur &amp; PDF →
        </button>
      </div>
    </div>
  );
}
