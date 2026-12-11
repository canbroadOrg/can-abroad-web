import { Suspense, type ReactNode } from "react";
import Link from "next/link";
import { getPublicShellData } from "@/lib/queries/navigation";
import { requireLiveDatabaseForRequest } from "@/lib/db-availability";
import { Header } from "@/components/layout/Header";
import { Footer, HotlineBar } from "@/components/layout/Footer";
import { FloatingActions } from "@/components/layout/FloatingActions";

export async function PublicShell({ children }: { children: ReactNode }) {
  const dbLive = await requireLiveDatabaseForRequest();
  const shell = dbLive
    ? await getPublicShellData()
    : {
        dbAvailable: false as const,
        mainNav: [] as [],
        headerCtas: null,
        footerLinks: null,
        settings: null,
        contact: null,
      };

  if (!shell.dbAvailable) {
    return (
      <>
        <header className="fixed inset-x-0 top-0 z-50 border-b border-line bg-white/95 py-4 shadow-xs backdrop-blur-md">
          <div className="container flex items-center justify-between">
            <Link
              href="/"
              className="font-accent text-xl font-bold tracking-wide text-navy-deep"
            >
              CANBROAD
            </Link>
          </div>
        </header>
        <main id="main-content" className="flex-1 pt-20">
          {children}
        </main>
        <footer className="bg-navy-deep py-6 text-center text-xs text-white/75">
          <div className="container">
            <p>Website content is temporarily unavailable.</p>
          </div>
        </footer>
      </>
    );
  }

  return (
    <>
      <Suspense fallback={<header className="fixed inset-x-0 top-0 z-50 h-20" aria-hidden="true" />}>
        <Header
          mainNav={shell.mainNav}
          headerCtas={shell.headerCtas}
          contact={shell.contact}
          logoUrl={shell.settings.logoUrl}
          logoWhiteUrl={shell.settings.logoWhiteUrl}
          companyName={shell.settings.companyName || "CANBROAD"}
        />
      </Suspense>
      <main id="main-content" className="flex-1">
        {children}
      </main>
      <HotlineBar settings={shell.settings} contact={shell.contact} />
      <Footer
        footerLinks={shell.footerLinks}
        settings={shell.settings}
        contact={shell.contact}
      />
      <FloatingActions contact={shell.contact} />
    </>
  );
}
