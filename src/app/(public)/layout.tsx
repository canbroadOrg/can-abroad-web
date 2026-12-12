import { Suspense, type ReactNode } from "react";
import { PublicShell } from "@/components/layout/PublicShell";
import { PublicShellSkeleton } from "@/components/ui/PublicSkeletons";

export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<PublicShellSkeleton>{children}</PublicShellSkeleton>}>
      <PublicShell>{children}</PublicShell>
    </Suspense>
  );
}
