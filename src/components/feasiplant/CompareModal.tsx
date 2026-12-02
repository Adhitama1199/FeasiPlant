import React from "react";
import { FeasiPlantResult } from "@/lib/feasiplant/types";

interface CompareModalProps {
  history: FeasiPlantResult[];
  onClose: () => void;
  onSelectProject: (item: FeasiPlantResult) => void;
  onDeleteItem: (projectId: string) => void;
  onClearAll: () => void;
}

export function CompareModal({
  history,
  onClose,
  onSelectProject,
  onDeleteItem,
  onClearAll,
}: CompareModalProps) {
  return (
    <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="max-h-[90vh] w-full max-w-[1060px] overflow-y-auto rounded-[16px] border border-[#dee1df] bg-white p-6 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-[20px] font-bold text-[#1b1f1e]">
              Perbandingan Berdampingan &amp; Riwayat Screening
            </h2>
            <p className="text-[13px] text-[#5f6462]">
              Bandingkan metrik antar-skenario atau hapus riwayat yang tidak diperlukan.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {history.length > 0 && (
              <button
                type="button"
                onClick={onClearAll}
                className="rounded-[8px] border border-[#fecaca] bg-[#fef2f2] px-3 py-1.5 text-[12.5px] font-semibold text-[#b91c1c] hover:bg-[#fee2e2] transition-colors"
              >
                Hapus semua riwayat
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-[8px] border border-[#dee1df] px-3 py-1.5 text-[13px] font-semibold text-[#1b1f1e] hover:bg-[#f3f4f2]"
            >
              Tutup ✕
            </button>
          </div>
        </div>

        {history.length === 0 ? (
          <div className="mt-6 rounded-[12px] border border-[#dee1df] bg-[#f8f9f8] p-8 text-center text-[14px] text-[#5f6462]">
            Riwayat screening sudah kosong.
          </div>
        ) : (
          <div className="mt-5 overflow-x-auto">
            <table className="w-full border-collapse text-left text-[13px]">
              <thead>
                <tr className="border-b border-[#dee1df] bg-[#f8f9f8]">
                  <th className="w-[175px] p-3 text-[#5f6462]">Metrik</th>
                  {history.map((item) => (
                    <th key={item.projectId} className="min-w-[210px] p-3 text-[#1b1f1e]">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-bold">
                            {item.safety.productNormalized}
                          </div>
                          <div className="text-[11.5px] font-normal text-[#5f6462]">
                            {item.capacityTpa.toLocaleString("id-ID")} TPA ·{" "}
                            {item.simulation
                              ? `${item.simulation.reactorTempC}°C / ${item.simulation.reactorPressureBar} bar`
                              : "Dihentikan"}
                          </div>
                        </div>
                        <button
                          type="button"
                          title="Hapus skenario ini dari riwayat"
                          onClick={() => onDeleteItem(item.projectId)}
                          className="shrink-0 rounded-[6px] border border-[#fecaca] bg-white px-2 py-0.5 text-[11px] font-semibold text-[#b91c1c] hover:bg-[#fef2f2]"
                        >
                          Hapus ✕
                        </button>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eef0ef]">
                <tr>
                  <td className="p-3 font-semibold text-[#5f6462]">Status Akhir</td>
                  {history.map((item) => (
                    <td key={item.projectId} className="p-3 font-bold">
                      {item.conclusion.verdictBadge}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-3 font-semibold text-[#5f6462]">
                    Umpan Bahan Baku
                  </td>
                  {history.map((item) => (
                    <td key={item.projectId} className="p-3">
                      {item.simulation
                        ? `${item.simulation.massBalance.freshFeedKgPerHr.toLocaleString(
                            "id-ID"
                          )} kg/jam`
                        : "—"}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-3 font-semibold text-[#5f6462]">
                    Konversi / Recycle
                  </td>
                  {history.map((item) => (
                    <td key={item.projectId} className="p-3">
                      {item.simulation
                        ? `${item.simulation.methanolConversionSinglePassPct}% (${
                            item.simulation.enableRecycle
                              ? "Recycle ON"
                              : "Once-through"
                          })`
                        : "—"}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-3 font-semibold text-[#5f6462]">
                    Rentang TCI (Kelas 5)
                  </td>
                  {history.map((item) => (
                    <td key={item.projectId} className="p-3">
                      {item.economics
                        ? `Rp ${item.economics.tciRangeClass5BillionRp[0]}–${item.economics.tciRangeClass5BillionRp[1]} M`
                        : "—"}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-3 font-semibold text-[#5f6462]">Payback / IRR</td>
                  {history.map((item) => (
                    <td key={item.projectId} className="p-3">
                      {item.economics
                        ? item.economics.paybackPointYears >= 99
                          ? "Tidak balik modal"
                          : `±${item.economics.paybackPointYears} thn (harga dasar) · IRR ${
                              item.economics.baseIrrPct !== undefined
                                ? `${item.economics.baseIrrPct}%`
                                : `${item.economics.irrRangePct[0]}–${item.economics.irrRangePct[1]}%`
                            }${item.economics.priceRiskWarning ? " · ⚠ sensitif harga" : ""}`
                        : "—"}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-3 font-semibold text-[#5f6462]">Aksi</td>
                  {history.map((item) => (
                    <td key={item.projectId} className="p-3">
                      <button
                        type="button"
                        onClick={() => {
                          onSelectProject(item);
                          onClose();
                        }}
                        className="rounded-[8px] bg-[#e3f5ec] px-3 py-1.5 text-[12px] font-semibold text-[#1e7a57] hover:bg-[#d2efe0]"
                      >
                        Buka skenario ini
                      </button>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
