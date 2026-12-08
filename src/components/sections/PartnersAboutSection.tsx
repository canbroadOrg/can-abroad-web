import Image from "next/image";
import { siteConfig } from "@/config/site";
import { getStat } from "@/data/stats";
import { ButtonLink } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";

export function PartnersAboutSection() {
  const universities = getStat("universities");
  const countries = getStat("countries");

  return (
    <section className="section-pad bg-white">
      <div className="container">
        <Reveal>
          <SectionHeading
            eyebrow="About CANBROAD"
            before="Our University"
            highlight="Network"
            description="Connecting ambitious students with trusted international universities since April 2021."
          />
        </Reveal>

        <Reveal delay={120} className="mt-12 md:mt-20">
          <div className="grid overflow-hidden rounded-3xl border border-line bg-white shadow-card lg:grid-cols-2">
            <div className="relative min-h-[280px] bg-soft lg:min-h-[420px]">
              <Image
                src="/images/universities/campus.jpg"
                alt="Historic university campus quad with students walking across green lawns"
                fill
                sizes="(min-width: 1024px) 50vw, 100vw"
                className="object-cover"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-navy-ink/75 via-navy-ink/20 to-transparent"
              />
              <div className="relative flex h-full items-end p-6 md:p-10">
                <div className="flex flex-wrap gap-3">
                  <span className="rounded-xl bg-white/95 px-4 py-2 text-sm font-medium text-navy-deep shadow backdrop-blur-sm md:text-base">
                    {universities.value}+ Partner Universities
                  </span>
                  <span className="rounded-xl bg-brand-red px-4 py-2 text-sm font-medium text-white shadow md:text-base">
                    {countries.value} Study Countries
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-col justify-center bg-navy-deep p-7 text-white sm:p-10 lg:p-14">
              <p className="text-xs font-medium tracking-[0.2em] text-white/75 uppercase">
                Welcome to CANBROAD
              </p>
              <h3 className="mt-2 !text-2xl !font-light !text-white md:!text-4xl">
                Moulding Aspirations Into Academic Success
              </h3>
              <p className="mt-5 leading-relaxed text-white/85">
                Since its foundation in {siteConfig.foundedLabel}, our primary goal has been to give
                students thorough and ongoing support throughout the study abroad experience. At
                Canbroad, we are committed to moulding ambitious students&rsquo; aspirations and
                encouraging them to embark on a path of academic success and personal development.
              </p>
              <p className="mt-4 leading-relaxed text-white/80">
                As the market leader in comprehensive study abroad solutions, we strive to be your
                reliable partner in achieving your educational goals.
              </p>

              <div className="mt-8 flex flex-wrap gap-4">
                <ButtonLink href="/about" variant="accent" size="md">
                  About Us
                </ButtonLink>
                <ButtonLink href="/universities" variant="outline-light" size="md">
                  University Partners
                </ButtonLink>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
