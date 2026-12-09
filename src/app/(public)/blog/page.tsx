import type { Metadata } from "next";
import { buildRouteMetadataFromDb, getActivePageSections } from "@/lib/queries/pages";
import { getPublishedBlogPosts } from "@/lib/queries/blogs";
import { BlogCard } from "@/components/cards/BlogCard";
import { DatabaseUnavailableNotice } from "@/components/ui/DatabaseUnavailableNotice";
import { PageBanner } from "@/components/ui/PageBanner";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";

export async function generateMetadata(): Promise<Metadata> {
  return buildRouteMetadataFromDb(
    "/blog",
    "Blog & News",
    "Read CANBROAD articles on the benefits of studying abroad, choosing the right program, cultural adaptation and financial planning.",
  );
}

export default async function BlogPage() {
  const [sectionsRes, blogsRes] = await Promise.all([
    getActivePageSections("blog"),
    getPublishedBlogPosts(),
  ]);

  if (!blogsRes.dbAvailable) {
    return (
      <section className="section-pad bg-white pt-36">
        <div className="container">
          <DatabaseUnavailableNotice />
        </div>
      </section>
    );
  }

  const sections = sectionsRes.data.map;
  const blogPosts = blogsRes.data;
  const featured = blogPosts.find((p) => p.isFeatured) ?? blogPosts[0];

  const banner = sections.banner;
  const listing = sections.listing;

  return (
    <>
      <PageBanner
        before={banner?.headingBefore ?? "Blogs &"}
        highlight={banner?.headingHighlight ?? "News"}
        subtitle={
          banner?.subtitle ??
          "Practical insights from CANBROAD on international study planning, programs and student life."
        }
        crumbs={[{ label: "Blog & News" }]}
      />

      {/* Latest featured article */}
      {featured && (
        <section className="section-pad bg-white !pb-8">
          <div className="container">
            <p className="mb-4 text-sm font-medium tracking-[0.2em] text-brand-red uppercase">
              {listing?.headingFull ?? "Featured Article"}
            </p>
            <BlogCard post={featured} layout="featured" />
          </div>
        </section>
      )}

      {/* All CANBROAD Blog Posts */}
      <section className="section-pad bg-surface">
        <div className="container">
          <Reveal>
            <SectionHeading
              eyebrow={listing?.eyebrow ?? "Top Stories"}
              before={listing?.headingBefore ?? "All"}
              highlight={listing?.headingHighlight ?? "Articles"}
              align="left"
              description={
                blogPosts.length > 0
                  ? `Browse all ${blogPosts.length} articles published on CANBROAD.`
                  : "No articles are published right now."
              }
            />
          </Reveal>

          <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-2">
            {blogPosts.map((post, i) => (
              <Reveal key={post.slug} delay={i * 60}>
                <BlogCard post={post} />
              </Reveal>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
