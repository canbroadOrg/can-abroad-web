import { Suspense } from "react";
import type { Metadata } from "next";
import { BookOpen, Briefcase, Compass, Cpu, FlaskConical, Palette, Phone } from "lucide-react";
import { buildRouteMetadataFromDb, getActivePageSections } from "@/lib/queries/pages";
import { requireLiveDatabaseForRequest } from "@/lib/db-availability";
import { getPublicShellData } from "@/lib/queries/navigation";
import {
  getActiveCourses,
  getActiveStudyAreas,
  getActiveStudyLevels,
} from "@/lib/queries/courses";
import { getActiveDestinations } from "@/lib/queries/destinations";
import { getActiveIntakes } from "@/lib/queries/intakes";
import { getServiceBySlug } from "@/lib/queries/services";
import { CourseExplorer } from "@/components/sections/CourseExplorer";
import { ButtonAnchor, ButtonLink } from "@/components/ui/Button";
import { CardGrid } from "@/components/ui/CardGrid";
import { DatabaseUnavailableNotice } from "@/components/ui/DatabaseUnavailableNotice";
import { PageBanner } from "@/components/ui/PageBanner";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { VideoFacade } from "@/components/ui/VideoFacade";

export async function generateMetadata(): Promise<Metadata> {
  return buildRouteMetadataFromDb("/courses");
}

const areaIcons = {
  business: Briefcase,
  engineering: Cpu,
  humanities: BookOpen,
  sciences: FlaskConical,
  arts: Palette,
  Briefcase,
  Cpu,
  BookOpen,
  FlaskConical,
  Palette,
  Compass,
} as const;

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

export default async function CoursesPage() {
  const dbLive = await requireLiveDatabaseForRequest();
  if (!dbLive) {
    return (
      <section className="section-pad bg-white pt-36">
        <div className="container">
          <DatabaseUnavailableNotice />
        </div>
      </section>
    );
  }

  const [
    shell,
    sectionsRes,
    areasRes,
    levelsRes,
    destRes,
    intakesRes,
    coursesRes,
    courseAdviceRes,
  ] = await Promise.all([
    getPublicShellData(),
    getActivePageSections("courses"),
    getActiveStudyAreas(),
    getActiveStudyLevels(),
    getActiveDestinations(),
    getActiveIntakes(),
    getActiveCourses(),
    getServiceBySlug("course-advice"),
  ]);

  if (
    !shell.dbAvailable ||
    !sectionsRes.dbAvailable ||
    !areasRes.dbAvailable ||
    !levelsRes.dbAvailable ||
    !destRes.dbAvailable ||
    !intakesRes.dbAvailable ||
    !coursesRes.dbAvailable ||
    !courseAdviceRes.dbAvailable
  ) {
    return (
      <section className="section-pad bg-white pt-36">
        <div className="container">
          <DatabaseUnavailableNotice />
        </div>
      </section>
    );
  }

  const sections = sectionsRes.data.map;
  const studyAreas = areasRes.data;
  const studyLevels = levelsRes.data;
  const destinations = destRes.data;
  const intakes = intakesRes.data;
  const courses = coursesRes.data;
  const courseAdvice = courseAdviceRes.data;
  const { settings, contact } = shell;

  const banner = sections.banner;
  const confusedCta = sections.confused_cta;
  const explorerHeading = sections.explorer_heading;

  return (
    <>
      <PageBanner
        before={banner?.headingBefore ?? "Find"}
        highlight={banner?.headingHighlight ?? "Your Course"}
        subtitle={
          banner?.subtitle ??
          "Explore UG and PG study pathways with CANBROAD's experienced academic advisors."
        }
        crumbs={[{ label: "Find Your Course" }]}
        image={
          banner?.imageUrl
            ? {
                src: banner.imageUrl,
                alt: banner.imageAlt ?? "",
              }
            : undefined
        }
      />

      {/* Confused CTA box + Study Areas overview */}
      <section className="section-pad bg-soft">
        <div className="container">
          {confusedCta && (
            <div className="grid items-center gap-8 rounded-3xl bg-navy-deep p-6 text-white shadow-lift sm:p-10 md:rounded-[3.25rem] md:p-14 lg:grid-cols-2 lg:gap-12">
              <div>
                <h2 className="!text-3xl !font-light !text-white md:!text-5xl md:!leading-[1.15]">
                  <Lines
                    text={
                      confusedCta.headingFull ?? "Confused About\nWhich Course to Choose?"
                    }
                  />
                </h2>
                <p className="mt-4 text-lg font-light text-white/85">
                  {confusedCta.body ?? courseAdvice?.description}
                </p>
                <div className="mt-7 flex flex-wrap gap-4">
                  <ButtonAnchor href={contact.primaryTel} variant="accent" size="lg">
                    <Phone className="h-5 w-5" aria-hidden="true" />
                    {confusedCta.ctaPrimaryLabel ?? "Take a Free Call"}
                  </ButtonAnchor>
                  <ButtonLink
                    href={confusedCta.ctaSecondaryHref ?? "/contact#enquiry"}
                    variant="light"
                    size="lg"
                  >
                    {confusedCta.ctaSecondaryLabel ?? "Book Course Advice"}
                  </ButtonLink>
                </div>
              </div>

              {settings.tourVideoYoutubeId && (
                <VideoFacade
                  youtubeId={settings.tourVideoYoutubeId}
                  title={settings.tourVideoTitle || "Take a Tour"}
                  watchUrl={settings.tourVideoWatchUrl}
                  thumbnailUrl={settings.tourVideoThumbnailUrl || undefined}
                />
              )}
            </div>
          )}

          <div className="mt-16 md:mt-24">
            <h2 className="border-b-2 border-navy/15 pb-5 !text-3xl !font-light md:!text-4xl">
              Supported <span className="font-accent font-bold">Study Areas</span>
            </h2>
            <CardGrid columns={5} gap="sm" className="mt-10">
              {studyAreas.map((area, i) => {
                const Icon =
                  areaIcons[(area.iconName ?? area.slug) as keyof typeof areaIcons] ?? Compass;
                return (
                  <Reveal key={area.slug} delay={i * 50}>
                    <div className="flex h-full flex-col items-center rounded-2xl border border-line bg-white p-6 text-center shadow-card">
                      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-navy text-white">
                        <Icon className="h-6 w-6" aria-hidden="true" />
                      </span>
                      <h3 className="mt-4 !text-xl !font-medium text-navy-deep">{area.label}</h3>
                      <p className="mt-2 text-sm text-muted">{area.description}</p>
                    </div>
                  </Reveal>
                );
              })}
            </CardGrid>
          </div>
        </div>
      </section>

      {/* Interactive Filter Explorer */}
      <section className="section-pad bg-white">
        <div className="container">
          <Reveal>
            <SectionHeading
              eyebrow={explorerHeading?.eyebrow ?? "Course Guidance"}
              before={explorerHeading?.headingBefore ?? "Filter Your Way to the"}
              highlight={explorerHeading?.headingHighlight ?? "Right Course"}
              align="left"
              description={
                explorerHeading?.subtitle ??
                "Narrow down by study level, academic discipline and country, then request a personalised university & course shortlist from CANBROAD."
              }
            />
          </Reveal>

          <Suspense
            fallback={
              <div className="mt-10 rounded-3xl border border-line bg-surface p-8 text-muted">
                Loading course guidance filters...
              </div>
            }
          >
            <CourseExplorer
              destinations={destinations}
              studyAreas={studyAreas}
              studyLevels={studyLevels}
              intakes={intakes}
              courses={courses}
            />
          </Suspense>
        </div>
      </section>
    </>
  );
}
