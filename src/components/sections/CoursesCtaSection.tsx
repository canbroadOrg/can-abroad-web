import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  BookOpen,
  Briefcase,
  Compass,
  Cpu,
  FlaskConical,
  GraduationCap,
  Palette,
  Phone,
} from "lucide-react";
import { ButtonAnchor, ButtonLink } from "@/components/ui/Button";
import { EmptyStateNotice } from "@/components/ui/EmptyStateNotice";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { SnapCarousel } from "@/components/ui/SnapCarousel";
import { VideoFacade } from "@/components/ui/VideoFacade";
import { getOptimizedImageSrc, isCloudinaryUrl } from "@/lib/cloudinary-url";
import type {
  CourseItem,
  Destination,
  PageSectionRecord,
  PublicContactBundle,
  PublicSiteSettings,
  StudyArea,
} from "@/types";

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

/** Maximum number of course cards shown on the homepage carousel. */
const MAX_HOME_COURSES = 12;

interface CoursesCtaSectionProps {
  section?: PageSectionRecord;
  studyAreas: StudyArea[];
  contact: PublicContactBundle;
  courses?: CourseItem[];
  destinations?: Destination[];
  settings?: PublicSiteSettings;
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

const slideClass = "basis-full sm:basis-1/2 lg:basis-1/3 xl:basis-1/4";

interface HotCardProps {
  imageSrc: string;
  imageAlt: string;
  badge: { kind: "logo"; src: string; alt: string } | { kind: "icon"; icon: ReactNode };
  title: string;
  subtitle: string;
  href: string;
}

function HotCard({ imageSrc, imageAlt, badge, title, subtitle, href }: HotCardProps) {
  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-[1.75rem] bg-white shadow-lift transition-transform duration-300 hover:-translate-y-1">
      <div className="relative h-28 shrink-0 bg-navy-deep sm:h-32">
        {imageSrc ? (
          <Image
            src={getOptimizedImageSrc(imageSrc, "card")}
            alt={imageAlt}
            fill
            unoptimized={isCloudinaryUrl(imageSrc)}
            sizes="(min-width: 1280px) 22vw, (min-width: 1024px) 30vw, (min-width: 640px) 46vw, 92vw"
            className="object-cover object-center"
          />
        ) : null}
        <div aria-hidden="true" className="absolute inset-0 bg-navy-ink/25" />
        <div className="absolute -bottom-8 left-1/2 flex h-16 w-16 -translate-x-1/2 items-center justify-center overflow-hidden rounded-full border-4 border-white bg-white text-navy-deep shadow-md sm:h-[4.5rem] sm:w-[4.5rem]">
          {badge.kind === "logo" ? (
            <Image
              src={getOptimizedImageSrc(badge.src, "logo")}
              alt={badge.alt}
              fill
              unoptimized={isCloudinaryUrl(badge.src)}
              sizes="72px"
              className="object-contain p-1.5"
            />
          ) : (
            badge.icon
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col px-5 pt-12 pb-5 text-center">
        <h3 className="line-clamp-2 !text-lg !leading-snug !font-medium text-navy-deep">{title}</h3>
        <p className="mt-2 line-clamp-2 flex-1 text-[0.95rem] leading-snug text-body">{subtitle}</p>
      </div>

      <Link
        href={href}
        className="block border-t border-line bg-surface py-3.5 text-center text-sm font-medium text-navy-deep transition-colors hover:bg-navy hover:text-white focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-red"
      >
        Know More<span className="sr-only"> about {title}</span>
      </Link>
    </article>
  );
}

export function CoursesCtaSection({
  section,
  studyAreas,
  contact,
  courses = [],
  destinations = [],
  settings,
}: CoursesCtaSectionProps) {
  const extra = section?.extraJson ?? {};
  const hasCourses = courses.length > 0;
  const hasStudyAreas = studyAreas.length > 0;

  const eyebrow = section?.eyebrow ?? "Academic Disciplines";
  const areaHeadingBefore = section?.headingBefore ?? "Explore";
  const areaHeadingHighlight = section?.headingHighlight ?? "Study Areas";
  const areaSubtitle = section?.subtitle ?? undefined;

  const coursesHeadingBefore =
    typeof extra.coursesHeadingBefore === "string" && extra.coursesHeadingBefore.trim()
      ? extra.coursesHeadingBefore
      : "Hot";
  const coursesHeadingHighlight =
    typeof extra.coursesHeadingHighlight === "string" && extra.coursesHeadingHighlight.trim()
      ? extra.coursesHeadingHighlight
      : "Courses";
  const coursesSubtitle =
    typeof extra.coursesSubtitle === "string" && extra.coursesSubtitle.trim()
      ? extra.coursesSubtitle
      : undefined;

  const ctaLabel = section?.ctaPrimaryLabel ?? "View All";
  const ctaHref = section?.ctaPrimaryHref ?? "/courses";
  const bannerTitle = section?.headingFull ?? "Not Sure\nWhich Course to Take?";
  const bannerSecondaryLabel = section?.ctaSecondaryLabel ?? "Book Counselling";
  const bannerSecondaryHref = section?.ctaSecondaryHref ?? "/contact#enquiry";
  const bannerImage = section?.imageUrl ?? "";
  const bannerImageAlt = section?.imageAlt ?? "";
  const bannerCallLabel =
    typeof extra.bannerCallLabel === "string" ? extra.bannerCallLabel : "Take a Free Call";

  const hasVideo = Boolean(settings?.tourVideoYoutubeId);

  return (
    <section className="section-pad overflow-x-clip bg-[linear-gradient(180deg,#303a96_0%,#2a3489_100%)] text-white">
      <div className="container">
        {!hasCourses && !hasStudyAreas ? (
          <EmptyStateNotice
            title="No Courses or Study Areas Listed"
            description="Courses and academic disciplines will appear here once published in the CMS."
          />
        ) : (
          <div className="space-y-16 md:space-y-24">
            {hasStudyAreas && (
              <div>
                <Reveal>
                  <SectionHeading
                    tone="light"
                    eyebrow={eyebrow}
                    before={areaHeadingBefore}
                    highlight={areaHeadingHighlight}
                    description={areaSubtitle}
                  />
                </Reveal>

                <Reveal delay={100} className="mt-10 md:mt-14">
                  <SnapCarousel
                    label="Study areas"
                    itemClassName={slideClass}
                    controls="center"
                    surface="dark"
                    viewAll={
                      !hasCourses ? (
                        <ButtonLink href={ctaHref} variant="accent" size="md">
                          {ctaLabel}
                        </ButtonLink>
                      ) : undefined
                    }
                  >
                    {studyAreas.map((area) => {
                      const Icon =
                        areaIcons[(area.iconName ?? area.slug) as keyof typeof areaIcons] ?? Compass;
                      return (
                        <HotCard
                          key={area.slug}
                          imageSrc={area.imageUrl ?? ""}
                          imageAlt={area.imageUrl ? area.imageAlt || area.label : ""}
                          badge={{ kind: "icon", icon: <Icon className="h-7 w-7" aria-hidden="true" /> }}
                          title={area.label}
                          subtitle={area.description}
                          href={`/courses?area=${area.slug}`}
                        />
                      );
                    })}
                  </SnapCarousel>
                </Reveal>
              </div>
            )}

            {hasCourses && (
              <div>
                <Reveal>
                  <SectionHeading
                    tone="light"
                    eyebrow="Featured Programmes"
                    before={coursesHeadingBefore}
                    highlight={coursesHeadingHighlight}
                    description={coursesSubtitle}
                  />
                </Reveal>

                <Reveal delay={100} className="mt-10 md:mt-14">
                  <SnapCarousel
                    label="Hot courses"
                    itemClassName={slideClass}
                    controls="center"
                    surface="dark"
                    viewAll={
                      <ButtonLink href={ctaHref} variant="accent" size="md">
                        {ctaLabel}
                      </ButtonLink>
                    }
                  >
                    {courses.slice(0, MAX_HOME_COURSES).map((course) => {
                      const logo = course.universityLogo;
                      return (
                        <HotCard
                          key={course.id}
                          imageSrc={course.imageUrl ?? ""}
                          imageAlt={course.imageUrl ? course.imageAlt || course.title : ""}
                          badge={
                            logo
                              ? { kind: "logo", src: logo.src, alt: logo.alt }
                              : {
                                  kind: "icon",
                                  icon: <GraduationCap className="h-7 w-7" aria-hidden="true" />,
                                }
                          }
                          title={course.title}
                          subtitle={[course.universityName, course.destinationName]
                            .filter(Boolean)
                            .join(" · ")}
                          href={`/courses?area=${course.studyAreaSlug}`}
                        />
                      );
                    })}
                  </SnapCarousel>
                </Reveal>
              </div>
            )}
          </div>
        )}

        {/* Rounded "Not sure which course?" panel: copy left, video right */}
        <Reveal delay={120} className="mt-14 md:mt-24">
          <div className="grid items-center gap-8 rounded-[2rem] bg-navy-ink p-6 text-white shadow-lift sm:p-10 md:rounded-[3.25rem] md:p-12 lg:grid-cols-2 lg:gap-12 lg:pl-16">
            <div>
              <h3 className="!text-3xl !leading-[1.15] !font-light !text-white md:!text-5xl">
                <Lines text={bannerTitle} />
              </h3>

              <div className="mt-7 flex flex-wrap gap-4">
                <ButtonAnchor href={contact.primaryTel} variant="accent" size="lg">
                  <Phone className="h-5 w-5" aria-hidden="true" />
                  {bannerCallLabel}
                </ButtonAnchor>
                <ButtonLink href={bannerSecondaryHref} variant="light" size="lg">
                  {bannerSecondaryLabel}
                </ButtonLink>
              </div>

              <p className="mt-6 text-lg font-light text-white/85 md:text-xl">
                {section?.body ?? (
                  <>
                    Our{" "}
                    <span className="font-accent font-semibold text-[#b9c4ff] italic">
                      Career Counsellors
                    </span>{" "}
                    will help you match your academic profile with the right university.
                  </>
                )}
              </p>
            </div>

            {hasVideo && settings ? (
              <VideoFacade
                youtubeId={settings.tourVideoYoutubeId}
                title={settings.tourVideoTitle}
                watchUrl={settings.tourVideoWatchUrl}
                thumbnailUrl={settings.tourVideoThumbnailUrl || undefined}
                className="shadow-lift ring-1 ring-white/15"
              />
            ) : bannerImage ? (
              <div className="relative aspect-video w-full overflow-hidden rounded-2xl ring-1 ring-white/15">
                <Image
                  src={getOptimizedImageSrc(bannerImage, "card")}
                  alt={bannerImageAlt}
                  fill
                  sizes="(min-width: 1024px) 45vw, 100vw"
                  className="object-cover"
                />
              </div>
            ) : null}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
