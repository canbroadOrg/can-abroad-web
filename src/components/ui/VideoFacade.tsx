"use client";

import Image from "next/image";
import { useState } from "react";
import { Play } from "lucide-react";
import { getOptimizedImageSrc, isCloudinaryUrl } from "@/lib/cloudinary-url";
import { cn } from "@/lib/utils";

interface VideoFacadeProps {
  youtubeId: string;
  title: string;
  watchUrl: string;
  thumbnailUrl?: string;
  thumbnailAlt?: string;
  className?: string;
}

/**
 * Click-to-load YouTube player. No third-party iframe or cookies are loaded until the visitor
 * presses play, which keeps the page fast and privacy friendly.
 */
export function VideoFacade({
  youtubeId,
  title,
  watchUrl,
  thumbnailUrl,
  thumbnailAlt,
  className,
}: VideoFacadeProps) {
  const [playing, setPlaying] = useState(false);
  const [ytFallbackStep, setYtFallbackStep] = useState<"maxres" | "hq" | "none">("maxres");
  const cleanThumb = thumbnailUrl?.trim() || "";
  const cleanYoutubeId = youtubeId.trim();

  const resolvedThumbSrc = cleanThumb
    ? getOptimizedImageSrc(cleanThumb, "card")
    : cleanYoutubeId && ytFallbackStep !== "none"
      ? `https://i.ytimg.com/vi/${encodeURIComponent(cleanYoutubeId)}/${
          ytFallbackStep === "maxres" ? "maxresdefault.jpg" : "hqdefault.jpg"
        }`
      : "";

  const isCustomThumb = Boolean(cleanThumb);

  return (
    <div
      className={cn(
        "relative w-full overflow-hidden rounded-2xl bg-navy-deep",
        "aspect-video",
        className,
      )}
    >
      {playing ? (
        <iframe
          className="absolute inset-0 h-full w-full"
          src={`https://www.youtube-nocookie.com/embed/${youtubeId}?autoplay=1&rel=0`}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      ) : (
        <>
          {resolvedThumbSrc ? (
            <>
              <Image
                src={resolvedThumbSrc}
                alt={thumbnailAlt?.trim() || title}
                fill
                unoptimized={!isCustomThumb || isCloudinaryUrl(cleanThumb)}
                sizes="(min-width: 1024px) 50vw, 100vw"
                className="object-cover"
                onError={() => {
                  if (!isCustomThumb) {
                    setYtFallbackStep((prev) => (prev === "maxres" ? "hq" : "none"));
                  }
                }}
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-navy-deep/85 via-navy-deep/40 to-navy-deep/25"
              />
            </>
          ) : (
            <>
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,#303a96_0%,#202b78_55%,#141b52_100%)]"
              />
              <div
                aria-hidden="true"
                className="absolute -top-16 -right-16 h-56 w-56 rounded-full border-[28px] border-white/5"
              />
            </>
          )}
          <button
            type="button"
            onClick={() => setPlaying(true)}
            className="group relative z-10 flex h-full w-full flex-col items-center justify-center gap-3 pb-10 text-white sm:gap-4 sm:pb-0"
            aria-label={`Play video: ${title}`}
          >
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-brand-red shadow-lg transition-transform duration-300 group-hover:scale-110 sm:h-20 sm:w-20 md:h-24 md:w-24">
              <Play className="ml-1 h-7 w-7 fill-white sm:h-8 sm:w-8 md:h-10 md:w-10" aria-hidden="true" />
            </span>
            <span className="px-4 text-center text-base font-light drop-shadow sm:text-lg md:text-2xl">
              {title}
            </span>
          </button>
          <a
            href={watchUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="absolute right-3 bottom-2.5 z-20 inline-flex min-h-9 items-center rounded-lg bg-white/15 px-3 py-1.5 text-xs text-white backdrop-blur-sm transition-colors hover:bg-white/30"
          >
            Open on YouTube
          </a>
        </>
      )}
    </div>
  );
}
