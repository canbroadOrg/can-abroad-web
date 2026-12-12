import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { loadAdminData } from "@/lib/admin-db-guard";
import { getDestinationByIdForAdmin } from "@/lib/queries/destinations";
import { getIntakeByDestinationIdForAdmin } from "@/lib/queries/intakes";
import { listCombinedMediaAssets } from "@/lib/media-library";
import { AdminDatabaseUnavailable } from "@/components/admin/AdminDatabaseUnavailable";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { AdminDetailEditorSkeleton } from "@/components/admin/AdminSkeletons";
import { DestinationDetailEditor } from "@/components/admin/editors/DestinationDetailEditor";

async function DestinationDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const destId = Number(id);
  if (!Number.isInteger(destId) || destId <= 0) {
    notFound();
  }

  const res = await loadAdminData(async () => {
    await requireAdmin();
    return Promise.all([
      getDestinationByIdForAdmin(destId),
      getIntakeByDestinationIdForAdmin(destId),
      listCombinedMediaAssets(),
    ]);
  }, "destination-detail");

  if (!res.ok) {
    return <AdminDatabaseUnavailable />;
  }

  const [destination, intake, mediaAssets] = res.data;

  if (!destination) {
    notFound();
  }

  return (
    <div>
      <AdminPageHeader
        title={`${destination.name} Guide Editor`}
        description="Manage country overview, facts, intake details, and ordered guide sections."
        crumbs={[
          { label: "Destinations", href: "/admin/destinations" },
          { label: destination.name },
        ]}
        actions={
          <div className="flex flex-wrap gap-2">
            <Link
              href="/admin/destinations"
              className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-white px-3.5 py-2 text-sm font-medium text-body hover:bg-surface"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              All Destinations
            </Link>
            <a
              href={`/destinations/${destination.slug}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-navy bg-white px-3.5 py-2 text-sm font-medium text-navy hover:bg-navy hover:text-white"
            >
              View Live Guide
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>
        }
      />

      <DestinationDetailEditor
        destination={destination}
        intake={intake}
        mediaAssets={mediaAssets}
      />
    </div>
  );
}

export default function AdminDestinationDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div>
          <AdminPageHeader
            title="Destination Guide Editor"
            description="Manage country overview, facts, intake details, and ordered guide sections."
            crumbs={[{ label: "Destinations", href: "/admin/destinations" }, { label: "Guide Editor" }]}
            actions={
              <Link
                href="/admin/destinations"
                className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-white px-3.5 py-2 text-sm font-medium text-body hover:bg-surface"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                All Destinations
              </Link>
            }
          />
          <AdminDetailEditorSkeleton />
        </div>
      }
    >
      <DestinationDetailContent params={params} />
    </Suspense>
  );
}
