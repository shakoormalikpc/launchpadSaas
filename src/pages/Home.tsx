import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import {
  Rocket,
  GraduationCap,
  Users,
  Building2,
  LineChart,
  MessageCircle,
  ClipboardCheck,
  Award,
  BookOpen,
  Wallet,
  ShieldCheck,
  ArrowRight,
  CheckCircle2,
  Play,
  Menu,
  X,
  Phone,
  Mail,
  MapPin,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Seo } from "@/components/seo/Seo";
import { SITE_URL, DEFAULT_OG_IMAGE, getCurrentYear } from "@/lib/seo";
import { LESSON_OPTIONS } from "@/utils/lessonNames";
import launchpadLogo from "@/assets/launchpad-logo.png";

/** Company (marketing) website — separate WordPress site at the apex domain. */
const COMPANY_SITE_URL = "https://launchpadfinancialliteracy.com";

/** Official contact details (National Headquarters: Detroit, Michigan). */
const CONTACT_PHONE_DISPLAY = "(833) 427-2739";
const CONTACT_PHONE_TEL = "+18334272739";
const CONTACT_EMAIL = "clientcare@launchpadfinancialliteracy.com";

/** LaunchPad intro video (Vimeo) embed URL. */
const INTRO_VIDEO_EMBED =
  "https://player.vimeo.com/video/1213147615?title=0&byline=0&portrait=0&badge=0&autopause=0&player_id=0&app_id=58479";

/** Primary navigation targets (on-page anchors + real app destinations). */
const NAV_LINKS = [
  { label: "Platform", href: "#platform" },
  { label: "Watch", href: "#video" },
  { label: "Topics", href: "#topics" },
  { label: "How it works", href: "#how-it-works" },
  { label: "FAQ", href: "#faq" },
  { label: "Contact", href: "#contact" },
];

/** Real, in-product platform capabilities (verified against the codebase). */
const FEATURES = [
  {
    icon: BookOpen,
    title: "14 structured lessons",
    description:
      "A full financial literacy course — each lesson moves from an intro, to a pre-test, guided topics, and a post-test.",
  },
  {
    icon: ClipboardCheck,
    title: "Real-world scenarios & quizzes",
    description:
      "Every topic ends with self-graded quizzes. Learners need 80% on the post-test to complete a lesson.",
  },
  {
    icon: MessageCircle,
    title: "AI-guided mentor help",
    description:
      "Students can ask questions as they learn and get instant, lesson-aware explanations from the built-in mentor.",
  },
  {
    icon: LineChart,
    title: "Progress tracking",
    description:
      "Scores and completion are saved automatically, so learners can resume anytime and teachers can monitor progress.",
  },
  {
    icon: Award,
    title: "Completion certificates",
    description:
      "Learners earn a downloadable PDF certificate when they finish, recognising the work they put in.",
  },
  {
    icon: Building2,
    title: "Teacher & organization tools",
    description:
      "Admin and teacher dashboards to invite students, manage seats, and review class-wide reporting and analytics.",
  },
];

/** Who the platform serves. */
const AUDIENCES = [
  {
    icon: Users,
    title: "Teachers & educators",
    description:
      "Guide a class through a ready-made financial literacy curriculum and track each student's progress from one dashboard.",
  },
  {
    icon: Building2,
    title: "Schools & organizations",
    description:
      "Roll out the program across groups with seat management, teacher accounts, and class-wide reporting.",
  },
  {
    icon: GraduationCap,
    title: "Students",
    description:
      "Learn practical money skills at your own pace with interactive lessons, real-world scenarios, and quizzes.",
  },
];

/** How the learning experience works, end to end. */
const STEPS = [
  {
    title: "Start a lesson",
    description:
      "Pick a topic and begin with a short intro and a pre-test that gauges what you already know.",
  },
  {
    title: "Work through the topics",
    description:
      "Move through guided, real-world topics with the AI mentor available whenever you have a question.",
  },
  {
    title: "Pass the post-test",
    description:
      "Finish with a self-graded post-test. Reach 80% to complete the lesson — retake it anytime.",
  },
  {
    title: "Track progress & earn a certificate",
    description:
      "Your scores are saved as you go, and a completion certificate is ready when you finish.",
  },
];

