import type { Metadata } from "next";
import Image from "next/image";
import { CheckCircle2, Phone } from "lucide-react";
import { buildRouteMetadataFromDb, getActivePageSections } from "@/lib/queries/pages";
import { requireLiveDatabaseForRequest } from "@/lib/db-availability";
import { getOptimizedImageSrc } from "@/lib/cloudinary-url";
import { getPublicShellData } from "@/lib/queries/navigation";
import { getActiveServices } from "@/lib/queries/services";
import { getActiveStats } from "@/lib/queries/statistics";
import { ButtonAnchor, ButtonLink } from "@/components/ui/Button";
import { CountUp } from "@/components/ui/CountUp";
import { DatabaseUnavailableNotice } from "@/components/ui/DatabaseUnavailableNotice";
import { PageBanner } from "@/components/ui/PageBanner";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";

export async function generateMetadata(): Promise<Metadata> {
  return buildRouteMetadataFromDb("/about");
}

export default async function AboutPage() {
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

  const [shell, sectionsRes, servicesRes, statsRes] = await Promise.all([
    getPublicShellData(),
    getActivePageSections("about"),
    getActiveServices(),
    getActiveStats(),
  ]);

  if (!shell.dbAvailable || !sectionsRes.dbAvailable || !servicesRes.dbAvailable || !statsRes.dbAvailable) {
    return (
      <section className="section-pad bg-white pt-36">
        <div className="container">
          <DatabaseUnavailableNotice />
        </div>
      </section>
    );
  }

  const sections = sectionsRes.data.map;
  const stats = statsRes.data;
  const services = servicesRes.data;
  const { settings, contact } = shell;

  const banner = sections.banner;
  const featurePhoto = sections.feature_photo;
  const story = sections.story;
  const goal = sections.goal;
  const cta = sections.cta;

  const storyParagraphsRaw = story?.extraJson?.paragraphs;
  const storyParagraphs = Array.isArray(storyParagraphsRaw)
    ? storyParagraphsRaw.filter((p): p is string => typeof p === "string" && p.trim().length > 0)
    : [
        story?.body ||
          `Since its foundation in ${settings.foundedLabel}, our primary goal has been to give students thorough and ongoing support throughout the study abroad experience.`,
        story?.bodySecondary ||
          "At Canbroad, we are committed to moulding ambitious students’ aspirations and encouraging them to embark on a path of academic success and personal development.",
      ];

  const bannerPos =
    typeof banner?.extraJson?.imagePosition === "string"
      ? banner.extraJson.imagePosition
      : "50% 45%";

  return (
    <>
      <PageBanner
        before={banner?.headingBefore ?? "About"}
        highlight={banner?.headingHighlight ?? "CANBROAD"}
        after={banner?.headingAfter ?? undefined}
        subtitle={
          banner?.subtitle ??
          `A team committed to moulding ambitious students' aspirations and guiding them toward academic success since ${settings.foundedLabel}.`
        }
        crumbs={[{ label: "About Us" }]}
        image={
          banner?.imageUrl
            ? {
                src: banner.imageUrl,
                alt: banner.imageAlt ?? "",
              }
            : undefined
        }
        imagePosition={bannerPos}
      />

      {/* Full-width feature photo directly beneath banner */}
      {featurePhoto && featurePhoto.imageUrl && (
        <section className="bg-white pt-8 pb-0">
          <div className="container">
            <div className="relative h-64 w-full overflow-hidden rounded-3xl border border-line shadow-card md:h-[400px]">
              <Image
                src={getOptimizedImageSrc(featurePhoto.imageUrl, "hero")}
                alt={featurePhoto.imageAlt ?? ""}
                 fill
                priority
                sizes="(min-width: 1280px) 1280px, 100vw"
                className="object-cover"
              />
            </div>
          </div>
        </section>
      )}

      {/* Animated stats bar */}
      {stats.length > 0 && (
        <section className="section-pad bg-white !pb-12">
          <div className="container">
            <div className="mx-auto flex max-w-5xl flex-wrap justify-center gap-6 rounded-3xl border border-line bg-surface p-6 shadow-card sm:p-10">
              {stats.map((stat) => (
                <div
                  key={stat.id}
                  className="w-[calc((100%-1.5rem)/2)] text-center lg:w-[calc((100%-4.5rem)/4)]"
                >
                  <p className="font-accent text-4xl font-bold text-navy-deep md:text-6xl">
                    <CountUp value={stat.value} prefix={stat.prefix} suffix={stat.suffix} />
                  </p>
                  <p className="mt-2 text-base font-medium text-navy md:text-lg">{stat.label}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Verbatim CANBROAD story & structured overview */}
      {story && (
        <section className="section-pad bg-white !pt-6">
          <div className="container">
            <div className="mx-auto max-w-5xl">
              <Reveal>
                <SectionHeading
                  eyebrow={story.eyebrow ?? "Who We Are"}
                  before={story.headingBefore ?? "Welcome to"}
                  highlight={story.headingHighlight ?? "Canbroad"}
                  align="left"
                />
              </Reveal>

              <div className="mt-10 grid gap-6 md:grid-cols-2 md:gap-10">
                {storyParagraphs.map((paragraph, idx) => (
                  <Reveal key={idx} delay={(idx + 1) * 60}>
                    <p className="text-lg leading-relaxed text-body md:text-xl">{paragraph}</p>
                  </Reveal>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Vision & Mission band */}
      {goal && (
        <section className="section-pad bg-navy-deep text-white">
          <div className="container">
            <div className="mx-auto grid max-w-5xl gap-10 md:grid-cols-2 md:gap-14">
              <Reveal direction="left">
                <h2 className="mb-5 font-accent !text-3xl !font-semibold !text-white md:!text-4xl">
                  {goal.headingFull ?? "Our Goal"}
                </h2>
                <p className="text-lg leading-relaxed text-white/90 md:text-xl">
                  {goal.body ??
                    "To give students thorough and ongoing support throughout the study abroad experience — from selecting the right course and university to completing applications, visas and accommodation."}
                </p>
              </Reveal>
              <Reveal direction="right">
                <h2 className="mb-5 font-accent !text-3xl !font-semibold !text-white md:!text-4xl">
                  {goal.subtitle ?? "How We Support You"}
                </h2>
                <ul className="space-y-3">
                  {services.map((s) => (
                    <li key={s.slug} className="flex items-start gap-3 text-lg text-white/90">
                      <CheckCircle2
                        className="mt-1 h-5 w-5 shrink-0 text-brand-red"
                        aria-hidden="true"
                      />
                      <span>{s.title}</span>
                    </li>
                  ))}
                </ul>
              </Reveal>
            </div>
          </div>
        </section>
      )}

      {/* Next steps */}
      {cta && (
        <section className="section-pad bg-surface">
          <div className="container text-center">
            <Reveal>
              <SectionHeading
                eyebrow={cta.eyebrow ?? "Start Today"}
                before={cta.headingBefore ?? "Speak With"}
                highlight={cta.headingHighlight ?? "CANBROAD"}
                description={
                  cta.subtitle ??
                  "Visit our office or call our primary hotline to begin your study abroad plan."
                }
              />
              <div className="mt-8 flex flex-wrap justify-center gap-4">
                <ButtonLink
                  href={cta.ctaPrimaryHref ?? "/contact#enquiry"}
                  variant="accent"
                  size="lg"
                >
                  {cta.ctaPrimaryLabel ?? "Request Free Counselling"}
                </ButtonLink>
                <ButtonAnchor href={contact.primaryTel} variant="primary" size="lg">
                  <Phone className="h-5 w-5" aria-hidden="true" />
                  Call {contact.primaryDisplay}
                </ButtonAnchor>
                <ButtonLink
                  href={cta.ctaSecondaryHref ?? "/destinations"}
                  variant="outline"
                  size="lg"
                >
                  {!cta.ctaSecondaryLabel?.trim() || /^Explore \d+ Destinations$/i.test(cta.ctaSecondaryLabel.trim())
                    ? "Explore Destinations"
                    : cta.ctaSecondaryLabel}
                </ButtonLink>
              </div>
            </Reveal>
          </div>
        </section>
      )}
    </>
  );
}
