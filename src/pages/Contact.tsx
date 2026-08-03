import { Seo } from "@/components/seo/Seo";
import { SITE_URL, SITE_NAME } from "@/lib/seo";
import {
  CONTACT_LOCATION,
  CONTACT_PHONE_DISPLAY,
  CONTACT_PHONE_TEL,
  CONTACT_EMAIL,
} from "@/lib/contact";
import { MarketingHeader } from "@/components/marketing/MarketingHeader";
import { MarketingFooter } from "@/components/marketing/MarketingFooter";
import { ContactSection } from "@/components/marketing/ContactSection";

/**
 * Public, indexable "Contact us" page for the LaunchPad platform. Reuses the
 * shared {@link ContactSection} (also embedded on the homepage) but renders it
 * as a standalone page with its own `h1`, canonical URL, and `ContactPage`
 * structured data so it can rank for contact-intent queries.
 *
 * @returns The rendered contact page.
 */
export default function Contact() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ContactPage",
    "@id": `${SITE_URL}/contact#contactpage`,
    name: `Contact ${SITE_NAME}`,
    url: `${SITE_URL}/contact`,
    mainEntity: {
      "@type": "Organization",
      name: SITE_NAME,
      url: SITE_URL,
      email: CONTACT_EMAIL,
      telephone: CONTACT_PHONE_TEL,
      address: {
        "@type": "PostalAddress",
        addressLocality: "Detroit",
        addressRegion: "MI",
        addressCountry: "US",
      },
      contactPoint: {
        "@type": "ContactPoint",
        contactType: "customer support",
        telephone: CONTACT_PHONE_TEL,
        email: CONTACT_EMAIL,
        areaServed: "US",
        availableLanguage: "English",
      },
    },
  };

  return (
    <div className="min-h-screen bg-background font-sans">
      <Seo
        title="Contact Us | LaunchPad Money Mentor"
        titleFull
        description={`Contact LaunchPad Money Mentor. Reach our Detroit, Michigan headquarters by phone at ${CONTACT_PHONE_DISPLAY} or email ${CONTACT_EMAIL} — we're happy to help your school or classroom.`}
        path="/contact"
        jsonLd={jsonLd}
      />

      <MarketingHeader />

      <main>
        <section className="max-w-3xl mx-auto px-4 sm:px-6 pt-12 pb-2 text-center">
          <h1 className="text-4xl sm:text-5xl font-bold text-foreground font-display leading-tight">
            Get in touch
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-muted-foreground">
            Questions about bringing LaunchPad to your school or organization? Our team at our{" "}
            {CONTACT_LOCATION} headquarters is here to help.
          </p>
        </section>

        <ContactSection headingLevel="h2" />
      </main>

      <MarketingFooter />
    </div>
  );
}
