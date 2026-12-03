import React from "react";

export type ScreenStep = 1 | 2 | 3 | 4 | 5;

interface StepperProps {
  currentStep: ScreenStep;
  rejectedAtStep2?: boolean;
  maxReachedStep: ScreenStep;
  /** Langkah yang benar-benar sudah dibuka pengguna; hanya langkah ini yang diberi ✓. */
  visitedSteps?: ScreenStep[];
  onSelectStep: (step: ScreenStep) => void;
}

const STEPS: Array<{ step: ScreenStep; label: string }> = [
  { step: 1, label: "Input" },
  { step: 2, label: "Saringan" },
  { step: 3, label: "Proses" },
  { step: 4, label: "Hasil" },
  { step: 5, label: "Kesimpulan" },
];

export function Stepper({
  currentStep,
  rejectedAtStep2 = false,
  maxReachedStep,
  visitedSteps,
  onSelectStep,
}: StepperProps) {
  return (
    <nav aria-label="Tahapan screening" className="no-print flex flex-wrap items-center gap-2">
      {STEPS.map((item, idx) => {
        const isCurrent = item.step === currentStep;
        const isRejectedHere = rejectedAtStep2 && item.step === 2;
        // P7.1: ✓ hanya untuk langkah yang sudah dikunjungi (bukan sekadar terbuka).
        const isDone =
          !isRejectedHere &&
          !isCurrent &&
          (visitedSteps ? visitedSteps.includes(item.step) : item.step < currentStep);
        const canClick =
          item.step <= maxReachedStep && !(rejectedAtStep2 && item.step > 2);

        let pillClass =
          "bg-white border border-[#dee1df] text-[#5f6462]";
        let badgeClass = "bg-[#dee1df] text-[#5f6462]";
        let badgeContent: string = String(item.step);

        if (isRejectedHere) {
          pillClass = "bg-[#fef2f2] border border-[#fecaca] text-[#b91c1c]";
          badgeClass = "bg-[#ef4444] text-white";
          badgeContent = "✕";
        } else if (isCurrent) {
          pillClass = "bg-[#e3f5ec] border border-transparent text-[#1e7a57]";
          badgeClass = "bg-[#6acca4] text-[#1b1f1e]";
          badgeContent = String(item.step);
        } else if (isDone) {
          pillClass = "bg-white border border-[#b9e6d2] text-[#1e7a57]";
          badgeClass = "bg-[#e3f5ec] text-[#1e7a57]";
          badgeContent = "✓";
        }

        return (
          <React.Fragment key={item.step}>
            <button
              type="button"
              disabled={!canClick}
              onClick={() => canClick && onSelectStep(item.step)}
              className={`inline-flex items-center gap-2 rounded-full pl-2 pr-3 py-1.5 text-[13px] font-semibold transition-all ${pillClass} ${
                canClick ? "cursor-pointer hover:opacity-90" : "cursor-default opacity-80"
              }`}
            >
              <span
                className={`flex h-[22px] w-[22px] items-center justify-center rounded-full text-[11px] font-bold ${badgeClass}`}
              >
                {badgeContent}
              </span>
              <span>{item.label}</span>
            </button>
            {idx < STEPS.length - 1 && (
              <div className="hidden h-[2px] w-6 bg-[#dee1df] sm:block" />
            )}
          </React.Fragment>
        );
      })}
    </nav>
  );
}
