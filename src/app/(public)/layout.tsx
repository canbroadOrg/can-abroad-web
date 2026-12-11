import { Suspense, type ReactNode } from "react";
import { PublicShell } from "@/components/layout/PublicShell";

export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-white" />}>
      <PublicShell>{children}</PublicShell>
    </Suspense>
  );
}
