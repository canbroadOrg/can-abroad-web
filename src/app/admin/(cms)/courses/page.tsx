import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import {
  getAllCoursesForAdmin,
  getAllStudyAreasForAdmin,
  getAllStudyLevelsForAdmin,
} from "@/lib/queries/courses";
import { getAllDestinationsForAdmin } from "@/lib/queries/destinations";
import { getAllPartnerUniversitiesForAdmin } from "@/lib/queries/universities";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { CoursesManager } from "@/components/admin/editors/CoursesManager";

async function CoursesContent() {
  await requireAdmin();
  const [courses, levels, areas, destinations, universities] = await Promise.all([
    getAllCoursesForAdmin(),
    getAllStudyLevelsForAdmin(),
    getAllStudyAreasForAdmin(),
    getAllDestinationsForAdmin(),
    getAllPartnerUniversitiesForAdmin(),
  ]);

  return (
    <div>
      <AdminPageHeader
        title="Courses & Academic Taxonomy"
        description="Manage individual courses, UG/PG study levels, and academic study areas."
        crumbs={[{ label: "Courses" }]}
      />
      <CoursesManager
        initialCourses={courses}
        initialLevels={levels}
        initialAreas={areas}
        destinations={destinations}
        universities={universities}
      />
    </div>
  );
}

export default function AdminCoursesPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-2xl border border-line bg-white p-8 text-sm text-muted">
          Loading courses &amp; taxonomy...
        </div>
      }
    >
      <CoursesContent />
    </Suspense>
  );
}
