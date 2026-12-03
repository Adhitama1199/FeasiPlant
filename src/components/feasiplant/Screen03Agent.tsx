import React, { useEffect, useState } from "react";
import { FeasiPlantResult } from "@/lib/feasiplant/types";
import { AbiraBubble } from "./BrandAssets";
import { SourcedTags } from "./SourcedBadges";

interface Screen03AgentProps {
  result: FeasiPlantResult;
  onNext: () => void;
  onBack: () => void;
}

export function Screen03Agent({ result, onNext, onBack }: Screen03AgentProps) {
  const [revealedCount, setRevealedCount] = useState(1);

  useEffect(() => {
    setRevealedCount(1);
    const total = result.agentLogs.length;
    if (total <= 1) return;

    const timer = setInterval(() => {
      setRevealedCount((prev) => {
        if (prev >= total) {
          clearInterval(timer);
          return prev;
        }
        return prev + 1;
      });
    }, 320);

    return () => clearInterval(timer);
  }, [result.projectId, result.agentLogs.length]);

  const allDone = revealedCount >= result.agentLogs.length;

  // P7.2: judul hanya menyebut Semantic Scholar bila API itu benar-benar berjalan live.
  const paperSources = result.literature.papers.map(
    (p) => p.apiSource ?? (p.fromLiveApi ? "Semantic Scholar Live" : "Kurasi Tim")
  );
  const literatureTitle = paperSources.includes("Semantic Scholar Live")
    ? "Rujukan Literatur (Semantic Scholar)"
    : paperSources.includes("OpenAlex Live")
    ? "Rujukan Literatur (OpenAlex + Kurasi Tim)"
    : "Rujukan Literatur (Kurasi Tim)";

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-[28px] font-bold text-[#1b1f1e]">
          Abira sedang bekerja
        </h1>
        <p className="mt-1 text-[15px] text-[#5f6462]">
          Setiap langkah terlihat, jadi kamu tahu dari mana setiap angka berasal.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.45fr_1fr] lg:items-start">
        {/* Left: 7 Agent steps */}
        <div className="flex flex-col gap-2 rounded-[14px] border border-[#dee1df] bg-white p-5">
          {result.agentLogs.map((step, idx) => {
            const isRevealed = idx < revealedCount;
            const isCurrentlyRunning = idx === revealedCount - 1 && !allDone;

            let badgeText = "Menunggu";
            let badgeStyle = "bg-[#f3f4f2] text-[#5f6462]";
            let iconText = String(idx + 1);
            let iconStyle = "bg-[#dee1df] text-[#5f6462]";

            if (isCurrentlyRunning) {
              badgeText = "Berjalan";
              badgeStyle = "bg-[#e3f5ec] text-[#1e7a57]";
              iconText = "•••";
              iconStyle = "bg-[#6acca4] text-[#1b1f1e]";
            } else if (isRevealed) {
              if (step.status === "failed") {
                badgeText = "Terhenti";
                badgeStyle = "bg-[#fef2f2] text-[#b91c1c]";
                iconText = "✕";
                iconStyle = "bg-[#ef4444] text-white";
              } else if (step.status === "skipped") {
                badgeText = "Dilewati";
                badgeStyle = "bg-[#fef3c7] text-[#92400e]";
                iconText = "–";
                iconStyle = "bg-[#fcd34d] text-[#92400e]";
              } else {
                badgeText = "Selesai";
                badgeStyle = "bg-[#e3f5ec] text-[#1e7a57]";
                iconText = "✓";
                iconStyle = "bg-[#6acca4] text-[#1b1f1e]";
              }
            }

            return (
              <div
                key={step.id}
                className={`flex items-center gap-3.5 rounded-[10px] border px-3.5 py-3 transition-all ${
                  isCurrentlyRunning
                    ? "border-[#6acca4] bg-[#f4fbf7]"
                    : "border-[#eef0ef] bg-white"
                }`}
              >
                <div
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[12px] font-bold ${iconStyle}`}
                >
                  {iconText}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[14.5px] font-semibold text-[#1b1f1e]">
                    {step.title}
                  </p>
                  <p className="text-[12.5px] text-[#5f6462]">{step.subtitle}</p>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-0.5 text-[12px] font-semibold ${badgeStyle}`}
                >
                  {badgeText}
                </span>
              </div>
            );
          })}
        </div>

        {/* Right: Abira Bubble + Log Agen + Literature Preview */}
        <div className="flex flex-col gap-4">
          <AbiraBubble
            message={
              allDone
                ? result.safety.caseSupported
                  ? "Semua langkah teknis & ekonomi selesai dirangkai. Sekarang mari kita lihat neraca massa, validitas model, dan Block Flow Diagram-nya."
                  : "Riset literatur awal sudah selesai, tetapi aku tidak memaksakan simulasi karena template terkalibrasi produk ini belum tersedia."
                : "Aku sedang mencocokkan pustaka kasus terkurasi, mengumpulkan rujukan literatur, lalu menjalankan template simulasi..."
            }
          />

          <div className="rounded-[14px] border border-[#dee1df] bg-[#1b1f1e] p-4 text-[#e3f5ec]">
            <p className="text-[11.5px] font-bold uppercase tracking-wider text-[#6acca4]">
              LOG AGEN
            </p>
            <div className="mt-2.5 space-y-2 font-mono text-[12px]">
              {result.agentLogs.slice(0, revealedCount).map((step) => (
                <div key={step.id} className="truncate">
                  <span className="text-[#6acca4]">
                    {step.status === "failed" ? "✕" : step.status === "skipped" ? "–" : "✓"}
                  </span>{" "}
                  <span className="text-[#f3f4f2]">
                    {step.logCommand ?? step.title}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Literature & Supplier snapshot */}
          <div className="rounded-[14px] border border-[#dee1df] bg-white p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[13.5px] font-bold text-[#1b1f1e]">
                {literatureTitle}
              </p>
            </div>
            <ul className="mt-2.5 space-y-2">
              {result.literature.papers.slice(0, 3).map((paper) => (
                <li
                  key={paper.paperId}
                  className="rounded-[8px] border border-[#eef0ef] bg-[#f8f9f8] p-2.5 text-[12px]"
                >
                  <p className="font-semibold text-[#1b1f1e]">{paper.title}</p>
                  <p className="mt-0.5 text-[#5f6462]">
                    {paper.authors.join(", ")} ({paper.year ?? "n.d."}) ·{" "}
                    {paper.apiSource ??
                      (paper.fromLiveApi ? "Semantic Scholar Live" : "Kurasi Tim")}
                  </p>
                </li>
              ))}
            </ul>
            <div className="mt-3">
              <SourcedTags badge={result.literature.badge} />
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={onBack}
          className="rounded-[10px] border border-[#dee1df] bg-white px-5 py-3 text-[14px] font-semibold text-[#1b1f1e] hover:bg-[#f3f4f2]"
        >
          ← Kembali ke saringan
        </button>
        <button
          type="button"
          onClick={onNext}
          className="rounded-[10px] bg-[#1b1f1e] px-5 py-3 text-[14px] font-semibold text-white hover:bg-[#2d3331]"
        >
          {result.simulation
            ? "Lihat hasil teknik →"
            : "Lanjut ke kesimpulan →"}
        </button>
      </div>
    </div>
  );
}
