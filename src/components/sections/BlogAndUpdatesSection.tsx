import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getOptimizedImageSrc, MEDIA_DEFAULTS } from "@/lib/cloudinary-url";
import { ButtonAnchor, ButtonLink } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";
import type {
  BlogPost,
  EventItem,
  OfficeLocation,
  PageSectionRecord,
  PublicContactBundle,
} from "@/types";

interface BlogAndUpdatesSectionProps {
  section?: PageSectionRecord;
  posts: BlogPost[];
  events: EventItem[];
  office: OfficeLocation | null;
  contact: PublicContactBundle;
}

const MAX_EVENTS = 2;
const MAX_POSTS = 3;

function formatPublished(iso?: string | null): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}

function ColumnHeading({ children }: { children: string }) {
  return (
    <h2 className="border-b border-navy/25 pb-3 font-accent !text-3xl !font-bold text-navy italic md:!text-4xl">
      {children}
    </h2>
  );
}

export function BlogAndUpdatesSection({
  section,
  posts,
  events,
  office,
  contact,
}: BlogAndUpdatesSectionProps) {
  const homePosts = posts.slice(0, MAX_POSTS);
  const homeEvents = events.slice(0, MAX_EVENTS);

  const eventsHeading = section?.headingBefore ?? "Events";
  const blogsHeading = section?.headingHighlight ?? "Blogs & News";
  const fallbackBadge = section?.eyebrow ?? "Personal Guidance";
  const fallbackTitle = section?.headingFull ?? "1-on-1 Study Abroad Counselling";
  const fallbackSchedule = section?.subtitle ?? "By appointment (in-person & phone)";
  const fallbackBody =
    section?.body ??
    "No public intake fairs are listed right now. Book a personal session with a CANBROAD counsellor to plan your course, application and visa timeline.";
  const fallbackImage = section?.imageUrl ?? MEDIA_DEFAULTS.graduation;
  const fallbackImageAlt = section?.imageAlt ?? "Graduates celebrating international study success";
  const extra = section?.extraJson ?? {};
  const blogCtaLabel =
    typeof extra.blogCtaPrefix === "string" ? extra.blogCtaPrefix : "Go to Blogs & News";

  const locationLine = office
    ? `${office.locality}, ${office.region}`
    : `${contact.officeLocality || "Calicut"}, ${contact.officeRegion || "Kerala"}`;

  return (
    <section className="section-pad bg-surface">
      <div className="container">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-[minmax(0,35fr)_minmax(0,65fr)] lg:gap-14">
          {/* ───────── Events (≈35%) ───────── */}
          <div className="flex flex-col">
            <Reveal>
              <ColumnHeading>{eventsHeading}</ColumnHeading>
            </Reveal>

            <div className="mt-8 flex flex-1 flex-col gap-6 md:mt-10">
              {homeEvents.length > 0 ? (
                homeEvents.map((ev, i) => (
                  <Reveal key={ev.slug} delay={i * 80}>
                    <article className="overflow-hidden rounded-2xl border border-line bg-white shadow-card">
                      <div className="relative h-40 border-b-4 border-brand-red bg-soft sm:h-44">
                        <Image
                          src={getOptimizedImageSrc(ev.image?.src || fallbackImage, "card")}
                          alt={ev.image?.alt || ev.title}
                          fill
                          sizes="(min-width: 1024px) 34vw, 100vw"
                          className="object-cover"
                        />
                        <span className="absolute bottom-0 left-0 rounded-tr-xl bg-brand-red px-4 py-1.5 text-xs font-semibold text-white">
                          {ev.eventType || "Upcoming"}
                        </span>
                      </div>
                      <div className="p-5">
                        <h3 className="!text-lg !leading-snug !font-medium text-navy-deep md:!text-xl">
                          {ev.title}
                        </h3>
                        <p className="mt-1 text-sm text-muted">
                          {ev.date}
                          {ev.location ? ` | ${ev.location}` : ""}
                          {ev.mode ? ` · ${ev.mode}` : ""}
                        </p>
                        <div className="mt-3 flex items-end justify-between gap-3">
                          <p className="line-clamp-2 flex-1 text-xs leading-relaxed text-body">
                            {ev.description}
                          </p>
                          {ev.registrationUrl ? (
                            <ButtonAnchor
                              href={ev.registrationUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              variant="accent"
                              size="sm"
                              className="shrink-0"
                            >
                              Register Now
                            </ButtonAnchor>
                          ) : (
                            <ButtonLink
                              href="/contact#enquiry"
                              variant="accent"
                              size="sm"
                              className="shrink-0"
                            >
                              Register Interest
                            </ButtonLink>
                          )}
                        </div>
                      </div>
                    </article>
                  </Reveal>
                ))
              ) : (
                <Reveal delay={80}>
                  {/* Empty state: no public events – offer a real counselling session instead */}
                  <article className="overflow-hidden rounded-2xl border border-line bg-white shadow-card">
                    <div className="relative h-40 border-b-4 border-brand-red bg-soft sm:h-44">
                      <Image
                        src={getOptimizedImageSrc(fallbackImage, "card")}
                        alt={fallbackImageAlt}
                        fill
                        sizes="(min-width: 1024px) 34vw, 100vw"
                        className="object-cover"
                      />
                      <span className="absolute bottom-0 left-0 rounded-tr-xl bg-brand-red px-4 py-1.5 text-xs font-semibold text-white">
                        {fallbackBadge}
                      </span>
                    </div>
                    <div className="p-5">
                      <h3 className="!text-lg !leading-snug !font-medium text-navy-deep md:!text-xl">
                        {fallbackTitle}
                      </h3>
                      <p className="mt-1 text-sm text-muted">
                        {fallbackSchedule} | {locationLine}
                      </p>
                      <p className="mt-3 text-xs leading-relaxed text-body">{fallbackBody}</p>
                      <div className="mt-4">
                        <ButtonLink
                          href={section?.ctaPrimaryHref ?? "/contact#enquiry"}
                          variant="accent"
                          size="sm"
                        >
                          {section?.ctaPrimaryLabel ?? "Book Session"}
                        </ButtonLink>
                      </div>
                    </div>
                  </article>
                </Reveal>
              )}

              <div className="mt-auto pt-2">
                <ButtonLink
                  href={section?.ctaSecondaryHref ?? "/events"}
                  variant="primary"
                  size="sm"
                >
                  {homeEvents.length > 0 ? "See All Events" : (section?.ctaSecondaryLabel ?? "See All Events")}
                </ButtonLink>
              </div>
            </div>
          </div>

          {/* ───────── Blogs & News (≈65%) ───────── */}
          <div className="flex flex-col">
            <Reveal>
              <ColumnHeading>{blogsHeading}</ColumnHeading>
            </Reveal>

            <ul className="mt-8 flex flex-1 flex-col gap-6 md:mt-10">
              {homePosts.map((post, i) => {
                const published = formatPublished(post.publishedAt);
                return (
                  <li key={post.slug}>
                    <Reveal delay={i * 80}>
                      <Link
                        href={`/blog/${post.slug}`}
                        className="group flex items-start gap-4 sm:gap-6"
                      >
                        <div className="relative aspect-[4/3] w-32 shrink-0 overflow-hidden rounded-xl bg-soft sm:w-44 md:w-48">
                          <Image
                            src={getOptimizedImageSrc(post.image.src, "card")}
                            alt={post.image.alt}
                            fill
                            sizes="(min-width: 768px) 192px, (min-width: 640px) 176px, 128px"
                            className="object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          {post.category && (
                            <span className="text-xs font-medium tracking-wider text-brand-red uppercase">
                              {post.category}
                            </span>
                          )}
                          <h3 className="mt-0.5 line-clamp-2 !text-lg !leading-snug !font-normal text-navy-deep transition-colors group-hover:text-navy md:!text-[1.35rem]">
                            {post.title}
                          </h3>
                          {published && (
                            <p className="mt-1 text-xs font-semibold text-body">{published}</p>
                          )}
                          <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted">
                            {post.excerpt}
                          </p>
                          <span className="mt-2 inline-flex items-center gap-1.5 text-sm font-medium text-brand-red">
                            Read Article
                            <ArrowRight
                              className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1"
                              aria-hidden="true"
                            />
                          </span>
                        </div>
                      </Link>
                    </Reveal>
                  </li>
                );
              })}
            </ul>

            <div className="mt-8">
              <ButtonLink href="/blog" variant="primary" size="sm">
                {blogCtaLabel}
              </ButtonLink>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
