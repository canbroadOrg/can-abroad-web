import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { getAllSettingsForAdmin } from "@/lib/queries/settings";
import { getAllOfficesForAdmin } from "@/lib/queries/offices";
import { getAllStatsForAdmin } from "@/lib/queries/statistics";
import { listCombinedMediaAssets } from "@/lib/media-library";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { SettingsManager } from "@/components/admin/editors/SettingsManager";

async function SettingsContent() {
  await requireAdmin();
  const [settings, offices, stats, mediaAssets] = await Promise.all([
    getAllSettingsForAdmin(),
    getAllOfficesForAdmin(),
    getAllStatsForAdmin(),
    listCombinedMediaAssets(),
  ]);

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
