import { Suspense } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Briefcase,
  Building2,
  CalendarDays,
  Clock,
  FileEdit,
  Globe,
  GraduationCap,
  Inbox,
  MessageSquareQuote,
  Sparkles,
} from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { loadAdminData } from "@/lib/admin-db-guard";
import { getDashboardStatsForAdmin } from "@/lib/queries/enquiries";
import { AdminDatabaseUnavailable } from "@/components/admin/AdminDatabaseUnavailable";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { AdminDashboardSkeleton } from "@/components/admin/AdminSkeletons";

const STATUS_BADGE: Record<string, string> = {
  new: "bg-brand-red/10 text-brand-red-dark border-brand-red/20",
  contacted: "bg-blue-50 text-blue-800 border-blue-200",
  in_progress: "bg-amber-50 text-amber-800 border-amber-200",
  closed: "bg-emerald-50 text-emerald-800 border-emerald-200",
  spam: "bg-slate-100 text-slate-600 border-slate-200",
};

const STATUS_LABEL: Record<string, string> = {
  new: "New",
  contacted: "Contacted",
  in_progress: "In Progress",
  closed: "Closed",
  spam: "Spam",
};

async function DashboardContent() {
  const res = await loadAdminData(async () => {
    const admin = await requireAdmin();
    const stats = await getDashboardStatsForAdmin();
    return { admin, stats };
  }, "dashboard");

  if (!res.ok) {
    return <AdminDatabaseUnavailable />;
  }

  const { admin, stats } = res.data;

  const cards = [
    {
      label: "New Enquiries",
      value: stats.newEnquiries,
      sub: `${stats.totalEnquiries} total leads`,
      href: "/admin/enquiries?status=new",
      icon: Sparkles,
      accent: "bg-brand-red text-white",
    },
    {
      label: "Total Enquiries",
      value: stats.totalEnquiries,
      sub: "Student callback requests",
      href: "/admin/enquiries",
      icon: Inbox,
      accent: "bg-navy text-white",
    },
    {
      label: "Destinations",
      value: stats.totalDestinations,
      sub: `${stats.activeDestinations} active on site`,
      href: "/admin/destinations",
      icon: Globe,
      accent: "bg-surface text-navy",
    },
    {
      label: "Services",
      value: stats.totalServices,
      sub: "Core consultancy services",
      href: "/admin/services",
      icon: Briefcase,
      accent: "bg-surface text-navy",
    },
    {
      label: "Testimonials",
      value: stats.totalTestimonials,
      sub: "Student success stories",
      href: "/admin/testimonials",
      icon: MessageSquareQuote,
      accent: "bg-surface text-navy",
    },
    {
      label: "Blog Posts",
      value: stats.totalBlogPosts,
      sub: `${stats.publishedBlogPosts} published`,
      href: "/admin/blogs",
      icon: BookOpen,
      accent: "bg-surface text-navy",
    },
    {
      label: "Partner Universities",
      value: stats.totalUniversities,
      sub: "Directory entries",
      href: "/admin/universities",
      icon: Building2,
      accent: "bg-surface text-navy",
    },
    {
      label: "Courses & Events",
      value: stats.totalCourses + stats.totalEvents,
      sub: `${stats.totalCourses} courses · ${stats.totalEvents} events`,
      href: "/admin/courses",
      icon: GraduationCap,
      accent: "bg-surface text-navy",
    },
  ];

  return (
    <div>
      <AdminPageHeader
        title={`Welcome back, ${admin.fullName}`}
        description="Live overview of CANBROAD database content, student enquiries, and recent updates."
        actions={
          <div className="flex flex-wrap gap-2">
            <Link
              href="/admin/pages"
              className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-white px-4 py-2 text-sm font-medium text-navy-deep hover:bg-surface"
            >
              <FileEdit className="h-4 w-4 text-navy" aria-hidden="true" />
              Edit Page Content
            </Link>
            <Link
              href="/admin/enquiries"
              className="inline-flex items-center gap-1.5 rounded-xl bg-navy px-4 py-2 text-sm font-medium text-white hover:bg-navy-deep"
            >
              <Inbox className="h-4 w-4" aria-hidden="true" />
              Manage Enquiries
            </Link>
          </div>
        }
      />

      {/* Metric cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.label}
              href={card.href}
              className="group flex items-start justify-between rounded-2xl border border-line bg-white p-5 shadow-xs transition hover:-translate-y-0.5 hover:border-navy/40 hover:shadow-card"
            >
              <div>
                <p className="text-xs font-medium tracking-wider text-muted uppercase">
                  {card.label}
                </p>
                <p className="mt-2 text-3xl font-bold text-navy-deep">{card.value}</p>
                <p className="mt-1 text-xs text-muted">{card.sub}</p>
              </div>
              <span
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${card.accent}`}
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
            </Link>
          );
        })}
      </div>

      {/* Recent Enquiries + Recent Content Activity */}
      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <section className="rounded-2xl border border-line bg-white p-6 shadow-xs">
          <div className="flex items-center justify-between gap-3 border-b border-line pb-4">
            <h2 className="!text-lg !font-semibold text-navy-deep">Recent Student Enquiries</h2>
            <Link
              href="/admin/enquiries"
              className="inline-flex items-center gap-1 text-sm font-medium text-navy hover:text-brand-red"
            >
              View All <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          {stats.recentEnquiries.length === 0 ? (
            <div className="py-10 text-center">
              <Inbox className="mx-auto h-8 w-8 text-muted/60" aria-hidden="true" />
              <p className="mt-2 text-sm font-medium text-navy-deep">No enquiries yet</p>
              <p className="mt-1 text-xs text-muted">
                Submissions from the website callback and contact forms will appear here.
              </p>
            </div>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-line text-xs text-muted uppercase">
                    <th className="py-2.5 pr-3 font-medium">Student</th>
                    <th className="py-2.5 pr-3 font-medium">Destination</th>
                    <th className="py-2.5 pr-3 font-medium">Status</th>
                    <th className="py-2.5 font-medium">Received</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {stats.recentEnquiries.map((enq) => (
                    <tr key={enq.id} className="hover:bg-surface/60">
                      <td className="py-3 pr-3">
                        <Link
                          href={`/admin/enquiries?view=${enq.id}`}
                          className="font-medium text-navy-deep hover:text-brand-red"
                        >
                          {enq.fullName}
                        </Link>
                        <p className="text-xs text-muted">{enq.phone}</p>
                      </td>
                      <td className="py-3 pr-3 text-body">
                        {enq.destinationName || <span className="text-muted">Undecided</span>}
                      </td>
                      <td className="py-3 pr-3">
                        <span
                          className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                            STATUS_BADGE[enq.status] ?? STATUS_BADGE.new
                          }`}
                        >
                          {STATUS_LABEL[enq.status] ?? enq.status}
                        </span>
                      </td>
                      <td className="py-3 text-xs text-muted whitespace-nowrap">
                        {new Date(enq.createdAt).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                        })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-line bg-white p-6 shadow-xs">
          <div className="flex items-center justify-between gap-3 border-b border-line pb-4">
            <h2 className="!text-lg !font-semibold text-navy-deep">Recent Content Activity</h2>
            <CalendarDays className="h-4 w-4 text-muted" aria-hidden="true" />
          </div>

          <ul className="mt-4 divide-y divide-line">
            {stats.recentUpdates.map((item, idx) => (
              <li key={`${item.entity}-${item.title}-${idx}`} className="py-3">
                <Link
                  href={item.href}
                  className="flex items-start justify-between gap-3 group"
                >
                  <div className="min-w-0">
                    <span className="inline-block rounded bg-surface px-2 py-0.5 text-[11px] font-medium text-navy">
                      {item.entity}
                    </span>
                    <p className="mt-1 truncate text-sm font-medium text-navy-deep group-hover:text-brand-red">
                      {item.title}
                    </p>
                  </div>
                  <span className="flex shrink-0 items-center gap-1 text-xs text-muted">
                    <Clock className="h-3 w-3" aria-hidden="true" />
                    {new Date(item.updatedAt).toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "short",
                    })}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}

export default function AdminDashboardPage() {
  return (
    <Suspense
      fallback={
        <div>
          <AdminPageHeader
            title="Dashboard"
            description="Live overview of CANBROAD database content, student enquiries, and recent updates."
            crumbs={[{ label: "Dashboard" }]}
            actions={
              <div className="flex flex-wrap gap-2">
                <Link
                  href="/admin/pages"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-white px-4 py-2 text-sm font-medium text-navy-deep hover:bg-surface"
                >
                  <FileEdit className="h-4 w-4 text-navy" aria-hidden="true" />
                  Edit Page Content
                </Link>
                <Link
                  href="/admin/enquiries"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-navy px-4 py-2 text-sm font-medium text-white hover:bg-navy-deep"
                >
                  <Inbox className="h-4 w-4" aria-hidden="true" />
                  Manage Enquiries
                </Link>
              </div>
            }
          />
          <AdminDashboardSkeleton />
        </div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
