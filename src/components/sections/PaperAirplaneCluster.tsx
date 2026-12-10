import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";

interface OrigamiPlaneSpec {
  bright?: boolean;
  delayMs: number;
  durationMs: number;
  rotateDeg?: number;
}

function OrigamiPaperPlane({
  bright = false,
  delayMs,
  durationMs,
  rotateDeg = 0,
  className,
}: OrigamiPlaneSpec & { className?: string }) {
  const baseOpacity = bright ? 0.96 : 0.54;
  const peakOpacity = bright ? 1 : 0.78;
  const style = {
    "--plane-opacity": String(baseOpacity),
    "--plane-peak-opacity": String(peakOpacity),
    "--plane-delay": `${delayMs}ms`,
    "--plane-duration": `${durationMs}ms`,
  } as CSSProperties;

  return (
    <span
      className={cn("paper-plane-glide inline-flex shrink-0 items-center justify-center", className)}
      style={style}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 44 40"
        fill="none"
        className="h-full w-full drop-shadow-[0_4px_10px_rgba(10,16,64,0.28)]"
        style={rotateDeg ? { transform: `rotate(${rotateDeg}deg)` } : undefined}
        aria-hidden="true"
      >
        {/* Left nose wing facet */}
        <polygon points="3,10 17,15 11,22" fill="#FFFFFF" fillOpacity="0.88" />
        {/* Main bright upward wing facet */}
        <polygon points="17,15 39,4 22,28" fill="#FFFFFF" fillOpacity="1" />
        {/* Inner center fold shadow */}
        <polygon points="17,15 22,28 19,35" fill="#DCE6FF" fillOpacity="0.62" />
        {/* Upper-left trailing fin */}
        <polygon points="17,15 29,12 19,20" fill="#F0F5FF" fillOpacity="0.92" />
      </svg>
    </span>
  );
}

const CLUSTER_TOP_ROW: OrigamiPlaneSpec[] = [
  { bright: true, delayMs: 0, durationMs: 4100 },
  { bright: false, delayMs: 450, durationMs: 4400 },
  { bright: false, delayMs: 900, durationMs: 3900 },
];

const CLUSTER_OFFSET_ROW: OrigamiPlaneSpec[] = [
  { bright: false, delayMs: 250, durationMs: 4300 },
  { bright: true, delayMs: 700, durationMs: 3800 },
  { bright: false, delayMs: 1150, durationMs: 4500 },
];

const CLUSTER_BRIDGE_TOP: OrigamiPlaneSpec[] = [
  { bright: false, delayMs: 150, durationMs: 4000 },
  { bright: false, delayMs: 600, durationMs: 4500 },
  { bright: true, delayMs: 1050, durationMs: 4200 },
];

const CLUSTER_BRIDGE_BOTTOM: OrigamiPlaneSpec[] = [
  { bright: false, delayMs: 300, durationMs: 4300 },
  { bright: true, delayMs: 750, durationMs: 3900 },
  { bright: false, delayMs: 1200, durationMs: 4600 },
  { bright: false, delayMs: 1650, durationMs: 4100 },
];

/**
 * Staggered white SVG origami paper-airplane squadrons positioned above the
 * Track Record cards, mirroring Sterling's visual rhythm in CANBROAD white/blue.
 */
export function TrackRecordPlaneCluster({
  variant,
  className,
}: {
  variant: "primary" | "secondary";
  className?: string;
}) {
  const row1 = variant === "primary" ? CLUSTER_TOP_ROW : CLUSTER_BRIDGE_TOP;
  const row2 = variant === "primary" ? CLUSTER_OFFSET_ROW : CLUSTER_BRIDGE_BOTTOM;

  return (
    <div
      aria-hidden="true"
      className={cn("pointer-events-none select-none space-y-2 sm:space-y-3", className)}
    >
      <div className="flex items-center gap-3.5 sm:gap-5 lg:gap-6">
        {row1.map((plane, idx) => (
          <OrigamiPaperPlane
            key={`r1-${idx}`}
            {...plane}
            className="h-6 w-7 sm:h-8 sm:w-9 xl:h-9 xl:w-10"
          />
        ))}
      </div>
      <div
        className={cn(
          "flex items-center gap-3.5 sm:gap-5 lg:gap-6",
          variant === "primary" && "pl-7 sm:pl-11 xl:pl-14",
        )}
      >
        {row2.map((plane, idx) => (
          <OrigamiPaperPlane
            key={`r2-${idx}`}
            {...plane}
            className="h-6 w-7 sm:h-8 sm:w-9 xl:h-9 xl:w-10"
          />
        ))}
      </div>
    </div>
  );
}

const TRANSITION_PLANES: OrigamiPlaneSpec[] = [
  { bright: false, delayMs: 200, durationMs: 4200, rotateDeg: 8 },
  { bright: true, delayMs: 650, durationMs: 3900, rotateDeg: 4 },
  { bright: false, delayMs: 1100, durationMs: 4500, rotateDeg: 10 },
];

/**
 * Hairline transition bridge + subtle white paper-airplane motif connecting the
 * Track Record showcase down into the Accepted Students carousel.
 */
export function SectionTransitionDivider() {
  return (
    <div
      aria-hidden="true"
      className="container pointer-events-none relative mt-8 flex items-center gap-5 select-none md:mt-10 lg:mt-12"
    >
      <div className="h-px flex-1 bg-gradient-to-r from-transparent via-white/25 to-white/20" />
      <div className="flex shrink-0 items-center gap-3 sm:gap-4">
        {TRANSITION_PLANES.map((plane, idx) => (
          <OrigamiPaperPlane
            key={`tr-${idx}`}
            {...plane}
            className="h-5 w-6 sm:h-6 sm:w-7"
          />
        ))}
      </div>
      <div className="h-px flex-1 bg-gradient-to-r from-white/20 via-white/25 to-transparent" />
    </div>
  );
}
