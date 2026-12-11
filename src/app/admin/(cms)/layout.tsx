import { Suspense, type ReactNode } from "react";
import type { Metadata } from "next";
import type { RowDataPacket } from "mysql2/promise";
import { requireAdmin } from "@/lib/auth";
import { loadAdminData } from "@/lib/admin-db-guard";
import { query } from "@/lib/db";
import { getPublicSiteSettings } from "@/lib/queries/settings";
import { AdminDatabaseUnavailable } from "@/components/admin/AdminDatabaseUnavailable";
import { AdminShell } from "@/components/admin/AdminShell";

export const metadata: Metadata = {
  title: "CANBROAD CMS",
  robots: { index: false, follow: false },
};

async function AuthenticatedAdminLayout({ children }: { children: ReactNode }) {
  interface CountRow extends RowDataPacket {
    cnt: number;
  }

  const res = await loadAdminData(async () => {
    const admin = await requireAdmin();
    const [rows, settingsRes] = await Promise.all([
      query<CountRow[]>("SELECT COUNT(*) AS cnt FROM enquiries WHERE status = 'new'"),
      getPublicSiteSettings(),
    ]);
    const newCount = rows.length > 0 ? Number(rows[0].cnt) : 0;
    return { admin, newCount, logoWhiteUrl: settingsRes.data?.logoWhiteUrl ?? "" };
  }, "layout");

  if (!res.ok) {
    return (
      <div className="min-h-screen bg-surface px-4 py-12">
        <AdminDatabaseUnavailable />
      </div>
    );
  }

  return (
    <AdminShell
      admin={res.data.admin}
      newEnquiriesCount={res.data.newCount}
      logoWhiteUrl={res.data.logoWhiteUrl}
    >
      {children}
    </AdminShell>
  );
}

export default function AdminCmsLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-surface text-sm text-muted">
          Loading CANBROAD CMS...
        </div>
      }
    >
      <AuthenticatedAdminLayout>{children}</AuthenticatedAdminLayout>
    </Suspense>
  );
}
