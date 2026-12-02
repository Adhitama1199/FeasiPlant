import { NextRequest, NextResponse } from "next/server";
import { runFeasiPlantPipeline } from "@/lib/feasiplant/orchestrator";
import { FeasiPlantInput } from "@/lib/feasiplant/types";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as Partial<FeasiPlantInput>;

    if (!body.productName || !body.productName.trim()) {
      return NextResponse.json(
        { error: "Nama produk wajib diisi." },
        { status: 400 }
      );
    }

    const input: FeasiPlantInput = {
      productName: body.productName.trim(),
      capacityValue:
        typeof body.capacityValue === "number" && body.capacityValue > 0
          ? body.capacityValue
          : 50000,
      capacityUnit: body.capacityUnit ?? "ton/tahun",
      processRoute: body.processRoute ?? "otomatis",
      reactorTempC:
        typeof body.reactorTempC === "number" ? body.reactorTempC : undefined,
      reactorPressureBar:
        typeof body.reactorPressureBar === "number"
          ? body.reactorPressureBar
          : undefined,
      enableRecycle:
        typeof body.enableRecycle === "boolean" ? body.enableRecycle : true,
      feedstockSource: body.feedstockSource?.trim() || undefined,
    };

    const result = await runFeasiPlantPipeline(input);
    return NextResponse.json(result);
  } catch (err) {
    console.error("Error in /api/screen:", err);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat memproses screening FeasiPlant." },
      { status: 500 }
    );
  }
}
