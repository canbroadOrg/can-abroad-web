import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { loadAdminData } from "@/lib/admin-db-guard";
import { getAllSettingsForAdmin } from "@/lib/queries/settings";
import { getAllOfficesForAdmin } from "@/lib/queries/offices";
import { getAllStatsForAdmin } from "@/lib/queries/statistics";
import { listCombinedMediaAssets } from "@/lib/media-library";
import { AdminDatabaseUnavailable } from "@/components/admin/AdminDatabaseUnavailable";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { SettingsManager } from "@/components/admin/editors/SettingsManager";

async function SettingsContent() {
  const res = await loadAdminData(async () => {
    await requireAdmin();
    return Promise.all([
      getAllSettingsForAdmin(),
      getAllOfficesForAdmin(),
      getAllStatsForAdmin(),
      listCombinedMediaAssets(),
    ]);
  }, "settings");

  if (!res.ok) {
    return <AdminDatabaseUnavailable />;
  }

  const [settings, offices, stats, mediaAssets] = res.data;

  return (
    <div>
      <AdminPageHeader
        title="Site Settings"
        description="Manage company identity, contact phone numbers, WhatsApp, email, office locations, track-record statistics, video, and footer copy."
        crumbs={[{ label: "Site Settings" }]}
      />
      <SettingsManager
        initialSettings={settings}
        initialOffices={offices}
        initialStats={stats}
        mediaAssets={mediaAssets}
      />
    </div>
  );
}

export default function AdminSettingsPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-2xl border border-line bg-white p-8 text-sm text-muted">
          Loading site settings...
        </div>
      }
    >
      <SettingsContent />
    </Suspense>
  );
}
