"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { getOptimizedImageSrc } from "@/lib/cloudinary-url";
import { AdminClientCacheProvider } from "@/components/admin/AdminClientCache";
import {
  Award,
  BookOpen,
  Briefcase,
  Building2,
  Calendar,
  CalendarDays,
  ExternalLink,
  FileEdit,
  Globe,
  GraduationCap,
  Image as ImageIcon,
  Inbox,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareQuote,
  SearchCode,
  Settings,
  X,
} from "lucide-react";
import type { AuthenticatedAdmin } from "@/lib/auth";
import { cn } from "@/lib/utils";

interface AdminShellProps {
  admin: AuthenticatedAdmin;
  newEnquiriesCount: number;
  logoWhiteUrl?: string;
  children: ReactNode;
}

interface NavGroup {
  label: string;
  items: {
    label: string;
    href: string;
    icon: typeof LayoutDashboard;
    badge?: number;
  }[];
}

const STATIC_NAV_GROUPS: NavGroup[] = [
  {
    label: "Core Content",
    items: [
      { label: "Destinations", href: "/admin/destinations", icon: Globe },
      { label: "Services", href: "/admin/services", icon: Briefcase },
      { label: "Intakes", href: "/admin/intakes", icon: Calendar },
      { label: "Testimonials", href: "/admin/testimonials", icon: MessageSquareQuote },
      { label: "Accepted Students", href: "/admin/accepted-students", icon: Award },
      { label: "Blog Posts", href: "/admin/blogs", icon: BookOpen },
    ],
  },
  {
    label: "Education Directory",
    items: [
      { label: "Universities", href: "/admin/universities", icon: Building2 },
      { label: "Courses & Taxonomy", href: "/admin/courses", icon: GraduationCap },
      { label: "Events", href: "/admin/events", icon: CalendarDays },
    ],
  },
  {
    label: "Pages & Configuration",
    items: [
      { label: "Media Library", href: "/admin/media", icon: ImageIcon },
      { label: "Page Content", href: "/admin/pages", icon: FileEdit },
      { label: "SEO Metadata", href: "/admin/seo", icon: SearchCode },
      { label: "Site Settings", href: "/admin/settings", icon: Settings },
    ],
  },
];

export function AdminShell({
  admin,
  newEnquiriesCount,
  logoWhiteUrl = "",
  children,
}: AdminShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  // Lock background document scrolling while the mobile drawer is open, and always restore on close/unmount
  useEffect(() => {
    if (!mobileOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [mobileOpen]);

  const navGroups = useMemo<NavGroup[]>(
    () => [
      {
        label: "Overview",
        items: [
          { label: "Dashboard", href: "/admin", icon: LayoutDashboard },
          {
            label: "Student Enquiries",
            href: "/admin/enquiries",
            icon: Inbox,
            badge: newEnquiriesCount > 0 ? newEnquiriesCount : undefined,
          },
        ],
      },
      ...STATIC_NAV_GROUPS,
    ],
    [newEnquiriesCount],
  );

  const isActive = (href: string) => {
    if (href === "/admin") return pathname === "/admin";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await fetch("/api/admin/auth/logout", { method: "POST" });
      router.push("/admin/login");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-navy-deep text-white">
      <div className="relative flex items-center justify-center border-b border-white/10 px-5 py-4">
        <Link
          href="/admin"
          aria-label="CANBROAD Admin Dashboard"
          className="flex items-center justify-center"
          onClick={() => setMobileOpen(false)}
        >
          {logoWhiteUrl ? (
            <Image
              src={getOptimizedImageSrc(logoWhiteUrl, "logo")}
              alt="CANBROAD"
              width={757}
              height={603}
              className="h-11 w-auto"
            />
          ) : (
            <span className="text-sm font-semibold tracking-wide text-white">CANBROAD</span>
          )}
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          aria-label="Close sidebar"
          className="absolute right-4 rounded-lg p-1.5 text-white/80 hover:bg-white/10 lg:hidden"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      <nav aria-label="Admin Navigation" className="admin-scrollbar-dark flex-1 space-y-5 overflow-y-auto px-3 py-5">
        {navGroups.map((group) => (
          <div key={group.label}>
            <p className="px-3 text-[11px] font-semibold tracking-wider text-white/50 uppercase">
              {group.label}
            </p>
            <ul className="mt-2 space-y-1">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = isActive(item.href);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={cn(
                        "flex items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-sm transition",
                        active
                          ? "bg-white text-navy-deep font-medium shadow-xs"
                          : "text-white/80 hover:bg-white/10 hover:text-white",
                      )}
                    >
                      <span className="flex items-center gap-2.5">
                        <Icon
                          className={cn("h-4 w-4 shrink-0", active ? "text-brand-red" : "text-white/75")}
                          aria-hidden="true"
                        />
                        <span>{item.label}</span>
                      </span>
                      {item.badge !== undefined && (
                        <span className="rounded-full bg-brand-red px-2 py-0.5 text-[11px] font-semibold text-white">
                          {item.badge}
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-t border-white/10 p-4 space-y-3">
        <a
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-between rounded-xl bg-white/10 px-3.5 py-2 text-xs font-medium text-white transition hover:bg-white/20"
        >
          <span>View Public Website</span>
          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
        </a>

        <div className="flex items-center justify-between gap-2 px-1">
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-white">{admin.fullName}</p>
            <p className="truncate text-xs text-white/65">{admin.email}</p>
          </div>
          <button
            type="button"
            disabled={signingOut}
            onClick={handleSignOut}
            title="Sign out"
            aria-label="Sign out"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/10 text-white transition hover:bg-brand-red"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-dvh bg-surface text-body lg:flex lg:h-dvh lg:overflow-hidden">
      {/* Desktop fixed-height sidebar */}
      <aside className="hidden w-64 shrink-0 lg:block lg:h-full">{sidebarContent}</aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div
          aria-hidden="true"
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
        />
      )}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 w-72 transition-transform duration-300 lg:hidden",
          mobileOpen ? "translate-x-0" : "-translate-x-full",
        )}
      >
        {sidebarContent}
      </aside>

      {/* Main Content — single predictable vertical scroll container on desktop */}
      <div className="flex min-w-0 flex-1 flex-col lg:h-full lg:overflow-hidden">
        <header className="sticky top-0 z-20 flex shrink-0 items-center justify-between border-b border-line bg-white/95 px-4 py-3 backdrop-blur-sm lg:hidden">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation menu"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-line text-navy-deep"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>
          <span className="text-sm font-semibold text-navy-deep">CANBROAD CMS</span>
          <Link
            href="/admin/logout"
            aria-label="Sign out"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-line text-muted hover:text-brand-red"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
          </Link>
        </header>

        <main className="admin-scrollbar min-w-0 flex-1 px-4 pb-4 sm:px-6 sm:pb-6 lg:overflow-y-auto lg:px-8 lg:pb-8">
          <AdminClientCacheProvider>{children}</AdminClientCacheProvider>
        </main>
      </div>
    </div>
  );
}
