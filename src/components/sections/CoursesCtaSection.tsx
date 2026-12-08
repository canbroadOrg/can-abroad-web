import Image from "next/image";
import Link from "next/link";
import { BookOpen, Briefcase, Compass, Cpu, FlaskConical, Palette, Phone } from "lucide-react";
import { contact } from "@/config/site";
import { studyAreas } from "@/data/catalog";
import { ButtonAnchor, ButtonLink } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";

const areaIcons = {
  business: Briefcase,
  engineering: Cpu,
  humanities: BookOpen,
  sciences: FlaskConical,
  arts: Palette,
} as const;

export function CoursesCtaSection() {
  return (
    <section className="section-pad bg-soft">
      <div className="container">
        <Reveal>
          <SectionHeading
            eyebrow="Academic Disciplines"
            before="Explore"
            highlight="Study Areas"
            description="Discover undergraduate (UG) and postgraduate (PG) pathways across major disciplines offered in our 8 study destinations."
          />
        </Reveal>

        <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 md:mt-20 md:grid-cols-3 lg:grid-cols-5">
          {studyAreas.map((area, i) => {
            const Icon = areaIcons[area.slug as keyof typeof areaIcons] ?? Compass;
            return (
              <Reveal key={area.slug} delay={i * 60}>
                <article className="group flex h-full flex-col overflow-hidden rounded-3xl border border-line bg-white shadow-card transition-all duration-300 hover:-translate-y-1 hover:shadow-lift">
                  <div className="relative h-24 bg-navy">
                    <Image
                      src="/images/universities/campus.jpg"
                      alt=""
                      aria-hidden="true"
                      fill
                      sizes="(min-width: 1024px) 20vw, 50vw"
                      className="object-cover object-top opacity-40"
                    />
                    <div className="absolute -bottom-9 left-1/2 flex h-18 w-18 -translate-x-1/2 items-center justify-center rounded-full border-4 border-white bg-navy-deep text-white shadow-md transition-colors duration-300 group-hover:bg-brand-red">
                      <Icon className="h-7 w-7" aria-hidden="true" />
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col px-5 pt-13 pb-5 text-center">
                    <h3 className="!text-xl !font-medium text-navy-deep">{area.label}</h3>
                    <p className="mt-2 flex-1 text-sm text-muted">{area.description}</p>
                    <p className="mt-3 text-xs font-medium tracking-wide text-navy uppercase">
                      UG &amp; PG Pathways
                    </p>
                  </div>

                  <Link
                    href={`/courses?area=${area.slug}`}
                    className="block border-t border-line bg-surface py-3.5 text-center text-sm font-medium text-navy-deep transition-colors hover:bg-navy hover:text-white"
                  >
                    Know More
                  </Link>
                </article>
              </Reveal>
            );
          })}
        </div>

        <div className="mt-10 flex justify-center md:mt-14">
          <ButtonLink href="/courses" variant="primary" size="lg">
            Find Your Course
          </ButtonLink>
        </div>

        {/* Rounded navy Career Counsellor CTA banner (matches Sterling's #007275 box) */}
        <Reveal delay={120} className="mt-14 md:mt-24">
          <div className="grid items-center gap-8 rounded-3xl bg-navy-deep p-6 text-white shadow-lift sm:p-10 md:rounded-[3.25rem] md:p-14 lg:grid-cols-2 lg:gap-12">
            <div>
              <h3 className="!text-3xl !font-light !text-white md:!text-5xl md:!leading-[1.15]">
                Not Sure <br />
                Which Course to Take?
              </h3>
              <p className="mt-4 text-lg font-light text-white/85 md:text-2xl">
                Our <span className="font-accent font-semibold text-white">Career Counsellors</span>{" "}
                will help you match your academic profile with the right university.
              </p>

              <div className="mt-8 flex flex-wrap gap-4">
                <ButtonAnchor href={contact.primary.tel} variant="accent" size="lg">
                  <Phone className="h-5 w-5" aria-hidden="true" />
                  Take a Free Call
                </ButtonAnchor>
                <ButtonLink href="/contact#enquiry" variant="light" size="lg">
                  Book Counselling
                </ButtonLink>
              </div>
            </div>

            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl border-4 border-white/15">
              <Image
                src="/images/offices/counselling.jpg"
                alt="CANBROAD counsellor guiding a student in a modern counselling office"
                fill
                sizes="(min-width: 1024px) 45vw, 100vw"
                className="object-cover"
              />
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
