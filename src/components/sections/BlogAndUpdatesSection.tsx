import Image from "next/image";
import { CalendarDays, MapPin } from "lucide-react";
import { contact } from "@/config/site";
import { blogPosts } from "@/data/blogs";
import { events } from "@/data/catalog";
import { BlogCard } from "@/components/cards/BlogCard";
import { ButtonLink } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";

export function BlogAndUpdatesSection() {
  const homePosts = blogPosts.slice(0, 3);

  return (
    <section className="section-pad bg-surface">
      <div className="container">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left 4 columns: Events & 1-on-1 Counselling Sessions (honest state when events = []) */}
          <div className="lg:col-span-4">
            <Reveal>
              <h2 className="border-b border-navy/25 pb-4 font-accent !text-3xl !font-bold text-navy md:!text-4xl">
                Events &amp; Sessions
              </h2>
            </Reveal>

            <Reveal delay={80} className="mt-8 md:mt-12">
              {events.length > 0 ? null : (
                <article className="overflow-hidden rounded-2xl border border-line bg-white shadow-card">
                  <div className="relative h-52 border-b-8 border-brand-red">
                    <Image
                      src="/images/hero/graduation.jpg"
                      alt="Graduates celebrating international study success"
                      fill
                      sizes="(min-width: 1024px) 32vw, 100vw"
                      className="object-cover"
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-navy-ink/60 via-transparent to-transparent"
                    />
                    <span className="absolute bottom-0 left-0 rounded-tr-2xl bg-brand-red px-5 py-2 text-sm font-semibold text-white">
                      Personal Guidance
                    </span>
                  </div>

                  <div className="p-6">
                    <h3 className="!text-2xl !font-normal text-navy-deep">
                      1-on-1 Study Abroad Counselling
                    </h3>
                    <p className="mt-2 flex items-center gap-2 text-sm text-muted">
                      <CalendarDays className="h-4 w-4 text-navy" aria-hidden="true" />
                      <span>By appointment (in-person &amp; phone)</span>
                    </p>
                    <p className="mt-1 flex items-center gap-2 text-sm text-muted">
                      <MapPin className="h-4 w-4 text-navy" aria-hidden="true" />
                      <span>{contact.address.locality}, {contact.address.region}</span>
                    </p>
                    <p className="mt-4 text-sm leading-relaxed text-body">
                      No public intake fairs are listed right now. Book a personal session with a
                      CANBROAD counsellor to plan your course, application and visa timeline.
                    </p>
                    <div className="mt-6 flex flex-wrap gap-3">
                      <ButtonLink href="/contact#enquiry" variant="accent" size="sm">
                        Book Session
                      </ButtonLink>
                      <ButtonLink href="/events" variant="outline" size="sm">
                        Events Page
                      </ButtonLink>
                    </div>
                  </div>
                </article>
              )}
            </Reveal>
          </div>

          {/* Right 8 columns: Blogs & News (all verified CANBROAD entries) */}
          <div className="lg:col-span-8">
            <Reveal>
              <h2 className="border-b border-navy/25 pb-4 font-accent !text-3xl !font-bold text-navy md:!text-4xl">
                Blogs &amp; News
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
                Go to Blogs &amp; News ({blogPosts.length} Articles)
              </ButtonLink>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
