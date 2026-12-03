"use client";

import React, { useEffect, useState } from "react";
import { CompareModal } from "@/components/feasiplant/CompareModal";
import { Navbar } from "@/components/feasiplant/Navbar";
import { Screen01Input } from "@/components/feasiplant/Screen01Input";
import { Screen02Safety } from "@/components/feasiplant/Screen02Safety";
import { Screen03Agent } from "@/components/feasiplant/Screen03Agent";
import { Screen04Results } from "@/components/feasiplant/Screen04Results";
import { Screen05Conclusion } from "@/components/feasiplant/Screen05Conclusion";
import { ScreenStep, Stepper } from "@/components/feasiplant/Stepper";
import { TechnicalReportPdf } from "@/components/feasiplant/TechnicalReportPdf";
import { FeasiPlantInput, FeasiPlantResult } from "@/lib/feasiplant/types";

const HISTORY_STORAGE_KEY = "feasiplant_screening_history_v2";

const DEFAULT_INPUT: FeasiPlantInput = {
  productName: "Dimetil eter (DME)",
  capacityValue: 50000,
  capacityUnit: "ton/tahun",
  processRoute: "dehidrasi_metanol_alumina_silika",
  reactorTempC: 285,
  reactorPressureBar: 12,
  enableRecycle: true,
};

function isSameScenarioSignature(a: FeasiPlantResult, b: FeasiPlantResult): boolean {
  return (
    a.safety.productNormalized.toLowerCase() ===
      b.safety.productNormalized.toLowerCase() &&
    a.capacityTpa === b.capacityTpa &&
    a.simulation?.reactorTempC === b.simulation?.reactorTempC &&
    a.simulation?.reactorPressureBar === b.simulation?.reactorPressureBar &&
    a.simulation?.enableRecycle === b.simulation?.enableRecycle
  );
}

