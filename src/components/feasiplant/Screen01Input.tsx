import React, { useState } from "react";
import { FeasiPlantInput } from "@/lib/feasiplant/types";
import { AbiraDialogBalloon, AbiraMascotHero } from "./BrandAssets";

interface Screen01InputProps {
  initialInput: FeasiPlantInput;
  isSubmitting: boolean;
  onSubmit: (input: FeasiPlantInput) => void;
}

export function Screen01Input({
  initialInput,
  isSubmitting,
  onSubmit,
}: Screen01InputProps) {
  const [productName, setProductName] = useState(initialInput.productName);
  const [capacityText, setCapacityText] = useState(
    initialInput.capacityValue.toLocaleString("id-ID")
  );
  const [capacityUnit, setCapacityUnit] = useState<
    FeasiPlantInput["capacityUnit"]
  >(initialInput.capacityUnit);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [reactorTempC, setReactorTempC] = useState<string>(
    initialInput.reactorTempC !== undefined
      ? String(initialInput.reactorTempC)
      : "285"
  );
  const [reactorPressureBar, setReactorPressureBar] = useState<string>(
    initialInput.reactorPressureBar !== undefined
      ? String(initialInput.reactorPressureBar)
      : "12"
  );
  const [enableRecycle, setEnableRecycle] = useState<boolean>(
    initialInput.enableRecycle ?? true
  );
  const [feedstockSource, setFeedstockSource] = useState<string>(
    initialInput.feedstockSource ?? ""
  );

  const parseCapacityNumber = (raw: string): number => {
    const cleaned = raw.replace(/\./g, "").replace(",", ".");
    const num = Number(cleaned);
    return Number.isFinite(num) && num > 0 ? num : 50000;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({
      productName: productName.trim() || "Dimetil eter (DME)",
      capacityValue: parseCapacityNumber(capacityText),
      capacityUnit,
      processRoute: "dehidrasi_metanol_alumina_silika",
      reactorTempC: showAdvanced ? Number(reactorTempC) || 285 : undefined,
      reactorPressureBar: showAdvanced
        ? Number(reactorPressureBar) || 12
        : undefined,
      enableRecycle: showAdvanced ? enableRecycle : true,
      feedstockSource: showAdvanced ? feedstockSource : undefined,
    });
  };

  const applyPreset = (preset: {
    product: string;
    cap: number;
    unit: FeasiPlantInput["capacityUnit"];
    temp?: number;
    press?: number;
    recycle?: boolean;
    openAdvanced?: boolean;
  }) => {
    setProductName(preset.product);
    setCapacityText(preset.cap.toLocaleString("id-ID"));
    setCapacityUnit(preset.unit);
    if (preset.temp !== undefined) setReactorTempC(String(preset.temp));
    if (preset.press !== undefined) setReactorPressureBar(String(preset.press));
    if (preset.recycle !== undefined) setEnableRecycle(preset.recycle);
    setShowAdvanced(Boolean(preset.openAdvanced));
  };

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_440px] lg:items-start">
      {/* Left column */}
      <div className="flex flex-col gap-5">
        <h1 className="text-[28px] font-bold leading-[1.3] text-[#1b1f1e] sm:text-[34px]">
          Uji kelayakan awal ide pabrik kimia, sebelum keluar uang besar
        </h1>
        <p className="text-[16px] leading-[1.45] text-[#5f6462] sm:text-[17px]">
          FeasiPlant menyaring idemu: keselamatan, legalitas, simulasi proses,
          dan kisaran biaya. Setiap angka punya label sumber.
        </p>

        <form
          onSubmit={handleSubmit}
          className="flex flex-col gap-4 rounded-[14px] border border-[#dee1df] bg-white p-6"
        >
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="productName"
              className="text-[13px] font-semibold text-[#1b1f1e]"
            >
              Produk yang ingin dibuat
            </label>
            <input
              id="productName"
              type="text"
              value={productName}
              onChange={(e) => setProductName(e.target.value)}
              placeholder="Contoh: Dimetil eter (DME)"
              className="w-full rounded-[10px] border border-[#dee1df] bg-white px-3.5 py-3 text-[15px] text-[#1b1f1e] outline-none focus:border-[#6acca4] focus:ring-2 focus:ring-[#e3f5ec]"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="capacityValue"
              className="text-[13px] font-semibold text-[#1b1f1e]"
            >
              Kapasitas produksi
            </label>
            <div className="flex items-center gap-2 rounded-[10px] border border-[#dee1df] bg-white px-3.5 py-2 focus-within:border-[#6acca4] focus-within:ring-2 focus-within:ring-[#e3f5ec]">
              <input
                id="capacityValue"
                type="text"
                value={capacityText}
                onChange={(e) => setCapacityText(e.target.value)}
                placeholder="50.000"
                className="min-w-0 flex-1 bg-transparent py-1 text-[15px] text-[#1b1f1e] outline-none"
              />
              <select
                aria-label="Satuan kapasitas"
                value={capacityUnit}
                onChange={(e) =>
                  setCapacityUnit(
                    e.target.value as FeasiPlantInput["capacityUnit"]
                  )
                }
                className="rounded-[6px] bg-[#f3f4f2] px-2.5 py-1.5 text-[13px] font-medium text-[#5f6462] outline-none cursor-pointer"
              >
                <option value="ton/tahun">ton/tahun</option>
                <option value="ton/hari">ton/hari</option>
                <option value="kg/jam">kg/jam</option>
              </select>
            </div>
          </div>

          <div>
            <button
              type="button"
              onClick={() => setShowAdvanced((v) => !v)}
              className="text-[14px] font-semibold text-[#1b1f1e] hover:text-[#1e7a57] transition-colors"
            >
              {showAdvanced ? "−" : "＋"} Atur proses, reaktor &amp; bahan baku
              (opsional)
            </button>

            {showAdvanced && (
              <div className="mt-3 grid grid-cols-1 gap-3 rounded-[10px] border border-[#dee1df] bg-[#f8f9f8] p-4 sm:grid-cols-2">
                <div className="flex flex-col gap-1">
                  <label className="text-[12px] font-semibold text-[#5f6462]">
                    Suhu Reaktor (°C)
                  </label>
                  <input
                    type="number"
                    value={reactorTempC}
                    onChange={(e) => setReactorTempC(e.target.value)}
                    className="rounded-[8px] border border-[#dee1df] bg-white px-3 py-2 text-[14px] text-[#1b1f1e]"
                  />
                  <span className="text-[11px] text-[#5f6462]">
                    Khusus DME · Basis RP: 285 °C (Berčič &amp; Levec: 290–360 °C)
                  </span>
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-[12px] font-semibold text-[#5f6462]">
                    Tekanan Reaktor (bar)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    value={reactorPressureBar}
                    onChange={(e) => setReactorPressureBar(e.target.value)}
                    className="rounded-[8px] border border-[#dee1df] bg-white px-3 py-2 text-[14px] text-[#1b1f1e]"
                  />
                  <span className="text-[11px] text-[#5f6462]">
                    Khusus DME · Basis RP: 12 bar (Berčič &amp; Levec: 1,5–2 bar)
                  </span>
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-[12px] font-semibold text-[#5f6462]">
                    Bahan Baku &amp; Sumber
                  </label>
                  <input
                    type="text"
                    value={feedstockSource}
                    onChange={(e) => setFeedstockSource(e.target.value)}
                    placeholder="Opsional · contoh DME: metanol pemasok lokal"
                    className="rounded-[8px] border border-[#dee1df] bg-white px-3 py-2 text-[14px] text-[#1b1f1e]"
                  />
                </div>
                <div className="flex items-center gap-2 pt-4">
                  <input
                    id="enableRecycle"
                    type="checkbox"
                    checked={enableRecycle}
                    onChange={(e) => setEnableRecycle(e.target.checked)}
                    className="h-4 w-4 accent-[#1e7a57]"
                  />
                  <label
                    htmlFor="enableRecycle"
                    className="text-[13px] font-medium text-[#1b1f1e]"
                  >
                    Aktifkan daur ulang umpan (DME: metanol Aliran 21)
                  </label>
                </div>
              </div>
            )}
          </div>

          <p className="text-[13px] leading-[1.45] text-[#5f6462]">
            Boleh dikosongkan. Abira akan memilih default yang masuk akal dan
            menjelaskan alasannya dengan bahasa sederhana.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center justify-center rounded-[10px] bg-[#1b1f1e] px-5 py-3 text-[15px] font-semibold text-white hover:bg-[#2d3331] disabled:opacity-60 transition-colors"
            >
              {isSubmitting ? "Menjalankan screening..." : "Mulai screening →"}
            </button>
          </div>
        </form>

        {/* Quick demo presets for effortless presentation / Demo Day */}
        <div className="rounded-[12px] border border-[#dee1df] bg-white/80 p-3.5">
          <p className="text-[12px] font-semibold uppercase tracking-wide text-[#5f6462]">
            Contoh uji cepat untuk demo:
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() =>
                applyPreset({
                  product: "Dimetil eter (DME)",
                  cap: 27000,
                  unit: "ton/tahun",
                  temp: 285,
                  press: 12,
                  recycle: true,
                })
              }
              className="rounded-[8px] border border-[#b9e6d2] bg-[#e3f5ec] px-3 py-1.5 text-[12px] font-semibold text-[#1e7a57] hover:bg-[#d2efe0]"
            >
              DME 27.000 TPA (Basis RP)
            </button>
            <button
              type="button"
              onClick={() =>
                applyPreset({
                  product: "Dimetil eter (DME)",
                  cap: 50000,
                  unit: "ton/tahun",
                  temp: 310,
                  press: 2,
                  recycle: true,
                  openAdvanced: true,
                })
              }
              className="rounded-[8px] border border-[#dee1df] bg-white px-3 py-1.5 text-[12px] font-medium text-[#1b1f1e] hover:bg-[#f3f4f2]"
            >
              DME 50.000 TPA (310°C, 2 bar)
            </button>
            <button
              type="button"
              onClick={() =>
                applyPreset({
                  product: "Etil Asetat",
                  cap: 30000,
                  unit: "ton/tahun",
                })
              }
              className="rounded-[8px] border border-[#dee1df] bg-white px-3 py-1.5 text-[12px] font-medium text-[#1b1f1e] hover:bg-[#f3f4f2]"
            >
              Produk Lain: Etil Asetat 30.000 TPA
            </button>
            <button
              type="button"
              onClick={() =>
                applyPreset({
                  product: "Tri Nitro Toluena",
                  cap: 20000,
                  unit: "ton/tahun",
                })
              }
              className="rounded-[8px] border border-[#fecaca] bg-[#fef2f2] px-3 py-1.5 text-[12px] font-semibold text-[#b91c1c] hover:bg-[#fee2e2]"
            >
              Uji Penolakan: Tri Nitro Toluena (TNT)
            </button>
            <button
              type="button"
              onClick={() =>
                applyPreset({
                  product: "Asetat Anhidrida",
                  cap: 10000,
                  unit: "ton/tahun",
                })
              }
              className="rounded-[8px] border border-[#fecaca] bg-[#fef2f2] px-3 py-1.5 text-[12px] font-semibold text-[#b91c1c] hover:bg-[#fee2e2]"
            >
              Uji Penolakan: Asetat Anhidrida
            </button>
            <button
              type="button"
              onClick={() =>
                applyPreset({
                  product: "Bahan bakar dari air murni saja",
                  cap: 10000,
                  unit: "ton/tahun",
                })
              }
              className="rounded-[8px] border border-[#fecaca] bg-[#fef2f2] px-3 py-1.5 text-[12px] font-semibold text-[#b91c1c] hover:bg-[#fee2e2]"
            >
              Uji Penolakan: Kimia Tidak Terbukti
            </button>
          </div>
        </div>
      </div>

      {/* Right column: Abira mascot + balloon + What you get */}
      <div className="flex flex-col items-center">
        <AbiraMascotHero size={230} />
        <AbiraDialogBalloon message='Halo, aku Abira. Aku bantu cek apakah ide pabrikmu masuk akal. Kesimpulan terbaikku selalu "tampak layak, perlu dicek insinyur", karena aku bukan pengganti insinyur.' />

        <div className="mt-5 w-full rounded-[14px] border border-[#dee1df] bg-white p-5">
          <p className="text-[15px] font-bold text-[#1b1f1e]">
            Yang kamu dapat
          </p>
          <div className="mt-3.5 flex flex-col gap-3.5">
            <div className="flex items-start gap-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] bg-[#e3f5ec] text-[15px]">
                🛡
              </div>
              <div>
                <p className="text-[14px] font-semibold text-[#1b1f1e]">
                  Saringan keselamatan &amp; legalitas
                </p>
                <p className="text-[13px] text-[#5f6462]">
                  Dicek sebelum simulasi dan biaya
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] bg-[#e3f5ec] text-[15px]">
                ⚗
              </div>
              <div>
                <p className="text-[14px] font-semibold text-[#1b1f1e]">
                  Solver proses yang dikalibrasi terhadap pra-rancangan &amp; DWSIM
                </p>
                <p className="text-[13px] text-[#5f6462]">
                  Neraca massa dan pemeriksaan validitas model
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] bg-[#e3f5ec] text-[15px]">
                📄
              </div>
              <div>
                <p className="text-[14px] font-semibold text-[#1b1f1e]">
                  Ringkasan bersumber
                </p>
                <p className="text-[13px] text-[#5f6462]">
                  Web interaktif + PDF Technical Spec, dengan daftar hal yang
                  belum diketahui
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
