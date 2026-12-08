import type { Metadata } from "next";
import { CalendarDays, MapPin, Phone } from "lucide-react";
import { contact } from "@/config/site";
import { events } from "@/data/catalog";
import { whatsappLink } from "@/lib/contact";
import { buildMetadata } from "@/lib/metadata";
import { EnquiryForm } from "@/components/forms/EnquiryForm";
import { ButtonAnchor } from "@/components/ui/Button";
import { WhatsAppIcon } from "@/components/ui/icons";
import { PageBanner } from "@/components/ui/PageBanner";

export const metadata: Metadata = buildMetadata({
  title: "Events & Counselling Sessions",
  description:
    "Check upcoming CANBROAD study abroad events or book a personal 1-on-1 counselling session at our Chakkorathukulam, Calicut office.",
  path: "/events",
  image: "/images/offices/counselling.jpg",
});

export default function EventsPage() {
  return (
    <>
      <PageBanner
        before="Events &"
        highlight="Sessions"
        subtitle="Stay informed on CANBROAD education sessions or schedule a private 1-on-1 consultation."
        crumbs={[{ label: "Events" }]}
      />

      <section className="section-pad bg-white">
        <div className="container">
          {events.length > 0 ? null : (
            <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-2">
              <div className="flex flex-col justify-between rounded-3xl border border-line bg-surface p-7 shadow-card md:p-10">
                <div>
                  <span className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-1.5 text-sm font-medium text-navy shadow-xs">
                    <CalendarDays className="h-4 w-4 text-brand-red" aria-hidden="true" />
                    Schedule Update
                  </span>
                  <h2 className="mt-5 !text-3xl !font-light md:!text-4xl">
                    No Public Events{" "}
                    <span className="font-accent font-bold">Currently Announced</span>
                  </h2>
                  <p className="mt-4 leading-relaxed text-body">
                    CANBROAD has not published upcoming group seminars or fairs on the website at
                    this time. Instead of waiting for a public fair, you can book an individual
                    1-on-1 study abroad counselling session directly with our Calicut advising team.
                  </p>

                  <div className="mt-6 rounded-2xl border border-line bg-white p-5">
                    <p className="flex items-center gap-2 font-medium text-navy-deep">
                      <MapPin className="h-4 w-4 text-brand-red" aria-hidden="true" />
                      {contact.address.name}
                    </p>
                    <p className="mt-1 text-sm text-muted">{contact.address.lines.join(", ")}</p>
                  </div>
                </div>

                <div className="mt-8 flex flex-wrap gap-3">
                  <ButtonAnchor href={contact.primary.tel} variant="primary" size="md">
                    <Phone className="h-4 w-4" aria-hidden="true" />
                    Call {contact.primary.display}
                  </ButtonAnchor>
                  <ButtonAnchor
                    href={whatsappLink("Hello CANBROAD, I would like to book a 1-on-1 counselling session.")}
                    target="_blank"
                    rel="noopener noreferrer"
                    variant="accent"
                    size="md"
                  >
                    <WhatsAppIcon className="h-4 w-4" />
                    WhatsApp Us
                  </ButtonAnchor>
                </div>
              </div>

              <div className="rounded-3xl border border-line bg-white p-6 shadow-card md:p-8">
                <h3 className="!text-2xl !font-medium text-navy-deep">
                  Book a 1-on-1 Session or Request Event Alerts
                </h3>
                <p className="mt-1 mb-6 text-sm text-muted">
                  Leave your contact details and our counsellors will coordinate a personal session.
                </p>
                <EnquiryForm source="events-page" />
              </div>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
