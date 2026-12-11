import type { Metadata } from "next";
import { buildRouteMetadataFromDb, getActivePageSections } from "@/lib/queries/pages";
import { requireLiveDatabaseForRequest } from "@/lib/db-availability";
import { getPublicShellData } from "@/lib/queries/navigation";
import { getActiveDestinations } from "@/lib/queries/destinations";
import { getActiveServices } from "@/lib/queries/services";
import { getActiveStats, indexStats } from "@/lib/queries/statistics";
import { getActiveTestimonials } from "@/lib/queries/testimonials";
import { getActiveAcceptedStudents } from "@/lib/queries/accepted-students";
import { getActiveStudyLevels, getActiveStudyAreas, getActiveCourses } from "@/lib/queries/courses";
import { getActivePartnerUniversities } from "@/lib/queries/universities";
import { getFeaturedIntakes } from "@/lib/queries/intakes";
import { getPublishedBlogPosts } from "@/lib/queries/blogs";
import { getActiveEvents } from "@/lib/queries/events";
import { getPrimaryOffice, getActiveOffices } from "@/lib/queries/offices";
import { DatabaseUnavailableNotice } from "@/components/ui/DatabaseUnavailableNotice";
import { HeroSection } from "@/components/sections/HeroSection";
import { DestinationsSection } from "@/components/sections/DestinationsSection";
import { StatsResultsSection } from "@/components/sections/StatsResultsSection";
import { TestimonialsSection } from "@/components/sections/TestimonialsSection";
import { ServicesSection } from "@/components/sections/ServicesSection";
import { PartnersAboutSection } from "@/components/sections/PartnersAboutSection";
import { CoursesCtaSection } from "@/components/sections/CoursesCtaSection";
import { IntakesSection } from "@/components/sections/IntakesSection";
import { BlogAndUpdatesSection } from "@/components/sections/BlogAndUpdatesSection";
import { OfficeContactSection } from "@/components/sections/OfficeContactSection";

export async function generateMetadata(): Promise<Metadata> {
  return buildRouteMetadataFromDb("/");
}

export default async function HomePage() {
  const dbLive = await requireLiveDatabaseForRequest();
  if (!dbLive) {
    return (
      <section className="section-pad bg-white pt-32">
        <div className="container">
          <DatabaseUnavailableNotice />
        </div>
      </section>
    );
  }

  const [
    shell,
    sectionsRes,
    destRes,
    svcRes,
    statsRes,
    testimonialsRes,
    acceptedStudentsRes,
    levelsRes,
    areasRes,
    coursesRes,
    universitiesRes,
    intakesRes,
    blogsRes,
    eventsRes,
    officeRes,
    officesRes,
  ] = await Promise.all([
    getPublicShellData(),
    getActivePageSections("home"),
    getActiveDestinations(),
    getActiveServices(),
    getActiveStats(),
    getActiveTestimonials(),
    getActiveAcceptedStudents(),
    getActiveStudyLevels(),
    getActiveStudyAreas(),
    getActiveCourses(),
    getActivePartnerUniversities(),
    getFeaturedIntakes(),
    getPublishedBlogPosts(),
    getActiveEvents(),
    getPrimaryOffice(),
    getActiveOffices(),
  ]);

  const anyDbFailure =
    !shell.dbAvailable ||
    !sectionsRes.dbAvailable ||
    !destRes.dbAvailable ||
    !svcRes.dbAvailable ||
    !statsRes.dbAvailable ||
    !testimonialsRes.dbAvailable ||
    !acceptedStudentsRes.dbAvailable ||
    !levelsRes.dbAvailable ||
    !areasRes.dbAvailable ||
    !coursesRes.dbAvailable ||
    !universitiesRes.dbAvailable ||
    !intakesRes.dbAvailable ||
    !blogsRes.dbAvailable ||
    !eventsRes.dbAvailable ||
    !officeRes.dbAvailable ||
    !officesRes.dbAvailable;

  if (anyDbFailure) {
    return (
      <section className="section-pad bg-white pt-32">
        <div className="container">
          <DatabaseUnavailableNotice />
        </div>
      </section>
    );
  }

  const sections = sectionsRes.data.map;
  const stats = statsRes.data;
  const statsMap = indexStats(stats);
  const destinations = destRes.data;
  const services = svcRes.data;
  const studyLevelNames = levelsRes.data.map((l) => l.name);

  const isSectionVisible = (key: string) =>
    sections[key] ? sections[key].isActive : true;

  return (
    <>
      {isSectionVisible("hero") && (
        <HeroSection
          section={sections.hero}
          destinations={destinations}
          services={services}
          statsMap={statsMap}
          settings={shell.settings}
          contact={shell.contact}
        />
      )}
      {isSectionVisible("destinations") && (
        <DestinationsSection section={sections.destinations} destinations={destinations} />
      )}
      {isSectionVisible("stats") ? (
        <StatsResultsSection section={sections.stats} stats={stats} settings={shell.settings}>
          {isSectionVisible("testimonials") && (
            <TestimonialsSection
              section={sections.testimonials}
              testimonials={testimonialsRes.data}
              acceptedStudents={acceptedStudentsRes.data}
              hasStickyOverlap
            />
          )}
        </StatsResultsSection>
      ) : (
        isSectionVisible("testimonials") && (
          <TestimonialsSection
            section={sections.testimonials}
            testimonials={testimonialsRes.data}
            acceptedStudents={acceptedStudentsRes.data}
          />
        )
      )}
      {isSectionVisible("services") && (
        <ServicesSection
          section={sections.services}
          services={services}
          contact={shell.contact}
        />
      )}
      {isSectionVisible("partners_about") && (
        <PartnersAboutSection
          section={sections.partners_about}
          statsMap={statsMap}
          settings={shell.settings}
          universities={universitiesRes.data}
          destinations={destinations}
        />
      )}
      {isSectionVisible("courses_cta") && (
        <CoursesCtaSection
          section={sections.courses_cta}
          studyAreas={areasRes.data}
          contact={shell.contact}
          courses={coursesRes.data}
          destinations={destinations}
          settings={shell.settings}
        />
      )}
      {isSectionVisible("intakes") && (
        <IntakesSection
          section={sections.intakes}
          featuredIntakes={intakesRes.data}
          destinations={destinations}
          intakeDisclaimer={shell.settings.intakeDisclaimer}
        />
      )}
      {isSectionVisible("blog_events") && (
        <BlogAndUpdatesSection
          section={sections.blog_events}
          posts={blogsRes.data}
          events={eventsRes.data}
        />
      )}
      {isSectionVisible("office_contact") && (
        <OfficeContactSection
          section={sections.office_contact}
          office={officeRes.data}
          offices={officesRes.data}
          contact={shell.contact}
          destinations={destinations}
          studyLevels={studyLevelNames}
        />
      )}
    </>
  );
}
