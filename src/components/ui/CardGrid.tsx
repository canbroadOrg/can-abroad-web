import { Children, type ReactNode } from "react";
import { cn } from "@/lib/utils";

type CardGridColumns = 2 | 3 | 4 | 5;
type CardGridGap = "sm" | "md" | "lg";

interface CardGridProps {
  children: ReactNode;
  columns?: CardGridColumns;
  gap?: CardGridGap;
  /** Breakpoint where 2 columns start on 2-col grids (defaults to "md"). */
  twoColAt?: "md" | "lg";
  className?: string;
}

const GAP_CONTAINER_CLASSES: Record<CardGridGap, string> = {
  sm: "gap-5",
  md: "gap-6",
  lg: "gap-8",
};

/**
 * Static lookup table with complete literal Tailwind class strings so Tailwind v4 JIT
 * always generates every responsive width utility.
 */
const ITEM_WIDTH_CLASSES: Record<CardGridColumns, Record<CardGridGap, string>> = {
  2: {
    sm: "w-full md:w-[calc((100%-1.25rem)/2)]",
    md: "w-full md:w-[calc((100%-1.5rem)/2)]",
    lg: "w-full md:w-[calc((100%-2rem)/2)]",
  },
  3: {
    sm: "w-full md:w-[calc((100%-1.25rem)/2)] lg:w-[calc((100%-2.5rem)/3)]",
    md: "w-full md:w-[calc((100%-1.5rem)/2)] lg:w-[calc((100%-3rem)/3)]",
    lg: "w-full md:w-[calc((100%-2rem)/2)] lg:w-[calc((100%-4rem)/3)]",
  },
  4: {
    sm: "w-full md:w-[calc((100%-1.25rem)/2)] lg:w-[calc((100%-3.75rem)/4)]",
    md: "w-full md:w-[calc((100%-1.5rem)/2)] lg:w-[calc((100%-4.5rem)/4)]",
    lg: "w-full md:w-[calc((100%-2rem)/2)] lg:w-[calc((100%-6rem)/4)]",
  },
  5: {
    sm: "w-full sm:w-[calc((100%-1.25rem)/2)] md:w-[calc((100%-2.5rem)/3)] lg:w-[calc((100%-5rem)/5)]",
    md: "w-full sm:w-[calc((100%-1.5rem)/2)] md:w-[calc((100%-3rem)/3)] lg:w-[calc((100%-6rem)/5)]",
    lg: "w-full sm:w-[calc((100%-2rem)/2)] md:w-[calc((100%-4rem)/3)] lg:w-[calc((100%-8rem)/5)]",
  },
};

const TWO_COL_LG_CLASSES: Record<CardGridGap, string> = {
  sm: "w-full lg:w-[calc((100%-1.25rem)/2)]",
  md: "w-full lg:w-[calc((100%-1.5rem)/2)]",
  lg: "w-full lg:w-[calc((100%-2rem)/2)]",
};

/**
 * Responsive card layout that preserves exact multi-column widths on full rows
 * while horizontally centering single cards, two-card groups, and incomplete final rows.
 */
export function CardGrid({
  children,
  columns = 3,
  gap = "md",
  twoColAt = "md",
  className,
}: CardGridProps) {
  const items = Children.toArray(children);
  const itemWidth =
    columns === 2 && twoColAt === "lg"
      ? TWO_COL_LG_CLASSES[gap]
      : ITEM_WIDTH_CLASSES[columns][gap];

  return (
    <div className={cn("flex flex-wrap justify-center", GAP_CONTAINER_CLASSES[gap], className)}>
      {items.map((child, idx) => (
        <div key={idx} className={cn("flex flex-col [&>*]:flex-1", itemWidth)}>
          {child}
        </div>
      ))}
    </div>
  );
}
