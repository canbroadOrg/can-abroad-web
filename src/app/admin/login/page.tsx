import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { getAdminSession } from "@/lib/auth";
import { getOptimizedImageSrc, MEDIA_DEFAULTS } from "@/lib/cloudinary-url";
import { AdminLoginForm } from "@/components/admin/AdminLoginForm";

export const metadata: Metadata = {
  title: "Admin Sign In | CANBROAD CMS",
  robots: { index: false, follow: false },
};

async function RedirectIfAuthenticated() {
  const session = await getAdminSession().catch(() => null);
  if (session) {
    redirect("/admin");
  }
  return null;
}

export default function AdminLoginPage() {
  return (
    <div className="flex min-h-screen flex-col justify-center bg-surface px-4 py-12">
      <Suspense fallback={null}>
        <RedirectIfAuthenticated />
      </Suspense>

      <div className="mx-auto w-full max-w-md">
        <div className="mb-8 text-center">
          <Link href="/" className="inline-block">
            <Image
              src={getOptimizedImageSrc(MEDIA_DEFAULTS.logo, "logo")}
              alt="CANBROAD"
              width={472}
              height={375}
              priority
              className="mx-auto h-14 w-auto"
            />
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