/** Benefits for students (educational — no financial outcome guarantees). */
const STUDENT_BENEFITS = [
  "Build a practical understanding of budgeting, saving, and investing.",
  "Learn how to make informed financial decisions in real-world situations.",
  "Develop a strong foundation for responsible money management.",
  "Apply what you learn through scenarios and end-of-topic quizzes.",
];

/** Benefits for schools & educators (based on actual product capabilities). */
const SCHOOL_BENEFITS = [
  "Deliver a structured, standards-aligned financial literacy curriculum with minimal prep.",
  "Meet state personal finance requirements with a complete 14-lesson course.",
  "Monitor student progress and quiz results from a single dashboard.",
  "Manage seats, groups, and teacher accounts for your organization.",
  "Equip students with practical life skills that complement core academics.",
];

/** Genuine FAQs, each answerable from the actual product. */
const FAQS = [
  {
    q: "What is LaunchPad Money Mentor?",
    a: "LaunchPad Money Mentor is an interactive financial literacy learning platform. Students work through 14 structured lessons covering everyday money topics, with real-world scenarios, quizzes, and progress tracking.",
  },
  {
    q: "Who is the platform for?",
    a: "It's built for students learning personal finance, and for the teachers, schools, and organizations that support them with dedicated teacher and admin dashboards.",
  },
  {
    q: "What grade levels is the curriculum for?",
    a: "LaunchPad is a K-12 financial literacy curriculum, most commonly used in middle school and high school. The self-paced lessons and AI mentor let each student work at a level that fits them, so the same course works across a range of grades.",
  },
  {
    q: "Is the curriculum aligned to state standards?",
    a: "Yes. The course is built around personal finance standards and maps to the topics states require for financial literacy — earning, budgeting, saving and investing, banking, credit, insurance, and taxes — so it can support a standalone graduation requirement or a unit inside another course.",
  },
  {
    q: "What financial topics does it cover?",
    a: "The course covers earning money, budgeting, saving and investing, banking, credit, insurance, taxes and take-home pay, the cost of college, consumer privacy, and making personal financial decisions.",
  },
  {
    q: "How do the lessons work?",
    a: "Each lesson follows the same flow: an intro, a pre-test, guided topics with quizzes, and a post-test. Learners need to score 80% on the post-test to complete a lesson, and can retake it anytime.",
  },
  {
    q: "Can teachers track student progress?",
    a: "Yes. Teachers and organization admins have dashboards to invite and manage students, review class-wide reporting and analytics, and monitor completion and quiz scores.",
  },
  {
    q: "Do students earn a certificate?",
    a: "Yes. When a learner completes a lesson, they can download a PDF completion certificate.",
  },
  {
    q: "Can I try it before signing in?",
    a: "Yes. The demo lets you experience interactive lessons firsthand before creating a full account.",
  },
];

/**
 * Public, indexable product homepage for the LaunchPad learning platform
 * (app.launchpadfinancialliteracy.com). Distinct in purpose from the company
 * marketing site — this page describes the actual product and learning
 * experience. Rendered to logged-out visitors (and crawlers) at `/`.
 *
 * @returns The rendered homepage.
 */
