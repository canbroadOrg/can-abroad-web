import { Suspense } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import { Mail, MapPin, Phone } from "lucide-react";
import { buildWhatsappLink } from "@/lib/contact";
import { getOptimizedImageSrc } from "@/lib/cloudinary-url";
import { buildRouteMetadataFromDb, getActivePageSections } from "@/lib/queries/pages";
import { requireLiveDatabaseForRequest } from "@/lib/db-availability";
import { getPublicShellData } from "@/lib/queries/navigation";
import { getPrimaryOffice } from "@/lib/queries/offices";
import { getActiveDestinations } from "@/lib/queries/destinations";
import { getActiveStudyLevels } from "@/lib/queries/courses";
import { ContactEnquiryWrapper } from "@/components/forms/ContactEnquiryWrapper";
import { EnquiryForm } from "@/components/forms/EnquiryForm";
import { DatabaseUnavailableNotice } from "@/components/ui/DatabaseUnavailableNotice";
import { EmptyStateNotice } from "@/components/ui/EmptyStateNotice";
import { WhatsAppIcon } from "@/components/ui/icons";
import { PageBanner } from "@/components/ui/PageBanner";

export async function generateMetadata(): Promise<Metadata> {
  return buildRouteMetadataFromDb("/contact");
}

export default async function ContactPage() {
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

  const [shell, sectionsRes, officeRes, destRes, levelsRes] = await Promise.all([
    getPublicShellData(),
    getActivePageSections("contact"),
    getPrimaryOffice(),
    getActiveDestinations(),
    getActiveStudyLevels(),
  ]);

  if (
    !shell.dbAvailable ||
    !sectionsRes.dbAvailable ||
    !officeRes.dbAvailable ||
    !destRes.dbAvailable ||
    !levelsRes.dbAvailable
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
  const office = officeRes.data;
  const destinationsList = destRes.data.map((d) => ({ slug: d.slug, name: d.name }));
  const studyLevelsList = levelsRes.data.map((l) => l.name);
  const { contact } = shell;

  const banner = sections.banner;
  const channels = sections.channels;

  const officeImage = office?.image.src ?? "";
  const officeImageAlt = office?.image.alt ?? "";
  const badgeLabel = office?.badgeLabel ?? "";
  const officeHeading = office ? `${office.locality}, ${office.region}` : "";
  const officeName = office?.name ?? contact.officeName;
  const officeLines = office?.addressLines ?? contact.officeLines;
  const mapsUrl = office?.mapsSearchUrl ?? contact.mapsSearchUrl;
  const whatsappHref = buildWhatsappLink(contact.whatsappUrl, contact.whatsappDefaultMessage);

  return (
    <>
      <PageBanner
        before={banner?.headingBefore ?? "Contact"}
        highlight={banner?.headingHighlight ?? "Us"}
        subtitle={
          banner?.subtitle ??
          "Give us a call or drop by our office. Our counsellors will guide you from there."
        }
        crumbs={[{ label: "Contact Us" }]}
        image={
          banner?.imageUrl
            ? {
                src: banner.imageUrl,
                alt: banner.imageAlt ?? "",
              }
            : undefined
        }
      />

      {/* Office Experience Card */}
      <section className="section-pad bg-surface">
        <div className="container">
          {!office ? (
            <EmptyStateNotice
              title="No Office Locations Listed"
              description="Office location details will appear here once configured in the CMS."
            />
          ) : (
            <div className="mx-auto max-w-4xl overflow-hidden rounded-3xl border border-line bg-white shadow-card">
              <div className="grid md:grid-cols-[0.9fr_1.4fr]">
                {officeImage ? (
                  <div className="relative min-h-60 bg-soft">
                    <Image
                      src={getOptimizedImageSrc(officeImage, "card")}
                      alt={officeImageAlt}
                      fill
                      sizes="(min-width: 768px) 35vw, 100vw"
                      className="object-cover"
                    />
                  </div>
                ) : (
                  <div className="min-h-60 bg-soft" aria-hidden="true" />
                )}
                <div className="p-6 sm:p-8 md:p-10">
                  {badgeLabel && (
                    <p className="text-sm font-medium tracking-wider text-brand-red uppercase">
                      {badgeLabel}
                    </p>
                  )}
                  <h2 className="mt-1 !text-2xl !font-normal text-navy-deep md:!text-3xl">
                    {officeHeading}
                  </h2>
                  <address className="mt-4 text-base leading-relaxed text-body not-italic">
                    <span className="font-medium text-navy-deep">{officeName}</span>
                    {officeLines.map((line) => (
                      <span key={line} className="block">
                        {line}
                      </span>
                    ))}
                  </address>
                </div>
              </div>

              <div className="grid sm:grid-cols-2">
                <a
                  href={mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-2 bg-navy px-5 py-4 text-base font-normal text-white transition-colors hover:bg-navy-deep md:text-lg"
                >
                  <MapPin className="h-5 w-5" aria-hidden="true" />
                  {channels?.ctaPrimaryLabel ?? "Show in Map"}
                </a>
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-2 bg-brand-red px-5 py-4 text-base font-normal text-white transition-colors hover:bg-brand-red-dark md:text-lg"
                >
                  <WhatsAppIcon className="h-5 w-5" />
                  Chat on WhatsApp {contact.primaryDisplay ? `(${contact.primaryDisplay})` : ""}
                </a>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Contact Channels + Enquiry Form */}
      <section id="enquiry" className="section-pad bg-white">
        <div className="container">
          <div className="mx-auto grid max-w-6xl gap-12 lg:grid-cols-2">
            <div className="space-y-8">
              <div>
                <p className="text-sm font-medium tracking-[0.2em] text-brand-red uppercase">
                  {channels?.eyebrow ?? "Direct Channels"}
                </p>
                <h2 className="mt-2 !text-3xl !font-light md:!text-4xl">
                  {channels?.headingBefore ?? "Reach"}{" "}
                  <span className="font-accent font-bold">
                    {channels?.headingHighlight ?? "CANBROAD"}
                  </span>{" "}
                  {channels?.headingAfter ?? "Directly"}
                </h2>
              </div>

              <div className="flex items-start gap-5">
                <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-surface text-navy">
                  <Phone className="h-6 w-6" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="!text-xl !font-semibold text-navy-deep">Direct Hotline</h3>
                  <p className="mt-1 text-lg">
                    {contact.primaryDisplay && (
                      <a
                        href={contact.primaryTel}
                        className="flex min-h-11 items-center font-medium text-navy hover:text-brand-red"
                      >
                        {contact.primaryDisplay} (Primary / WhatsApp)
                      </a>
                    )}
                    {contact.secondaryDisplay && (
                      <a
                        href={contact.secondaryTel}
                        className="flex min-h-11 items-center text-body hover:text-navy"
                      >
                        {contact.secondaryDisplay} (Secondary)
                      </a>
                    )}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-5">
                <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-whatsapp/15 text-whatsapp-dark">
                  <WhatsAppIcon className="h-7 w-7" />
                </span>
                <div>
                  <h3 className="!text-xl !font-semibold text-navy-deep">WhatsApp Counselling</h3>
                  <p className="mt-1 text-base text-muted">
                    {channels?.body ??
                      "Message our advising desk directly for quick questions on destinations, courses and visas."}
                  </p>
                  <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1 inline-flex min-h-11 items-center font-medium text-whatsapp-dark hover:underline"
                  >
                    {channels?.ctaSecondaryLabel ?? "Open WhatsApp Chat"} &rarr;
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-5">
                <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-surface text-navy">
                  <Mail className="h-6 w-6" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="!text-xl !font-semibold text-navy-deep">Email</h3>
                  {contact.email && (
                    <a
                      href={`mailto:${contact.email}`}
                      className="mt-1 inline-flex min-h-11 items-center break-all text-lg font-medium text-navy underline hover:text-brand-red sm:break-words"
                    >
                      {contact.email}
                    </a>
                  )}
                </div>
              </div>

              <div className="flex items-start gap-5">
                <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-surface text-navy">
                  <MapPin className="h-6 w-6" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="!text-xl !font-semibold text-navy-deep">Office Address</h3>
                  <address className="mt-1 text-base leading-relaxed text-body not-italic">
                    {officeName}
                    {officeLines.map((line) => (
                      <span key={line} className="block">
                        {line}
                      </span>
                    ))}
                  </address>
                </div>
              </div>
            </div>

            <div className="rounded-3xl border border-line bg-surface p-6 shadow-card md:p-10">
              <h3 className="!text-2xl !font-semibold text-navy-deep">
                {channels?.headingFull ?? "Need a Call Back? Please Fill the Form"}
              </h3>
              <p className="mt-1 mb-6 text-sm text-muted">
                {channels?.subtitle ??
                  "Submit your details and a CANBROAD counsellor will connect with you shortly."}
              </p>
              <Suspense
                fallback={
                  <EnquiryForm
                    source="contact-page"
                    destinationsList={destinationsList}
                    studyLevelsList={studyLevelsList}
                    contact={contact}
                  />
                }
              >
                <ContactEnquiryWrapper
                  destinationsList={destinationsList}
                  studyLevelsList={studyLevelsList}
                  contact={contact}
                />
              </Suspense>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
