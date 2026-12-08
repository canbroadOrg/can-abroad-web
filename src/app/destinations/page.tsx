import type { Metadata } from "next";
import { tourVideo } from "@/config/site";
import { destinations } from "@/data/destinations";
import { buildMetadata } from "@/lib/metadata";
import { DestinationCard } from "@/components/cards/DestinationCard";
import { ButtonLink } from "@/components/ui/Button";
import { PageBanner } from "@/components/ui/PageBanner";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { VideoFacade } from "@/components/ui/VideoFacade";

export const metadata: Metadata = buildMetadata({
  title: "Study Destinations",
  description:
    "Explore CANBROAD's 8 international study destinations: United Kingdom, Canada, France, Australia, United States, Germany, Switzerland and Poland.",
  path: "/destinations",
  image: "/images/universities/campus.jpg",
});

export default function DestinationsPage() {
  return (
    <>
      <PageBanner
        before="Study"
        highlight="Destinations"
        subtitle="Find the right country for your undergraduate or postgraduate goals across 8 supported destinations."
        crumbs={[{ label: "Study Destinations" }]}
        image={{
          src: "/images/universities/campus.jpg",
          alt: "Historic international university campus",
        }}
      />

      <section className="section-pad bg-white">
        <div className="container">
          <Reveal>
            <SectionHeading
              eyebrow="8 Countries"
              before="Explore Diverse"
              highlight="Global"
              after="Opportunities"
              description="Select any destination below to read CANBROAD's detailed country guide covering academic advantages, study levels and student support."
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

      <section className="section-pad bg-surface">
        <div className="container">
          <Reveal>
            <SectionHeading
              eyebrow="Take A Tour"
              before="How to"
              highlight="Choose"
              after="the Right Country"
              description="Not sure whether the UK, Canada, Europe, Australia or the US suits your academic goals? Watch our overview or talk to a counsellor."
            />
          </Reveal>

          <Reveal delay={100} className="mx-auto mt-10 max-w-3xl">
            <div className="rounded-3xl border border-line bg-white p-3 shadow-card md:p-4">
              <VideoFacade
                youtubeId={tourVideo.youtubeId}
                title="Take a Tour with CANBROAD"
                watchUrl={tourVideo.watchUrl}
              />
            </div>
            <div className="mt-8 flex flex-wrap justify-center gap-4">
              <ButtonLink href="/courses" variant="primary" size="lg">
                Explore Study Areas
              </ButtonLink>
              <ButtonLink href="/contact#enquiry" variant="accent" size="lg">
                Get Country Guidance
              </ButtonLink>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
