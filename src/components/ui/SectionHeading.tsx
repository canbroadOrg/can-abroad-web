import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface HighlightProps {
  children: ReactNode;
  /** Underline bar colour class. Defaults to brand red. */
  barClassName?: string;
  className?: string;
}

/**
 * Signature heading treatment from the reference: one bold serif word sitting on a thick
 * accent underline bar.
 */
export function Highlight({ children, barClassName = "bg-brand-red", className }: HighlightProps) {
  return (
    <span className={cn("relative inline-block font-accent font-bold text-navy-deep", className)}>
      <span className="relative z-10">{children}</span>
      <span
        aria-hidden="true"
        className={cn("absolute -bottom-0.5 left-0 -z-0 h-1.5 w-full rounded-full md:h-2.5", barClassName)}
      />
    </span>
  );
}

interface SectionHeadingProps {
  /** Text rendered before the highlighted word (use \n for a line break). */
  before?: string;
  highlight: string;
  /** Text rendered after the highlighted word (use \n for a line break). */
  after?: string;
  eyebrow?: string;
  description?: string;
  align?: "center" | "left";
  tone?: "dark" | "light";
  as?: "h1" | "h2";
  className?: string;
}

function Lines({ text }: { text: string }) {
  const parts = text.split("\n");
  return (
    <>
      {parts.map((part, i) => (
        <span key={i}>
          {i > 0 && <br />}
          {part}
        </span>
      ))}
    </>
  );
}

export function SectionHeading({
  before,
  highlight,
  after,
  eyebrow,
  description,
  align = "center",
  tone = "dark",
  as: Tag = "h2",
  className,
}: SectionHeadingProps) {
  const light = tone === "light";
  return (
    <div className={cn(align === "center" ? "mx-auto text-center" : "text-left", "max-w-3xl", className)}>
      {eyebrow && (
        <p
          className={cn(
            "mb-3 text-sm font-medium tracking-[0.2em] uppercase",
            light ? "text-white/80" : "text-brand-red",
          )}
        >
          {eyebrow}
        </p>
      )}
      <Tag className={cn("md:!leading-[1.25] xl:!leading-[1.3]", light && "!text-white")}>
        {before && (
          <>
            <Lines text={before} />{" "}
          </>
        )}
        <Highlight className={light ? "!text-white" : undefined} barClassName={light ? "bg-brand-red" : "bg-brand-red"}>
          {highlight}
        </Highlight>
        {after && (
          <>
            {" "}
            <Lines text={after} />
          </>
        )}
      </Tag>
      {description && (
        <p className={cn("mt-5 text-lg", light ? "text-white/85" : "text-muted")}>{description}</p>
      )}
    </div>
  );
}
