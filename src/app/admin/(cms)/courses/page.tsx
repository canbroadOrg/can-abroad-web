import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { loadAdminData } from "@/lib/admin-db-guard";
import {
  getAllCoursesForAdmin,
  getAllStudyAreasForAdmin,
  getAllStudyLevelsForAdmin,
} from "@/lib/queries/courses";
import { getAllDestinationsForAdmin } from "@/lib/queries/destinations";
import { getAllPartnerUniversitiesForAdmin } from "@/lib/queries/universities";
import { AdminDatabaseUnavailable } from "@/components/admin/AdminDatabaseUnavailable";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { CoursesManager } from "@/components/admin/editors/CoursesManager";

async function CoursesContent() {
  const res = await loadAdminData(async () => {
    await requireAdmin();
    return Promise.all([
      getAllCoursesForAdmin(),
      getAllStudyLevelsForAdmin(),
      getAllStudyAreasForAdmin(),
      getAllDestinationsForAdmin(),
      getAllPartnerUniversitiesForAdmin(),
    ]);
  }, "courses");

  if (!res.ok) {
    return <AdminDatabaseUnavailable />;
  }

  const [courses, levels, areas, destinations, universities] = res.data;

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
