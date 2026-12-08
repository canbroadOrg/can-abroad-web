import { Suspense } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import { Mail, MapPin, Phone } from "lucide-react";
import { contact, mapsSearchUrl } from "@/config/site";
import { whatsappLink } from "@/lib/contact";
import { buildMetadata } from "@/lib/metadata";
import { ContactEnquiryWrapper } from "@/components/forms/ContactEnquiryWrapper";
import { EnquiryForm } from "@/components/forms/EnquiryForm";
import { WhatsAppIcon } from "@/components/ui/icons";
import { PageBanner } from "@/components/ui/PageBanner";

export const metadata: Metadata = buildMetadata({
  title: "Contact Us",
  description:
    "Contact CANBROAD Consultancy in Chakkorathukulam, Calicut, Kerala. Call +91 70125 35487 or +91 98952 26299, chat on WhatsApp or request free study abroad counselling.",
  path: "/contact",
  image: "/images/offices/counselling.jpg",
});

export default function ContactPage() {
  return (
    <>
      <PageBanner
        before="Contact"
        highlight="Us"
        subtitle="Give us a call or drop by our Calicut office. Our counsellors will guide you from there."
        crumbs={[{ label: "Contact Us" }]}
        image={{
          src: "/images/offices/counselling.jpg",
          alt: "CANBROAD counsellor assisting a student",
        }}
      />

      {/* Verified Calicut Office Experience Card (mirrors Sterling /contact-us) */}
      <section className="section-pad bg-surface">
        <div className="container">
          <div className="mx-auto max-w-4xl overflow-hidden rounded-3xl border border-line bg-white shadow-card">
            <div className="grid md:grid-cols-[0.9fr_1.4fr]">
              <div className="relative min-h-60 bg-soft">
                <Image
                  src="/images/offices/counselling.jpg"
                  alt="CANBROAD consultancy desk in Calicut"
                  fill
                  sizes="(min-width: 768px) 35vw, 100vw"
                  className="object-cover"
                />
              </div>
              <div className="p-6 sm:p-8 md:p-10">
                <p className="text-sm font-medium tracking-wider text-brand-red uppercase">
                  Chakkorathukulam &middot; Head Office
                </p>
                <h2 className="mt-1 !text-2xl !font-normal text-navy-deep md:!text-3xl">
                  Calicut, Kerala
                </h2>
                <address className="mt-4 text-base leading-relaxed text-body not-italic">
                  <span className="font-medium text-navy-deep">{contact.address.name}</span>
                  {contact.address.lines.map((line) => (
                    <span key={line} className="block">
                      {line}
                    </span>
                  ))}
                </address>
              </div>
            </div>

            <div className="grid sm:grid-cols-2">
              <a
                href={mapsSearchUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 bg-navy px-5 py-4 text-base font-normal text-white transition-colors hover:bg-navy-deep md:text-lg"
              >
                <MapPin className="h-5 w-5" aria-hidden="true" />
                Show in Map
              </a>
              <a
                href={whatsappLink()}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 bg-brand-red px-5 py-4 text-base font-normal text-white transition-colors hover:bg-brand-red-dark md:text-lg"
              >
                <WhatsAppIcon className="h-5 w-5" />
                Chat on WhatsApp ({contact.primary.display})
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Contact Channels + Enquiry Form */}
      <section id="enquiry" className="section-pad bg-white">
        <div className="container">
          <div className="mx-auto grid max-w-6xl gap-12 lg:grid-cols-2">
            <div className="space-y-8">
              <div>
                <p className="text-sm font-medium tracking-[0.2em] text-brand-red uppercase">
                  Direct Channels
                </p>
                <h2 className="mt-2 !text-3xl !font-light md:!text-4xl">
                  Reach <span className="font-accent font-bold">CANBROAD</span> Directly
                </h2>
              </div>

              <div className="flex items-start gap-5">
                <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-surface text-navy">
                  <Phone className="h-6 w-6" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="!text-xl !font-semibold text-navy-deep">Direct Hotline</h3>
                  <p className="mt-1 text-lg">
                    <a
                      href={contact.primary.tel}
                      className="flex min-h-11 items-center font-medium text-navy hover:text-brand-red"
                    >
                      {contact.primary.display} (Primary / WhatsApp)
                    </a>
                    <a
                      href={contact.secondary.tel}
                      className="flex min-h-11 items-center text-body hover:text-navy"
                    >
                      {contact.secondary.display} (Secondary)
                    </a>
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
                    Message our advising desk directly for quick questions on destinations, courses
                    and visas.
                  </p>
                  <a
                    href={whatsappLink()}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1 inline-flex min-h-11 items-center font-medium text-whatsapp-dark hover:underline"
                  >
                    Open WhatsApp Chat &rarr;
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-5">
                <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-surface text-navy">
                  <Mail className="h-6 w-6" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="!text-xl !font-semibold text-navy-deep">Email</h3>
                  <a
                    href={`mailto:${contact.email}`}
                    className="mt-1 inline-flex min-h-11 items-center break-all text-lg font-medium text-navy underline hover:text-brand-red sm:break-words"
                  >
                    {contact.email}
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-5">
                <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-surface text-navy">
                  <MapPin className="h-6 w-6" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="!text-xl !font-semibold text-navy-deep">Office Address</h3>
                  <address className="mt-1 text-base leading-relaxed text-body not-italic">
                    {contact.address.name}
                    {contact.address.lines.map((line) => (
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
                Need a Call Back? Please Fill the Form
              </h3>
              <p className="mt-1 mb-6 text-sm text-muted">
                All required fields are validated before preview submission.
              </p>
              <Suspense fallback={<EnquiryForm source="contact-page" />}>
                <ContactEnquiryWrapper />
              </Suspense>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
