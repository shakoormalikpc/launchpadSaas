import { useState, type FormEvent } from "react";
import { Phone, Mail, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  CONTACT_PHONE_DISPLAY,
  CONTACT_PHONE_TEL,
  CONTACT_EMAIL,
} from "@/lib/contact";

/** Props for the {@link ContactSection} block. */
export interface ContactSectionProps {
  /**
   * Heading element for the "Contact us" title. The homepage uses `h2` (the
   * page already has an `h1`); the dedicated `/contact` page uses `h1`.
   */
  headingLevel?: "h1" | "h2";
}

/**
 * Shared "Contact us" block (headquarters, phone, email, and an enquiry form)
 * used both as a section on the homepage and as the body of the dedicated
 * `/contact` page. Owns its own form state and submits via a pre-filled
 * `mailto:` link, so it needs no server-side email infrastructure.
 *
 * @param props - {@link ContactSectionProps}.
 * @returns The contact section element.
 */
export function ContactSection({ headingLevel = "h2" }: ContactSectionProps) {
  const Heading = headingLevel;
  const [contactForm, setContactForm] = useState({ name: "", email: "", message: "" });

  /**
   * Handles the contact form submission by composing a pre-filled email to
   * client care and opening the visitor's default mail client.
   *
   * @param event - The form submission event.
   * @returns Nothing; navigates to a `mailto:` URL as a side effect.
   */
  const handleContactSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    const subject = `Website enquiry from ${contactForm.name || "a visitor"}`;
    const body = `Name: ${contactForm.name}\nEmail: ${contactForm.email}\n\n${contactForm.message}`;
    window.location.href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(
      subject,
    )}&body=${encodeURIComponent(body)}`;
  };

  return (
    <section id="contact" className="max-w-5xl mx-auto px-4 sm:px-6 py-16">
      <div className="text-center mb-10">
        <Heading className="text-2xl sm:text-3xl font-bold text-foreground mb-3">
          Contact us
        </Heading>
        <p className="text-muted-foreground max-w-2xl mx-auto">
          Our National Headquarters is located in Detroit, Michigan. The fastest way to reach us is
          by telephone or email — see our contact information below.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Contact details */}
        <div className="space-y-4">
          <div className="flex items-start gap-4 rounded-xl border border-border bg-card p-5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10">
              <MapPin className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h3 className="font-semibold text-foreground">National Headquarters</h3>
              <p className="text-sm text-muted-foreground">Detroit, Michigan</p>
            </div>
          </div>

          <a
            href={`tel:${CONTACT_PHONE_TEL}`}
            className="flex items-start gap-4 rounded-xl border border-border bg-card p-5 transition-colors hover:border-primary/40 hover:bg-accent"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10">
              <Phone className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h3 className="font-semibold text-foreground">Phone</h3>
              <p className="text-sm text-muted-foreground">{CONTACT_PHONE_DISPLAY}</p>
            </div>
          </a>

          <a
            href={`mailto:${CONTACT_EMAIL}`}
            className="flex items-start gap-4 rounded-xl border border-border bg-card p-5 transition-colors hover:border-primary/40 hover:bg-accent"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10">
              <Mail className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h3 className="font-semibold text-foreground">Email</h3>
              <p className="text-sm text-muted-foreground break-all">{CONTACT_EMAIL}</p>
            </div>
          </a>
        </div>

        {/* Contact form */}
        <form
          onSubmit={handleContactSubmit}
          className="rounded-xl border border-border bg-card p-6 space-y-4"
        >
          <div className="space-y-2">
            <Label htmlFor="contact-name">Name</Label>
            <Input
              id="contact-name"
              name="name"
              autoComplete="name"
              required
              value={contactForm.name}
              onChange={(e) => setContactForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="Your name"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="contact-email">Email</Label>
            <Input
              id="contact-email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={contactForm.email}
              onChange={(e) => setContactForm((f) => ({ ...f, email: e.target.value }))}
              placeholder="you@school.org"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="contact-message">Message</Label>
            <Textarea
              id="contact-message"
              name="message"
              required
              rows={4}
              value={contactForm.message}
              onChange={(e) => setContactForm((f) => ({ ...f, message: e.target.value }))}
              placeholder="How can we help your school or classroom?"
            />
          </div>
          <Button type="submit" size="lg" className="w-full font-semibold">
            <Mail className="mr-2 h-4 w-4" />
            Send message
          </Button>
        </form>
      </div>
    </section>
  );
}

export default ContactSection;
