import type { Metadata } from "next";
import Image from "next/image";
import { Quote } from "lucide-react";
import { testimonials } from "@/data/testimonials";
import { getStat } from "@/data/stats";
import { buildMetadata } from "@/lib/metadata";
import { ButtonLink } from "@/components/ui/Button";
import { PageBanner } from "@/components/ui/PageBanner";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { TestimonialSlider } from "@/components/ui/TestimonialSlider";

export const metadata: Metadata = buildMetadata({
  title: "Student Success Stories",
  description:
    "Read verified testimonials from CANBROAD students — Amal, Ashik Anish, Mayoogh Muraleedharan, Milen Shibu, Nabeel and Sharon Das.",
  path: "/success-stories",
  image: "/images/hero/graduation.jpg",
});

export default function SuccessStoriesPage() {
  const admissions = getStat("admissions");

  return (
    <>
      <PageBanner
        before="Student"
        highlight="Success Stories"
        subtitle={`${admissions.value}+ admissions supported with personal guidance from first inquiry to visa approval.`}
        crumbs={[{ label: "Success Stories" }]}
        image={{
          src: "/images/hero/graduation.jpg",
          alt: "Graduates throwing caps in celebration",
        }}
      />

      {/* Interactive slider highlight */}
      <section className="section-pad bg-surface">
        <div className="container">
          <Reveal>
            <SectionHeading
              eyebrow="Happy Students Testimonial"
              before="In Their"
              highlight="Own Words"
            />
          </Reveal>

          <div className="mt-10 md:mt-14">
            <TestimonialSlider items={testimonials} />
          </div>
        </div>
      </section>

      {/* Complete 6-student grid */}
      <section className="section-pad bg-white">
        <div className="container">
          <Reveal>
            <SectionHeading
              eyebrow="Verified Reviews"
              before="All"
              highlight="Student"
              after="Testimonials"
              description="Every testimonial featured here comes directly from students supported by CANBROAD."
            />
          </Reveal>

          <div className="mt-12 grid grid-cols-1 gap-8 md:mt-16 md:grid-cols-2 lg:grid-cols-3">
            {testimonials.map((t, i) => (
              <Reveal key={t.id} delay={i * 60}>
                <article className="flex h-full flex-col overflow-hidden rounded-3xl border border-line bg-surface shadow-card transition hover:-translate-y-1 hover:shadow-lift">
                  <div className="relative h-72 bg-soft">
                    <Image
                      src={t.photo.src}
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
                    <p className="mt-5 border-t border-line pt-4 font-accent text-2xl font-bold text-navy-deep">
                      {t.name}
                    </p>
                  </div>
                </article>
              </Reveal>
            ))}
          </div>

          <div className="mt-14 flex justify-center">
            <ButtonLink href="/contact#enquiry" variant="accent" size="lg">
              Start Your Journey Today
            </ButtonLink>
          </div>
        </div>
      </section>
    </>
  );
}
