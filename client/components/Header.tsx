import { useEffect, useRef, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Logo } from "./Logo";
import { useActiveSection } from "@/hooks/useActiveSection";
import { cn } from "@/lib/utils";
import { Menu, X } from "lucide-react";

const SECTIONS = [
  "home",
  "projects",
  "about-me",
  "experience",
  "extracurriculars",
  "certifications",
  "skills",
  "contacts",
] as const;

const NAV_LINKS: { id: (typeof SECTIONS)[number]; label: string }[] = [
  { id: "home", label: "home" },
  { id: "projects", label: "works" },
  { id: "about-me", label: "about-me" },
  { id: "experience", label: "experience" },
  { id: "extracurriculars", label: "extracurriculars" },
  { id: "certifications", label: "certifications" },
  { id: "skills", label: "skills" },
  { id: "contacts", label: "contacts" },
];

type HeaderProps = {
  introComplete?: boolean;
};

function scrollToSection(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
}

// Sidebar slide-in variants
const sidebarVariants = {
  closed: { x: "-100%" },
  open: { x: 0, transition: { type: "spring", stiffness: 300, damping: 30 } },
  exit: { x: "-100%", transition: { duration: 0.25, ease: [0.22, 1, 0.36, 1] } },
};

const backdropVariants = {
  closed: { opacity: 0 },
  open: { opacity: 1 },
  exit: { opacity: 0, transition: { duration: 0.2 } },
};

