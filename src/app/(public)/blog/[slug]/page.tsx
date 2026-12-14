import { Suspense } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, Info, Phone } from "lucide-react";
import { buildWhatsappLink } from "@/lib/contact";
import { getOptimizedImageSrc } from "@/lib/cloudinary-url";
import { SafeMarkdownContent } from "@/lib/markdown";
import { buildMetadata } from "@/lib/metadata";
import {
  getPublishedBlogPostBySlug,
  getPublishedBlogPosts,
  getPublishedBlogSlugs,
} from "@/lib/queries/blogs";
import { getActiveDestinations } from "@/lib/queries/destinations";
import { getPublicShellData } from "@/lib/queries/navigation";
import { getPublicSiteSettings } from "@/lib/queries/settings";
import { requireLiveDatabaseForRequest } from "@/lib/db-availability";
import { ButtonAnchor, ButtonLink } from "@/components/ui/Button";
import { DatabaseUnavailableNotice } from "@/components/ui/DatabaseUnavailableNotice";
import { WhatsAppIcon } from "@/components/ui/icons";
import { PageBanner } from "@/components/ui/PageBanner";
import { DetailPageSkeleton } from "@/components/ui/PublicSkeletons";

export async function generateStaticParams() {
  const slugs = await getPublishedBlogSlugs();
  if (slugs.length === 0) return [{ slug: "__placeholder__" }];
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const dbLive = await requireLiveDatabaseForRequest();
  if (!dbLive) {
    return {
      title: "Service Temporarily Unavailable",
      robots: { index: false, follow: false },
    };
  }
  const { slug } = await params;
  const [{ data: post, dbAvailable }, settingsRes] = await Promise.all([
    getPublishedBlogPostBySlug(slug),
    getPublicSiteSettings(),
  ]);
  if (!dbAvailable || !settingsRes.dbAvailable) {
    return {
      title: "Service Temporarily Unavailable",
      robots: { index: false, follow: false },
    };
  }
  if (!post) return {};
  return buildMetadata({
    title: post.seoTitle || post.title,
    description: post.seoDescription || post.excerpt,
    path: `/blog/${post.slug}`,
    image: post.image.src,
    imageAlt: post.image.alt,
    siteName: settingsRes.data?.companyName || undefined,
    locale: settingsRes.data?.locale || undefined,
    siteUrl: settingsRes.data?.siteUrl || undefined,
  });
}

async function BlogDetailContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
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

  const { slug } = await params;
  const [postRes, allPostsRes, destRes, shell] = await Promise.all([
    getPublishedBlogPostBySlug(slug),
    getPublishedBlogPosts(),
    getActiveDestinations(),
    getPublicShellData(),
  ]);

  if (!postRes.dbAvailable || !allPostsRes.dbAvailable || !destRes.dbAvailable || !shell.dbAvailable) {
    return (
      <section className="section-pad bg-white pt-36">
        <div className="container">
          <DatabaseUnavailableNotice />
        </div>
      </section>
    );
  }

  const post = postRes.data;
  if (!post) notFound();

  const related = allPostsRes.data.filter((p) => p.slug !== post.slug);
  const destinations = destRes.data;
  const { settings, contact } = shell;
  const hasFullContent = Boolean(post.content && post.content.trim().length > 0);
  const whatsappHref = buildWhatsappLink(
    contact.whatsappUrl,
    `Hello CANBROAD, I read "${post.title}" and would like guidance.`,
  );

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
            {/* Editorial content (8 cols) */}
            <article className="lg:col-span-8">
              <div className="relative aspect-[16/10] w-full overflow-hidden rounded-3xl border border-line bg-soft shadow-card">
                <Image
                  src={getOptimizedImageSrc(post.image.src, "hero")}
                  alt={post.image.alt}
                  fill
                  priority
                  sizes="(min-width: 1024px) 60vw, 100vw"
                  className="object-cover"
                />
              </div>

              <div className="mt-8 space-y-6">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="inline-block rounded-full bg-surface px-4 py-1 text-xs font-medium tracking-wider text-navy uppercase">
                    {post.category}
                  </span>
                  {post.publishedAt && (
                    <span className="text-sm text-muted">
                      {new Date(post.publishedAt).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </span>
                  )}
                </div>

                <p className="text-xl leading-relaxed font-normal text-navy-deep md:text-2xl">
                  {post.excerpt}
                </p>

                {hasFullContent && post.content ? (
                  <div className="border-t border-line pt-6">
                    <SafeMarkdownContent markdown={post.content} />
                  </div>
                ) : (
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
                )}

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
                  {settings.logoUrl && (
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-white p-2 shadow-xs">
                      <Image
                        src={getOptimizedImageSrc(settings.logoUrl, "logo")}
                        alt={settings.companyName}
                        width={472}
                        height={375}
                        className="h-9 w-auto"
                      />
                    </div>
                  )}
                  <div>
                    <p className="font-medium text-navy-deep">{settings.legalName}</p>
                    <p className="text-sm text-muted">Study Abroad Advisory</p>
                  </div>
                </div>

                <p className="mt-4 border-t border-line pt-4 text-sm text-body">
                  Have questions about this topic? Speak directly with our counselling team.
                </p>

                <div className="mt-5 space-y-2.5">
                  <ButtonLink href="/contact#enquiry" variant="accent" size="sm" className="w-full">
                    Book Free Counselling
                  </ButtonLink>
                  <ButtonAnchor href={contact.primaryTel} variant="primary" size="sm" className="w-full">
                    <Phone className="h-4 w-4" aria-hidden="true" />
                    {contact.primaryDisplay}
                  </ButtonAnchor>
                  <ButtonAnchor
                    href={whatsappHref}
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

export default function BlogDetailPage(props: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense fallback={<DetailPageSkeleton />}>
      <BlogDetailContent params={props.params} />
    </Suspense>
  );
}
