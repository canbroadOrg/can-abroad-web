"use client";

import { useRouter } from "next/navigation";
import { RotateCw } from "lucide-react";

export function RetryButton({ label = "Try Again" }: { label?: string }) {
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={() => router.refresh()}
      className="btn btn-md btn-primary inline-flex items-center gap-2"
    >
      <RotateCw className="h-4 w-4" aria-hidden="true" />
      {label}
    </button>
  );
}
