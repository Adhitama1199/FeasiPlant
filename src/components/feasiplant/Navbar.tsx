import React from "react";
import { FeasiPlantLogo } from "./BrandAssets";

interface NavbarProps {
  contextLabel: string;
  historyCount: number;
  onOpenCompare: () => void;
  onResetNewProject: () => void;
}

export function Navbar({
  contextLabel,
  historyCount,
  onOpenCompare,
  onResetNewProject,
}: NavbarProps) {
  return (
    <header className="no-print w-full border-b border-[#dee1df] bg-white">
      <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-10">
        <button
          type="button"
          onClick={onResetNewProject}
          className="flex items-center gap-2.5 text-left hover:opacity-90 transition-opacity"
        >
          <FeasiPlantLogo />
          <span className="text-[19px] font-bold leading-tight text-[#1b1f1e]">
            FeasiPlant
          </span>
          <span className="hidden text-[13px] text-[#5f6462] sm:inline">
            screening awal pabrik kimia
          </span>
        </button>

        <div className="flex flex-wrap items-center gap-2.5">
          {historyCount >= 1 && (
            <button
              type="button"
              onClick={onOpenCompare}
              className="rounded-[8px] border border-[#dee1df] bg-[#f3f4f2] px-3 py-1.5 text-[12.5px] font-semibold text-[#1b1f1e] hover:bg-[#e8eae7] transition-colors"
            >
              Riwayat &amp; Bandingkan ({historyCount})
            </button>
          )}

          <span className="text-[13px] font-medium text-[#5f6462]">
            {contextLabel}
          </span>

          {contextLabel !== "Proyek baru" && (
            <button
              type="button"
              onClick={onResetNewProject}
              className="rounded-[8px] border border-[#dee1df] bg-white px-3 py-1.5 text-[12.5px] font-semibold text-[#1b1f1e] hover:bg-[#f3f4f2] transition-colors"
            >
              + Proyek baru
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
