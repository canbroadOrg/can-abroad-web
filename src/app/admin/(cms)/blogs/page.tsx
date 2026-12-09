import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { getAllBlogPostsForAdmin } from "@/lib/queries/blogs";
import { listCombinedMediaAssets } from "@/lib/media-library";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { BlogsManager } from "@/components/admin/editors/BlogsManager";

async function BlogsContent() {
  await requireAdmin();
  const [posts, mediaAssets] = await Promise.all([
    getAllBlogPostsForAdmin(),
    listCombinedMediaAssets(),
  ]);

  return (
    <div>
      <AdminPageHeader
        title="Blog & Articles"
        description="Create, edit, preview, publish or draft study abroad blog posts."
        crumbs={[{ label: "Blog Posts" }]}
      />
      <BlogsManager initialPosts={posts} mediaAssets={mediaAssets} />
    </div>
  );
}

export default function AdminBlogsPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-2xl border border-line bg-white p-8 text-sm text-muted">
          Loading blog posts...
        </div>
      }
    >
      <BlogsContent />
    </Suspense>
  );
}
