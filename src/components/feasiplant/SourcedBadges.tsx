import React from "react";
import { SourcedBadge } from "@/lib/feasiplant/types";

export function SourcedTags({ badge }: { badge: SourcedBadge }) {
  const confColor =
    badge.confidence === "tinggi"
      ? "bg-[#1e7a57]"
      : badge.confidence === "sedang"
      ? "bg-[#d97706]"
      : "bg-[#6b7280]";

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#dee1df] bg-[#f3f4f2] px-2 py-0.5 text-[11.5px] font-medium leading-snug text-[#5f6462]">
        <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${confColor}`} />
        <span>Sumber: {badge.source}</span>
      </span>
      <span className="inline-flex items-center rounded-[6px] border border-[#dee1df] bg-white px-2 py-0.5 text-[11px] font-medium text-[#5f6462] whitespace-nowrap">
        keyakinan {badge.confidence}
      </span>
      {badge.isExampleData && (
        <span className="inline-flex items-center rounded-[6px] border border-[#fcd34d] bg-[#fef3c7] px-2 py-0.5 text-[11.5px] font-semibold text-[#92400e] whitespace-nowrap">
          Data contoh
        </span>
      )}
    </div>
  );
}
