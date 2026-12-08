"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowRight, Filter, RotateCcw } from "lucide-react";
import { studyAreas, studyLevels } from "@/data/catalog";
import { destinations } from "@/data/destinations";
import { intakes } from "@/data/intakes";
import { cn } from "@/lib/utils";
import { ButtonLink } from "@/components/ui/Button";

/**
 * Interactive course-guidance explorer modelled on Sterling's /find-your-course filter UI.
 * Combines CANBROAD's verified 8 destinations, 5 study areas and UG/PG study levels
 * without inventing unverified individual university courses, ranks or fee rows.
 */
export function CourseExplorer() {
  const searchParams = useSearchParams();
  const initialArea = searchParams.get("area") ?? "all";
  const initialDest = searchParams.get("country") ?? "all";

  const [selectedLevel, setSelectedLevel] = useState<string>("all");
  const [selectedArea, setSelectedArea] = useState<string>(
    studyAreas.some((a) => a.slug === initialArea) ? initialArea : "all",
  );
  const [selectedCountry, setSelectedCountry] = useState<string>(
    destinations.some((d) => d.slug === initialDest) ? initialDest : "all",
  );

  const visibleDestinations = useMemo(
    () =>
      selectedCountry === "all"
        ? destinations
        : destinations.filter((d) => d.slug === selectedCountry),
    [selectedCountry],
  );

  const activeAreas = useMemo(
    () =>
      selectedArea === "all"
        ? studyAreas
        : studyAreas.filter((a) => a.slug === selectedArea),
    [selectedArea],
  );

  const hasFilter = selectedLevel !== "all" || selectedArea !== "all" || selectedCountry !== "all";

  return (
    <div>
      {/* Pill filter controls (matching Sterling's Filter bar) */}
      <div className="mt-10 space-y-6 rounded-3xl border border-line bg-surface p-6 md:mt-14 md:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-navy-deep">
            <Filter className="h-5 w-5 text-brand-red" aria-hidden="true" />
            <span className="text-lg font-medium">Filter Study Guidance Options</span>
          </div>
          {hasFilter && (
            <button
              type="button"
              onClick={() => {
                setSelectedLevel("all");
                setSelectedArea("all");
                setSelectedCountry("all");
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-navy/25 bg-white px-4 py-1.5 text-sm font-medium text-navy transition hover:bg-navy hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset Filters
            </button>
          )}
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          <div>
            <p className="mb-2.5 text-xs font-medium tracking-wider text-muted uppercase">
              Study Level
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                aria-pressed={selectedLevel === "all"}
                onClick={() => setSelectedLevel("all")}
                className={cn(
                  "min-h-11 rounded-full px-4 py-2 text-sm font-normal transition",
                  selectedLevel === "all"
                    ? "bg-navy text-white"
                    : "border border-line bg-white text-body hover:border-navy",
                )}
              >
                All Levels
              </button>
              {studyLevels.map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  aria-pressed={selectedLevel === lvl}
                  onClick={() => setSelectedLevel(lvl)}
                  className={cn(
                    "min-h-11 rounded-full px-4 py-2 text-sm font-normal transition",
                    selectedLevel === lvl
                      ? "bg-navy text-white"
                      : "border border-line bg-white text-body hover:border-navy",
                  )}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-2.5 text-xs font-medium tracking-wider text-muted uppercase">
              Study Area
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                aria-pressed={selectedArea === "all"}
                onClick={() => setSelectedArea("all")}
                className={cn(
                  "min-h-11 rounded-full px-4 py-2 text-sm font-normal transition",
                  selectedArea === "all"
                    ? "bg-navy text-white"
                    : "border border-line bg-white text-body hover:border-navy",
                )}
              >
                All Areas
              </button>
              {studyAreas.map((area) => (
                <button
                  key={area.slug}
                  type="button"
                  aria-pressed={selectedArea === area.slug}
                  onClick={() => setSelectedArea(area.slug)}
                  className={cn(
                    "min-h-11 rounded-full px-4 py-2 text-sm font-normal transition",
                    selectedArea === area.slug
                      ? "bg-navy text-white"
                      : "border border-line bg-white text-body hover:border-navy",
                  )}
                >
                  {area.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label
              htmlFor="course-country-filter"
              className="mb-2.5 block text-xs font-medium tracking-wider text-muted uppercase"
            >
              Study Destination
            </label>
            <select
              id="course-country-filter"
              value={selectedCountry}
              onChange={(e) => setSelectedCountry(e.target.value)}
              className="w-full rounded-xl border border-line bg-white px-4 py-2.5 text-base text-navy-deep outline-none focus:border-navy focus:ring-2 focus:ring-navy/20"
            >
              <option value="all">All 8 Countries</option>
              {destinations.map((d) => (
                <option key={d.slug} value={d.slug}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Results count */}
      <p className="mt-8 text-sm text-muted">
        Showing guidance across{" "}
        <strong className="font-medium text-navy-deep">{visibleDestinations.length}</strong>{" "}
        {visibleDestinations.length === 1 ? "destination" : "destinations"} and{" "}
        <strong className="font-medium text-navy-deep">{activeAreas.length}</strong>{" "}
        {activeAreas.length === 1 ? "study area" : "study areas"}
        {selectedLevel !== "all" ? ` (${selectedLevel})` : ""}. Specific course lists and entry
        requirements are matched individually by a CANBROAD Course Adviser.
      </p>

      {/* Pathway cards grid */}
      <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3 md:gap-8">
        {visibleDestinations.map((dest) => {
          const intake = intakes.find((i) => i.destinationSlug === dest.slug);
          return (
            <article
              key={dest.slug}
              className="flex flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-card transition-all duration-300 hover:-translate-y-1 hover:shadow-lift"
            >
              <div className="flex items-center gap-4 border-b border-line bg-white p-5">
                <div className="relative h-14 w-20 shrink-0 overflow-hidden rounded-xl bg-soft">
                  <Image
                    src={dest.image.src}
                    alt={dest.image.alt}
                    fill
                    sizes="80px"
                    className="object-cover"
                  />
                </div>
                <div>
                  <h3 className="!text-xl !font-medium text-navy-deep">{dest.name}</h3>
                  <p className="text-sm text-muted">
                    {dest.facts.capital} &middot; {dest.facts.language}
                  </p>
                </div>
              </div>

              <div className="flex flex-1 flex-col p-6">
                <p className="text-xs font-medium tracking-wider text-brand-red uppercase">
                  {selectedLevel === "all" ? "UG & PG Pathways" : selectedLevel}
                </p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {activeAreas.map((area) => (
                    <span
                      key={area.slug}
                      className="rounded-full bg-white px-3 py-1 text-xs font-medium text-navy-deep shadow-xs"
                    >
                      {area.label}
                    </span>
                  ))}
                </div>

                {intake && (
                  <p className="mt-4 text-sm text-body">
                    <span className="text-muted">Indicative intakes: </span>
                    <span className="font-medium text-navy-deep">{intake.seasons}</span>
                  </p>
                )}

                <p className="mt-3 line-clamp-3 flex-1 text-sm text-muted">{dest.summary}</p>

                <div className="mt-5 flex items-center justify-between gap-3 border-t border-line pt-3">
                  <Link
                    href={`/destinations/${dest.slug}`}
                    className="inline-flex min-h-11 items-center gap-1.5 py-2 text-sm font-medium text-navy hover:text-brand-red"
                  >
                    Country Guide
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                  <ButtonLink
                    href={`/contact?destination=${encodeURIComponent(dest.name)}#enquiry`}
                    variant="accent"
                    size="sm"
                  >
                    Get Shortlist
                  </ButtonLink>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
