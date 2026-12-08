import { destinations } from "@/data/destinations";
import { DestinationCard } from "@/components/cards/DestinationCard";
import { ButtonLink } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";
import { Highlight } from "@/components/ui/SectionHeading";

export function DestinationsSection() {
  return (
    <section className="section-pad bg-white">
      <div className="container">
        <Reveal>
          <div className="mx-auto max-w-2xl text-center">
            <p className="mb-3 text-sm font-medium tracking-[0.2em] text-brand-red uppercase">
              Shape Your Professional Path
            </p>
            <h2 className="md:!leading-[1.25] xl:!leading-[1.25]">
              <Highlight>Where</Highlight> do you <br />
              want to study{" "}
              <span
                aria-hidden="true"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-navy-deep font-sans text-xl font-light text-white md:h-12 md:w-12 md:text-3xl"
              >
                ?
              </span>
            </h2>
            <p className="mt-4 text-muted md:text-lg">
              Explore diverse global opportunities across the 8 countries CANBROAD supports.
            </p>
          </div>
        </Reveal>

        <div className="mt-10 grid grid-cols-1 gap-6 md:mt-20 md:grid-cols-2 lg:grid-cols-4">
          {destinations.map((dest, i) => (
            <Reveal key={dest.slug} delay={i * 60}>
              <DestinationCard destination={dest} />
            </Reveal>
          ))}
        </div>

        <div className="mt-12 flex justify-center">
          <ButtonLink href="/destinations" variant="outline" size="lg">
            Compare All 8 Destinations
          </ButtonLink>
        </div>
      </div>
    </section>
  );
}
