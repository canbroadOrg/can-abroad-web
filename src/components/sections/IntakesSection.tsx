import { IntakeCard } from "@/components/cards/IntakeCard";
import { ButtonLink } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import type { Destination, IntakeInfo, PageSectionRecord } from "@/types";

interface IntakesSectionProps {
  section?: PageSectionRecord;
  featuredIntakes: IntakeInfo[];
  destinations: Destination[];
  intakeDisclaimer: string;
}

export function IntakesSection({
  section,
  featuredIntakes,
  destinations,
  intakeDisclaimer,
}: IntakesSectionProps) {
  const destMap = new Map(destinations.map((d) => [d.slug, d]));

  const items = featuredIntakes
    .map((info) => {
      const destination =
        destMap.get(info.destinationSlug) ??
        (info.destinationName && info.destinationImage
          ? {
              slug: info.destinationSlug,
              name: info.destinationName,
              ctaLabel: `Explore ${info.destinationName}`,
              image: info.destinationImage,
              summary: "",
              facts: { capital: "", language: "", currency: "" },
              article: { title: "", sections: [] },
            }
          : undefined);
      return destination ? { info, destination } : null;
    })
    .filter((x): x is { info: IntakeInfo; destination: Destination } => Boolean(x));

  const eyebrow = section?.eyebrow ?? "Plan Ahead";
  const headingBefore = section?.headingBefore ?? "Upcoming";
  const headingHighlight = section?.headingHighlight ?? "Intakes";
  const subtitle =
    section?.subtitle ??
    "Explore typical admission windows and confirm exact application deadlines with a CANBROAD adviser.";
  const ctaLabel =
    section?.ctaPrimaryLabel ?? `View All ${destinations.length} Destination Intakes`;
  const ctaHref = section?.ctaPrimaryHref ?? "/intakes";

  return (
    <section className="section-pad bg-white">
      <div className="container">
        <Reveal>
          <SectionHeading
            eyebrow={eyebrow}
            before={headingBefore}
            highlight={headingHighlight}
            description={subtitle}
          />
        </Reveal>

        <div className="mt-12 grid grid-cols-1 gap-6 md:mt-20 md:grid-cols-2 lg:grid-cols-3">
          {items.map(({ info, destination }, idx) => (
            <Reveal key={destination.slug} delay={idx * 70}>
              <IntakeCard destination={destination} seasons={info.seasons} />
            </Reveal>
          ))}
        </div>

        <p className="mt-6 text-center text-sm text-muted">{intakeDisclaimer}</p>

        <div className="mt-8 flex justify-center">
          <ButtonLink href={ctaHref} variant="primary" size="lg">
            {ctaLabel}
          </ButtonLink>
        </div>
      </div>
    </section>
  );
}
