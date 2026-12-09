import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { BlogPost } from "@/types";
import { getOptimizedImageSrc } from "@/lib/cloudinary-url";
import { cn } from "@/lib/utils";

interface BlogCardProps {
  post: BlogPost;
  layout?: "horizontal" | "featured";
  className?: string;
}

/**
 * Horizontal thumbnail + content card matching the reference Blogs & News layout.
 */
export function BlogCard({ post, layout = "horizontal", className }: BlogCardProps) {
  const featured = layout === "featured";
  return (
    <article
      className={cn(
        "group overflow-hidden rounded-2xl border border-line bg-white p-4 shadow-card transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lift md:p-5",
        className,
      )}
    >
      <Link
        href={`/blog/${post.slug}`}
        className={cn(
          "flex flex-col gap-5 md:flex-row md:items-center md:gap-7",
          featured && "md:flex-row-reverse",
        )}
      >
        <div
          className={cn(
            "relative shrink-0 overflow-hidden rounded-2xl bg-soft",
            featured ? "h-56 w-full md:h-72 md:w-2/5" : "h-52 w-full md:h-[12.5rem] md:w-2/5",
          )}
        >
          <Image
            src={getOptimizedImageSrc(post.image.src, "card")}
            alt={post.image.alt}
            fill
            sizes="(min-width: 768px) 35vw, 100vw"
            className="object-cover transition-transform duration-700 group-hover:scale-105"
          />
        </div>

        <div className="flex flex-1 flex-col justify-center">
          <span className="mb-2 inline-flex w-fit items-center rounded-full bg-surface px-3 py-1 text-xs font-medium tracking-wider text-navy uppercase">
            {post.category}
          </span>
          <h3
            className={cn(
              "mb-3 !font-normal text-navy-deep transition-colors duration-200 group-hover:text-navy",
              featured ? "!text-2xl md:!text-4xl" : "!text-xl md:!text-[1.65rem] md:leading-snug",
            )}
          >
            {post.title}
          </h3>
          <p className={cn("text-muted", featured ? "line-clamp-4 text-base md:text-lg" : "line-clamp-2 text-sm md:text-base")}>
            {post.excerpt}
          </p>
          <span className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-brand-red md:text-base">
            Read Article
            <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true" />
          </span>
        </div>
      </Link>
    </article>
  );
}
