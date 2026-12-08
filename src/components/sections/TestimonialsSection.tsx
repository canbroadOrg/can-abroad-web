import { testimonials } from "@/data/testimonials";
import { ButtonLink } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { TestimonialSlider } from "@/components/ui/TestimonialSlider";

export function TestimonialsSection() {
  return (
    <section className="section-pad bg-white">
      <div className="container">
        <Reveal>
          <SectionHeading
            eyebrow="Student Voices"
            before="Student"
            highlight="Success"
            after="Stories"
            description="Hear directly from students who trusted CANBROAD with their applications and visas."
          />
        </Reveal>

        <Reveal delay={120} className="mt-12 md:mt-16">
          <div className="rounded-[2.25rem] border border-line bg-surface p-3 shadow-card md:p-6">
            <TestimonialSlider items={testimonials} />
          </div>
        </Reveal>

        <div className="mt-10 flex justify-center">
          <ButtonLink href="/success-stories" variant="outline" size="lg">
            Read All {testimonials.length} Testimonials
          </ButtonLink>
        </div>
      </div>
    </section>
  );
}
