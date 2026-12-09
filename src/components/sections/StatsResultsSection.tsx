import { Building2, Globe, GraduationCap, Users } from "lucide-react";
import { CountUp } from "@/components/ui/CountUp";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { VideoFacade } from "@/components/ui/VideoFacade";
import type { PageSectionRecord, PublicSiteSettings, Stat } from "@/types";

const iconMap = {
  Building2,
  Globe,
  GraduationCap,
  Users,
  universities: Building2,
  countries: Globe,
  admissions: GraduationCap,
  team: Users,
} as const;

interface StatsResultsSectionProps {
  section?: PageSectionRecord;
  stats: Stat[];
  settings: PublicSiteSettings;
}

export function StatsResultsSection({ section, stats, settings }: StatsResultsSectionProps) {
  const eyebrow = section?.eyebrow ?? "Our Track Record";
  const headingBefore = section?.headingBefore ?? "Real";
  const headingHighlight = section?.headingHighlight ?? "Results";
  const headingAfter = section?.headingAfter ?? "\nTrusted. Proven.";
  const body =
    section?.body ??
    `Since its foundation in ${settings.foundedLabel}, CANBROAD has strived to provide students with thorough and ongoing support throughout the study abroad experience.`;
  const videoCaption = section?.subtitle ?? "Take a Tour — CANBROAD Overview";
  const youtubeLabel = section?.ctaPrimaryLabel ?? "Watch on YouTube";

  return (
    <section className="section-pad bg-surface">
      <div className="container">
        <Reveal>
          <SectionHeading
            eyebrow={eyebrow}
            before={headingBefore}
            highlight={headingHighlight}
            after={headingAfter}
          />
        </Reveal>

        <div className="mt-12 grid items-center gap-10 md:mt-20 lg:grid-cols-2 lg:gap-12">
          <Reveal direction="left">
            <div className="grid grid-cols-2 gap-3 sm:gap-4 md:gap-5">
              {stats.map((stat, i) => {
                const dark = i === 1 || i === 2;
                const Icon =
                  iconMap[(stat.iconName ?? stat.id) as keyof typeof iconMap] ?? Globe;
                return (
                  <div
                    key={stat.id}
                    className={
                      dark
                        ? "flex flex-col justify-between rounded-2xl bg-navy-deep p-4 text-white shadow-lift sm:p-5 md:p-8"
                        : "flex flex-col justify-between rounded-2xl border border-line bg-white p-4 text-navy-deep shadow-card sm:p-5 md:p-8"
                    }
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`flex h-9 w-9 items-center justify-center rounded-xl sm:h-10 sm:w-10 ${
                          dark ? "bg-white/15 text-white" : "bg-surface text-navy"
                        }`}
                      >
                        <Icon className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />
                      </span>
                      <span
                        className={`h-2 w-2 rounded-full ${
                          dark ? "bg-brand-red" : "bg-navy/25"
                        }`}
                      />
                    </div>
                    <div className="mt-4 sm:mt-5">
                      <p
                        className={`font-sans text-3xl font-normal sm:text-4xl md:text-5xl ${
                          dark ? "text-white" : "text-navy-deep"
                        }`}
                      >
                        <CountUp value={stat.value} suffix={stat.suffix} />
                      </p>
                      <h3
                        className={`mt-1.5 !text-[0.95rem] !font-medium sm:mt-2 sm:!text-lg md:!text-xl ${
                          dark ? "!text-white/90" : "!text-body"
                        }`}
                      >
                        {stat.label}
                      </h3>
                    </div>
                  </div>
                );
              })}
            </div>

            <p className="mt-6 text-base leading-relaxed text-body md:text-lg">{body}</p>
          </Reveal>

          <Reveal direction="right">
            <div className="rounded-3xl border border-line bg-white p-3 shadow-card md:p-4">
              <VideoFacade
                youtubeId={settings.tourVideoYoutubeId}
                title={settings.tourVideoTitle || "Take a Tour with CANBROAD"}
                watchUrl={settings.tourVideoWatchUrl}
              />
              <div className="flex flex-wrap items-center justify-between gap-2 px-2 pt-3 pb-1 text-sm text-muted">
                <span>{videoCaption}</span>
                <a
                  href={settings.tourVideoWatchUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center font-medium text-navy hover:text-brand-red"
                >
                  {youtubeLabel} &rarr;
                </a>
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
