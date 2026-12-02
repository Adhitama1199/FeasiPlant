import React from "react";

/**
 * Abira mascot — faithful port of Figma component "Abira/Maskot" (node 4:165),
 * using the exact exported vector layers in /public/figma/abira/v{n}.svg.
 * Natural frame size: 220.8 × 230 px. Use `size` (height in px) to scale.
 */

const W = 220.8;
const H = 230;

// [outer inset (top right bottom left), inner inset, vector index]
const LAYERS: Array<[string, string, number]> = [
  ["17% 29.17% 77.6% 60.42%", "-18.52% -10%", 0],
  ["17% 29.17% 77.6% 60.42%", "-9.26% -5%", 1],
  ["57% 48.33% 36.4% 51.46%", "-15.15% -500%", 2],
  ["57% 48.33% 36.4% 51.46%", "-7.58% -250%", 3],
  ["75% 53.12% 19% 41.25%", "-16.67% -18.52%", 4],
  ["75% 53.12% 19% 41.25%", "-8.33% -9.26%", 5],
  ["75.6% 40% 18.4% 55.83%", "-16.67% -25%", 6],
  ["75.6% 40% 18.4% 55.83%", "-8.33% -12.5%", 7],
  ["85% 58.75% 9% 40.21%", "-16.67% -100.02%", 8],
  ["85% 58.75% 9% 40.21%", "-8.33% -50.01%", 9],
  ["85.6% 35% 9.6% 61.46%", "-20.84% -29.41%", 10],
  ["85.6% 35% 9.6% 61.46%", "-10.42% -14.71%", 11],
  ["53.2% 19.79% 43.2% 73.33%", "-27.78% -15.15%", 12],
  ["53.2% 19.79% 43.2% 73.33%", "-13.89% -7.58%", 13],
  ["60% 15.62% 34% 82.5%", "-16.67% -55.57%", 14],
  ["60% 15.62% 34% 82.5%", "-8.34% -27.79%", 15],
  ["48.6% 68.75% 50.6% 22.92%", "-125.01% -12.5%", 16],
  ["48.6% 68.75% 50.6% 22.92%", "-62.5% -6.25%", 17],
  ["40% 78.75% 54.4% 17.71%", "-17.86% -29.42%", 18],
  ["40% 78.75% 54.4% 17.71%", "-8.93% -14.71%", 19],
  ["8% 35% 89.6% 60.83%", "-41.67% -25%", 20],
  ["8% 35% 89.6% 60.83%", "-20.84% -12.5%", 21],
  ["30% 16.67% 65% 79.58%", "-20% -27.78%", 22],
  ["30% 16.67% 65% 79.58%", "-10% -13.89%", 23],
  ["64% 55.83% 33.2% 39.17%", "-35.72% -20.84%", 24],
  ["64% 55.83% 33.2% 39.17%", "-17.86% -10.42%", 25],
  ["66% 34.17% 31.6% 58.75%", "-41.68% -14.71%", 26],
  ["66% 34.17% 31.6% 58.75%", "-20.84% -7.35%", 27],
];

// Rotated finger/hand strokes: [outer inset, rotate(deg), height expr, width expr, vector index]
const ROTATED: Array<[string, number, string, string, number]> = [
  ["31.65% 88% 63.59% 3.95%", -165, "hypot(10.0433cqw, -60.8614cqh)", "hypot(-89.9567cqw, -39.1386cqh)", 28],
  ["25.22% 84.72% 66.99% 9.28%", -115, "hypot(47.189cqw, -16.2686cqh)", "hypot(-52.811cqw, -83.7314cqh)", 29],
  ["24.71% 80.81% 67.68% 14.81%", -80, "hypot(70.2649cqw, 6.84412cqh)", "hypot(29.7351cqw, -93.1559cqh)", 30],
  ["28.35% 73.92% 65.07% 18.14%", -35, "hypot(22.5858cqw, 37.3065cqh)", "hypot(77.4142cqw, -62.6935cqh)", 31],
  ["71.82% 16.35% 21.25% 75.89%", 140, "hypot(-25.9053cqw, -33.1803cqh)", "hypot(-74.0947cqw, 66.8197cqh)", 32],
  ["73.88% 13.74% 18.39% 81.3%", 105, "hypot(-60.8614cqw, -10.0433cqh)", "hypot(-39.1386cqw, 89.9567cqh)", 33],
  ["73.88% 9.64% 18.39% 85.4%", 75, "hypot(-60.8614cqw, 10.0433cqh)", "hypot(39.1386cqw, 89.9567cqh)", 34],
  ["71.47% 3.71% 21.95% 88.35%", 35, "hypot(-22.5858cqw, 37.3065cqh)", "hypot(77.4142cqw, 62.6935cqh)", 35],
];

