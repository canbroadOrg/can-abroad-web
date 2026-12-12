import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { loadAdminData } from "@/lib/admin-db-guard";
import { getAllEventsForAdmin } from "@/lib/queries/events";
import { getAllDestinationsForAdmin } from "@/lib/queries/destinations";
import { listCombinedMediaAssets } from "@/lib/media-library";
import { AdminDatabaseUnavailable } from "@/components/admin/AdminDatabaseUnavailable";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { AdminListSkeleton } from "@/components/admin/AdminSkeletons";
import { EventsManager } from "@/components/admin/editors/EventsManager";

async function EventsContent() {
  const res = await loadAdminData(async () => {
    await requireAdmin();
    return Promise.all([
      getAllEventsForAdmin(),
      getAllDestinationsForAdmin(),
      listCombinedMediaAssets(),
    ]);
  }, "events");

  if (!res.ok) {
    return <AdminDatabaseUnavailable />;
  }

  const [items, destinations, mediaAssets] = res.data;

  return (
    <EventsManager
      initialItems={items}
      destinations={destinations}
      mediaAssets={mediaAssets}
    />
  );
}

export default function AdminEventsPage() {
  return (
    <div>
      <AdminPageHeader
        title="Events & Counselling Sessions"
        description="Schedule public fairs, seminars, and webinars or keep personal 1-on-1 counselling active."
        crumbs={[{ label: "Events" }]}
      />
      <Suspense fallback={<AdminListSkeleton rows={5} />}>
        <EventsContent />
      </Suspense>
    </div>
  );
}
