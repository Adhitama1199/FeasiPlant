import React from "react";
import { BfdEdge, BfdNode } from "@/lib/feasiplant/types";

interface BlockFlowDiagramProps {
  nodes: BfdNode[];
  edges: BfdEdge[];
  footnote: string;
  /** Label template aktif (mis. "DME (RP)", "Amonia"). Tanpa label → teks netral. */
  templateLabel?: string;
  topologyLabel?: string;
  recycleFromLabel?: string;
  recycleToLabel?: string;
}

export function BlockFlowDiagram({
  nodes,
  edges,
  footnote,
  templateLabel,
  topologyLabel,
  recycleFromLabel,
  recycleToLabel,
}: BlockFlowDiagramProps) {
  const recycleEdge = edges.find((e) => e.isRecycle);

  return (
    <div className="rounded-[14px] border border-[#dee1df] bg-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-[15px] font-bold text-[#1b1f1e]">
          Block Flow Diagram (otomatis dari template proses
          {templateLabel ? ` ${templateLabel}` : ""})
        </h3>
        <span className="rounded-[6px] bg-[#e3f5ec] px-2.5 py-0.5 text-[11.5px] font-semibold text-[#1e7a57]">
          {topologyLabel ?? "Topologi template proses"}
        </span>
      </div>

      {/* Main process line */}
      <div className="mt-4 overflow-x-auto pb-2">
        <div className="flex min-w-[780px] items-center justify-between gap-2">
          {nodes.map((node, index) => {
            const outEdge = edges.find((e) => e.from === node.id && !e.isRecycle);
            return (
              <React.Fragment key={node.id}>
                <div
                  className={`flex-1 rounded-[10px] border px-3 py-2.5 text-center ${
                    node.highlight
                      ? "border-[#6acca4] bg-[#e3f5ec]"
                      : "border-[#dee1df] bg-[#f8f9f8]"
                  }`}
                >
                  <p className="text-[10.5px] font-bold uppercase tracking-wider text-[#1e7a57]">
                    {node.code}
                  </p>
                  <p className="mt-0.5 text-[13px] font-semibold text-[#1b1f1e]">
                    {node.label}
                  </p>
                  <p className="mt-0.5 text-[11.5px] text-[#5f6462]">
                    {node.sublabel}
                  </p>
                </div>

                {index < nodes.length - 1 && (
                  <div className="flex flex-col items-center px-1 text-[#5f6462]">
                    <span className="text-[10px] font-medium whitespace-nowrap">
                      {outEdge ? `${outEdge.flowKgPerHr.toLocaleString("id-ID")} kg/j` : ""}
                    </span>
                    <span className="text-[16px] leading-none font-bold text-[#1e7a57]">
                      →
                    </span>
                  </div>
                )}
              </React.Fragment>
            );
          })}
        </div>

        {/* Recycle return arrow visualization */}
        {recycleEdge && (
          <div className="mt-2.5 flex min-w-[780px] items-center justify-center">
            <div className="flex w-[64%] items-center justify-between rounded-b-[10px] border-x-2 border-b-2 border-dashed border-[#6acca4] px-4 py-1.5 text-[11.5px] text-[#1e7a57]">
              <span className="font-semibold">↖ {recycleToLabel ?? "Kembali ke umpan"}</span>
              <span className="font-medium">
                {recycleEdge.streamLabel}:{" "}
                <strong>{recycleEdge.flowKgPerHr.toLocaleString("id-ID")} kg/jam</strong>
              </span>
              <span className="font-semibold">{recycleFromLabel ?? "Dari unit pemisahan"} ↙</span>
            </div>
          </div>
        )}
      </div>

      <p className="mt-3 text-[12.5px] text-[#5f6462]">{footnote}</p>
    </div>
  );
}
