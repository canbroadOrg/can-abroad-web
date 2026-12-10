import type { Metadata } from "next";
import { buildRouteMetadataFromDb, getActivePageSections } from "@/lib/queries/pages";
import { MEDIA_DEFAULTS } from "@/lib/cloudinary-url";
import { getPublicSiteSettings } from "@/lib/queries/settings";
import { getActiveDestinations } from "@/lib/queries/destinations";
import { DestinationCard } from "@/components/cards/DestinationCard";
import { ButtonLink } from "@/components/ui/Button";
import { DatabaseUnavailableNotice } from "@/components/ui/DatabaseUnavailableNotice";
import { PageBanner } from "@/components/ui/PageBanner";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { VideoFacade } from "@/components/ui/VideoFacade";

export async function generateMetadata(): Promise<Metadata> {
  return buildRouteMetadataFromDb(
    "/destinations",
    "Study Destinations",
    "Explore CANBROAD's 8 international study destinations: United Kingdom, Canada, France, Australia, United States, Germany, Switzerland and Poland.",
  );
}

export default async function DestinationsPage() {
  const [sectionsRes, destRes, settingsRes] = await Promise.all([
    getActivePageSections("destinations"),
    getActiveDestinations(),
    getPublicSiteSettings(),
  ]);

  if (!destRes.dbAvailable || !settingsRes.dbAvailable) {
    return (
      <section className="section-pad bg-white pt-36">
        <div className="container">
          <DatabaseUnavailableNotice />
        </div>
      </section>
    );
  }

  const sections = sectionsRes.data.map;
  const destinations = destRes.data;
  const settings = settingsRes.data;

  const banner = sections.banner;
  const overview = sections.overview;
  const videoCta = sections.video_cta;

  return (
    <>
      <PageBanner
        before={banner?.headingBefore ?? "Study"}
        highlight={banner?.headingHighlight ?? "Destinations"}
        subtitle={
          banner?.subtitle ??
          `Find the right country for your undergraduate or postgraduate goals across ${destinations.length} supported destinations.`
        }
        crumbs={[{ label: "Study Destinations" }]}
        image={{
          src: banner?.imageUrl ?? MEDIA_DEFAULTS.universityCampus,
          alt: banner?.imageAlt ?? "Historic international university campus",
        }}
      />

      <section className="section-pad bg-white">
        <div className="container">
          <Reveal>
            <SectionHeading
              eyebrow={overview?.eyebrow ?? `${destinations.length} Countries`}
              before={overview?.headingBefore ?? "Explore Diverse"}
              highlight={overview?.headingHighlight ?? "Global"}
              after={overview?.headingAfter ?? "Opportunities"}
              description={
                overview?.subtitle ??
                "Select any destination below to read CANBROAD's detailed country guide covering academic advantages, study levels and student support."
              }
            />
          </Reveal>

          <div className="mt-12 grid grid-cols-1 gap-6 md:mt-16 md:grid-cols-2 lg:grid-cols-4">
            {destinations.map((dest, i) => (
              <Reveal key={dest.slug} delay={i * 50}>
                <DestinationCard destination={dest} />
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {videoCta && (
        <section className="section-pad bg-surface">
          <div className="container">
            <Reveal>
              <SectionHeading
                eyebrow={videoCta.eyebrow ?? "Take A Tour"}
                before={videoCta.headingBefore ?? "How to"}
                highlight={videoCta.headingHighlight ?? "Choose"}
                after={videoCta.headingAfter ?? "the Right Country"}
                description={
                  videoCta.subtitle ??
                  "Not sure whether the UK, Canada, Europe, Australia or the US suits your academic goals? Watch our overview or talk to a counsellor."
                }
              />
            </Reveal>

            <Reveal delay={100} className="mx-auto mt-10 max-w-3xl">
              <div className="rounded-3xl border border-line bg-white p-3 shadow-card md:p-4">
                <VideoFacade
                  youtubeId={settings.tourVideoYoutubeId}
                  title={settings.tourVideoTitle || "Take a Tour with CANBROAD"}
                  watchUrl={settings.tourVideoWatchUrl}
                />
              </div>
              <div className="mt-8 flex flex-wrap justify-center gap-4">
                <ButtonLink
                  href={videoCta.ctaPrimaryHref ?? "/courses"}
                  variant="primary"
                  size="lg"
                >
                  {videoCta.ctaPrimaryLabel ?? "Explore Study Areas"}
                </ButtonLink>
                <ButtonLink
                  href={videoCta.ctaSecondaryHref ?? "/contact#enquiry"}
                  variant="accent"
                  size="lg"
                >
                  {videoCta.ctaSecondaryLabel ?? "Get Country Guidance"}
                </ButtonLink>
              </div>
            </Reveal>
          </div>
        </section>
      )}
    </>
  );
}
