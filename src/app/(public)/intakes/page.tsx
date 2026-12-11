import type { Metadata } from "next";
import { Info } from "lucide-react";
import { buildRouteMetadataFromDb, getActivePageSections } from "@/lib/queries/pages";
import { requireLiveDatabaseForRequest } from "@/lib/db-availability";
import { getPublicSiteSettings } from "@/lib/queries/settings";
import { getActiveDestinations } from "@/lib/queries/destinations";
import { getActiveIntakes } from "@/lib/queries/intakes";
import { IntakeCard } from "@/components/cards/IntakeCard";
import { ButtonLink } from "@/components/ui/Button";
import { CardGrid } from "@/components/ui/CardGrid";
import { DatabaseUnavailableNotice } from "@/components/ui/DatabaseUnavailableNotice";
import { EmptyStateNotice } from "@/components/ui/EmptyStateNotice";
import { PageBanner } from "@/components/ui/PageBanner";
import { Reveal } from "@/components/ui/Reveal";
import type { Destination, IntakeInfo } from "@/types";

export async function generateMetadata(): Promise<Metadata> {
  return buildRouteMetadataFromDb("/intakes");
}

export default async function IntakesPage() {
  const dbLive = await requireLiveDatabaseForRequest();
  if (!dbLive) {
    return (
      <section className="section-pad bg-white pt-36">
        <div className="container">
          <DatabaseUnavailableNotice />
        </div>
      </section>
    );
  }

  const [sectionsRes, intakesRes, destRes, settingsRes] = await Promise.all([
    getActivePageSections("intakes"),
    getActiveIntakes(),
    getActiveDestinations(),
    getPublicSiteSettings(),
  ]);

  if (!sectionsRes.dbAvailable || !intakesRes.dbAvailable || !destRes.dbAvailable || !settingsRes.dbAvailable || !settingsRes.data) {
    return (
      <section className="section-pad bg-white pt-36">
        <div className="container">
          <DatabaseUnavailableNotice />
        </div>
      </section>
    );
  }

  const sections = sectionsRes.data.map;
  const destMap = new Map(destRes.data.map((d) => [d.slug, d]));

  const items = intakesRes.data
    .map((info) => {
      const destination = destMap.get(info.destinationSlug);
      return destination ? { info, destination } : null;
    })
    .filter((item): item is { info: IntakeInfo; destination: Destination } => Boolean(item));

  const banner = sections.banner;
  const overview = sections.overview;

  return (
    <>
      <PageBanner
        before={banner?.headingBefore ?? "Upcoming"}
        highlight={banner?.headingHighlight ?? "Intakes"}
        subtitle={
          banner?.subtitle ??
          `Indicative intake seasons across CANBROAD's ${items.length} supported study destinations.`
        }
        crumbs={[{ label: "Upcoming Intakes" }]}
      />

      <section className="section-pad bg-white">
        <div className="container">
          <div className="mx-auto mb-10 flex max-w-4xl items-start gap-3 rounded-2xl border border-navy/20 bg-surface p-5 text-sm text-body md:text-base">
            <Info className="mt-0.5 h-5 w-5 shrink-0 text-navy" aria-hidden="true" />
            <p>{settingsRes.data.intakeDisclaimer}</p>
          </div>

          {items.length === 0 ? (
            <EmptyStateNotice
              title="No Intakes Announced Yet"
              description="Upcoming university intake schedules will appear here once published in the CMS."
            />
          ) : (
            <CardGrid columns={3} gap="md">
              {items.map(({ info, destination }, i) => (
                <Reveal key={destination.slug} delay={i * 50}>
                  <IntakeCard destination={destination} seasons={info.seasons} />
                </Reveal>
              ))}
            </CardGrid>
          )}

          <div className="mt-12 flex justify-center">
            <ButtonLink
              href={overview?.ctaPrimaryHref ?? "/contact#enquiry"}
              variant="accent"
              size="lg"
            >
              {overview?.ctaPrimaryLabel ?? "Confirm Intake Deadlines"}
            </ButtonLink>
          </div>
        </div>
      </section>
    </>
  );
}