export default function HomePage() {
  const [currentStep, setCurrentStep] = useState<ScreenStep>(1);
  const [maxReachedStep, setMaxReachedStep] = useState<ScreenStep>(1);
  const [visitedSteps, setVisitedSteps] = useState<ScreenStep[]>([1]);
  const [activeInput, setActiveInput] = useState<FeasiPlantInput>(DEFAULT_INPUT);
  const [result, setResult] = useState<FeasiPlantResult | null>(null);
  const [history, setHistory] = useState<FeasiPlantResult[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showPdfPreview, setShowPdfPreview] = useState(false);
  const [showCompare, setShowCompare] = useState(false);

  // Load saved history from localStorage on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem(HISTORY_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) setHistory(parsed.slice(0, 6));
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  // P7.1: catat setiap langkah yang benar-benar dibuka pengguna.
  useEffect(() => {
    setVisitedSteps((prev) => (prev.includes(currentStep) ? prev : [...prev, currentStep]));
  }, [currentStep]);

  const persistHistory = (next: FeasiPlantResult[]) => {
    setHistory(next);
    try {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  };

  const handleDeleteHistoryItem = (projectId: string) => {
    const filtered = history.filter((h) => h.projectId !== projectId);
    persistHistory(filtered);
  };

  const handleClearAllHistory = () => {
    persistHistory([]);
    setShowCompare(false);
  };

  const handleRunScreening = async (input: FeasiPlantInput) => {
    setIsSubmitting(true);
    setErrorMsg(null);
    setActiveInput(input);
    setShowPdfPreview(false);

    try {
      const res = await fetch("/api/screen", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Gagal menjalankan screening.");
      }

      const typed = data as FeasiPlantResult;
      setResult(typed);

      // Deduplicate identical scenario signatures so running the same input twice replaces the duplicate
      const withoutDup = history.filter((h) => !isSameScenarioSignature(h, typed));
      persistHistory([typed, ...withoutDup].slice(0, 5));

      setVisitedSteps([1, 2]);
      setCurrentStep(2);

      if (!typed.safety.passed) {
        setMaxReachedStep(2);
      } else {
        setMaxReachedStep(5);
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Terjadi kesalahan koneksi."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetNewProject = () => {
    setCurrentStep(1);
    setMaxReachedStep(1);
    setVisitedSteps([1]);
    setResult(null);
    setShowPdfPreview(false);
    setErrorMsg(null);
  };

  const handleSelectFromHistory = (item: FeasiPlantResult) => {
    setResult(item);
    setActiveInput(item.input);
    setShowPdfPreview(false);
    if (!item.safety.passed) {
      setMaxReachedStep(2);
      setVisitedSteps([1, 2]);
      setCurrentStep(2);
    } else {
      setMaxReachedStep(5);
      setVisitedSteps([1, 5]);
      setCurrentStep(5);
    }
  };

  const handleDownloadPdf = () => {
    window.print();
  };

  const contextLabel =
    currentStep === 1 || !result
      ? "Proyek baru"
      : `${result.safety.productNormalized} · ${result.capacityTpa.toLocaleString(
          "id-ID"
        )} TPA`;

  return (
    <div className="flex min-h-screen flex-col bg-[#f3f4f2]">
      <Navbar
        contextLabel={contextLabel}
        historyCount={history.length}
        onOpenCompare={() => setShowCompare(true)}
        onResetNewProject={handleResetNewProject}
      />

      <main className="no-print mx-auto w-full max-w-[1280px] flex-1 px-4 pb-8 pt-8 sm:px-10">
        <div className="mb-7">
          <Stepper
            currentStep={currentStep}
            rejectedAtStep2={Boolean(result && !result.safety.passed)}
            maxReachedStep={maxReachedStep}
            visitedSteps={visitedSteps}
            onSelectStep={(step) =>
              setCurrentStep(step === 4 && result && !result.simulation ? 5 : step)
            }
          />
        </div>

        {errorMsg && (
          <div className="mb-5 rounded-[12px] border border-[#fecaca] bg-[#fef2f2] px-4 py-3 text-[14px] text-[#b91c1c]">
            {errorMsg}
          </div>
        )}

        {currentStep === 1 && (
          <Screen01Input
            initialInput={activeInput}
            isSubmitting={isSubmitting}
            onSubmit={handleRunScreening}
          />
        )}

        {currentStep === 2 && result && (
          <Screen02Safety
            safety={result.safety}
            onBackToInput={() => setCurrentStep(1)}
            onContinueToProcess={() => setCurrentStep(3)}
          />
        )}

        {currentStep === 3 && result && (
          <Screen03Agent
            result={result}
            onBack={() => setCurrentStep(2)}
            onNext={() => setCurrentStep(result.simulation ? 4 : 5)}
          />
        )}

        {currentStep === 4 && result && result.simulation && (
          <Screen04Results
            result={result}
            simulation={result.simulation}
            onBack={() => setCurrentStep(3)}
            onNext={() => setCurrentStep(5)}
          />
        )}

        {currentStep === 5 && result && (
          <Screen05Conclusion
            result={result}
            onBack={() => setCurrentStep(result.simulation ? 4 : 3)}
            onDownloadPdf={handleDownloadPdf}
            onTogglePdfPreview={() => setShowPdfPreview((v) => !v)}
            showPdfPreview={showPdfPreview}
            onResetNewProject={handleResetNewProject}
          />
        )}

        {/* On-screen preview of the Technical Specification PDF (scrolls horizontally on narrow mobile screens) */}
        {currentStep === 5 && result && showPdfPreview && (
          <div className="mt-8 rounded-[14px] border border-[#dee1df] bg-white p-4 shadow-sm sm:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[#dee1df] pb-3">
              <p className="text-[13px] font-bold uppercase tracking-wide text-[#1e7a57]">
                Pratinjau Dokumen PDF (Gaya Technical Specification)
              </p>
              <button
                type="button"
                onClick={handleDownloadPdf}
                className="rounded-[8px] bg-[#1b1f1e] px-3.5 py-1.5 text-[12.5px] font-semibold text-white hover:bg-[#2d3331]"
              >
                Cetak / Simpan sebagai PDF
              </button>
            </div>
            <div className="overflow-x-auto pb-2">
              <TechnicalReportPdf result={result} />
            </div>
          </div>
        )}
      </main>

      <footer className="no-print mx-auto w-full max-w-[1280px] px-4 pb-5 pt-2 text-right text-[12.5px] font-medium text-[#5f6462] sm:px-10">
        Designed by Sinnu Group (Tama)
      </footer>

      {/* Dedicated print-only root so PDF output is pure TS datasheet */}
      {result && (
        <div className="print-only">
          <TechnicalReportPdf result={result} />
        </div>
      )}

      {showCompare && (
        <CompareModal
          history={history}
          onClose={() => setShowCompare(false)}
          onSelectProject={handleSelectFromHistory}
          onDeleteItem={handleDeleteHistoryItem}
          onClearAll={handleClearAllHistory}
        />
      )}
    </div>
  );
}
