import { Link } from "react-router-dom";
import { getCurrentYear } from "@/lib/seo";
import {
  COMPANY_SITE_URL,
  CONTACT_LOCATION,
  CONTACT_PHONE_DISPLAY,
  CONTACT_PHONE_TEL,
  CONTACT_EMAIL,
} from "@/lib/contact";
import launchpadLogo from "@/assets/launchpad-logo.png";

/**
 * Shared site footer used across public marketing surfaces (homepage and blog).
 * Section links point at homepage anchors via `/#…` so they resolve correctly
 * from any page — an in-page scroll on the homepage, a navigation elsewhere.
 *
 * @returns The site footer element.
 */
export function MarketingFooter() {
  const year = getCurrentYear();

  return (
    <footer className="border-t border-border bg-background">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10">
        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-8">
          <div className="max-w-xs">
            <Link to="/" aria-label="LaunchPad Money Mentor home">
              <img
                src={launchpadLogo}
                alt="LaunchPad Money Mentor"
                width={1920}
                height={658}
                className="h-9 w-auto mb-3"
              />
            </Link>
            <p className="text-sm text-muted-foreground">
              An interactive financial literacy learning platform helping students build practical
              money skills for real life.
            </p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-8">
            <div>
              <h3 className="text-sm font-semibold text-foreground mb-3">Platform</h3>
              <ul className="space-y-2 text-sm">
                <li>
                  <a href="/#platform" className="text-muted-foreground hover:text-foreground">
                    Features
                  </a>
                </li>
                <li>
                  <a href="/#topics" className="text-muted-foreground hover:text-foreground">
                    Topics
                  </a>
                </li>
                <li>
                  <a href="/#faq" className="text-muted-foreground hover:text-foreground">
                    FAQ
                  </a>
                </li>
                <li>
                  <Link to="/blog" className="text-muted-foreground hover:text-foreground">
                    Blog
                  </Link>
                </li>
                <li>
                  <Link to="/author" className="text-muted-foreground hover:text-foreground">
                    Author
                  </Link>
                </li>
                <li>
                  <Link to="/demo" className="text-muted-foreground hover:text-foreground">
                    Demo
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <h3 className="text-sm font-semibold text-foreground mb-3">Account</h3>
              <ul className="space-y-2 text-sm">
                <li>
                  <Link to="/login" className="text-muted-foreground hover:text-foreground">
                    Member Login
                  </Link>
                </li>
                <li>
                  <a
                    href={COMPANY_SITE_URL}
                    className="text-muted-foreground hover:text-foreground"
                    rel="noopener"
                  >
                    Company Website
                  </a>
                </li>
              </ul>
            </div>
            <div>
              <h3 className="text-sm font-semibold text-foreground mb-3">Contact</h3>
              <ul className="space-y-2 text-sm">
                <li className="text-muted-foreground">{CONTACT_LOCATION}</li>
                <li>
                  <a
                    href={`tel:${CONTACT_PHONE_TEL}`}
                    className="text-muted-foreground hover:text-foreground"
                  >
                    {CONTACT_PHONE_DISPLAY}
                  </a>
                </li>
                <li>
                  <a
                    href={`mailto:${CONTACT_EMAIL}`}
                    className="text-muted-foreground hover:text-foreground break-all"
                  >
                    {CONTACT_EMAIL}
                  </a>
                </li>
                <li>
                  <Link to="/contact" className="text-muted-foreground hover:text-foreground">
                    Contact us
                  </Link>
                </li>
              </ul>
            </div>
          </div>
        </div>
        <div className="mt-10 border-t border-border pt-6 text-center">
          <p className="text-xs text-muted-foreground">
            &copy; {year} LaunchPad Financial Literacy. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}

export default MarketingFooter;
