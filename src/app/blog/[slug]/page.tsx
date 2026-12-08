import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, Info, Phone } from "lucide-react";
import { contact, siteConfig } from "@/config/site";
import { blogPosts, getBlogPost } from "@/data/blogs";
import { destinations } from "@/data/destinations";
import { whatsappLink } from "@/lib/contact";
import { buildMetadata } from "@/lib/metadata";
import { ButtonAnchor, ButtonLink } from "@/components/ui/Button";
import { WhatsAppIcon } from "@/components/ui/icons";
import { PageBanner } from "@/components/ui/PageBanner";

export function generateStaticParams() {
  return blogPosts.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = getBlogPost(slug);
  if (!post) return {};
  return buildMetadata({
    title: post.title,
    description: post.excerpt,
    path: `/blog/${post.slug}`,
    image: post.image.src,
  });
}

export default async function BlogDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = getBlogPost(slug);
  if (!post) notFound();

  const related = blogPosts.filter((p) => p.slug !== post.slug);

  return (
    <>
      <PageBanner
        highlight={post.title}
        subtitle={post.category}
        crumbs={[{ label: "Blog & News", href: "/blog" }, { label: post.title }]}
      />

      <section className="section-pad bg-white">
        <div className="container">
          <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-12">
            {/* Editorial content (8 cols, matching Sterling /blog/[slug]) */}
            <article className="lg:col-span-8">
              <div className="relative aspect-[16/10] w-full overflow-hidden rounded-3xl border border-line bg-soft shadow-card">
                <Image
                  src={post.image.src}
                  alt={post.image.alt}
                  fill
                  priority
                  sizes="(min-width: 1024px) 60vw, 100vw"
                  className="object-cover"
                />
              </div>

              <div className="mt-8 space-y-6">
                <span className="inline-block rounded-full bg-surface px-4 py-1 text-xs font-medium tracking-wider text-navy uppercase">
                  {post.category}
                </span>

                <p className="text-xl leading-relaxed font-normal text-navy-deep md:text-2xl">
                  {post.excerpt}
                </p>

                {/* Honest placeholder notice — full body was unavailable on the old website */}
                <div className="flex items-start gap-3 rounded-2xl border border-navy/20 bg-surface p-6 text-body">
                  <Info className="mt-0.5 h-5 w-5 shrink-0 text-navy" aria-hidden="true" />
                  <div className="space-y-2 text-sm md:text-base">
                    <p className="font-medium text-navy-deep">Full Article Content Pending</p>
                    <p className="text-muted">
                      Only the summary above was published on the previous CANBROAD site. Full
                      editorial content will appear here once published. In the meantime, explore
                      our complete destination guides or speak directly with an adviser.
                    </p>
                  </div>
                </div>

                <div className="border-t border-line pt-6">
                  <h2 className="!text-xl !font-medium text-navy-deep">
                    Explore Verified Study Destination Guides
                  </h2>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {destinations.map((d) => (
                      <Link
                        key={d.slug}
                        href={`/destinations/${d.slug}`}
                        className="inline-flex min-h-10 items-center rounded-full border border-line bg-surface px-4 py-1.5 text-sm text-navy-deep transition hover:border-navy hover:bg-navy hover:text-white"
                      >
                        {d.name}
                      </Link>
                    ))}
                  </div>
                </div>
              </div>

              <div className="mt-10 border-t border-line pt-5">
                <Link
                  href="/blog"
                  className="inline-flex min-h-11 items-center gap-2 py-2 font-medium text-navy hover:text-brand-red"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  Back to All Articles
                </Link>
              </div>
            </article>

            {/* Sticky sidebar (4 cols) */}
            <aside className="space-y-6 lg:col-span-4 lg:sticky lg:top-28 lg:self-start">
              <div className="rounded-3xl border border-line bg-surface p-6 shadow-card">
                <div className="flex items-center gap-4">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-white p-2 shadow-xs">
                    <Image
                      src="/images/branding/canbroad-logo.png"
                      alt="CANBROAD"
                      width={472}
                      height={375}
                      className="h-9 w-auto"
                    />
                  </div>
                  <div>
                    <p className="font-medium text-navy-deep">{siteConfig.legalName}</p>
                    <p className="text-sm text-muted">Study Abroad Advisory</p>
                  </div>
                </div>

                <p className="mt-4 border-t border-line pt-4 text-sm text-body">
                  Have questions about this topic? Speak directly with our Calicut counselling team.
                </p>

                <div className="mt-5 space-y-2.5">
                  <ButtonLink href="/contact#enquiry" variant="accent" size="sm" className="w-full">
                    Book Free Counselling
                  </ButtonLink>
                  <ButtonAnchor href={contact.primary.tel} variant="primary" size="sm" className="w-full">
                    <Phone className="h-4 w-4" aria-hidden="true" />
                    {contact.primary.display}
                  </ButtonAnchor>
                  <ButtonAnchor
                    href={whatsappLink(`Hello CANBROAD, I read "${post.title}" and would like guidance.`)}
                    target="_blank"
                    rel="noopener noreferrer"
                    variant="outline"
                    size="sm"
                    className="w-full"
                  >
                    <WhatsAppIcon className="h-4 w-4" />
                    WhatsApp Us
                  </ButtonAnchor>
                </div>
              </div>

              <div className="rounded-3xl border border-line bg-white p-6">
                <h2 className="!text-xl !font-medium text-navy-deep">More Articles</h2>
                <ul className="mt-3 divide-y divide-line">
                  {related.map((r) => (
                    <li key={r.slug}>
                      <Link
                        href={`/blog/${r.slug}`}
                        className="group flex min-h-11 items-center justify-between gap-2 py-3 text-sm text-body hover:text-navy"
                      >
                        <span className="font-medium text-navy-deep group-hover:text-brand-red">
                          {r.title}
                        </span>
                        <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </aside>
          </div>
        </div>
      </section>
    </>
  );
}
