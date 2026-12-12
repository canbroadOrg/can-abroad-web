import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { loadAdminData } from "@/lib/admin-db-guard";
import { getAllBlogPostsForAdmin } from "@/lib/queries/blogs";
import { listCombinedMediaAssets } from "@/lib/media-library";
import { AdminDatabaseUnavailable } from "@/components/admin/AdminDatabaseUnavailable";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { AdminListSkeleton } from "@/components/admin/AdminSkeletons";
import { BlogsManager } from "@/components/admin/editors/BlogsManager";

async function BlogsContent() {
  const res = await loadAdminData(async () => {
    await requireAdmin();
    return Promise.all([getAllBlogPostsForAdmin(), listCombinedMediaAssets()]);
  }, "blogs");

  if (!res.ok) {
    return <AdminDatabaseUnavailable />;
  }

  const [posts, mediaAssets] = res.data;

  return <BlogsManager initialPosts={posts} mediaAssets={mediaAssets} />;
}

export default function AdminBlogsPage() {
  return (
    <div>
      <AdminPageHeader
        title="Blog & Articles"
        description="Create, edit, preview, publish or draft study abroad blog posts."
        crumbs={[{ label: "Blog Posts" }]}
      />
      <Suspense fallback={<AdminListSkeleton rows={5} />}>
        <BlogsContent />
      </Suspense>
    </div>
  );
}
