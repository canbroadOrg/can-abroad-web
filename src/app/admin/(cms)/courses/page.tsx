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
import { listCombinedMediaAssets } from "@/lib/media-library";
import { AdminDatabaseUnavailable } from "@/components/admin/AdminDatabaseUnavailable";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { AdminListSkeleton } from "@/components/admin/AdminSkeletons";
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
      listCombinedMediaAssets(),
    ]);
  }, "courses");

  if (!res.ok) {
    return <AdminDatabaseUnavailable />;
  }

  const [courses, levels, areas, destinations, universities, mediaAssets] = res.data;

  return (
    <CoursesManager
      initialCourses={courses}
      initialLevels={levels}
      initialAreas={areas}
      destinations={destinations}
      universities={universities}
      mediaAssets={mediaAssets}
    />
  );
}

export default function AdminCoursesPage() {
  return (
    <div>
      <AdminPageHeader
        title="Courses & Academic Taxonomy"
        description="Manage individual courses, UG/PG study levels, and academic study areas."
        crumbs={[{ label: "Courses" }]}
      />
      <Suspense fallback={<AdminListSkeleton rows={5} />}>
        <CoursesContent />
      </Suspense>
    </div>
  );
}
