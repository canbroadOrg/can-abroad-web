import type { Metadata } from "next";
import { blogPosts } from "@/data/blogs";
import { buildMetadata } from "@/lib/metadata";
import { BlogCard } from "@/components/cards/BlogCard";
import { PageBanner } from "@/components/ui/PageBanner";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";

export const metadata: Metadata = buildMetadata({
  title: "Blog & News",
  description:
    "Read CANBROAD articles on the benefits of studying abroad, choosing the right program, cultural adaptation and financial planning.",
  path: "/blog",
  image: "/images/blogs/benefits-of-studying-abroad.jpg",
});

export default function BlogPage() {
  const [featured, ...rest] = blogPosts;

  return (
    <>
      <PageBanner
        before="Blogs &"
        highlight="News"
        subtitle="Practical insights from CANBROAD on international study planning, programs and student life."
        crumbs={[{ label: "Blog & News" }]}
      />

      {/* Latest featured article (mirrors Sterling /blogs-and-news) */}
      {featured && (
        <section className="section-pad bg-white !pb-8">
          <div className="container">
            <p className="mb-4 text-sm font-medium tracking-[0.2em] text-brand-red uppercase">
              Featured Article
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
              eyebrow="Top Stories"
              before="All"
              highlight="Articles"
              align="left"
              description={`Browse all ${blogPosts.length} articles published on CANBROAD.`}
            />
          </Reveal>

          <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-2">
            {blogPosts.map((post, i) => (
              <Reveal key={post.slug} delay={i * 60}>
                <BlogCard post={post} />
              </Reveal>
            ))}
          </div>
          {rest.length === 0 ? null : null}
        </div>
      </section>
    </>
  );
}
