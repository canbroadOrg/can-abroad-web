import type { Metadata } from "next";
import { Info } from "lucide-react";
import { destinations } from "@/data/destinations";
import { intakeDisclaimer, intakes } from "@/data/intakes";
import { buildMetadata } from "@/lib/metadata";
import { IntakeCard } from "@/components/cards/IntakeCard";
import { ButtonLink } from "@/components/ui/Button";
import { PageBanner } from "@/components/ui/PageBanner";
import { Reveal } from "@/components/ui/Reveal";

export const metadata: Metadata = buildMetadata({
  title: "Upcoming Intakes",
  description:
    "View indicative university intake seasons across CANBROAD's 8 study destinations and confirm current application dates with our advisers.",
  path: "/intakes",
  image: "/images/universities/campus.jpg",
});

export default function IntakesPage() {
  const items = intakes
    .map((info) => ({
      info,
      destination: destinations.find((d) => d.slug === info.destinationSlug),
    }))
    .filter((item): item is { info: typeof item.info; destination: NonNullable<typeof item.destination> } =>
      Boolean(item.destination),
    );

  return (
    <>
      <PageBanner
        before="Upcoming"
        highlight="Intakes"
        subtitle="Indicative intake seasons across CANBROAD's 8 supported study destinations."
        crumbs={[{ label: "Upcoming Intakes" }]}
      />

      <section className="section-pad bg-white">
        <div className="container">
          <div className="mx-auto mb-10 flex max-w-4xl items-start gap-3 rounded-2xl border border-navy/20 bg-surface p-5 text-sm text-body md:text-base">
            <Info className="mt-0.5 h-5 w-5 shrink-0 text-navy" aria-hidden="true" />
            <p>{intakeDisclaimer}</p>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {items.map(({ info, destination }, i) => (
              <Reveal key={destination.slug} delay={i * 50}>
                <IntakeCard destination={destination} seasons={info.seasons} />
              </Reveal>
            ))}
          </div>

          <div className="mt-12 flex justify-center">
            <ButtonLink href="/contact#enquiry" variant="accent" size="lg">
              Confirm Intake Deadlines
            </ButtonLink>
          </div>
        </div>
      </section>
    </>
  );
}
