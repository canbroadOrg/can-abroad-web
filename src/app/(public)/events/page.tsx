import type { Metadata } from "next";
import Image from "next/image";
import { CalendarDays, ExternalLink, MapPin, Phone } from "lucide-react";
import { buildWhatsappLink } from "@/lib/contact";
import { getOptimizedImageSrc } from "@/lib/cloudinary-url";
import { buildRouteMetadataFromDb, getActivePageSections } from "@/lib/queries/pages";
import { requireLiveDatabaseForRequest } from "@/lib/db-availability";
import { getPublicShellData } from "@/lib/queries/navigation";
import { getActiveEvents } from "@/lib/queries/events";
import { getActiveDestinations } from "@/lib/queries/destinations";
import { getActiveStudyLevels } from "@/lib/queries/courses";
import { getPrimaryOffice } from "@/lib/queries/offices";
import { EnquiryForm } from "@/components/forms/EnquiryForm";
import { ButtonAnchor } from "@/components/ui/Button";
import { DatabaseUnavailableNotice } from "@/components/ui/DatabaseUnavailableNotice";
import { WhatsAppIcon } from "@/components/ui/icons";
import { PageBanner } from "@/components/ui/PageBanner";

export async function generateMetadata(): Promise<Metadata> {
  return buildRouteMetadataFromDb("/events");
}

