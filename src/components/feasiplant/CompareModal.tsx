import React from "react";
import { FeasiPlantResult } from "@/lib/feasiplant/types";

interface CompareModalProps {
  history: FeasiPlantResult[];
  onClose: () => void;
  onSelectProject: (item: FeasiPlantResult) => void;
}

export function CompareModal({
  history,
  onClose,
  onSelectProject,
}: CompareModalProps) {
  const compared = history.slice(0, 3);

  return (
    <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="max-h-[90vh] w-full max-w-[1000px] overflow-y-auto rounded-[16px] border border-[#dee1df] bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-[20px] font-bold text-[#1b1f1e]">
              Perbandingan Berdampingan Skenario Screening
            </h2>
            <p className="text-[13px] text-[#5f6462]">
              Membandingkan hingga 3 hasil screening terakhir dalam sesi ini.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-[8px] border border-[#dee1df] px-3 py-1.5 text-[13px] font-semibold text-[#1b1f1e] hover:bg-[#f3f4f2]"
          >
            Tutup ✕
          </button>
        </div>

        <div className="mt-5 overflow-x-auto">
          <table className="w-full border-collapse text-left text-[13px]">
            <thead>
              <tr className="border-b border-[#dee1df] bg-[#f8f9f8]">
                <th className="p-3 text-[#5f6462]">Metrik</th>
                {compared.map((item) => (
                  <th key={item.projectId} className="p-3 text-[#1b1f1e]">
                    <div className="font-bold">{item.safety.productNormalized}</div>
                    <div className="text-[11.5px] font-normal text-[#5f6462]">
                      {item.capacityTpa.toLocaleString("id-ID")} TPA ·{" "}
                      {item.simulation
                        ? `${item.simulation.reactorTempC}°C / ${item.simulation.reactorPressureBar} bar`
                        : "Dihentikan"}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#eef0ef]">
              <tr>
                <td className="p-3 font-semibold text-[#5f6462]">Status Akhir</td>
                {compared.map((item) => (
                  <td key={item.projectId} className="p-3 font-bold">
                    {item.conclusion.verdictBadge}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-3 font-semibold text-[#5f6462]">Umpan Metanol</td>
                {compared.map((item) => (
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
                <td className="p-3 font-semibold text-[#5f6462]">Konversi / Recycle</td>
                {compared.map((item) => (
                  <td key={item.projectId} className="p-3">
                    {item.simulation
                      ? `${item.simulation.methanolConversionSinglePassPct}% (${
                          item.simulation.enableRecycle ? "Recycle ON" : "Once-through"
                        })`
                      : "—"}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-3 font-semibold text-[#5f6462]">Rentang TCI (Kelas 5)</td>
                {compared.map((item) => (
                  <td key={item.projectId} className="p-3">
                    {item.economics
                      ? `Rp ${item.economics.tciRangeClass5BillionRp[0]}–${item.economics.tciRangeClass5BillionRp[1]} M`
                      : "—"}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-3 font-semibold text-[#5f6462]">Payback / IRR</td>
                {compared.map((item) => (
                  <td key={item.projectId} className="p-3">
                    {item.economics
                      ? `${item.economics.paybackRangeYears[0]}–${item.economics.paybackRangeYears[1]} thn · IRR ${item.economics.irrRangePct[0]}–${item.economics.irrRangePct[1]}%`
                      : "—"}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-3 font-semibold text-[#5f6462]">Aksi</td>
                {compared.map((item) => (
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
      </div>
    </div>
  );
}
