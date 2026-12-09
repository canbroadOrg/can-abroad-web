import { Suspense, type ReactNode } from "react";
import type { Metadata } from "next";
import type { RowDataPacket } from "mysql2/promise";
import { requireAdmin } from "@/lib/auth";
import { query } from "@/lib/db";
import { AdminShell } from "@/components/admin/AdminShell";

export const metadata: Metadata = {
  title: "CANBROAD CMS",
  robots: { index: false, follow: false },
};

async function AuthenticatedAdminLayout({ children }: { children: ReactNode }) {
  const admin = await requireAdmin();

  interface CountRow extends RowDataPacket {
    cnt: number;
  }
  const rows = await query<CountRow[]>(
    "SELECT COUNT(*) AS cnt FROM enquiries WHERE status = 'new'",
  ).catch(() => []);
  const newCount = rows.length > 0 ? Number(rows[0].cnt) : 0;

  return (
    <AdminShell admin={admin} newEnquiriesCount={newCount}>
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
