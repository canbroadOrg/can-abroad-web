import { Suspense } from "react";
import type { Metadata } from "next";
import { BookOpen, Briefcase, Compass, Cpu, FlaskConical, Palette, Phone } from "lucide-react";
import { contact, tourVideo } from "@/config/site";
import { studyAreas } from "@/data/catalog";
import { getService } from "@/data/services";
import { buildMetadata } from "@/lib/metadata";
import { CourseExplorer } from "@/components/sections/CourseExplorer";
import { ButtonAnchor, ButtonLink } from "@/components/ui/Button";
import { PageBanner } from "@/components/ui/PageBanner";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { VideoFacade } from "@/components/ui/VideoFacade";

export const metadata: Metadata = buildMetadata({
  title: "Find Your Course",
  description:
    "Explore undergraduate and postgraduate study areas with CANBROAD's academic advisors across 8 destinations and 500+ partner universities.",
  path: "/courses",
  image: "/images/universities/campus.jpg",
});

const areaIcons = {
  business: Briefcase,
  engineering: Cpu,
  humanities: BookOpen,
  sciences: FlaskConical,
  arts: Palette,
} as const;

export default function CoursesPage() {
  const courseAdvice = getService("course-advice");

  return (
    <>
      <PageBanner
        before="Find"
        highlight="Your Course"
        subtitle="Explore UG and PG study pathways with CANBROAD's experienced academic advisors."
        crumbs={[{ label: "Find Your Course" }]}
        image={{
          src: "/images/services/course-advice.jpg",
          alt: "Course guidance illustration",
        }}
      />

      {/* Confused CTA box + Study Areas overview (matches Sterling /find-your-course) */}
      <section className="section-pad bg-soft">
        <div className="container">
          <div className="grid items-center gap-8 rounded-3xl bg-navy-deep p-6 text-white shadow-lift sm:p-10 md:rounded-[3.25rem] md:p-14 lg:grid-cols-2 lg:gap-12">
            <div>
              <h2 className="!text-3xl !font-light !text-white md:!text-5xl md:!leading-[1.15]">
                Confused About <br />
                Which Course to Choose?
              </h2>
              <p className="mt-4 text-lg font-light text-white/85">
                {courseAdvice?.description}
              </p>
              <div className="mt-7 flex flex-wrap gap-4">
                <ButtonAnchor href={contact.primary.tel} variant="accent" size="lg">
                  <Phone className="h-5 w-5" aria-hidden="true" />
                  Take a Free Call
                </ButtonAnchor>
                <ButtonLink href="/contact#enquiry" variant="light" size="lg">
                  Book Course Advice
                </ButtonLink>
              </div>
            </div>

            <VideoFacade
              youtubeId={tourVideo.youtubeId}
              title="Take a Tour with CANBROAD"
              watchUrl={tourVideo.watchUrl}
            />
          </div>

          <div className="mt-16 md:mt-24">
            <h2 className="border-b-2 border-navy/15 pb-5 !text-3xl !font-light md:!text-4xl">
              Supported <span className="font-accent font-bold">Study Areas</span>
            </h2>
            <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
              {studyAreas.map((area, i) => {
                const Icon = areaIcons[area.slug as keyof typeof areaIcons] ?? Compass;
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
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Filter Explorer */}
      <section className="section-pad bg-white">
        <div className="container">
          <Reveal>
            <SectionHeading
              eyebrow="Course Guidance"
              before="Filter Your Way to the"
              highlight="Right Course"
              align="left"
              description="Narrow down by study level, academic discipline and country, then request a personalised university & course shortlist from CANBROAD."
            />
          </Reveal>

          <Suspense
            fallback={
              <div className="mt-10 rounded-3xl border border-line bg-surface p-8 text-muted">
                Loading course guidance filters...
              </div>
            }
          >
            <CourseExplorer />
          </Suspense>
        </div>
      </section>
    </>
  );
}
