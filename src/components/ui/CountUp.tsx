"use client";

import { useEffect, useRef } from "react";

interface CountUpProps {
  value: number;
  prefix?: string;
  suffix?: string;
  durationMs?: number;
  className?: string;
}

const format = (n: number) => Math.round(n).toLocaleString("en-IN");

/**
 * Animated counter. Server-renders the final value (SEO / no-JS safe), then counts up from 0
 * once scrolled into view. Skips animation when the user prefers reduced motion.
 */
export function CountUp({
  value,
  prefix = "",
  suffix = "",
  durationMs = 1800,
  className,
}: CountUpProps) {
  const ref = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce || typeof IntersectionObserver === "undefined") return;

    el.textContent = `${prefix}${format(0)}${suffix}`;
    let raf = 0;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        const start = performance.now();
        const tick = (now: number) => {
          const t = Math.min(1, (now - start) / durationMs);
          const eased = 1 - Math.pow(1 - t, 3);
          el.textContent = `${prefix}${format(value * eased)}${suffix}`;
          if (t < 1) raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
      },
      { threshold: 0.4 },
    );
    observer.observe(el);

    return () => {
      observer.disconnect();
      cancelAnimationFrame(raf);
      el.textContent = `${prefix}${format(value)}${suffix}`;
    };
  }, [value, prefix, suffix, durationMs]);

  return (
    <span ref={ref} className={className} suppressHydrationWarning>
      {prefix}
      {format(value)}
      {suffix}
    </span>
  );
}
