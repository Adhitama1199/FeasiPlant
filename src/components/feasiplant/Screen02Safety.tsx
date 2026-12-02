import React from "react";
import { SafetyScreeningResult } from "@/lib/feasiplant/types";
import { AbiraBubble } from "./BrandAssets";
import { SourcedTags } from "./SourcedBadges";

interface Screen02SafetyProps {
  safety: SafetyScreeningResult;
  onBackToInput: () => void;
  onContinueToProcess: () => void;
}

export function Screen02Safety({
  safety,
  onBackToInput,
  onContinueToProcess,
}: Screen02SafetyProps) {
  if (!safety.passed) {
    // 02b · Abira menolak
    return (
      <div className="flex flex-col gap-6">
        <div className="rounded-[16px] border border-[#fecaca] bg-white p-7">
          <div className="flex items-start gap-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#fef2f2] text-[18px] font-bold text-[#dc2626] border border-[#fecaca]">
              ✕
            </div>
            <div>
              <h2 className="text-[24px] font-bold text-[#1b1f1e]">
                Screening dihentikan di tahap saringan
              </h2>
              <p className="mt-1 text-[15px] text-[#5f6462]">
                Tidak ada simulasi dan tidak ada angka biaya untuk produk ini (
                <span className="font-semibold text-[#1b1f1e]">
                  {safety.productNormalized}
                </span>
                ).
              </p>
            </div>
          </div>

          <div className="mt-5">
            <AbiraBubble message={safety.abiraMessage} tone="danger" />
          </div>

          <div className="mt-5 rounded-[12px] border border-[#dee1df] bg-[#f8f9f8] p-4">
            <p className="text-[14px] font-bold text-[#1b1f1e]">Alasan</p>
            <ul className="mt-2 space-y-1.5 text-[14px] text-[#1b1f1e]">
              {safety.rejectionReasons.map((reason, idx) => (
                <li key={idx} className="flex gap-2">
                  <span className="text-[#dc2626]">•</span>
                  <span>{reason}</span>
                </li>
              ))}
            </ul>
            <div className="mt-3">
              <SourcedTags badge={safety.badge} />
            </div>
          </div>

          {/* Also show the 3 diagnostic cards */}
          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
            {safety.cards.map((card) => {
              const badgeColor =
                card.statusTone === "pass"
                  ? "bg-[#e3f5ec] text-[#1e7a57]"
                  : card.statusTone === "warn"
                  ? "bg-[#fef3c7] text-[#92400e]"
                  : "bg-[#fef2f2] text-[#b91c1c]";
              return (
                <div
                  key={card.id}
                  className="flex flex-col justify-between rounded-[12px] border border-[#dee1df] bg-white p-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-[15px] font-bold text-[#1b1f1e]">
                        {card.title}
                      </h3>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[12px] font-semibold ${badgeColor}`}
                      >
                        {card.statusLabel}
                      </span>
                    </div>
                    <p className="mt-2 text-[13.5px] leading-[1.45] text-[#5f6462]">
                      {card.summary}
                    </p>
                  </div>
                  <div className="mt-3">
                    <SourcedTags badge={card.badge} />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={onBackToInput}
              className="rounded-[10px] bg-[#1b1f1e] px-5 py-3 text-[14px] font-semibold text-white hover:bg-[#2d3331] transition-colors"
            >
              ← Coba produk lain
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 02 · Saringan lolos
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-[28px] font-bold text-[#1b1f1e]">
          Saringan keselamatan &amp; legalitas
        </h1>
        <p className="mt-1 text-[15px] text-[#5f6462]">
          Dicek lebih dulu, sebelum riset, simulasi, dan biaya.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        {safety.cards.map((card) => {
          const pillStyle =
            card.statusTone === "pass"
              ? "bg-[#e3f5ec] text-[#1e7a57]"
              : card.statusTone === "warn"
              ? "bg-[#fef3c7] text-[#92400e]"
              : "bg-[#fef2f2] text-[#b91c1c]";

          return (
            <div
              key={card.id}
              className="flex flex-col justify-between rounded-[14px] border border-[#dee1df] bg-white p-5"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-[16px] font-bold text-[#1b1f1e]">
                    {card.title}
                  </h2>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[12px] font-semibold ${pillStyle}`}
                  >
                    {card.statusLabel}
                  </span>
                </div>
                <p className="mt-3 text-[14px] leading-[1.45] text-[#5f6462]">
                  {card.summary}
                </p>
              </div>
              <div className="mt-4">
                <SourcedTags badge={card.badge} />
              </div>
            </div>
          );
        })}
      </div>

      <AbiraBubble
        message={safety.abiraMessage}
        tone={safety.caseSupported ? "mint" : "warn"}
      />

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={onBackToInput}
          className="rounded-[10px] border border-[#dee1df] bg-white px-5 py-3 text-[14px] font-semibold text-[#1b1f1e] hover:bg-[#f3f4f2] transition-colors"
        >
          ← Ubah input
        </button>
        <button
          type="button"
          onClick={onContinueToProcess}
          className="rounded-[10px] bg-[#1b1f1e] px-5 py-3 text-[14px] font-semibold text-white hover:bg-[#2d3331] transition-colors"
        >
          Lanjut ke proses &amp; riset →
        </button>
      </div>
    </div>
  );
}
