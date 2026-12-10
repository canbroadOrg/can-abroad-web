import type { Metadata } from "next";
import Image from "next/image";
import { Quote } from "lucide-react";
import { buildRouteMetadataFromDb, getActivePageSections } from "@/lib/queries/pages";
import { getOptimizedImageSrc, MEDIA_DEFAULTS } from "@/lib/cloudinary-url";
import { getActiveTestimonials } from "@/lib/queries/testimonials";
import { getActiveStats, indexStats } from "@/lib/queries/statistics";
import { ButtonLink } from "@/components/ui/Button";
import { DatabaseUnavailableNotice } from "@/components/ui/DatabaseUnavailableNotice";
import { PageBanner } from "@/components/ui/PageBanner";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { TestimonialSlider } from "@/components/ui/TestimonialSlider";

export async function generateMetadata(): Promise<Metadata> {
  return buildRouteMetadataFromDb(
    "/success-stories",
    "Student Success Stories",
    "Read verified testimonials from CANBROAD students — Amal, Ashik Anish, Mayoogh Muraleedharan, Milen Shibu, Nabeel and Sharon Das.",
  );
}

export default async function SuccessStoriesPage() {
  const [sectionsRes, testimonialsRes, statsRes] = await Promise.all([
    getActivePageSections("success-stories"),
    getActiveTestimonials(),
    getActiveStats(),
  ]);

  if (!testimonialsRes.dbAvailable || !statsRes.dbAvailable) {
    return (
      <section className="section-pad bg-white pt-36">
        <div className="container">
          <DatabaseUnavailableNotice />
        </div>
      </section>
    );
  }

  const sections = sectionsRes.data.map;
  const testimonials = testimonialsRes.data;
  const statsMap = indexStats(statsRes.data);
  const admissions = statsMap.admissions ?? { value: 700, suffix: "+", label: "Admissions" };

  const banner = sections.banner;
  const sliderHeading = sections.slider_heading;
  const gridHeading = sections.grid_heading;

  return (
    <>
      <PageBanner
        before={banner?.headingBefore ?? "Student"}
        highlight={banner?.headingHighlight ?? "Success Stories"}
        subtitle={
          banner?.subtitle ??
          `${admissions.value}${admissions.suffix} admissions supported with personal guidance from first inquiry to visa approval.`
        }
        crumbs={[{ label: "Success Stories" }]}
        image={{
          src: banner?.imageUrl ?? MEDIA_DEFAULTS.graduation,
          alt: banner?.imageAlt ?? "Graduates throwing caps in celebration",
        }}
      />

      {/* Interactive slider highlight */}
      {sliderHeading && (
        <section className="section-pad bg-surface">
          <div className="container">
            <Reveal>
              <SectionHeading
                eyebrow={sliderHeading.eyebrow ?? "Happy Students Testimonial"}
                before={sliderHeading.headingBefore ?? "In Their"}
                highlight={sliderHeading.headingHighlight ?? "Own Words"}
              />
            </Reveal>

            <div className="mt-10 md:mt-14">
              <TestimonialSlider items={testimonials} />
            </div>
          </div>
        </section>
      )}

      {/* Complete student grid */}
      <section className="section-pad bg-white">
        <div className="container">
          <Reveal>
            <SectionHeading
              eyebrow={gridHeading?.eyebrow ?? "Verified Reviews"}
              before={gridHeading?.headingBefore ?? "All"}
              highlight={gridHeading?.headingHighlight ?? "Student"}
              after={gridHeading?.headingAfter ?? "Testimonials"}
              description={
                gridHeading?.subtitle ??
                "Every testimonial featured here comes directly from students supported by CANBROAD."
              }
            />
          </Reveal>

          <div className="mt-12 grid grid-cols-1 gap-8 md:mt-16 md:grid-cols-2 lg:grid-cols-3">
            {testimonials.map((t, i) => (
              <Reveal key={t.id} delay={i * 60}>
                <article className="flex h-full flex-col overflow-hidden rounded-3xl border border-line bg-surface shadow-card transition hover:-translate-y-1 hover:shadow-lift">
                  <div className="relative h-72 bg-soft">
                    <Image
                      src={getOptimizedImageSrc(t.photo.src, "avatar")}
                      alt={t.photo.alt}
                      fill
                      sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw"
                      className="object-cover"
                      style={{ objectPosition: t.photoPosition ?? "50% 25%" }}
                    />
                  </div>
                  <div className="flex flex-1 flex-col p-6 md:p-8">
                    <Quote className="mb-3 h-7 w-7 text-brand-red" aria-hidden="true" />
                    <blockquote className="flex-1 text-base leading-relaxed text-body">
                      &ldquo;{t.quote}&rdquo;
                    </blockquote>
                    <div className="mt-5 border-t border-line pt-4">
                      <p className="font-accent text-2xl font-bold text-navy-deep">{t.name}</p>
                      {(t.universityLabel || t.destinationLabel) && (
                        <p className="mt-1 text-sm text-muted">
                          {[t.universityLabel, t.destinationLabel].filter(Boolean).join(" · ")}
                        </p>
                      )}
                    </div>
                  </div>
                </article>
              </Reveal>
            ))}
          </div>

          <div className="mt-14 flex justify-center">
            <ButtonLink
              href={gridHeading?.ctaPrimaryHref ?? "/contact#enquiry"}
              variant="accent"
              size="lg"
            >
              {gridHeading?.ctaPrimaryLabel ?? "Start Your Journey Today"}
            </ButtonLink>
          </div>
        </div>
      </section>
    </>
  );
}
