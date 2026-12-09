import type { ReactNode } from "react";
import { getOptimizedImageSrc } from "@/lib/cloudinary-url";

function isSafeLinkHref(href: string): boolean {
  const trimmed = href.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return true;
  if (trimmed.startsWith("#")) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:" || parsed.protocol === "mailto:";
  } catch {
    return false;
  }
}

function isSafeImageSrc(src: string): boolean {
  const trimmed = src.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

function renderInlineMarkdown(text: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const pattern = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g;
  let lastIdx = 0;
  let match: RegExpExecArray | null;
  let keyCounter = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIdx) {
      nodes.push(text.slice(lastIdx, match.index));
    }

    const token = match[0];
    keyCounter += 1;
    const k = `md-${keyCounter}`;

    if (token.startsWith("**") && token.endsWith("**")) {
      nodes.push(
        <strong key={k} className="font-semibold text-navy-deep">
          {token.slice(2, -2)}
        </strong>,
      );
    } else if (token.startsWith("*") && token.endsWith("*")) {
      nodes.push(
        <em key={k} className="italic">
          {token.slice(1, -1)}
        </em>,
      );
    } else if (token.startsWith("`") && token.endsWith("`")) {
      nodes.push(
        <code key={k} className="rounded bg-surface px-1.5 py-0.5 font-mono text-sm text-navy-deep">
          {token.slice(1, -1)}
        </code>,
      );
    } else if (token.startsWith("[")) {
      const linkMatch = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(token);
      if (linkMatch && isSafeLinkHref(linkMatch[2])) {
        const external = linkMatch[2].startsWith("http");
        nodes.push(
          <a
            key={k}
            href={linkMatch[2]}
            target={external ? "_blank" : undefined}
            rel={external ? "noopener noreferrer" : undefined}
            className="font-medium text-navy underline underline-offset-4 hover:text-brand-red"
          >
            {linkMatch[1]}
          </a>,
        );
      } else {
        nodes.push(linkMatch ? linkMatch[1] : token);
      }
    }

    lastIdx = match.index + token.length;
  }

  if (lastIdx < text.length) {
    nodes.push(text.slice(lastIdx));
  }

  return nodes;
}

/**
 * Safe, zero-dependency Markdown renderer returning pure React elements.
 * Avoids dangerouslySetInnerHTML so stored admin content cannot inject scripts or unsafe HTML.
 */
export function SafeMarkdownContent({ markdown }: { markdown: string }) {
  const normalized = markdown.replace(/\r\n/g, "\n").trim();
  if (!normalized) return null;

  const lines = normalized.split("\n");
  const blocks: ReactNode[] = [];
  let i = 0;
  let blockKey = 0;

  while (i < lines.length) {
    const line = lines[i].trimEnd();

    if (!line.trim()) {
      i += 1;
      continue;
    }

    blockKey += 1;
    const key = `blk-${blockKey}`;

    if (line.startsWith("### ")) {
      blocks.push(
        <h3 key={key} className="mt-6 mb-2 !text-xl !font-medium text-navy-deep md:!text-2xl">
          {renderInlineMarkdown(line.slice(4).trim())}
        </h3>,
      );
      i += 1;
      continue;
    }

    if (line.startsWith("## ") || line.startsWith("# ")) {
      const text = line.startsWith("## ") ? line.slice(3).trim() : line.slice(2).trim();
      blocks.push(
        <h2 key={key} className="mt-8 mb-3 !text-2xl !font-medium text-navy-deep md:!text-3xl">
          {renderInlineMarkdown(text)}
        </h2>,
      );
      i += 1;
      continue;
    }

    if (line.startsWith("> ")) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trimStart().startsWith("> ")) {
        quoteLines.push(lines[i].trimStart().slice(2));
        i += 1;
      }
      blocks.push(
        <blockquote
          key={key}
          className="my-5 rounded-r-2xl border-l-4 border-brand-red bg-surface px-5 py-4 text-body italic"
        >
          {renderInlineMarkdown(quoteLines.join(" "))}
        </blockquote>,
      );
      continue;
    }

    if (/^[-*]\s+/.test(line.trimStart())) {
      const items: string[] = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i].trimStart())) {
        items.push(lines[i].trimStart().replace(/^[-*]\s+/, ""));
        i += 1;
      }
      blocks.push(
        <ul key={key} className="my-4 list-disc space-y-2 pl-6 text-body leading-relaxed">
          {items.map((item, idx) => (
            <li key={`${key}-li-${idx}`}>{renderInlineMarkdown(item)}</li>
          ))}
        </ul>,
      );
      continue;
    }

    if (/^\d+\.\s+/.test(line.trimStart())) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trimStart())) {
        items.push(lines[i].trimStart().replace(/^\d+\.\s+/, ""));
        i += 1;
      }
      blocks.push(
        <ol key={key} className="my-4 list-decimal space-y-2 pl-6 text-body leading-relaxed">
          {items.map((item, idx) => (
            <li key={`${key}-ol-${idx}`}>{renderInlineMarkdown(item)}</li>
          ))}
        </ol>,
      );
      continue;
    }

    const imgMatch = /^!\[([^\]]*)\]\(([^)\s]+)\)$/.exec(line.trim());
    if (imgMatch && isSafeImageSrc(imgMatch[2])) {
      const altText = imgMatch[1].trim();
      const imgSrc = getOptimizedImageSrc(imgMatch[2].trim(), "card");
      blocks.push(
        <figure
          key={key}
          className="my-6 overflow-hidden rounded-2xl border border-line bg-surface shadow-xs"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={imgSrc}
            alt={altText || "Article illustration"}
            loading="lazy"
            className="h-auto max-h-[520px] w-full object-cover"
          />
          {altText && (
            <figcaption className="border-t border-line bg-white px-4 py-2 text-xs text-muted">
              {altText}
            </figcaption>
          )}
        </figure>,
      );
      i += 1;
      continue;
    }

    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== "" &&
      !lines[i].startsWith("#") &&
      !lines[i].trimStart().startsWith("> ") &&
      !/^[-*]\s+/.test(lines[i].trimStart()) &&
      !/^\d+\.\s+/.test(lines[i].trimStart()) &&
      !/^!\[[^\]]*\]\([^)\s]+\)$/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i].trim());
      i += 1;
    }
    blocks.push(
      <p key={key} className="leading-relaxed text-body md:text-lg">
        {renderInlineMarkdown(paraLines.join(" "))}
      </p>,
    );
  }

  return <div className="space-y-4">{blocks}</div>;
}