// Body, face and atoms (drawn above the hands)
const LAYERS_TOP: Array<[string, string, number]> = [
  ["44.4% 60.83% 46.4% 29.58%", "-3.26%", 36],
  ["17% 25% 41% 31.25%", "-1.19%", 37],
  ["26.62% 53.75% 71.6% 37.92%", "-33.67% -7.5% -33.68% -7.5%", 38],
  ["26.71% 34.17% 70.8% 58.33%", "-24.08% -8.33% -24.07% -8.34%", 39],
  ["31.2% 52.71% 59.2% 38.13%", "-3.13% -3.41%", 40],
  ["31.2% 35.62% 59.2% 55.21%", "-3.13% -3.41%", 40],
  ["34.2% 53.75% 60.6% 40.83%", "0", 41],
  ["33.8% 38.54% 61% 56.04%", "0", 41],
  ["34.8% 56.67% 63.6% 41.67%", "0", 42],
  ["34.4% 41.46% 64% 56.88%", "0", 42],
  ["44.4% 42.08% 49.2% 44.58%", "-4.69% -2.34%", 43],
  ["48.2% 45% 49.2% 47.5%", "0", 44],
  ["1.6% 27.71% 89.6% 63.13%", "-3.98%", 45],
  ["6.8% 36.87% 78.8% 48.13%", "-2.43%", 46],
  ["18.6% 16.87% 66.6% 67.71%", "-2.36%", 47],
  ["16.6% 10% 74.6% 80.83%", "-3.98%", 45],
  ["33% 9.58% 58.2% 81.25%", "-3.98%", 45],
  ["45.4% 23.96% 43.4% 64.38%", "-3.13%", 48],
  ["53.6% 14.37% 38.8% 77.71%", "-4.61%", 49],
  ["64.2% 7.71% 23.4% 79.38%", "-2.82%", 50],
  ["44.6% 73.75% 47.8% 18.33%", "-4.61%", 49],
  ["29.8% 77.92% 57.8% 9.17%", "-2.82%", 50],
  ["58.4% 59.79% 32.4% 30.63%", "-3.8%", 51],
  ["60.8% 26.04% 30% 64.38%", "-3.8%", 51],
  ["61.6% 39.79% 20.8% 41.88%", "-1.99%", 52],
  ["78.2% 56.04% 14.2% 36.04%", "-4.61%", 49],
  ["79.2% 35.62% 13.2% 56.46%", "-4.61%", 49],
  ["89.6% 52.92% 2.8% 34.17%", "-4.61% -2.82%", 53],
  ["89.6% 26.46% 2.8% 60.63%", "-4.61% -2.82%", 53],
];

// Atom labels: [char, left px, top px, box px, font px]
const LABELS: Array<[string, number, number, number, number]> = [
  ["C", 122.82, 32.2, 19.32, 13.8],
  ["C", 166.52, 59.8, 19.32, 13.8],
  ["C", 155.02, 117.3, 15.456, 11.04],
  ["C", 180.32, 132.02, 9.66, 6.9],
  ["C", 49.22, 111.32, 9.66, 6.9],
  ["C", 112.7, 161.92, 23.184, 16.56],
  ["C", 88.32, 188.6, 9.66, 6.9],
  ["C", 133.4, 190.9, 9.66, 6.9],
  ["H", 149.5, 13.8, 11.592, 8.28],
  ["H", 188.6, 48.3, 11.592, 8.28],
  ["H", 189.52, 86.02, 11.592, 8.28],
  ["H", 78.2, 144.9, 11.592, 8.28],
  ["H", 152.72, 150.42, 11.592, 8.28],
  ["H", 189.52, 161.92, 14.168, 10.12],
  ["H", 34.5, 82.8, 14.168, 10.12],
  ["H", 89.7, 215.74, 9.66, 6.9],
  ["H", 148.12, 215.74, 9.66, 6.9],
];

function VectorLayer({ outer, inner, idx }: { outer: string; inner: string; idx: number }) {
  return (
    <div className="absolute" style={{ inset: outer }}>
      <div className="absolute" style={{ inset: inner }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img alt="" src={`/figma/abira/v${idx}.svg`} className="block size-full max-w-none" />
      </div>
    </div>
  );
}

export function AbiraMascot({ size = 230, className = "" }: { size?: number; className?: string }) {
  const scale = size / H;
  return (
    <div
      className={`relative shrink-0 overflow-hidden ${className}`}
      style={{ width: W * scale, height: size }}
      role="img"
      aria-label="Maskot Abira"
    >
      <div
        className="absolute left-0 top-0"
        style={{ width: W, height: H, transform: `scale(${scale})`, transformOrigin: "top left" }}
      >
        {LAYERS.map(([o, i, v], k) => (
          <VectorLayer key={`l${k}`} outer={o} inner={i} idx={v} />
        ))}
        {ROTATED.map(([o, rot, h, w, v], k) => (
          <div
            key={`r${k}`}
            className="absolute flex items-center justify-center"
            style={{ inset: o, containerType: "size" }}
          >
            <div className="flex-none" style={{ height: h, width: w, transform: `rotate(${rot}deg)` }}>
              <div className="relative size-full">
                <div className="absolute" style={{ inset: "-10% -4.17%" }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img alt="" src={`/figma/abira/v${v}.svg`} className="block size-full max-w-none" />
                </div>
              </div>
            </div>
          </div>
        ))}
        {LAYERS_TOP.map(([o, i, v], k) => (
          <VectorLayer key={`t${k}`} outer={o} inner={i} idx={v} />
        ))}
        {LABELS.map(([ch, left, top, box, font], k) => (
          <div
            key={`x${k}`}
            className="absolute flex -translate-x-1/2 -translate-y-1/2 items-center justify-center text-center font-bold leading-none"
            style={{
              left,
              top,
              width: box,
              height: box,
              fontSize: font,
              color: ch === "C" ? "#8fdcbc" : "#1c1c1a",
            }}
          >
            {ch}
          </div>
        ))}
      </div>
    </div>
  );
}