export default async function EventsPage() {
  const dbLive = await requireLiveDatabaseForRequest();
  if (!dbLive) {
    return (
      <section className="section-pad bg-white pt-36">
        <div className="container">
          <DatabaseUnavailableNotice />
        </div>
      </section>
    );
  }

  const [shell, sectionsRes, eventsRes, destRes, levelsRes, officeRes] = await Promise.all([
    getPublicShellData(),
    getActivePageSections("events"),
    getActiveEvents(),
    getActiveDestinations(),
    getActiveStudyLevels(),
    getPrimaryOffice(),
  ]);

  if (
    !shell.dbAvailable ||
    !sectionsRes.dbAvailable ||
    !eventsRes.dbAvailable ||
    !destRes.dbAvailable ||
    !levelsRes.dbAvailable ||
    !officeRes.dbAvailable
  ) {
    return (
      <section className="section-pad bg-white pt-36">
        <div className="container">
          <DatabaseUnavailableNotice />
        </div>
      </section>
    );
  }

  const sections = sectionsRes.data.map;
  const events = eventsRes.data;
  const office = officeRes.data;
  const { contact } = shell;

  const banner = sections.banner;
  const emptyState = sections.empty_state;
  const officeName = office?.name ?? contact.officeName;
  const officeAddress = (office?.addressLines ?? contact.officeLines).join(", ");

  const whatsappHref = buildWhatsappLink(
    contact.whatsappUrl,
    "Hello CANBROAD, I would like to book a 1-on-1 counselling session.",
  );

  return (
    <>
      <PageBanner
        before={banner?.headingBefore ?? "Events &"}
        highlight={banner?.headingHighlight ?? "Sessions"}
        subtitle={
          banner?.subtitle ??
          "Stay informed on CANBROAD education sessions or schedule a private 1-on-1 consultation."
        }
        crumbs={[{ label: "Events" }]}
      />

      <section className="section-pad bg-white">
        <div className="container">
          {events.length > 0 ? (
            <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.9fr)]">
              <div className="space-y-6">
                {events.map((ev) => (
                  <article
                    key={ev.slug}
                    className="overflow-hidden rounded-3xl border border-line bg-surface shadow-card"
                  >
                    {ev.image && (
                      <div className="relative h-56 bg-soft">
                        <Image
                          src={getOptimizedImageSrc(ev.image.src, "card")}
                          alt={ev.image.alt}
                          fill
                          sizes="(min-width: 1024px) 50vw, 100vw"
                          className="object-cover"
                        />
                      </div>
                    )}
                    <div className="p-6 md:p-8">
                      <div className="flex flex-wrap items-center gap-2">
                        {ev.eventType && (
                          <span className="rounded-full bg-brand-red px-3 py-1 text-xs font-medium text-white">
                            {ev.eventType}
                          </span>
                        )}
                        {ev.mode && (
                          <span className="rounded-full bg-white px-3 py-1 text-xs font-medium text-navy">
                            {ev.mode}
                          </span>
                        )}
                        {ev.destinationName && (
                          <span className="rounded-full bg-white px-3 py-1 text-xs font-medium text-navy-deep">
                            {ev.destinationName}
                          </span>
                        )}
                      </div>
                      <h2 className="mt-4 !text-2xl !font-medium text-navy-deep md:!text-3xl">
                        {ev.title}
                      </h2>
                      <div className="mt-3 space-y-1 text-sm text-muted">
                        <p className="flex items-center gap-2">
                          <CalendarDays className="h-4 w-4 text-navy" aria-hidden="true" />
                          <span>{ev.date}</span>
                        </p>
                        <p className="flex items-center gap-2">
                          <MapPin className="h-4 w-4 text-brand-red" aria-hidden="true" />
                          <span>{ev.location}</span>
                        </p>
                      </div>
                      <p className="mt-4 leading-relaxed text-body">{ev.description}</p>
                      {ev.registrationUrl && (
                        <div className="mt-5">
                          <ButtonAnchor
                            href={ev.registrationUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            variant="accent"
                            size="sm"
                          >
                            Register Online
                            <ExternalLink className="h-4 w-4" aria-hidden="true" />
                          </ButtonAnchor>
                        </div>
                      )}
                    </div>
                  </article>
                ))}
              </div>

              <div className="h-fit rounded-3xl border border-line bg-white p-6 shadow-card md:p-8 lg:sticky lg:top-28">
                <h3 className="!text-2xl !font-medium text-navy-deep">
                  {emptyState?.headingFull ?? "Register or Book a 1-on-1 Session"}
                </h3>
                <p className="mt-1 mb-6 text-sm text-muted">
                  {emptyState?.subtitle ??
                    "Leave your contact details and our counsellors will coordinate a personal session."}
                </p>
                <EnquiryForm
                  source="events-page"
                  destinationsList={destRes.data.map((d) => ({ slug: d.slug, name: d.name }))}
                  studyLevelsList={levelsRes.data.map((l) => l.name)}
                  contact={contact}
                />
              </div>
            </div>
          ) : (
            <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-2">
              <div className="flex flex-col justify-between rounded-3xl border border-line bg-surface p-7 shadow-card md:p-10">
                <div>
                  <span className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-1.5 text-sm font-medium text-navy shadow-xs">
                    <CalendarDays className="h-4 w-4 text-brand-red" aria-hidden="true" />
                    {emptyState?.eyebrow ?? "Schedule Update"}
                  </span>
                  <h2 className="mt-5 !text-3xl !font-light md:!text-4xl">
                    {emptyState?.headingBefore ?? "No Public Events"}{" "}
                    <span className="font-accent font-bold">
                      {emptyState?.headingHighlight ?? "Currently Announced"}
                    </span>
                  </h2>
                  <p className="mt-4 leading-relaxed text-body">
                    {emptyState?.body ??
                      "No public events or seminars are scheduled right now. You can book an individual 1-on-1 study abroad counselling session directly with our advising team."}
                  </p>

                  <div className="mt-6 rounded-2xl border border-line bg-white p-5">
                    <p className="flex items-center gap-2 font-medium text-navy-deep">
                      <MapPin className="h-4 w-4 text-brand-red" aria-hidden="true" />
                      {officeName}
                    </p>
                    <p className="mt-1 text-sm text-muted">{officeAddress}</p>
                  </div>
                </div>

                <div className="mt-8 flex flex-wrap gap-3">
                  <ButtonAnchor href={contact.primaryTel} variant="primary" size="md">
                    <Phone className="h-4 w-4" aria-hidden="true" />
                    Call {contact.primaryDisplay}
                  </ButtonAnchor>
                  <ButtonAnchor
                    href={whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    variant="accent"
                    size="md"
                  >
                    <WhatsAppIcon className="h-4 w-4" />
                    {emptyState?.ctaPrimaryLabel ?? "WhatsApp Us"}
                  </ButtonAnchor>
                </div>
              </div>

              <div className="rounded-3xl border border-line bg-white p-6 shadow-card md:p-8">
                <h3 className="!text-2xl !font-medium text-navy-deep">
                  {emptyState?.headingFull ?? "Book a 1-on-1 Session or Request Event Alerts"}
                </h3>
                <p className="mt-1 mb-6 text-sm text-muted">
                  {emptyState?.subtitle ??
                    "Leave your contact details and our counsellors will coordinate a personal session."}
                </p>
                <EnquiryForm
                  source="events-page"
                  destinationsList={destRes.data.map((d) => ({ slug: d.slug, name: d.name }))}
                  studyLevelsList={levelsRes.data.map((l) => l.name)}
                  contact={contact}
                />
              </div>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
