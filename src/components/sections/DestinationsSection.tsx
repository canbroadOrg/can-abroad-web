import { DestinationCard } from "@/components/cards/DestinationCard";
import { ButtonLink } from "@/components/ui/Button";
import { CardGrid } from "@/components/ui/CardGrid";
import { EmptyStateNotice } from "@/components/ui/EmptyStateNotice";
import { Reveal } from "@/components/ui/Reveal";
import { Highlight } from "@/components/ui/SectionHeading";
import type { Destination, PageSectionRecord } from "@/types";

interface DestinationsSectionProps {
  section?: PageSectionRecord;
  destinations: Destination[];
}

function Lines({ text }: { text: string }) {
  const parts = text.split("\n");
  return (
    <>
      {parts.map((part, i) => (
        <span key={i}>
          {i > 0 && <br />}
          {part}
        </span>
      ))}
    </>
  );
}

export function DestinationsSection({ section, destinations }: DestinationsSectionProps) {
  const eyebrow = section?.eyebrow ?? "Shape Your Professional Path";
  const headingHighlight = section?.headingHighlight ?? "Where";
  const headingAfter = section?.headingAfter ?? "do you\nwant to study";
  const subtitle =
    section?.subtitle ??
    "Explore diverse global opportunities across the international destinations CANBROAD supports.";
  const rawCta = section?.ctaPrimaryLabel?.trim();
  const ctaLabel =
    !rawCta || /^Compare All \d+ Destinations$/i.test(rawCta)
      ? "Compare All Destinations"
      : rawCta;
  const ctaHref = section?.ctaPrimaryHref ?? "/destinations";

  return (
    <section className="section-pad bg-white">
      <div className="container">
        <Reveal>
          <div className="mx-auto max-w-2xl text-center">
            <p className="mb-3 text-sm font-medium tracking-[0.2em] text-brand-red uppercase">
              {eyebrow}
            </p>
            <h2 className="md:!leading-[1.25] xl:!leading-[1.25]">
              {section?.headingBefore ? <><Lines text={section.headingBefore} />{" "}</> : null}
              <Highlight>{headingHighlight}</Highlight>{" "}
              <Lines text={headingAfter} />{" "}
              <span
                aria-hidden="true"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-navy-deep font-sans text-xl font-light text-white md:h-12 md:w-12 md:text-3xl"
              >
                ?
              </span>
            </h2>
            <p className="mt-4 text-muted md:text-lg">{subtitle}</p>
          </div>
        </Reveal>

        {destinations.length === 0 ? (
          <div className="mt-10 md:mt-14">
            <EmptyStateNotice
              title="No Study Destinations Listed"
              description="Study destinations will appear here once published in the CMS."
            />
          </div>
        ) : (
          <CardGrid columns={4} gap="md" className="mt-10 md:mt-20">
            {destinations.map((dest, i) => (
              <Reveal key={dest.slug} delay={i * 60}>
                <DestinationCard destination={dest} />
              </Reveal>
            ))}
          </CardGrid>
        )}

        <div className="mt-12 flex justify-center">
          <ButtonLink href={ctaHref} variant="outline" size="lg">
            {ctaLabel}
          </ButtonLink>
        </div>
      </div>
    </section>
  );
}
