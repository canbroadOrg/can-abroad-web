import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { AlertTriangle, ArrowLeft, ShieldCheck } from "lucide-react";
import { getAdminSession } from "@/lib/auth";
import { getOptimizedImageSrc } from "@/lib/cloudinary-url";
import { getPublicSiteSettings } from "@/lib/queries/settings";
import { AdminLoginForm } from "@/components/admin/AdminLoginForm";

export const metadata: Metadata = {
  title: "Admin Sign In | CANBROAD CMS",
  robots: { index: false, follow: false },
};

async function LoginHeader() {
  const [session, settingsRes] = await Promise.all([
    getAdminSession().catch(() => null),
    getPublicSiteSettings(),
  ]);

  if (session) {
    redirect("/admin");
  }

  const logoUrl = settingsRes.data?.logoUrl ?? "";
  const companyName = settingsRes.data?.companyName || "CANBROAD";

  return (
    <>
      {!settingsRes.dbAvailable && (
        <div
          role="alert"
          className="mb-6 flex items-start gap-2.5 rounded-2xl border border-brand-red/30 bg-brand-red/5 p-4 text-sm text-brand-red-dark"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            Unable to connect to the database. Administrator sign-in requires an active database
            connection.
          </span>
        </div>
      )}
      <div className="mb-8 text-center">
        <Link href="/" className="inline-block">
          {logoUrl ? (
            <Image
              src={getOptimizedImageSrc(logoUrl, "logo")}
              alt={companyName}
              width={472}
              height={375}
              priority
              className="mx-auto h-14 w-auto"
            />
          ) : (
            <span className="font-accent text-2xl font-bold tracking-wide text-navy-deep">
              {companyName}
            </span>
          )}
        </Link>
        <div className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-navy/10 px-3 py-1 text-xs font-medium tracking-wider text-navy uppercase">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          Administrator Portal
        </div>
        <h1 className="mt-3 !text-3xl !font-semibold text-navy-deep">Sign in to CANBROAD CMS</h1>
        <p className="mt-2 text-sm text-muted">
          Manage destinations, services, courses, enquiries and website content.
        </p>
      </div>
    </>
  );
}

export default function AdminLoginPage() {
  return (
    <div className="flex min-h-screen flex-col justify-center bg-surface px-4 py-12">
      <div className="mx-auto w-full max-w-md">
        <Suspense
          fallback={
            <div className="mb-8 text-center">
              <div className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-navy/10 px-3 py-1 text-xs font-medium tracking-wider text-navy uppercase">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Administrator Portal
              </div>
              <h1 className="mt-3 !text-3xl !font-semibold text-navy-deep">
                Sign in to CANBROAD CMS
              </h1>
            </div>
          }
        >
          <LoginHeader />
        </Suspense>

        <div className="rounded-3xl border border-line bg-white p-6 shadow-card sm:p-8">
          <AdminLoginForm />
        </div>

        <div className="mt-6 text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-navy hover:text-brand-red"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Return to Public Website
          </Link>
        </div>
      </div>
    </div>
  );
}
