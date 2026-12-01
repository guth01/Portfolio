import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence, useScroll } from "framer-motion";
import { Logo } from "./Logo";
import { useActiveSection } from "@/hooks/useActiveSection";
import { goToSection } from "@/lib/scroll";
import { cn } from "@/lib/utils";
import { Menu, X } from "lucide-react";

const SECTIONS = [
  "home",
  "projects",
  "about-me",
  "experience",
  "achievements",
  "certifications",
  "skills",
  "contacts",
] as const;

const NAV_LINKS: { id: (typeof SECTIONS)[number]; label: string }[] = [
  { id: "home", label: "Home" },
  { id: "projects", label: "Projects" },
  { id: "about-me", label: "About" },
  { id: "experience", label: "Experience" },
  { id: "achievements", label: "Achievements" },
  { id: "certifications", label: "Certifications" },
  { id: "skills", label: "Skills" },
  { id: "contacts", label: "Contact" },
];

const EASE = [0.22, 1, 0.36, 1] as const;

export function Header() {
  const activeId = useActiveSection(SECTIONS);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { scrollYProgress } = useScroll();

  // Lock body scroll when sidebar is open
  useEffect(() => {
    document.body.style.overflow = sidebarOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [sidebarOpen]);

  const handleNavClick = useCallback((id: string) => {
    // Release the scroll lock first, otherwise the page can't scroll to the section
    document.body.style.overflow = "";
    setSidebarOpen(false);
    goToSection(id);
  }, []);

  const renderLinks = (heightClass: string, menu: string) =>
    NAV_LINKS.map(({ id, label }) => (
      <a
        key={id}
        href={`#${id}`}
        aria-current={activeId === id ? "location" : undefined}
        onClick={(e) => {
          e.preventDefault();
          handleNavClick(id);
        }}
        className={cn(
          "relative flex shrink-0 items-center whitespace-nowrap px-3 text-sm transition-colors duration-150",
          heightClass,
          activeId === id
            ? "text-portfolio-white"
            : "text-portfolio-muted hover:text-portfolio-white",
        )}
      >
        {activeId === id && (
          <motion.span
            layoutId={`active-link-${menu}`}
            className="absolute inset-0 border border-portfolio-line bg-portfolio-line"
            transition={{ duration: 0.3, ease: EASE }}
          />
        )}
        <span className="relative">{label}</span>
      </a>
    ));

  return (
    <>
      <motion.header
        layoutRoot
        className="tone-navy fixed inset-x-0 top-0 z-50 border-b border-portfolio-line bg-portfolio-bg"
      >
        <div className="page-container flex h-16 items-center justify-between gap-4">
          <Link
            to="/"
            onClick={(e) => {
              e.preventDefault();
              goToSection("home");
            }}
            className="flex shrink-0 items-center gap-2"
          >
            <Logo size={16} />
            <span className="font-display font-semibold">Gautham</span>
          </Link>

          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="-mr-3 flex h-11 w-11 items-center justify-center text-portfolio-muted transition-colors duration-150 hover:text-portfolio-white lg:hidden"
            aria-label="Open navigation menu"
            aria-expanded={sidebarOpen}
          >
            <Menu size={18} strokeWidth={1.5} />
          </button>

          <nav
            aria-label="Main"
            className="-mr-3 hidden items-center gap-1 lg:flex"
          >
            {renderLinks("h-9", "desktop")}
          </nav>
        </div>
        <motion.div
          aria-hidden
          className="absolute inset-x-0 -bottom-0.5 h-0.5 origin-left bg-portfolio-accent"
          style={{ scaleX: scrollYProgress }}
        />
      </motion.header>

      {/* ── Mobile menu ────────────────────────────────────────── */}
      <AnimatePresence>
        {sidebarOpen && (
          <>
            <motion.div
              key="backdrop"
              className="fixed inset-0 z-[60] bg-black/60 lg:hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2, ease: EASE }}
              onClick={() => setSidebarOpen(false)}
            />

            <motion.aside
              key="menu"
              className="tone-navy fixed left-0 top-0 z-[70] flex h-full w-72 flex-col border-r border-portfolio-line bg-portfolio-bg lg:hidden"
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ duration: 0.3, ease: EASE }}
            >
              <div className="flex h-16 shrink-0 items-center justify-between border-b border-portfolio-line pl-4 pr-1">
                <div className="flex items-center gap-2">
                  <Logo size={16} />
                  <span className="font-display font-semibold">Gautham</span>
                </div>
                <button
                  type="button"
                  onClick={() => setSidebarOpen(false)}
                  className="flex h-11 w-11 items-center justify-center text-portfolio-muted transition-colors duration-150 hover:text-portfolio-white"
                  aria-label="Close navigation menu"
                >
                  <X size={18} strokeWidth={1.5} />
                </button>
              </div>

              <nav
                aria-label="Main"
                className="flex flex-1 flex-col gap-1 overflow-y-auto p-4"
              >
                {renderLinks("h-11", "mobile")}
              </nav>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
