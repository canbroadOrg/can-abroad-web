import Image from "next/image";
import { CalendarDays, MapPin } from "lucide-react";
import { BlogCard } from "@/components/cards/BlogCard";
import { getOptimizedImageSrc } from "@/lib/cloudinary-url";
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

export function BlogAndUpdatesSection({
  section,
  posts,
  events,
  office,
  contact,
}: BlogAndUpdatesSectionProps) {
  const homePosts = posts.slice(0, 3);
  const featuredEvent = events[0] ?? null;

  const eventsHeading = section?.headingBefore ?? "Events & Sessions";
  const blogsHeading = section?.headingHighlight ?? "Blogs & News";
  const fallbackBadge = section?.eyebrow ?? "Personal Guidance";
  const fallbackTitle = section?.headingFull ?? "1-on-1 Study Abroad Counselling";
  const fallbackSchedule = section?.subtitle ?? "By appointment (in-person & phone)";
  const fallbackBody =
    section?.body ??
    "No public intake fairs are listed right now. Book a personal session with a CANBROAD counsellor to plan your course, application and visa timeline.";
  const fallbackImage = section?.imageUrl ?? "/images/hero/graduation.jpg";
  const fallbackImageAlt = section?.imageAlt ?? "Graduates celebrating international study success";
  const extra = section?.extraJson ?? {};
  const blogCtaPrefix =
    typeof extra.blogCtaPrefix === "string" ? extra.blogCtaPrefix : "Go to Blogs & News";

  const locationLine = office
    ? `${office.locality}, ${office.region}`
    : `${contact.officeLocality || "Calicut"}, ${contact.officeRegion || "Kerala"}`;

  return (
    <section className="section-pad bg-surface">
      <div className="container">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left 4 columns: Upcoming Event OR 1-on-1 Counselling Sessions */}
          <div className="lg:col-span-4">
            <Reveal>
              <h2 className="border-b border-navy/25 pb-4 font-accent !text-3xl !font-bold text-navy md:!text-4xl">
                {eventsHeading}
              </h2>
            </Reveal>

            <Reveal delay={80} className="mt-8 md:mt-12">
              {featuredEvent ? (
                <article className="overflow-hidden rounded-2xl border border-line bg-white shadow-card">
                  <div className="relative h-52 border-b-8 border-brand-red">
                    <Image
                      src={getOptimizedImageSrc(featuredEvent.image?.src || fallbackImage, "card")}
                      alt={featuredEvent.image?.alt || featuredEvent.title}
                      fill
                      sizes="(min-width: 1024px) 32vw, 100vw"
                      className="object-cover"
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-navy-ink/60 via-transparent to-transparent"
                    />
                    <span className="absolute bottom-0 left-0 rounded-tr-2xl bg-brand-red px-5 py-2 text-sm font-semibold text-white">
                      {featuredEvent.eventType || "Upcoming Event"}
                    </span>
                  </div>

                  <div className="p-6">
                    <h3 className="!text-2xl !font-normal text-navy-deep">
                      {featuredEvent.title}
                    </h3>
                    <p className="mt-2 flex items-center gap-2 text-sm text-muted">
                      <CalendarDays className="h-4 w-4 text-navy" aria-hidden="true" />
                      <span>
                        {featuredEvent.date}
                        {featuredEvent.mode ? ` · ${featuredEvent.mode}` : ""}
                      </span>
                    </p>
                    <p className="mt-1 flex items-center gap-2 text-sm text-muted">
                      <MapPin className="h-4 w-4 text-navy" aria-hidden="true" />
                      <span>{featuredEvent.location}</span>
                    </p>
                    <p className="mt-4 line-clamp-3 text-sm leading-relaxed text-body">
                      {featuredEvent.description}
                    </p>
                    <div className="mt-6 flex flex-wrap gap-3">
                      {featuredEvent.registrationUrl ? (
                        <ButtonAnchor
                          href={featuredEvent.registrationUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          variant="accent"
                          size="sm"
                        >
                          Register Now
                        </ButtonAnchor>
                      ) : (
                        <ButtonLink href="/contact#enquiry" variant="accent" size="sm">
                          Register Interest
                        </ButtonLink>
                      )}
                      <ButtonLink href="/events" variant="outline" size="sm">
                        All Events ({events.length})
                      </ButtonLink>
                    </div>
                  </div>
                </article>
              ) : (
                <article className="overflow-hidden rounded-2xl border border-line bg-white shadow-card">
                  <div className="relative h-52 border-b-8 border-brand-red">
                    <Image
                      src={getOptimizedImageSrc(fallbackImage, "card")}
                      alt={fallbackImageAlt}
                      fill
                      sizes="(min-width: 1024px) 32vw, 100vw"
                      className="object-cover"
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-navy-ink/60 via-transparent to-transparent"
                    />
                    <span className="absolute bottom-0 left-0 rounded-tr-2xl bg-brand-red px-5 py-2 text-sm font-semibold text-white">
                      {fallbackBadge}
                    </span>
                  </div>

                  <div className="p-6">
                    <h3 className="!text-2xl !font-normal text-navy-deep">{fallbackTitle}</h3>
                    <p className="mt-2 flex items-center gap-2 text-sm text-muted">
                      <CalendarDays className="h-4 w-4 text-navy" aria-hidden="true" />
                      <span>{fallbackSchedule}</span>
                    </p>
                    <p className="mt-1 flex items-center gap-2 text-sm text-muted">
                      <MapPin className="h-4 w-4 text-navy" aria-hidden="true" />
                      <span>{locationLine}</span>
                    </p>
                    <p className="mt-4 text-sm leading-relaxed text-body">{fallbackBody}</p>
                    <div className="mt-6 flex flex-wrap gap-3">
                      <ButtonLink
                        href={section?.ctaPrimaryHref ?? "/contact#enquiry"}
                        variant="accent"
                        size="sm"
                      >
                        {section?.ctaPrimaryLabel ?? "Book Session"}
                      </ButtonLink>
                      <ButtonLink
                        href={section?.ctaSecondaryHref ?? "/events"}
                        variant="outline"
                        size="sm"
                      >
                        {section?.ctaSecondaryLabel ?? "Events Page"}
                      </ButtonLink>
                    </div>
                  </div>
                </article>
              )}
            </Reveal>
          </div>

          {/* Right 8 columns: Blogs & News */}
          <div className="lg:col-span-8">
            <Reveal>
              <h2 className="border-b border-navy/25 pb-4 font-accent !text-3xl !font-bold text-navy md:!text-4xl">
                {blogsHeading}
              </h2>
            </Reveal>

            <div className="mt-8 flex flex-col gap-6 md:mt-12">
              {homePosts.map((post, i) => (
                <Reveal key={post.slug} delay={i * 80}>
                  <BlogCard post={post} />
                </Reveal>
              ))}
            </div>

            <div className="mt-8">
              <ButtonLink href="/blog" variant="primary" size="md">
                {blogCtaPrefix} ({posts.length} Articles)
              </ButtonLink>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
