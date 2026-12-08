import { destinations } from "@/data/destinations";
import { intakeDisclaimer, intakes } from "@/data/intakes";
import { IntakeCard } from "@/components/cards/IntakeCard";
import { ButtonLink } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";

const featuredSlugs = ["united-kingdom", "canada", "australia"];

export function IntakesSection() {
  const featured = intakes
    .filter((i) => featuredSlugs.includes(i.destinationSlug))
    .map((info) => ({
      info,
      destination: destinations.find((d) => d.slug === info.destinationSlug)!,
    }))
    .filter((x) => Boolean(x.destination));

  return (
    <section className="section-pad bg-white">
      <div className="container">
        <Reveal>
          <SectionHeading
            eyebrow="Plan Ahead"
            before="Upcoming"
            highlight="Intakes"
            description="Explore typical admission windows and confirm exact application deadlines with a CANBROAD adviser."
          />
        </Reveal>

        <div className="mt-12 grid grid-cols-1 gap-6 md:mt-20 md:grid-cols-2 lg:grid-cols-3">
          {featured.map(({ info, destination }, idx) => (
            <Reveal key={destination.slug} delay={idx * 70}>
              <IntakeCard destination={destination} seasons={info.seasons} />
            </Reveal>
          ))}
        </div>

        <p className="mt-6 text-center text-sm text-muted">{intakeDisclaimer}</p>

        <div className="mt-8 flex justify-center">
          <ButtonLink href="/intakes" variant="primary" size="lg">
            View All 8 Destination Intakes
          </ButtonLink>
        </div>
      </div>
    </section>
  );
}
