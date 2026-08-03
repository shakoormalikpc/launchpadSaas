import { useState } from "react";
import { Link } from "react-router-dom";
import { Menu, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import launchpadLogo from "@/assets/launchpad-logo.png";

/**
 * Primary navigation targets. Section links point at homepage anchors via `/#…`
 * so they resolve from any page — an in-page scroll on the homepage, a
 * navigation home from elsewhere (e.g. the blog).
 */
const NAV_LINKS = [
  { label: "Platform", href: "/#platform" },
  { label: "Watch", href: "/#video" },
  { label: "Topics", href: "/#topics" },
  { label: "How it works", href: "/#how-it-works" },
  { label: "FAQ", href: "/#faq" },
];

/**
 * Standalone routed pages linked in the nav (client-side navigation via
 * `Link`), kept separate from the homepage-anchor {@link NAV_LINKS}.
 */
const PAGE_LINKS = [
  { label: "Blog", to: "/blog" },
  { label: "Author", to: "/author" },
  { label: "Contact", to: "/contact" },
];

/**
 * Shared site header used across public marketing surfaces (homepage and blog)
 * so visitors get the same, complete navigation everywhere. Manages its own
 * mobile menu state.
 *
 * @returns The site header element.
 */
export function MarketingHeader() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="border-b border-border bg-background/95 backdrop-blur sticky top-0 z-30">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between">
        <a href="/#top" className="flex items-center gap-2" aria-label="LaunchPad Money Mentor home">
          <img
            src={launchpadLogo}
            alt="LaunchPad Money Mentor"
            width={1920}
            height={658}
            className="h-9 w-auto"
          />
        </a>

        <nav className="hidden md:flex items-center gap-6" aria-label="Primary">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
            >
              {link.label}
            </a>
          ))}
          {PAGE_LINKS.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="hidden md:flex items-center gap-3">
          <Link to="/login">
            <Button variant="ghost" size="sm">
              Member Login
            </Button>
          </Link>
          <Link to="/demo">
            <Button size="sm">Try the Free Demo</Button>
          </Link>
        </div>

        {/* Mobile menu toggle */}
        <button
          type="button"
          className="md:hidden inline-flex items-center justify-center h-10 w-10 rounded-md hover:bg-accent"
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((o) => !o)}
        >
          {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile nav */}
      {menuOpen && (
        <nav className="md:hidden border-t border-border bg-background px-4 py-3 space-y-1" aria-label="Mobile">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="block rounded-md px-3 py-2 text-sm font-medium text-foreground hover:bg-accent"
              onClick={() => setMenuOpen(false)}
            >
              {link.label}
            </a>
          ))}
          {PAGE_LINKS.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className="block rounded-md px-3 py-2 text-sm font-medium text-foreground hover:bg-accent"
              onClick={() => setMenuOpen(false)}
            >
              {link.label}
            </Link>
          ))}
          <div className="flex gap-3 pt-2">
            <Link to="/login" className="flex-1" onClick={() => setMenuOpen(false)}>
              <Button variant="outline" size="sm" className="w-full">
                Member Login
              </Button>
            </Link>
            <Link to="/demo" className="flex-1" onClick={() => setMenuOpen(false)}>
              <Button size="sm" className="w-full">
                Try the Free Demo
              </Button>
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}

export default MarketingHeader;
