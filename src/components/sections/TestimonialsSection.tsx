import { AcceptedStudentsCarousel } from "@/components/ui/AcceptedStudentsCarousel";
import { EmptyStateNotice } from "@/components/ui/EmptyStateNotice";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { cn } from "@/lib/utils";
import type { AcceptedStudent, PageSectionRecord, Testimonial } from "@/types";

interface TestimonialsSectionProps {
  section?: PageSectionRecord;
  testimonials: Testimonial[];
  acceptedStudents?: AcceptedStudent[];
  /** Enables elevated solid curtain styling when rising over pinned Track Record cards. */
  hasStickyOverlap?: boolean;
}

export function TestimonialsSection({
  section,
  testimonials,
  acceptedStudents = [],
  hasStickyOverlap = false,
}: TestimonialsSectionProps) {
  const hasAcceptances = acceptedStudents.length > 0;
  const eyebrow = section?.eyebrow ?? (hasAcceptances ? "Global Admissions" : "Student Voices");
  const headingBefore =
    section?.headingBefore ?? (hasAcceptances ? "Accepted" : "Student");
  const headingHighlight =
    section?.headingHighlight ?? (hasAcceptances ? "Students" : "Success");
  const headingAfter =
    section?.headingAfter ?? (hasAcceptances ? undefined : "Stories");
  const description =
    section?.subtitle ??
    (hasAcceptances
      ? "Celebrated university offers secured by CANBROAD students across partner institutions."
      : "Hear directly from students who trusted CANBROAD with their applications and visas.");

  const baseCta = section?.ctaPrimaryLabel ?? "Read All Testimonials";
  const ctaLabel =
    testimonials.length > 0 && baseCta === "Read All Testimonials"
      ? `Read All ${testimonials.length} Testimonials`
      : baseCta;
  const ctaHref = section?.ctaPrimaryHref ?? "/success-stories";

  return (
    <section
      data-student-voices-curtain={hasStickyOverlap ? "true" : undefined}
      aria-label={`${headingBefore} ${headingHighlight}${headingAfter ? ` ${headingAfter}` : ""}`}
      className={cn(
        "relative overflow-x-clip bg-[#161f62] bg-[linear-gradient(180deg,#18226b_0%,#151d5b_55%,#12184e_100%)] text-white",
        hasStickyOverlap
          ? "z-20 border-t border-white/20 pt-14 pb-16 shadow-[0_-24px_64px_rgba(5,9,38,0.58)] sm:pt-18 sm:pb-20 md:pt-28 lg:pt-36 lg:pb-28"
          : "z-10 pt-16 pb-16 sm:pt-20 sm:pb-20 lg:pt-24 lg:pb-28",
      )}
    >
      {/* Matching ambient blue depth connecting cleanly from Track Record */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_78%_28%,rgba(96,132,255,0.16),transparent_50%)]"
      />

      <div className="container relative z-10">
        <Reveal>
          <SectionHeading
            tone="light"
            eyebrow={eyebrow}
            before={headingBefore}
            highlight={headingHighlight}
            after={headingAfter}
            description={description}
          />
        </Reveal>

        <div className="mt-10 md:mt-14">
          {acceptedStudents.length === 0 && testimonials.length === 0 ? (
            <EmptyStateNotice
              title="No Student Stories Yet"
              description="Accepted student highlights and testimonials will appear here once published."
            />
          ) : (
            <AcceptedStudentsCarousel
              acceptedStudents={acceptedStudents}
              testimonials={testimonials}
              ctaLabel={ctaLabel}
              ctaHref={ctaHref}
            />
          )}
        </div>
      </div>
    </section>
  );
}
