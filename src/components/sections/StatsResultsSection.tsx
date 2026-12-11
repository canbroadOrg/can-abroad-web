import type { ReactNode } from "react";
import { CountUp } from "@/components/ui/CountUp";
import { Reveal } from "@/components/ui/Reveal";
import { VideoFacade } from "@/components/ui/VideoFacade";
import {
  SectionTransitionDivider,
  TrackRecordPlaneCluster,
} from "@/components/sections/PaperAirplaneCluster";
import { indexStats } from "@/lib/queries/statistics";
import { cn } from "@/lib/utils";
import type { PageSectionRecord, PublicSiteSettings, Stat } from "@/types";

interface StatsResultsSectionProps {
  section?: PageSectionRecord;
  stats: Stat[];
  settings: PublicSiteSettings;
  /** Incoming overlapping curtain section (e.g. Student Voices) sharing sticky bounds. */
  children?: ReactNode;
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

export function StatsResultsSection({
  section,
  stats,
  settings,
  children,
}: StatsResultsSectionProps) {
  const eyebrow = section?.eyebrow ?? "Our Track Record";
  const headingBefore = section?.headingBefore ?? "Real";
  const headingHighlight = section?.headingHighlight ?? "Results";
  const headingAfter = section?.headingAfter ?? "";
  const overviewCopy = section?.body ?? settings.companyDescription;

  const byKey = indexStats(stats);
  const primaryStat = byKey.admissions ?? stats[0];
  const secondaryStat =
    stats.length > 1
      ? byKey.universities && byKey.universities.id !== primaryStat?.id
        ? byKey.universities
        : stats.find((s) => s.id !== primaryStat?.id)
      : undefined;

  const supportingStats = stats.filter(
    (s) => s.id !== primaryStat?.id && s.id !== secondaryStat?.id,
  );

  const hasStats = Boolean(primaryStat);
  const hasVideo = Boolean(settings.tourVideoYoutubeId);
  const hasOverlapCurtain = Boolean(children);

  return (
    <div className="relative overflow-x-clip bg-[linear-gradient(180deg,#19236b_0%,#202b78_100%)] text-white">
      {/* Subtle light-blue ambient glow matching CANBROAD hero atmosphere */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_18%_22%,rgba(96,132,255,0.2),transparent_48%),radial-gradient(circle_at_84%_74%,rgba(80,115,248,0.16),transparent_50%)]"
      />

      {/* Centered Headline scrolls naturally upward before the sticky cards/video layer pins */}
      <section
        aria-labelledby="track-record-heading"
        className="relative z-10 pt-16 sm:pt-20 lg:pt-24"
      >
        <div className="container">
          <Reveal>
            <div className="mx-auto max-w-2xl text-center">
              {eyebrow && (
                <p className="mb-3 text-xs font-medium tracking-[0.22em] text-blue-200/90 uppercase sm:text-sm">
                  {eyebrow}
                </p>
              )}
              <h2
                id="track-record-heading"
                className="mb-0 !text-[32px] !font-light !leading-[1.28] !text-white sm:!text-[40px] lg:!text-[54px] lg:!leading-[70px]"
              >
                {headingBefore}
                {" "}
                <span className="relative inline-block">
                  <span className="font-accent relative z-10 px-0.5 font-bold italic text-white">
                    {headingHighlight}
                  </span>
                  <span
                    aria-hidden="true"
                    className="bg-brand-red absolute right-0 bottom-1 left-0 z-0 h-2.5 rounded-[2px] md:bottom-1.5 md:h-3.5"
                  />
                </span>
                {headingAfter && <Lines text={headingAfter} />}
              </h2>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Track Record cards & video layer: pins via CSS sticky at md+ so Student Voices rises over it */}
      <div
        data-track-record-sticky={hasOverlapCurtain ? "true" : undefined}
        className={cn(
          "relative z-10 pt-8 sm:pt-10 lg:pt-12",
          hasOverlapCurtain
            ? "track-record-sticky pb-10 md:pb-14 lg:pb-20"
            : "pb-10 sm:pb-12 lg:pb-14",
        )}
      >
        <div className="container">
          {/* Desktop: 6-col asymmetric cards left + 6-col rounded video right (bottom-aligned) */}
          <div className="grid grid-cols-1 items-end gap-6 lg:grid-cols-12">
          {hasStats && primaryStat && (
            <div
              className={cn(
                "grid grid-cols-1 items-end gap-5 sm:gap-5",
                secondaryStat ? "sm:grid-cols-2" : "mx-auto w-full max-w-md",
                hasVideo ? "lg:col-span-6" : "lg:col-span-12 lg:mx-auto lg:max-w-4xl",
              )}
            >
              {/* Column 1: Staggered airplanes + Tall light primary metric card */}
              <div className="flex flex-col">
                <TrackRecordPlaneCluster
                  variant="primary"
                  className="mb-4 pl-2 sm:mb-5 sm:pl-4"
                />
                <Reveal delay={60}>
                  <div className="rounded-2xl bg-[#f8faff] p-6 text-navy-ink shadow-[0_20px_48px_rgba(8,14,56,0.3)] ring-1 ring-white/80 xl:p-8">
                    <div className="font-sans text-[42px] leading-none font-normal tracking-tight text-navy-deep sm:text-[50px] xl:text-[58px]">
                      <CountUp
                        value={primaryStat.value}
                        prefix={primaryStat.prefix ?? ""}
                        suffix={primaryStat.suffix ?? ""}
                      />
                    </div>

                    <h3 className="font-accent mt-2.5 mb-5 !text-[21px] !leading-[1.28] !font-semibold italic !text-navy xl:!text-[24px]">
                      {primaryStat.description ? (
                        <Lines text={primaryStat.description} />
                      ) : (
                        primaryStat.label
                      )}
                    </h3>

                    {overviewCopy && (
                      <p className="text-[15px] leading-[1.6] text-body">
                        {overviewCopy}
                      </p>
                    )}

                    {supportingStats.length > 0 && (
                      <div className="mt-5 flex flex-wrap gap-x-4 gap-y-2 border-t border-line pt-4 text-xs font-medium text-navy">
                        {supportingStats.map((st) => (
                          <span key={st.id} className="inline-flex items-baseline gap-1.5">
                            <span className="text-sm font-bold text-navy-deep">
                              {st.prefix ?? ""}
                              {st.value.toLocaleString("en-IN")}
                              {st.suffix ?? ""}
                            </span>
                            <span className="text-muted">{st.label}</span>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </Reveal>
              </div>

              {/* Column 2: 3-over-4 airplane bridge + Shorter contrasting deep-blue secondary metric card */}
              {secondaryStat && (
                <div className="flex flex-col">
                  <TrackRecordPlaneCluster
                    variant="secondary"
                    className="mb-4 pl-2 sm:mb-5 sm:pl-1"
                  />
                  <Reveal delay={140}>
                    <div className="rounded-2xl border border-white/20 bg-[linear-gradient(145deg,#2e3ea6_0%,#151d5b_100%)] p-6 text-white shadow-[0_22px_50px_rgba(8,14,56,0.36)] xl:p-8">
                      <div className="flex flex-wrap items-baseline gap-x-2">
                        <span className="font-sans text-[42px] leading-none font-normal tracking-tight text-white sm:text-[50px] xl:text-[58px]">
                          <CountUp
                            value={secondaryStat.value}
                            prefix={secondaryStat.prefix ?? ""}
                            suffix={secondaryStat.suffix ?? ""}
                          />
                        </span>
                      </div>

                      <h3 className="font-accent mt-2.5 !text-[22px] !leading-[1.3] !font-semibold italic !text-white xl:!text-[26px]">
                        {secondaryStat.label}
                      </h3>

                      {settings.foundedLabel && (
                        <p className="mt-5 border-t border-white/15 pt-4 text-xs font-medium tracking-wider text-blue-200 uppercase">
                          Trusted Since {settings.foundedLabel}
                        </p>
                      )}
                    </div>
                  </Reveal>
                </div>
              )}
            </div>
          )}

          {/* Right half: Rounded Video Presentation aligned cleanly to bottom */}
          {hasVideo && (
            <div className={cn(hasStats ? "lg:col-span-6" : "lg:col-span-8 lg:col-start-3")}>
              <Reveal delay={180} direction="zoom">
                <VideoFacade
                  youtubeId={settings.tourVideoYoutubeId}
                  title={section?.subtitle || settings.tourVideoTitle}
                  watchUrl={settings.tourVideoWatchUrl}
                  thumbnailUrl={settings.tourVideoThumbnailUrl || undefined}
                  className="w-full rounded-2xl border border-white/20 shadow-[0_24px_56px_rgba(8,14,56,0.45)]"
                />
              </Reveal>
            </div>
          )}
        </div>
      </div>

      {/* Subtle transition divider & trailing white airplanes bridging into Accepted Students */}
        <SectionTransitionDivider />
      </div>

      {children}
    </div>
  );
}
