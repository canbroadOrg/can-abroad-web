import { ButtonLink } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { TestimonialSlider } from "@/components/ui/TestimonialSlider";
import type { PageSectionRecord, Testimonial } from "@/types";

interface TestimonialsSectionProps {
  section?: PageSectionRecord;
  testimonials: Testimonial[];
}

export function TestimonialsSection({ section, testimonials }: TestimonialsSectionProps) {
  const eyebrow = section?.eyebrow ?? "Student Voices";
  const headingBefore = section?.headingBefore ?? "Student";
  const headingHighlight = section?.headingHighlight ?? "Success";
  const headingAfter = section?.headingAfter ?? "Stories";
  const description =
    section?.subtitle ??
    "Hear directly from students who trusted CANBROAD with their applications and visas.";
  const ctaLabel = section?.ctaPrimaryLabel ?? `Read All ${testimonials.length} Testimonials`;
  const ctaHref = section?.ctaPrimaryHref ?? "/success-stories";

  return (
    <section className="section-pad bg-white">
      <div className="container">
        <Reveal>
          <SectionHeading
            eyebrow={eyebrow}
            before={headingBefore}
            highlight={headingHighlight}
            after={headingAfter}
            description={description}
          />
        </Reveal>

        <Reveal delay={120} className="mt-12 md:mt-16">
          <div className="rounded-[2.25rem] border border-line bg-surface p-3 shadow-card md:p-6">
            <TestimonialSlider items={testimonials} />
          </div>
        </Reveal>

        <div className="mt-10 flex justify-center">
          <ButtonLink href={ctaHref} variant="outline" size="lg">
            {ctaLabel.includes("All Testimonials")
              ? `Read All ${testimonials.length} Testimonials`
              : ctaLabel}
          </ButtonLink>
        </div>
      </div>
    </section>
  );
}
