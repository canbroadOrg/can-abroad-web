"use client";

import { useEffect, useRef, type CSSProperties, type ElementType, type ReactNode } from "react";
import { cn } from "@/lib/utils";

interface RevealProps {
  children: ReactNode;
  className?: string;
  /** Delay in ms (use for staggering siblings). */
  delay?: number;
  direction?: "up" | "left" | "right" | "zoom";
  as?: ElementType;
}

let sharedObserver: IntersectionObserver | null = null;
let observedCount = 0;

function getSharedRevealObserver(): IntersectionObserver | null {
  if (typeof IntersectionObserver === "undefined") return null;
  if (!sharedObserver) {
    sharedObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            sharedObserver?.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -6% 0px" },
    );
  }
  return sharedObserver;
}

/**
 * Scroll-triggered entrance animation sharing a single IntersectionObserver across the page.
 * Honors prefers-reduced-motion via CSS (see globals.css).
 */
export function Reveal({ children, className, delay = 0, direction = "up", as: Tag = "div" }: RevealProps) {
  const ref = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = getSharedRevealObserver();
    if (!observer) {
      el.classList.add("is-visible");
      return;
    }
    observedCount += 1;
    observer.observe(el);
    return () => {
      observer.unobserve(el);
      observedCount = Math.max(0, observedCount - 1);
      if (observedCount === 0 && sharedObserver) {
        sharedObserver.disconnect();
        sharedObserver = null;
      }
    };
  }, []);

  return (
    <Tag
      ref={ref}
      data-reveal={direction === "up" ? undefined : direction}
      className={cn("reveal", className)}
      style={{ "--reveal-delay": `${delay}ms` } as CSSProperties}
    >
      {children}
    </Tag>
  );
}
