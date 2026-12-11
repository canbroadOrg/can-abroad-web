import { IntakeCard } from "@/components/cards/IntakeCard";
import { ButtonLink } from "@/components/ui/Button";
import { EmptyStateNotice } from "@/components/ui/EmptyStateNotice";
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
    <section className="section-pad bg-surface">
      <div className="container">
        <Reveal>
          <SectionHeading
            eyebrow={eyebrow}
            before={headingBefore}
            highlight={headingHighlight}
            description={subtitle}
          />
        </Reveal>

        {items.length === 0 ? (
          <div className="mt-12 md:mt-16">
            <EmptyStateNotice
              title="No Intakes Announced Yet"
              description="Upcoming university intake schedules will appear here once published in the CMS."
            />
          </div>
        ) : (
          <div className="mx-auto mt-12 grid max-w-6xl grid-cols-1 items-stretch gap-6 md:mt-16 md:grid-cols-2 lg:grid-cols-3 lg:gap-7">
            {items.map(({ info, destination }, idx) => (
              <Reveal key={destination.slug} delay={idx * 70} className="h-full">
                <IntakeCard destination={destination} seasons={info.seasons} variant="home" />
              </Reveal>
            ))}
          </div>
        )}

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
