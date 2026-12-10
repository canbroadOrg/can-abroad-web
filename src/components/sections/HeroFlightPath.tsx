"use client";

import { useEffect, useRef } from "react";

const AIRPLANE_PATH =
  "M 21 0 C 21 -1.8 16.5 -2.8 10 -2.8 L 4 -2.8 L -5 -19 L -9 -19 L -3 -2.8 L -12 -2.4 L -17.5 -8.5 L -20.5 -8.5 L -17.5 -1.4 L -21 -0.6 L -21 0.6 L -17.5 1.4 L -20.5 8.5 L -17.5 8.5 L -12 2.4 L -3 2.8 L -9 19 L -5 19 L 4 2.8 L 10 2.8 C 16.5 2.8 21 1.8 21 0 Z";

const DESKTOP_PATH = "M -70,132 C 260,192 600,234 900,196 S 1340,88 1510,-28";
const DESKTOP_MARKERS = [
  { cx: 148.72, cy: 168.33, delay: "0s" },
  { cx: 347.39, cy: 193.48, delay: "0.7s" },
  { cx: 543.42, cy: 208.07, delay: "1.4s" },
];

const MOBILE_PATH = "M -40,88 C 75,116 175,126 265,104 S 400,50 460,12";
const MOBILE_MARKERS = [
  { cx: 46.75, cy: 105.94, delay: "0s" },
  { cx: 115.78, cy: 114.33, delay: "0.7s" },
  { cx: 181.16, cy: 115.54, delay: "1.4s" },
];

function WaypointMarker({ cx, cy, delay, scale = 1 }: { cx: number; cy: number; delay: string; scale?: number }) {
  return (
    <g transform={`translate(${cx}, ${cy}) scale(${scale})`}>
      <g className="hero-waypoint" style={{ animationDelay: delay }}>
        <circle r="13.5" fill="none" stroke="rgba(255, 253, 245, 0.34)" strokeWidth="1.25" />
        <circle r="8.5" fill="none" stroke="rgba(255, 253, 245, 0.45)" strokeWidth="3.2" />
      </g>
      <circle r="4.5" fill="#FFFDF5" fillOpacity="0.92" />
    </g>
  );
}

/**
 * Curved dotted flight path with concentric waypoint markers and a continuously animated
 * white airplane following the curve tangent. Switches cleanly to a static fallback when
 * `prefers-reduced-motion: reduce` is enabled.
 */
export function HeroFlightPath() {
  const desktopSvgRef = useRef<SVGSVGElement | null>(null);
  const mobileSvgRef = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");

    const syncTimeline = () => {
      const svgs = [desktopSvgRef.current, mobileSvgRef.current];
      for (const svg of svgs) {
        if (!svg) continue;
        if (mq.matches) {
          svg.pauseAnimations?.();
        } else {
          svg.unpauseAnimations?.();
        }
      }
    };

    syncTimeline();
    mq.addEventListener("change", syncTimeline);
    return () => mq.removeEventListener("change", syncTimeline);
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 bottom-10 z-10 w-full opacity-90 sm:bottom-12 md:bottom-4 lg:bottom-8"
    >
      {/* Desktop & tablet flight arc (768px+) */}
      <svg
        ref={desktopSvgRef}
        viewBox="0 0 1440 240"
        preserveAspectRatio="xMidYMid slice"
        className="hidden h-[145px] w-full md:block lg:h-[210px] xl:h-[250px]"
        fill="none"
      >
        <path
          id="canbroad-flight-desktop"
          d={DESKTOP_PATH}
          stroke="#FFFFFF"
          strokeOpacity="0.92"
          strokeWidth="2"
          strokeDasharray="4 7"
          strokeLinecap="round"
          className="hero-flight-path"
        />

        {DESKTOP_MARKERS.map((m) => (
          <WaypointMarker key={`${m.cx}-${m.cy}`} cx={m.cx} cy={m.cy} delay={m.delay} />
        ))}

        {/* Continuous curved motion-path airplane */}
        <g className="hero-flight-animated">
          <path
            d={AIRPLANE_PATH}
            fill="#FFFFFF"
            fillOpacity="0.95"
            style={{ filter: "drop-shadow(0 2px 6px rgba(10, 16, 64, 0.28))" }}
          />
          <animateMotion dur="9s" repeatCount="indefinite" rotate="auto" calcMode="linear">
            <mpath href="#canbroad-flight-desktop" />
          </animateMotion>
        </g>

        {/* Reduced-motion static fallback parked smoothly on the path */}
        <g className="hero-flight-static" transform="translate(696.72, 210.12) rotate(-1.05)">
          <path d={AIRPLANE_PATH} fill="#FFFFFF" fillOpacity="0.94" />
        </g>
      </svg>

      {/* Mobile flight arc (< 768px) */}
      <svg
        ref={mobileSvgRef}
        viewBox="0 0 420 140"
        preserveAspectRatio="xMidYMid slice"
        className="block h-[115px] w-full sm:h-[135px] md:hidden"
        fill="none"
      >
        <path
          id="canbroad-flight-mobile"
          d={MOBILE_PATH}
          stroke="#FFFFFF"
          strokeOpacity="0.9"
          strokeWidth="1.6"
          strokeDasharray="4 7"
          strokeLinecap="round"
          className="hero-flight-path"
        />

        {MOBILE_MARKERS.map((m) => (
          <WaypointMarker
            key={`${m.cx}-${m.cy}`}
            cx={m.cx}
            cy={m.cy}
            delay={m.delay}
            scale={0.62}
          />
        ))}

        <g className="hero-flight-animated">
          <g transform="scale(0.62)">
            <path d={AIRPLANE_PATH} fill="#FFFFFF" fillOpacity="0.94" />
          </g>
          <animateMotion dur="7s" repeatCount="indefinite" rotate="auto" calcMode="linear">
            <mpath href="#canbroad-flight-mobile" />
          </animateMotion>
        </g>

        <g className="hero-flight-static" transform="translate(223.81, 111.79) rotate(-7.78) scale(0.62)">
          <path d={AIRPLANE_PATH} fill="#FFFFFF" fillOpacity="0.94" />
        </g>
      </svg>
    </div>
  );
}