export default function Home() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [videoPlaying, setVideoPlaying] = useState(false);
  const [contactForm, setContactForm] = useState({ name: "", email: "", message: "" });
  const year = getCurrentYear();

  /**
   * Handles the contact form submission by composing a pre-filled email to
   * client care and opening the visitor's default mail client. This keeps the
   * form fully functional without any server-side/email infrastructure.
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

  // Organization, WebSite, WebApplication, and Course entities live statically
  // in index.html (present pre-JS for crawlers). Here we add the FAQPage (whose
  // Q&As are rendered as real, visible text in the DOM below) plus a VideoObject
  // describing the intro video embedded on this page.
  // NOTE: `uploadDate` below is an estimate — update it to the video's real
  // publish date if known.
  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      "@id": `${SITE_URL}/#faq`,
      mainEntity: FAQS.map((f) => ({
        "@type": "Question",
        name: f.q,
        acceptedAnswer: { "@type": "Answer", text: f.a },
      })),
    },
    {
      "@context": "https://schema.org",
      "@type": "VideoObject",
      "@id": `${SITE_URL}/#intro-video`,
      name: "LaunchPad Money Mentor — Introduction",
      description:
        "A short introduction to LaunchPad Money Mentor, the K-12 financial literacy curriculum, and how its interactive lessons help students build real-world money skills.",
      thumbnailUrl: DEFAULT_OG_IMAGE,
      uploadDate: "2026-07-27",
      embedUrl: "https://player.vimeo.com/video/1213147615",
      contentUrl: "https://vimeo.com/1213147615",
    },
  ];

  return (
    <div className="min-h-screen bg-background font-sans">
      <Seo
        title="K-12 Financial Literacy Curriculum for Schools | LaunchPad"
        titleFull
        description="A K-12 financial literacy curriculum for schools: 14 interactive, standards-aligned personal finance lessons with quizzes and teacher dashboards."
        path="/"
        jsonLd={jsonLd}
      />

      {/* Header */}
      <header className="border-b border-border bg-background/95 backdrop-blur sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between">
          <a href="#top" className="flex items-center gap-2" aria-label="LaunchPad Money Mentor home">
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

      <main id="top">
        {/* Hero */}
        <section className="max-w-5xl mx-auto px-4 sm:px-6 pt-16 pb-14 text-center">
          <Badge className="mb-4 bg-primary/10 text-primary border-primary/20 hover:bg-primary/20">
            K-12 Financial Literacy Curriculum
          </Badge>
          <h1 className="text-4xl sm:text-5xl font-bold text-foreground mb-5 font-display leading-tight">
            A K-12 financial literacy curriculum built for schools and teachers
          </h1>
          <p className="text-lg sm:text-xl text-muted-foreground max-w-2xl mx-auto mb-8">
            LaunchPad Money Mentor gives teachers a ready-to-teach, standards-aligned personal
            finance curriculum — 14 interactive financial literacy lessons with real-world scenarios
            and quizzes — while students learn practical money skills and track their progress from
            one platform.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/demo">
              <Button size="lg" className="px-8 font-bold text-base w-full sm:w-auto">
                <Rocket className="w-5 h-5 mr-2" />
                Explore the Program
              </Button>
            </Link>
            <a href="#how-it-works">
              <Button size="lg" variant="outline" className="px-8 text-base w-full sm:w-auto">
                See How It Works
              </Button>
            </a>
          </div>
        </section>

        {/* Intro video */}
        <section id="video" className="max-w-4xl mx-auto px-4 sm:px-6 pb-16">
          <div className="text-center mb-8">
            <h2 className="text-2xl sm:text-3xl font-bold text-foreground mb-3">
              See LaunchPad in action
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Watch a quick introduction to how the platform helps students build real-world
              financial skills.
            </p>
          </div>
          <div className="relative aspect-video w-full overflow-hidden rounded-2xl border border-border bg-black shadow-card">
            {videoPlaying ? (
              <iframe
                src={`${INTRO_VIDEO_EMBED}&autoplay=1`}
                title="LaunchPad Money Mentor intro video"
                className="absolute inset-0 h-full w-full"
                allow="autoplay; fullscreen; picture-in-picture; clipboard-write; encrypted-media; web-share"
                referrerPolicy="strict-origin-when-cross-origin"
                allowFullScreen
              />
            ) : (
              <button
                type="button"
                onClick={() => setVideoPlaying(true)}
                className="group absolute inset-0 flex flex-col items-center justify-center bg-[linear-gradient(135deg,hsl(160_84%_39%),hsl(180_70%_45%))]"
                aria-label="Play LaunchPad Money Mentor intro video"
              >
                <img
                  src={launchpadLogo}
                  alt=""
                  aria-hidden="true"
                  width={1920}
                  height={658}
                  className="absolute left-6 top-6 h-8 w-auto opacity-90"
                />
                <span className="absolute inset-0 bg-black/10 transition-colors group-hover:bg-black/20" />
                <span className="relative flex h-16 w-16 items-center justify-center rounded-full bg-white text-primary shadow-lg transition-transform group-hover:scale-105">
                  <Play className="h-7 w-7 translate-x-0.5" fill="currentColor" />
                </span>
                <span className="relative mt-4 text-sm font-medium text-white/90">
                  Watch the intro
                </span>
              </button>
            )}
          </div>
        </section>

        {/* What the platform is */}
        <section id="platform" className="bg-muted/30 border-y border-border py-14">
          <div className="max-w-5xl mx-auto px-4 sm:px-6">
            <div className="text-center mb-10">
              <h2 className="text-2xl sm:text-3xl font-bold text-foreground mb-3">
                Everything your financial literacy program needs
              </h2>
              <p className="text-muted-foreground max-w-2xl mx-auto">
                Everything students need to learn money management in one place — and everything
                teachers and schools need to run the program.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {FEATURES.map((feature) => {
                const Icon = feature.icon;
                return (
                  <div
                    key={feature.title}
                    className="rounded-xl border border-border bg-card p-6 shadow-soft"
                  >
                    <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center mb-4">
                      <Icon className="w-5 h-5 text-primary" />
                    </div>
                    <h3 className="font-semibold text-foreground mb-2">{feature.title}</h3>
                    <p className="text-sm text-muted-foreground">{feature.description}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Who it's for */}
        <section className="max-w-5xl mx-auto px-4 sm:px-6 py-14">
          <div className="text-center mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold text-foreground mb-3">Who it's for</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              One platform that supports learners and the educators guiding them.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {AUDIENCES.map((aud) => {
              const Icon = aud.icon;
              return (
                <div
                  key={aud.title}
                  className="rounded-xl border-2 border-primary/20 bg-primary/5 p-6 text-center"
                >
                  <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center mb-4 mx-auto">
                    <Icon className="w-6 h-6 text-primary" />
                  </div>
                  <h3 className="font-semibold text-foreground mb-2">{aud.title}</h3>
                  <p className="text-sm text-muted-foreground">{aud.description}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Topics */}
        <section id="topics" className="bg-muted/30 border-y border-border py-14">
          <div className="max-w-5xl mx-auto px-4 sm:px-6">
            <div className="text-center mb-10">
              <Badge className="mb-3 bg-secondary/10 text-secondary border-secondary/20">
                14 Lessons
              </Badge>
              <h2 className="text-2xl sm:text-3xl font-bold text-foreground mb-3">
                Financial literacy topics you'll master
              </h2>
              <p className="text-muted-foreground max-w-2xl mx-auto">
                The full course spans the money skills that matter in everyday life.
              </p>
            </div>
            <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {LESSON_OPTIONS.map((lesson, i) => (
                <li
                  key={lesson.id}
                  className="flex items-center gap-3 rounded-lg border border-border bg-card px-4 py-3"
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                    {i + 1}
                  </span>
                  <span className="text-sm font-medium text-foreground">{lesson.name}</span>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* How it works */}
        <section id="how-it-works" className="max-w-5xl mx-auto px-4 sm:px-6 py-14">
          <div className="text-center mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold text-foreground mb-3">How it works</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Every lesson follows the same clear, self-paced path.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {STEPS.map((step, i) => (
              <div key={step.title} className="rounded-xl border border-border bg-card p-6">
                <div className="mb-4 flex h-9 w-9 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
                  {i + 1}
                </div>
                <h3 className="font-semibold text-foreground mb-2">{step.title}</h3>
                <p className="text-sm text-muted-foreground">{step.description}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Benefits */}
        <section className="bg-muted/30 border-y border-border py-14">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 grid grid-cols-1 md:grid-cols-2 gap-10">
            <div>
              <div className="mb-5 flex items-center gap-3">
                <Wallet className="h-6 w-6 text-primary" />
                <h2 className="text-xl sm:text-2xl font-bold text-foreground">Benefits for students</h2>
              </div>
              <ul className="space-y-3">
                {STUDENT_BENEFITS.map((b) => (
                  <li key={b} className="flex items-start gap-3">
                    <CheckCircle2 className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                    <span className="text-sm text-foreground">{b}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <div className="mb-5 flex items-center gap-3">
                <ShieldCheck className="h-6 w-6 text-primary" />
                <h2 className="text-xl sm:text-2xl font-bold text-foreground">Benefits for schools</h2>
              </div>
              <ul className="space-y-3">
                {SCHOOL_BENEFITS.map((b) => (
                  <li key={b} className="flex items-start gap-3">
                    <CheckCircle2 className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                    <span className="text-sm text-foreground">{b}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* Demo CTA */}
        <section className="max-w-4xl mx-auto px-4 sm:px-6 py-16 text-center">
          <h2 className="text-2xl sm:text-3xl font-bold text-foreground mb-3">
            See the platform in action
          </h2>
          <p className="text-muted-foreground mb-8 max-w-xl mx-auto">
            New here? Try interactive lessons firsthand with the free demo. Already have an account
            from your school? Log in to continue learning.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/demo">
              <Button size="lg" className="px-8 font-bold text-base w-full sm:w-auto">
                <Rocket className="w-5 h-5 mr-2" />
                Try the Free Demo
              </Button>
            </Link>
            <Link to="/login">
              <Button size="lg" variant="outline" className="px-8 text-base w-full sm:w-auto">
                Member Login
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </Link>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="bg-muted/30 border-y border-border py-14">
          <div className="max-w-3xl mx-auto px-4 sm:px-6">
            <div className="text-center mb-10">
              <h2 className="text-2xl sm:text-3xl font-bold text-foreground mb-3">
                Frequently asked questions
              </h2>
            </div>
            <div className="space-y-3">
              {FAQS.map((faq) => (
                <details
                  key={faq.q}
                  className="group rounded-xl border border-border bg-card px-5 py-4"
                >
                  <summary className="flex cursor-pointer items-center justify-between gap-4 font-medium text-foreground list-none">
                    {faq.q}
                    <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-90" />
                  </summary>
                  <p className="mt-3 text-sm text-muted-foreground">{faq.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* Contact */}
        <section id="contact" className="max-w-5xl mx-auto px-4 sm:px-6 py-16">
          <div className="text-center mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold text-foreground mb-3">Contact us</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Our National Headquarters is located in Detroit, Michigan. The fastest way to reach us
              is by telephone or email — see our contact information below.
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
      </main>

      {/* Footer */}
      <footer className="border-t border-border bg-background">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10">
          <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-8">
            <div className="max-w-xs">
              <img
                src={launchpadLogo}
                alt="LaunchPad Money Mentor"
                width={1920}
                height={658}
                className="h-9 w-auto mb-3"
              />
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
                    <a href="#platform" className="text-muted-foreground hover:text-foreground">
                      Features
                    </a>
                  </li>
                  <li>
                    <a href="#topics" className="text-muted-foreground hover:text-foreground">
                      Topics
                    </a>
                  </li>
                  <li>
                    <a href="#faq" className="text-muted-foreground hover:text-foreground">
                      FAQ
                    </a>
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
                  <li className="text-muted-foreground">Detroit, Michigan</li>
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
                    <a href="#contact" className="text-muted-foreground hover:text-foreground">
                      Contact form
                    </a>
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
    </div>
  );
}
