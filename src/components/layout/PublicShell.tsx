import { Suspense, type ReactNode } from "react";
import { getPublicShellData } from "@/lib/queries/navigation";
import { Header } from "@/components/layout/Header";
import { Footer, HotlineBar } from "@/components/layout/Footer";
import { FloatingActions } from "@/components/layout/FloatingActions";

export async function PublicShell({ children }: { children: ReactNode }) {
  const shell = await getPublicShellData();

  return (
    <>
      <Suspense fallback={<header className="fixed inset-x-0 top-0 z-50 h-20" aria-hidden="true" />}>
        <Header
          mainNav={shell.mainNav}
          headerCtas={shell.headerCtas}
          contact={shell.contact}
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
