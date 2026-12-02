import React from "react";
import { AbiraMascot } from "./AbiraMascot";

export function FeasiPlantLogo({ className = "h-[34px] w-[36px]" }: { className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src="/figma/logo.svg" alt="Logo FeasiPlant" className={className} width={36} height={34} />
  );
}

/** Hero mascot (Figma node 4:166 renders it at 220.8 × 230). */
export function AbiraMascotHero({ size = 230 }: { size?: number }) {
  return <AbiraMascot size={size} />;
}

/** Figma "Abira/Balon dialog" (node 6:570) — tail points up toward the mascot. */
export function AbiraDialogBalloon({ message }: { message: string }) {
  return (
    <div className="flex w-full flex-col items-center">
      <div className="relative -mb-[2px] h-[16px] w-[28px]">
        <div className="absolute bottom-1/4 left-[6.7%] right-[6.7%] top-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/figma/bubble-tail.svg" alt="" className="block size-full max-w-none" />
        </div>
      </div>
      <div className="w-full rounded-[16px] bg-[#e3f5ec] px-[18px] pb-[16px] pt-[14px]">
        <p className="text-[13px] font-bold text-[#1e7a57]">Abira</p>
        <p className="mt-1 text-[15px] leading-[1.4] text-[#1b1f1e]">{message}</p>
      </div>
    </div>
  );
}

/** Figma "Abira/Bubble" (node 1:18) — inline message with mascot avatar. */
export function AbiraBubble({
  message,
  tone = "mint",
}: {
  message: string;
  tone?: "mint" | "danger" | "warn";
}) {
  const styles =
    tone === "danger"
      ? "bg-[#fef2f2] border border-[#fecaca]"
      : tone === "warn"
      ? "bg-[#fffbeb] border border-[#fde68a]"
      : "bg-[#e3f5ec] border border-transparent";

  const titleColor =
    tone === "danger" ? "text-[#b91c1c]" : tone === "warn" ? "text-[#b45309]" : "text-[#1e7a57]";

  return (
    <div className={`flex items-start gap-3.5 rounded-[14px] px-4 py-3.5 ${styles}`}>
      <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#dee1df] bg-white">
        <AbiraMascot size={34} />
      </div>
      <div className="min-w-0 flex-1">
        <p className={`text-[13px] font-bold ${titleColor}`}>Abira</p>
        <p className="mt-0.5 text-[15px] leading-[1.4] text-[#1b1f1e]">{message}</p>
      </div>
    </div>
  );
}
