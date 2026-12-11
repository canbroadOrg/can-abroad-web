import { IntakeCard } from "@/components/cards/IntakeCard";
import { ButtonLink } from "@/components/ui/Button";
import { CardGrid } from "@/components/ui/CardGrid";
import { EmptyStateNotice } from "@/components/ui/EmptyStateNotice";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { SnapCarousel } from "@/components/ui/SnapCarousel";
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
  const rawCta = section?.ctaPrimaryLabel?.trim();
  const ctaLabel =
    !rawCta || /^View All \d+ Destination Intakes$/i.test(rawCta)
      ? "View All Destination Intakes"
      : rawCta;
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
        ) : items.length <= 3 ? (
          <CardGrid columns={3} gap="md" className="mx-auto mt-12 max-w-6xl md:mt-16">
            {items.map(({ info, destination }, idx) => (
              <Reveal key={destination.slug} delay={idx * 70} className="h-full">
                <IntakeCard destination={destination} seasons={info.seasons} variant="home" />
              </Reveal>
            ))}
          </CardGrid>
        ) : (
          <div className="mx-auto mt-12 max-w-6xl md:mt-16">
            <SnapCarousel
              label="Upcoming university intakes"
              itemClassName="basis-full md:basis-1/2 lg:basis-1/3"
              controls="center"
              surface="light"
            >
              {items.map(({ info, destination }) => (
                <IntakeCard
                  key={destination.slug}
                  destination={destination}
                  seasons={info.seasons}
                  variant="home"
                />
              ))}
            </SnapCarousel>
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
