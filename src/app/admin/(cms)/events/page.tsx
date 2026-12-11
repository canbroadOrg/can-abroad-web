import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { loadAdminData } from "@/lib/admin-db-guard";
import { getAllEventsForAdmin } from "@/lib/queries/events";
import { getAllDestinationsForAdmin } from "@/lib/queries/destinations";
import { listCombinedMediaAssets } from "@/lib/media-library";
import { AdminDatabaseUnavailable } from "@/components/admin/AdminDatabaseUnavailable";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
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
    <div>
      <AdminPageHeader
        title="Events & Counselling Sessions"
        description="Schedule public fairs, seminars, and webinars or keep personal 1-on-1 counselling active."
        crumbs={[{ label: "Events" }]}
      />
      <EventsManager
        initialItems={items}
        destinations={destinations}
        mediaAssets={mediaAssets}
      />
    </div>
  );
}

export default function AdminEventsPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-2xl border border-line bg-white p-8 text-sm text-muted">
          Loading events...
        </div>
      }
    >
      <EventsContent />
    </Suspense>
  );
}
