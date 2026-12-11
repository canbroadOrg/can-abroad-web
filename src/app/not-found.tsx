import { Suspense } from "react";
import { PublicShell } from "@/components/layout/PublicShell";
import { ButtonLink } from "@/components/ui/Button";
import { PageBanner } from "@/components/ui/PageBanner";

export default function NotFound() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-white" />}>
      <PublicShell>
      <PageBanner
        before="Page"
        highlight="Not Found"
        subtitle="The page you are looking for may have moved or is no longer available."
        crumbs={[{ label: "404" }]}
      />

      <section className="section-pad bg-white text-center">
        <div className="container">
          <p className="mx-auto max-w-xl text-lg text-muted">
            Use the links below to continue exploring CANBROAD&rsquo;s study destinations, core
            services, or reach our counselling team.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <ButtonLink href="/" variant="primary" size="lg">
              Return Home
            </ButtonLink>
            <ButtonLink href="/destinations" variant="outline" size="lg">
              Study Destinations
            </ButtonLink>
            <ButtonLink href="/contact" variant="accent" size="lg">
              Contact Us
            </ButtonLink>
          </div>
        </div>
      </section>
    </PublicShell>
    </Suspense>
  );
}
