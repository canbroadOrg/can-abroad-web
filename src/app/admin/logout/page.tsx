import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { LogOut, ArrowLeft } from "lucide-react";
import { revokeCurrentAdminSession } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Sign Out | CANBROAD CMS",
  robots: { index: false, follow: false },
};

async function performLogout() {
  "use server";
  await revokeCurrentAdminSession();
  redirect("/admin/login");
}

export default function AdminLogoutPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-surface px-4 py-12">
      <div className="w-full max-w-md rounded-3xl border border-line bg-white p-8 text-center shadow-card">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-navy/10 text-navy">
          <LogOut className="h-6 w-6" aria-hidden="true" />
        </div>
        <h1 className="mt-4 !text-2xl !font-semibold text-navy-deep">Sign Out of CANBROAD CMS</h1>
        <p className="mt-2 text-sm text-muted">
          Confirm below to end your current administrator session securely.
        </p>

        <form action={performLogout} className="mt-6 space-y-3">
          <button type="submit" className="btn btn-accent w-full">
            <LogOut className="h-4 w-4" aria-hidden="true" />
            Confirm Sign Out
          </button>
          <Link href="/admin" className="btn btn-outline w-full">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Return to Dashboard
          </Link>
        </form>
      </div>
    </div>
  );
}
