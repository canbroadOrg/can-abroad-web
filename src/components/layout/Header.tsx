"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronDown, Mail, Menu, Phone, X } from "lucide-react";
import { buildWhatsappLink } from "@/lib/contact";
import { getOptimizedImageSrc } from "@/lib/cloudinary-url";
import { cn } from "@/lib/utils";
import type { NavLink, PublicContactBundle } from "@/types";
import { WhatsAppIcon } from "@/components/ui/icons";

interface HeaderProps {
  mainNav: NavLink[];
  headerCtas: {
    secondary: { label: string; href: string };
    primary: { label: string; href: string };
  };
  contact: PublicContactBundle;
  logoUrl?: string;
  logoWhiteUrl?: string;
  companyName?: string;
}

function isActive(pathname: string, link: NavLink): boolean {
  const match = (href: string) =>
    href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
  if (link.children && link.label === "More") return link.children.some((c) => match(c.href));
  return match(link.href);
}

export function Header({
  mainNav,
  headerCtas,
  contact,
  logoUrl = "",
  logoWhiteUrl = "",
  companyName = "CANBROAD",
}: HeaderProps) {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  // Menu state is keyed to the pathname it was opened on, so navigating auto-closes everything
  // (important with Cache Components, which keeps previous routes mounted).
  const [drawerFor, setDrawerFor] = useState<string | null>(null);
  const [menuState, setMenuState] = useState<{ label: string; path: string } | null>(null);
  const [mobileExpanded, setMobileExpanded] = useState<string | null>(null);
  const lastY = useRef(0);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const menuBtnRef = useRef<HTMLButtonElement | null>(null);
  const navRef = useRef<HTMLDivElement | null>(null);

  const drawerOpen = drawerFor === pathname;
  const openMenu = menuState && menuState.path === pathname ? menuState.label : null;
  const whatsappHref = buildWhatsappLink(contact.whatsappUrl, contact.whatsappDefaultMessage);

  useEffect(() => {
    let raf = 0;
    const updateScrollState = () => {
      raf = 0;
      const y = window.scrollY;
      const nextScrolled = y > 24;
      setScrolled((prev) => (prev === nextScrolled ? prev : nextScrolled));
      if (y > 400 && y > lastY.current + 6) {
        setHidden((prev) => (prev ? prev : true));
      } else if (y < lastY.current - 6 || y <= 400) {
        setHidden((prev) => (prev ? false : prev));
      }
      lastY.current = y;
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(updateScrollState);
    };
    updateScrollState();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  // Body scroll lock + focus management for the mobile drawer
  useEffect(() => {
    if (!drawerOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeBtnRef.current?.focus();
    return () => {
      document.body.style.overflow = prev;
    };
  }, [drawerOpen]);

  // Escape closes menus; outside click closes desktop dropdowns
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenuState(null);
        if (drawerOpen) {
          setDrawerFor(null);
          menuBtnRef.current?.focus();
        }
      }
    };
    const onClick = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) setMenuState(null);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, [drawerOpen]);

  const openDropdown = useCallback(
    (label: string) => {
      if (closeTimer.current) clearTimeout(closeTimer.current);
      setMenuState({ label, path: pathname });
    },
    [pathname],
  );
  const scheduleClose = useCallback(() => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => setMenuState(null), 140);
  }, []);

  const solid = scrolled || drawerOpen;

  return (
    <>
      <header
        className={cn(
          "fixed inset-x-0 top-0 z-50 transition-[transform,background-color,box-shadow,padding] duration-300 ease-in-out",
          hidden && !drawerOpen ? "-translate-y-full" : "translate-y-0",
          scrolled
            ? "bg-white/95 py-2 shadow-[0_6px_24px_-12px_rgb(32_43_120/0.35)] backdrop-blur-md"
            : "bg-transparent py-3 sm:py-4 md:py-6",
        )}
      >
        <div className="container">
          <div className="flex items-center justify-between gap-4 lg:gap-6">
            <Link href="/" aria-label={`${companyName} - home`} className="relative block shrink-0">
              {logoWhiteUrl && logoUrl ? (
                <span className="grid">
                  <Image
                    src={getOptimizedImageSrc(logoWhiteUrl, "logo")}
                    alt={companyName}
                    width={757}
                    height={603}
                    priority
                    sizes="(min-width: 768px) 90px, 70px"
                    className={cn(
                      "col-start-1 row-start-1 h-12 w-auto transition-opacity duration-300 sm:h-14 md:h-[68px]",
                      solid ? "opacity-0" : "opacity-100",
                    )}
                  />
                  <Image
                    src={getOptimizedImageSrc(logoUrl, "logo")}
                    alt=""
                    aria-hidden="true"
                    width={472}
                    height={375}
                    priority
                    sizes="(min-width: 768px) 90px, 70px"
                    className={cn(
                      "col-start-1 row-start-1 w-auto transition-all duration-300",
                      scrolled ? "h-11 sm:h-12 md:h-14" : "h-12 sm:h-14 md:h-[68px]",
                      solid ? "opacity-100" : "opacity-0",
                    )}
                  />
                </span>
              ) : (
                <span
                  className={cn(
                    "font-accent text-xl font-bold tracking-wide transition-colors duration-300 md:text-2xl",
                    solid ? "text-navy-deep" : "text-white",
                  )}
                >
                  {companyName}
                </span>
              )}
            </Link>

            {/* Desktop navigation */}
            <div ref={navRef} className="hidden items-center gap-5 lg:flex xl:gap-10">
              <nav aria-label="Primary" className="flex items-center gap-4 xl:gap-8">
                {mainNav.map((link) => {
                  const active = isActive(pathname, link);
                  const hasChildren = Boolean(link.children?.length);
                  const open = openMenu === link.label;
                  return (
                    <div
                      key={link.label}
                      className="relative"
                      onMouseEnter={() => hasChildren && openDropdown(link.label)}
                      onMouseLeave={() => hasChildren && scheduleClose()}
                    >
                      <div className="flex items-center">
                        <Link
                          href={link.href}
                          aria-current={active ? "page" : undefined}
                          className={cn(
                            "group relative whitespace-nowrap py-2 text-[0.95rem] font-light transition-colors duration-300 xl:text-lg",
                            scrolled ? "text-navy-deep hover:text-navy" : "text-white",
                            active && "font-normal",
                          )}
                        >
                          {link.label}
                          <span
                            aria-hidden="true"
                            className={cn(
                              "absolute inset-x-0 -bottom-0.5 h-0.5 origin-left rounded-full bg-brand-red transition-transform duration-300",
                              active ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100",
                            )}
                          />
                        </Link>
                        {hasChildren && (
                          <button
                            type="button"
                            aria-label={`${open ? "Close" : "Open"} ${link.label} menu`}
                            aria-expanded={open}
                            aria-haspopup="true"
                            onClick={() => (open ? setMenuState(null) : openDropdown(link.label))}
                            className={cn(
                              "ml-0.5 rounded p-1 transition-colors",
                              scrolled ? "text-navy-deep" : "text-white",
                            )}
                          >
                            <ChevronDown
                              className={cn("h-4 w-4 transition-transform duration-300", open && "rotate-180")}
                              aria-hidden="true"
                            />
                          </button>
                        )}
                      </div>

                      {hasChildren && (
                        <div
                          className={cn(
                            "absolute top-full left-1/2 z-50 -translate-x-1/2 pt-4 transition-all duration-200",
                            open ? "visible translate-y-0 opacity-100" : "invisible translate-y-2 opacity-0",
                          )}
                        >
                          <ul
                            className={cn(
                              "grid gap-1 rounded-2xl border border-line bg-white p-3 shadow-[0_24px_60px_-20px_rgb(32_43_120/0.4)]",
                              (link.children?.length ?? 0) > 6 ? "w-[26rem] grid-cols-2" : "w-64 grid-cols-1",
                              link.label === "Our Services" && "w-[22rem]",
                            )}
                          >
                            {link.children?.map((child) => {
                              const childActive = pathname === child.href;
                              return (
                                <li key={child.href}>
                                  <Link
                                    href={child.href}
                                    tabIndex={open ? 0 : -1}
                                    aria-current={childActive ? "page" : undefined}
                                    className={cn(
                                      "block rounded-xl px-4 py-2.5 text-base text-body transition-colors duration-200 hover:bg-surface hover:text-navy",
                                      childActive && "bg-surface font-normal text-navy",
                                    )}
                                  >
                                    {child.label}
                                  </Link>
                                </li>
                              );
                            })}
                          </ul>
                        </div>
                      )}
                    </div>
                  );
                })}
              </nav>

              <div className="flex items-center gap-3">
                <Link
                  href={headerCtas.secondary.href}
                  className={cn(
                    "hidden rounded-lg border px-6 py-2.5 text-lg transition-colors duration-300 xl:inline-block",
                    scrolled
                      ? "border-navy text-navy hover:bg-navy hover:text-white"
                      : "border-white/70 text-white hover:bg-white hover:text-navy-deep",
                  )}
                >
                  {headerCtas.secondary.label}
                </Link>
                <Link
                  href={headerCtas.primary.href}
                  className="whitespace-nowrap rounded-lg bg-brand-red px-4 py-2.5 text-[0.95rem] text-white transition-colors duration-300 hover:bg-brand-red-dark xl:px-6 xl:text-lg"
                >
                  {headerCtas.primary.label}
                </Link>
              </div>
            </div>

            {/* Mobile toggle */}
            <button
              ref={menuBtnRef}
              type="button"
              className={cn(
                "flex h-11 w-11 items-center justify-center rounded-lg lg:hidden",
                solid ? "text-navy-deep" : "text-white",
              )}
              aria-label="Open menu"
              aria-expanded={drawerOpen}
              aria-controls="mobile-drawer"
              onClick={() => setDrawerFor(pathname)}
            >
              <Menu className="h-7 w-7" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile drawer */}
      <div
        aria-hidden="true"
        onClick={() => setDrawerFor(null)}
        className={cn(
          "fixed inset-0 z-[60] bg-black/50 transition-opacity duration-300 lg:hidden",
          drawerOpen ? "visible opacity-100" : "invisible opacity-0",
        )}
      />
      <aside
        id="mobile-drawer"
        role="dialog"
        aria-modal="true"
        aria-label="Site menu"
        inert={!drawerOpen}
        className={cn(
          "fixed top-0 right-0 z-[70] flex h-full w-80 max-w-[88vw] flex-col bg-white shadow-2xl transition-transform duration-300 ease-in-out lg:hidden",
          drawerOpen ? "translate-x-0" : "translate-x-full",
        )}
      >
        <div className="flex items-center justify-between border-b border-line px-5 py-3">
          <Link href="/" aria-label={`${companyName} - home`} onClick={() => setDrawerFor(null)}>
            {logoUrl ? (
              <Image
                src={getOptimizedImageSrc(logoUrl, "logo")}
                alt={companyName}
                width={472}
                height={375}
                className="h-12 w-auto"
              />
            ) : (
              <span className="font-accent text-xl font-bold tracking-wide text-navy-deep">
                {companyName}
              </span>
            )}
          </Link>
          <button
            ref={closeBtnRef}
            type="button"
            aria-label="Close menu"
            onClick={() => {
              setDrawerFor(null);
              menuBtnRef.current?.focus();
            }}
            className="flex h-11 w-11 items-center justify-center rounded-lg text-navy-deep hover:bg-surface"
          >
            <X className="h-6 w-6" aria-hidden="true" />
          </button>
        </div>

        <nav aria-label="Mobile" className="flex-1 overflow-y-auto px-4 py-4">
          <ul className="space-y-1">
            {mainNav.map((link) => {
              const active = isActive(pathname, link);
              const expanded = mobileExpanded === link.label;
              const hasChildren = Boolean(link.children?.length);
              return (
                <li key={link.label}>
                  <div className="flex items-center">
                    <Link
                      href={link.href}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "block flex-1 rounded-lg px-4 py-3 text-lg text-slate-800 transition hover:bg-surface hover:text-navy",
                        active && "bg-surface font-normal text-navy",
                      )}
                    >
                      {link.label}
                    </Link>
                    {hasChildren && (
                      <button
                        type="button"
                        aria-label={`${expanded ? "Collapse" : "Expand"} ${link.label}`}
                        aria-expanded={expanded}
                        onClick={() => setMobileExpanded(expanded ? null : link.label)}
                        className="flex h-11 w-11 items-center justify-center rounded-lg text-navy-deep hover:bg-surface"
                      >
                        <ChevronDown
                          className={cn("h-5 w-5 transition-transform duration-300", expanded && "rotate-180")}
                          aria-hidden="true"
                        />
                      </button>
                    )}
                  </div>
                  {hasChildren && (
                    <div
                      className={cn(
                        "grid transition-[grid-template-rows] duration-300",
                        expanded ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
                      )}
                    >
                      <ul className="overflow-hidden pl-4" inert={!expanded}>
                        {link.children?.map((child) => (
                          <li key={child.href}>
                            <Link
                              href={child.href}
                              className="block rounded-lg px-4 py-2.5 text-base text-body hover:bg-surface hover:text-navy"
                            >
                              {child.label}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="space-y-3 border-t border-line p-5">
          <Link
            href={headerCtas.secondary.href}
            className="block rounded-lg border border-navy py-2.5 text-center text-lg text-navy transition hover:bg-navy hover:text-white"
          >
            {headerCtas.secondary.label}
          </Link>
          <Link
            href={headerCtas.primary.href}
            className="block rounded-lg bg-brand-red py-2.5 text-center text-lg text-white transition hover:bg-brand-red-dark"
          >
            {headerCtas.primary.label}
          </Link>
          {contact.primaryDisplay && (
            <div className="grid grid-cols-3 gap-2 pt-1">
              <a
                href={contact.primaryTel}
                aria-label={`Call ${contact.primaryDisplay}`}
                className="flex h-11 items-center justify-center rounded-lg bg-surface text-navy hover:bg-soft"
              >
                <Phone className="h-5 w-5" aria-hidden="true" />
              </a>
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Chat on WhatsApp"
                className="flex h-11 items-center justify-center rounded-lg bg-whatsapp text-white hover:bg-whatsapp-dark"
              >
                <WhatsAppIcon className="h-5 w-5" />
              </a>
              <a
                href={`mailto:${contact.email}`}
                aria-label={`Email ${contact.email}`}
                className="flex h-11 items-center justify-center rounded-lg bg-surface text-navy hover:bg-soft"
              >
                <Mail className="h-5 w-5" aria-hidden="true" />
              </a>
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