export function Header({ introComplete = true }: HeaderProps) {
  const activeId = useActiveSection(SECTIONS, { enabled: introComplete });
  const [scrolled, setScrolled] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const navRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<Record<string, HTMLAnchorElement | null>>({});
  const [pillStyle, setPillStyle] = useState<{ left: number; width: number } | null>(null);

  // Detect scroll position for header shrink
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 50);
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Calculate pill position relative to nav container (desktop only)
  useEffect(() => {
    const activeEl = itemRefs.current[activeId];
    const nav = navRef.current;
    if (!activeEl || !nav) return;

    const navRect = nav.getBoundingClientRect();
    const elRect = activeEl.getBoundingClientRect();

    setPillStyle({
      left: elRect.left - navRect.left + nav.scrollLeft,
      width: elRect.width,
    });
  }, [activeId]);

  // Lock body scroll when sidebar is open
  useEffect(() => {
    if (sidebarOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [sidebarOpen]);

  const handleNavClick = useCallback(
    (id: string) => {
      scrollToSection(id);
      window.history.replaceState(null, "", `#${id}`);
      setSidebarOpen(false);
    },
    []
  );

  return (
    <>
      <motion.header
        className={cn(
          "fixed top-0 left-0 right-0 z-50 border-b transition-all duration-300",
          scrolled
            ? "border-portfolio-gray/30 bg-portfolio-bg/90 backdrop-blur-md shadow-[0_4px_32px_rgba(0,0,0,0.35)]"
            : "border-portfolio-gray/20 bg-portfolio-bg/80 backdrop-blur-md"
        )}
        animate={scrolled ? { paddingTop: 0, paddingBottom: 0 } : {}}
      >
        <nav
          className={cn(
            "mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 transition-all duration-300",
            scrolled ? "py-3 sm:py-4" : "py-4 sm:py-8"
          )}
        >
          {/* Logo */}
          <Link
            to="/"
            onClick={(e) => {
              e.preventDefault();
              scrollToSection("home");
              window.history.replaceState(null, "", "#home");
            }}
            className="flex shrink-0 items-center gap-2 transition hover:opacity-90"
          >
            <Logo size={16} className="text-portfolio-primary" />
            <span className="text-sm font-bold text-white">Gautham</span>
          </Link>

          {/* Hamburger button — mobile only */}
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="flex h-10 w-10 items-center justify-center text-portfolio-gray transition hover:text-portfolio-primary md:hidden"
            aria-label="Open navigation menu"
          >
            <Menu className="h-6 w-6" />
          </button>

          {/* Desktop nav links with sliding pill */}
          <div
            ref={navRef}
            className="hide-scrollbar relative hidden min-w-0 items-center gap-x-1 overflow-x-auto sm:gap-x-2 md:flex"
          >
            {/* Sliding pill */}
            <AnimatePresence>
              {pillStyle && (
                <motion.span
                  layoutId="nav-pill"
                  className="pointer-events-none absolute top-1/2 -translate-y-1/2 rounded-sm bg-portfolio-primary/12 border border-portfolio-primary/25"
                  style={{
                    left: pillStyle.left,
                    width: pillStyle.width,
                    height: "calc(100% - 4px)",
                  }}
                  transition={{ type: "spring", stiffness: 380, damping: 32, mass: 0.8 }}
                />
              )}
            </AnimatePresence>

            {NAV_LINKS.map(({ id, label }) => (
              <a
                key={id}
                ref={(el) => { itemRefs.current[id] = el; }}
                href={`#${id}`}
                onClick={(e) => {
                  e.preventDefault();
                  handleNavClick(id);
                }}
                className={cn(
                  "relative z-10 whitespace-nowrap px-3 py-1.5 text-sm font-medium transition-colors duration-200",
                  activeId === id ? "text-portfolio-primary" : "text-portfolio-gray hover:text-white"
                )}
              >
                <span className="text-portfolio-primary">#</span>
                <span>{label}</span>
              </a>
            ))}
          </div>
        </nav>
      </motion.header>

      {/* ── Mobile Sidebar Drawer ──────────────────────────────── */}
      <AnimatePresence>
        {sidebarOpen && (
          <>
            {/* Backdrop */}
            <motion.div
              className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-sm md:hidden"
              variants={backdropVariants}
              initial="closed"
              animate="open"
              exit="exit"
              onClick={() => setSidebarOpen(false)}
            />

            {/* Sidebar panel */}
            <motion.aside
              className="fixed left-0 top-0 z-[70] flex h-full w-72 flex-col border-r border-portfolio-gray/20 bg-portfolio-bg/95 backdrop-blur-xl md:hidden"
              variants={sidebarVariants}
              initial="closed"
              animate="open"
              exit="exit"
            >
              {/* Sidebar header */}
              <div className="flex items-center justify-between border-b border-portfolio-gray/20 px-5 py-5">
                <div className="flex items-center gap-2">
                  <Logo size={16} className="text-portfolio-primary" />
                  <span className="text-sm font-bold text-white">Gautham</span>
                </div>
                <button
                  type="button"
                  onClick={() => setSidebarOpen(false)}
                  className="flex h-9 w-9 items-center justify-center text-portfolio-gray transition hover:text-portfolio-primary"
                  aria-label="Close navigation menu"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Nav links */}
              <nav className="flex flex-1 flex-col gap-1 overflow-y-auto px-4 py-6">
                {NAV_LINKS.map(({ id, label }, idx) => (
                  <motion.a
                    key={id}
                    href={`#${id}`}
                    onClick={(e) => {
                      e.preventDefault();
                      handleNavClick(id);
                    }}
                    className={cn(
                      "flex items-center gap-3 rounded-sm px-4 py-3 font-mono text-sm font-medium transition-colors duration-200",
                      activeId === id
                        ? "bg-portfolio-primary/15 text-portfolio-primary border border-portfolio-primary/25"
                        : "text-portfolio-gray hover:bg-portfolio-primary/5 hover:text-white border border-transparent"
                    )}
                    initial={{ opacity: 0, x: -12 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.05 + idx * 0.03 }}
                  >
                    <span className="text-portfolio-primary">#</span>
                    <span>{label}</span>
                  </motion.a>
                ))}
              </nav>

              {/* Decorative bottom gradient */}
              <div className="px-5 pb-6">
                <div className="h-px w-full bg-gradient-to-r from-portfolio-primary/40 via-portfolio-primary/20 to-transparent" />
                <p className="mt-4 font-mono text-[10px] uppercase tracking-widest text-portfolio-gray/60">
                  Crafted with curiosity
                </p>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
