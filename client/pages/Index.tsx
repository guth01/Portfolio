import { Fragment, useEffect, useRef, useState } from "react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { ContactForm } from "@/components/ContactForm";
import { NeighborField } from "@/components/NeighborField";
import { ParticlePortrait } from "@/components/ParticlePortrait";
import { PortraitDetector } from "@/components/PortraitDetector";
import { ProjectScene } from "@/components/ProjectScene";
import { RetrievalPath } from "@/components/RetrievalPath";
import { ScrollReveal, ScrollRevealItem } from "@/components/ScrollReveal";
import { SkillGraph } from "@/components/SkillGraph";
import { SocialLinks } from "@/components/SocialLinks";
import { ExternalLink, Github, Pause, Play } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { goToSection } from "@/lib/scroll";

type Project = {
  id: string;
  title: string;
  kind: string;
  period: string;
  summary: string;
  tags: string[];
  highlights: string[];
  repo: string;
  live?: string;
};

// The first project is the full-width lead, shown with the RetrievalPath diagram.
const projects: Project[] = [
  {
    id: "cortex-ai",
    title: "Cortex AI",
    kind: "AI agent study platform",
    period: "Jun 2026",
    summary:
      "A study assistant that uses agentic RAG to process documents, generate study materials and automate schedule management",
    tags: [
      "React",
      "FastAPI",
      "LangGraph",
      "Gemini",
      "Groq",
      "ChromaDB",
      "Cloudinary",
    ],
    highlights: [
      "Architected an agentic RAG pipeline combining ephemeral ChromaDB stores, query translation and Cohere vector reranking, backed by a semantic Sufficiency Judge that triggers Tavily search fallbacks",
      "Built a stateful LangGraph backend to process Cloudinary-hosted PDFs, generating persistent interactive flashcards and automated PDF revision sheets grounded in the user's uploaded context",
      "Implemented a multi-key LLM routing system (dual Gemini keys, Groq) to bypass rate limits during intensive reasoning, and added human-in-the-loop interrupts to securely insert study schedules via Google Calendar API",
    ],
    repo: "https://github.com/guth01/cortex-ai",
    live: "https://study-partner-agent.vercel.app/login",
  },
  {
    id: "taskforge",
    title: "TaskForge",
    kind: "Gamified task management",
    period: "May 2026",
    summary:
      "A collaborative Kanban productivity app with game mechanics, group tasks and AI-generated progress reports",
    tags: [
      "React",
      "Node.js",
      "Express.js",
      "Supabase",
      "Redis",
      "Docker",
      "Render",
    ],
    highlights: [
      "Delivered a real-time gamification engine with live XP and leaderboard updates, timezone-aware streak tracking and a rule-driven badge system, powered by a Node.js/Express and PostgreSQL backend",
      "Enabled collaborative task management through a drag-and-drop Kanban board, Socket.io-powered group tasks, an integrated Pomodoro timer and secure Google OAuth 2.0 login, built in React/TypeScript",
      "Automated weekly AI progress reporting via Google Gemini with graceful fallback handling, plus a hybrid Redis/PostgreSQL leaderboard delivering O(log N) real-time rankings",
    ],
    repo: "https://github.com/guth01/TaskForge",
    live: "https://collabdocs-zqn1.onrender.com/login",
  },
  {
    id: "eventsorg-mcp",
    title: "EventsOrg MCP",
    kind: "AI event management system",
    period: "Mar 2026",
    summary:
      "An open-source toolkit that lets large language models manage and coordinate live events",
    tags: ["TypeScript", "Node.js", "SQLite", "MCP SDK", "Twilio"],
    highlights: [
      "Created and published an open-source Node.js MCP server to NPM and the official MCP Registry, giving LLMs operational control over live events via 20+ custom tools",
      "Configured dual transport modes (stdio and HTTP/SSE), enabling zero-config local integration with any standard MCP client (e.g., Claude Desktop, Cursor) as well as remote cloud deployment",
      "Connected real-time external data sources including Google Sheets, Google Maps and OpenWeather APIs, among other tools, to drive autonomous AI decision-making",
    ],
    repo: "https://github.com/guth01/EventsOrg-MCP",
  },
  {
    id: "deskguardian",
    title: "DeskGuardian",
    kind: "Desktop wellness monitor",
    period: "Jan 2026",
    summary:
      "A PyQt5 desktop app that watches posture through a webcam, estimates burnout risk with ML, and nudges you with live alerts and trend charts",
    tags: [
      "Python",
      "PyQt5",
      "OpenCV",
      "MediaPipe",
      "scikit-learn",
      "SQLite",
      "Matplotlib",
      "PyInstaller",
    ],
    highlights: [
      "Classifies sitting posture in real time using ISO 11226 angle thresholds from webcam pose landmarks",
      "Logistic regression model scores burnout likelihood from screen time, posture habits and break frequency",
      "PBKDF2-secured multi-user auth, six-table SQLite schema, five-tab analytics dashboard and a bundled Windows .exe",
    ],
    repo: "https://github.com/guth01/DeskGuardian",
  },
  {
    id: "basketball-cv",
    title: "Basketball Analytics",
    kind: "Computer vision",
    period: "Dec 2025",
    summary:
      "A video analytics stack that tracks players, classifies teams by jersey and scores shots automatically",
    tags: ["YOLOv5", "ByteTrack", "FashionCLIP", "RF-DETR"],
    highlights: [
      "YOLOv5 plus ByteTrack for detection and tracking; FashionCLIP separates teams; RF-DETR flags makes and misses",
      "Derives possession, pass counts, steals, jersey numbers and speed overlays burned into output footage",
    ],
    repo: "https://github.com/guth01/Basketball-Analysis-CV/tree/test-branch",
  },
];

const [leadProject, ...otherProjects] = projects;

const experience = [
  {
    company: "Retailcloud",
    role: "Software Engineering Intern",
    period: "May 2026 – Jul 2026",
    highlights: [
      "Designed and built a full-stack Restaurant POS prototype using Angular and Spring Boot microservices under engineering mentorship, modeled after the company's production POS system",
      "Architected a 7-service backend with a database-per-service pattern, JWT authentication and role-based access control, and OpenFeign for inter-service communication behind an API Gateway",
      "Implemented real-time order and kitchen-status updates over WebSockets, asynchronous event-driven notifications through RabbitMQ and secure Razorpay payment integration, then containerized the full stack with Docker",
    ],
  },
];

const certifications: {
  title: string;
  issuer: string;
  date: string;
  url?: string;
}[] = [
  {
    title: "AWS Certified Cloud Practitioner",
    issuer: "Amazon Web Services",
    date: "Sep 2026",
    url: "https://www.credly.com/badges/f7759afc-bfe7-4913-9ee2-c4684671e40d",
  },
  {
    title: "McKinsey Forward Learner's Program",
    issuer: "McKinsey & Company",
    date: "Jun 2026",
    url: "https://www.credly.com/badges/b29f114e-34de-44df-9c56-3761531a8a0c/public_url",
  },
  {
    title: "GEN AI Using IBM WatsonX",
    issuer: "IBM",
    date: "Jun 2025",
    url: "https://courses.vit.skillsnetwork.site/certificates/93a8e757f0e44b0a840db7777350a668",
  },
  {
    title: "Fundamentals of Deep Learning",
    issuer: "NVIDIA",
    date: "Sep 2024",
    url: "https://learn.nvidia.com/certificates?id=aQ6dtfbySq2g3BSbsANDbg",
  },
  {
    title: "Machine Learning Specialization",
    issuer: "DeepLearning.AI · Stanford University",
    date: "Jul 2024",
    url: "https://www.coursera.org/account/accomplishments/specialization/QPUPWCKHTAHJ",
  },
];

const achievements: {
  title: string;
  detail: string;
  link?: { label: string; url: string };
}[] = [
  {
    title: "500+ problems on LeetCode",
    detail:
      "Regular competitive programming practice with patterns, data structures and timed problem-solving",
    link: { label: "gauth_am", url: "https://leetcode.com/gauth_am" },
  },
  {
    title: "Senior Core, CodeChef VIT Student Chapter",
    detail:
      "Developed responsive frontend interfaces and a custom Chrome extension that added utilities for the university ecosystem. Built Arduino hardware prototypes and co-organized Clueminati’24, a flagship Gravitas event (Mar 2024 – Feb 2026).",
  },
  {
    title: "1st place, ACM Code2Create Hackathon 2025",
    detail:
      "Won with Awaaz, a VR rehearsal coach where AI NPCs critique your presentation in real time. Stack: React, Node, Unity OpenXR, Supabase, OpenAI and ElevenLabs.",
  },
  {
    title: "Merit rank holder, CSE (VIT Vellore)",
    detail:
      "Named on the merit list for academic performance in the B.Tech Computer Science programme",
  },
  {
    title: "Volunteer, Gravitas'24",
    detail:
      "Handled registration desks and guest reception at VIT's annual technology festival",
  },
  {
    title: "RoboFest 2018, Bottle Sumo (Michigan, USA)",
    detail:
      "Took part in the Bottle Sumo robotics challenge at Lawrence Tech University",
  },
];

const skillBlocks = [
  {
    title: "Languages",
    items: ["Python", "C", "C++", "Java", "SQL", "HTML", "CSS", "JavaScript"],
  },
  {
    title: "AI / ML",
    items: [
      "EDA",
      "Scikit-Learn",
      "Transformers",
      "Fine-tuning LLMs",
      "LangChain",
      "RAG",
      "LangGraph",
      "MCPs",
    ],
  },
  {
    title: "Web",
    items: [
      "React",
      "Node.js",
      "FastAPI",
      "Express.js",
      "Streamlit",
      "Angular",
      "Spring Boot",
    ],
  },
  {
    title: "Tools",
    items: ["Git", "GitHub", "Jupyter Notebook", "Conda", "Postman", "Docker"],
  },
];

// Where each skill was used. Matching project tags are linked automatically;
// add a skill here when its name differs from the tag, or it was used at work.
const otherSkillUses: Record<string, string[]> = {
  Python: ["Cortex AI"],
  SQL: ["TaskForge", "EventsOrg MCP", "DeskGuardian"],
  React: ["Awaaz"],
  "Node.js": ["Awaaz"],
  RAG: ["Cortex AI"],
  MCPs: ["EventsOrg MCP"],
  Angular: ["Retailcloud"],
  "Spring Boot": ["Retailcloud"],
  Docker: ["Retailcloud"],
};

// How the tools relate in general, not where they were used. List each pair once.
const relatedSkills: [string, string[]][] = [
  [
    "Python",
    [
      "FastAPI",
      "Streamlit",
      "Scikit-Learn",
      "Transformers",
      "EDA",
      "Jupyter Notebook",
      "Conda",
    ],
  ],
  ["JavaScript", ["React", "Node.js", "Angular", "HTML", "CSS"]],
  ["Java", ["Spring Boot"]],
  ["Node.js", ["Express.js"]],
  ["LangChain", ["LangGraph", "RAG"]],
  ["Transformers", ["Fine-tuning LLMs"]],
  ["EDA", ["Jupyter Notebook"]],
  ["Git", ["GitHub"]],
];

const skillUses: Record<string, string[]> = Object.fromEntries(
  skillBlocks
    .flatMap((block) => block.items)
    .map((skill) => [
      skill,
      [
        ...projects
          .filter((project) =>
            project.tags.some(
              (tag) => tag.toLowerCase() === skill.toLowerCase(),
            ),
          )
          .map((project) => project.title),
        ...(otherSkillUses[skill] ?? []),
      ],
    ]),
);

const contactLinks = [
  {
    label: "gauthampraveen76@gmail.com",
    href: "mailto:gauthampraveen76@gmail.com",
  },
  { label: "+91 9400722621", href: "tel:+919400722621" },
  {
    label: "github.com/guth01",
    href: "https://github.com/guth01",
    external: true,
  },
  {
    label: "LinkedIn profile",
    href: "https://www.linkedin.com/in/gautham-praveen-63109328b/",
    external: true,
  },
];

// `bandEnd` is for a section that continues the colour of the one above it
const band = "band band-divided scroll-mt-4 py-20 sm:py-28";
const bandEnd = "band scroll-mt-24 pb-20 sm:pb-28";

const EASE = [0.22, 1, 0.36, 1] as const;

// Each entry rises into place as one unit, so "full-stack apps" never splits across lines
const HEADLINE = [
  "I",
  "build",
  "AI",
  "agents,",
  "computer",
  "vision",
  "tools",
  "and",
  "full-stack apps",
];

const lockOn = {
  hidden: { opacity: 0, scale: 1.2 },
  visible: {
    opacity: [0, 1, 1, 0],
    scale: [1.2, 1, 1, 1],
    transition: { duration: 1.8, times: [0, 0.25, 0.75, 1], ease: EASE },
  },
};

function SectionHeading({
  title,
  children,
}: {
  title: string;
  children?: string;
}) {
  return (
    <ScrollRevealItem className="mb-8 sm:mb-10">
      <h2 className="relative w-fit text-3xl font-bold sm:text-5xl sm:tracking-[-0.02em]">
        {title}
        <motion.span
          aria-hidden
          variants={lockOn}
          className="frame-corners pointer-events-none absolute -inset-2"
        />
      </h2>
      {children && <p className="mt-2 text-portfolio-muted">{children}</p>}
    </ScrollRevealItem>
  );
}

function ProjectIntro({ project }: { project: Project }) {
  return (
    <>
      <div className="flex items-baseline justify-between gap-4">
        <h3 className="text-xl font-semibold">{project.title}</h3>
        <p className="shrink-0 tabular-nums text-xs text-portfolio-muted">
          {project.period}
        </p>
      </div>
      <p className="mt-1 text-sm text-portfolio-accent">{project.kind}</p>
      <p className="mt-4 leading-6">{project.summary}</p>
    </>
  );
}

function ProjectTags({ tags }: { tags: string[] }) {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 tabular-nums text-xs leading-5 text-portfolio-muted">
      {tags.map((tag) => (
        <li key={tag}>{tag}</li>
      ))}
    </ul>
  );
}

function ProjectLinks({ project }: { project: Project }) {
  return (
    <div className="flex flex-wrap gap-2">
      {project.live && (
        <a
          href={project.live}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`View ${project.title} live`}
          className="btn btn-secondary btn-sm"
        >
          <ExternalLink size={16} strokeWidth={1.5} aria-hidden />
          View live
        </a>
      )}
      <a
        href={project.repo}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`${project.title} repository`}
        className="btn btn-secondary btn-sm"
      >
        <Github size={16} strokeWidth={1.5} aria-hidden />
        Repository
      </a>
    </div>
  );
}

function Highlights({ lines, accent }: { lines: string[]; accent?: boolean }) {
  return (
    <ul
      className={`detail-list ${accent ? "marker:text-portfolio-accent" : ""}`}
    >
      {lines.map((line) => (
        <li key={line}>{line}</li>
      ))}
    </ul>
  );
}

export default function Index() {
  const heroTextRef = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();
  const [paused, setPaused] = useState(false);

  // Sections don't exist yet when the browser first handles the hash, so scroll once they do
  useEffect(() => {
    const id = window.location.hash.replace(/^#/, "");
    if (!id) return;
    const frame = requestAnimationFrame(() => {
      document.getElementById(id)?.scrollIntoView({ block: "start" });
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <div className="min-h-screen overflow-x-clip">
      <Header />

      <main className="page-container pt-16">
        {/* ── Hero ─────────────────────────────────────────────── */}
        <section
          id="home"
          className="band tone-navy grid scroll-mt-24 items-center gap-12 pb-20 pt-12 lg:min-h-[min(52rem,calc(100svh-4rem))] lg:grid-cols-2 lg:gap-16 lg:py-8"
        >
          <NeighborField
            quietRef={heroTextRef}
            className="pointer-events-none absolute left-1/2 top-0 -z-10 h-full w-screen -translate-x-1/2"
          />
          <p
            aria-hidden
            className="absolute bottom-12 left-0 hidden bg-portfolio-bg pr-2 tabular-nums text-xs text-portfolio-muted motion-safe:lg:block"
          >
            Nearest-neighbor search: your cursor is the query
          </p>

          <div ref={heroTextRef}>
            <p className="script mb-3 text-portfolio-accent">Hi, I'm Gautham</p>
            <h1 className="text-[1.75rem] font-bold min-[400px]:text-4xl leading-[1.08] tracking-[-0.02em] sm:text-5xl xl:text-[3.5rem] xl:leading-[1.05] xl:tracking-[-0.03em]">
              {HEADLINE.map((words, i) => (
                <Fragment key={words}>
                  {i > 0 && " "}
                  {/* The extra padding keeps letters like g from being clipped */}
                  <span className="-mb-[0.2em] inline-block overflow-hidden whitespace-nowrap pb-[0.2em] align-bottom">
                    <motion.span
                      className="inline-block"
                      initial={reduceMotion ? false : { y: "120%" }}
                      animate={{ y: 0 }}
                      transition={{
                        duration: 0.6,
                        delay: 0.1 + i * 0.06,
                        ease: EASE,
                      }}
                    >
                      {words}
                    </motion.span>
                  </span>
                </Fragment>
              ))}
            </h1>
            <p className="mt-6 max-w-[36rem] text-lg leading-7">
              I'm a final-year computer science student at VIT Vellore,
              specializing in AI and machine learning, and I'm open to
              collaborations.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a
                href="#projects"
                onClick={(e) => {
                  e.preventDefault();
                  goToSection("projects");
                }}
                className="btn btn-primary btn-lg"
              >
                View projects
              </a>
              <a
                href="/Resume-Gautham.pdf"
                download="Gautham_Praveen_Resume.pdf"
                className="btn btn-secondary btn-lg"
              >
                Download résumé
              </a>
            </div>
          </div>

          <ParticlePortrait />
        </section>

        {/* ── Projects ─────────────────────────────────────────── */}
        <section id="projects" className={`${band} tone-charcoal`}>
          <ScrollReveal>
            <SectionHeading title="Projects">
              AI agents, full-stack apps, a desktop tool and computer vision
            </SectionHeading>

            <ScrollRevealItem>
              <article className="project-card card-filled border border-portfolio-line bg-portfolio-card">
                <RetrievalPath paused={paused} />
                <div className="grid gap-6 p-4 sm:p-6 lg:grid-cols-2 lg:gap-12 lg:p-8">
                  <div className="flex flex-col gap-6">
                    <div>
                      <ProjectIntro project={leadProject} />
                    </div>
                    <ProjectTags tags={leadProject.tags} />
                    <ProjectLinks project={leadProject} />
                  </div>
                  <Highlights lines={leadProject.highlights} />
                </div>
              </article>
            </ScrollRevealItem>

            {!reduceMotion && (
              <div className="mt-4 flex justify-end">
                <button
                  type="button"
                  onClick={() => setPaused((value) => !value)}
                  className="flex h-10 items-center gap-2 text-sm text-portfolio-muted transition-colors duration-150 hover:text-portfolio-white"
                >
                  {paused ? (
                    <Play size={16} strokeWidth={1.5} aria-hidden />
                  ) : (
                    <Pause size={16} strokeWidth={1.5} aria-hidden />
                  )}
                  {paused ? "Play animations" : "Pause animations"}
                </button>
              </div>
            )}

            <div className="mt-4 grid gap-6 md:grid-cols-2">
              {otherProjects.map((project) => (
                <ScrollRevealItem key={project.id}>
                  <article className="project-card card-filled flex h-full flex-col border border-portfolio-line bg-portfolio-card">
                    <ProjectScene id={project.id} paused={paused} />
                    <div className="flex flex-1 flex-col gap-6 p-4 sm:p-6">
                      <div>
                        <ProjectIntro project={project} />
                      </div>
                      <Highlights lines={project.highlights} />
                      <div className="mt-auto space-y-6">
                        <ProjectTags tags={project.tags} />
                        <ProjectLinks project={project} />
                      </div>
                    </div>
                  </article>
                </ScrollRevealItem>
              ))}
            </div>
          </ScrollReveal>
        </section>

        {/* ── About ────────────────────────────────────────────── */}
        <section id="about-me" className={`${band} tone-navy`}>
          <ScrollReveal className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
            <div>
              <SectionHeading title="About" />
              <ScrollRevealItem className="max-w-[36rem] space-y-6 leading-7">
                <p className="text-lg">
                  I'm from Calicut, Kerala, and I'm a final-year computer
                  science student at VIT Vellore specializing in AI and machine
                  learning. I stay consistent academically, but my main focus is
                  turning theory into working applications.
                </p>
                <p>
                  I work across several fields, from real-time computer vision
                  pipelines and LLM-driven tools to the full-stack web apps that
                  support them.
                </p>
                <p>
                  I care about how software is built as much as what it does.
                  That means efficient data processing and clean architecture.
                </p>
                <p className="script text-portfolio-accent">Gautham Praveen</p>
              </ScrollRevealItem>
            </div>

            <PortraitDetector />
          </ScrollReveal>
        </section>

        {/* ── Experience ───────────────────────────────────────── */}
        <section id="experience" className={`${band} tone-charcoal`}>
          <ScrollReveal>
            <SectionHeading title="Experience" />

            {experience.map((item) => (
              <ScrollRevealItem key={item.company}>
                <article className="accent-rule grid gap-6 border-t border-portfolio-line pt-6 lg:grid-cols-3 lg:gap-12">
                  <div>
                    <h3 className="text-xl font-semibold">{item.company}</h3>
                    <p className="mt-1 text-portfolio-accent">{item.role}</p>
                    <p className="mt-2 tabular-nums text-xs text-portfolio-muted">
                      {item.period}
                    </p>
                  </div>
                  <div className="lg:col-span-2">
                    <Highlights lines={item.highlights} accent />
                  </div>
                </article>
              </ScrollRevealItem>
            ))}
          </ScrollReveal>
        </section>

        {/* ── Achievements ─────────────────────────────────────── */}
        <section id="achievements" className={`${bandEnd} tone-charcoal`}>
          <ScrollReveal>
            <SectionHeading title="Achievements">
              Competitive programming, hackathons, robotics and campus work
            </SectionHeading>

            <div className="grid gap-x-12 gap-y-6 md:grid-cols-2">
              {achievements.map((item) => (
                <ScrollRevealItem key={item.title}>
                  <div className="accent-rule h-full border-t border-portfolio-line pt-6">
                    {/* DM Sans, because Syne's old-style numerals make "500+" look like "5oo+" */}
                    <h3 className="font-sans font-semibold">{item.title}</h3>
                    <p className="mt-2 text-sm leading-6">{item.detail}</p>
                    {item.link && (
                      <a
                        href={item.link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`${item.link.label} on LeetCode`}
                        className="text-link mt-2 inline-flex items-center gap-2 py-1 tabular-nums text-xs"
                      >
                        {item.link.label}
                        <ExternalLink
                          size={16}
                          strokeWidth={1.5}
                          className="text-portfolio-muted"
                          aria-hidden
                        />
                      </a>
                    )}
                  </div>
                </ScrollRevealItem>
              ))}
            </div>
          </ScrollReveal>
        </section>

        {/* ── Certifications ───────────────────────────────────── */}
        <section id="certifications" className={`${band} tone-navy`}>
          <ScrollReveal>
            <SectionHeading title="Certifications" />

            <div className="border-b border-portfolio-line">
              {certifications.map((cert) => (
                <ScrollRevealItem key={cert.title}>
                  <div className="accent-rule group grid gap-1 border-t border-portfolio-line py-4 md:grid-cols-[minmax(0,5fr)_minmax(0,4fr)_5rem] md:items-center md:gap-6">
                    {cert.url ? (
                      <a
                        href={cert.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-link inline-flex items-center gap-2 justify-self-start font-medium motion-safe:transition-[color,transform] motion-safe:group-hover:translate-x-2"
                      >
                        {cert.title}
                        <ExternalLink
                          size={16}
                          strokeWidth={1.5}
                          className="shrink-0 text-portfolio-accent"
                          aria-hidden
                        />
                      </a>
                    ) : (
                      <p className="font-medium">{cert.title}</p>
                    )}
                    <p className="text-sm text-portfolio-muted">
                      {cert.issuer}
                    </p>
                    <p className="tabular-nums text-xs text-portfolio-muted md:text-right">
                      {cert.date}
                    </p>
                  </div>
                </ScrollRevealItem>
              ))}
            </div>
          </ScrollReveal>
        </section>

        {/* ── Skills ───────────────────────────────────────────── */}
        <section id="skills" className={`${bandEnd} tone-navy`}>
          <ScrollReveal>
            <SectionHeading title="Skills">
              What I work with, and where I've used it
            </SectionHeading>

            <ScrollRevealItem>
              <SkillGraph
                groups={skillBlocks}
                uses={skillUses}
                related={relatedSkills}
              />
            </ScrollRevealItem>
          </ScrollReveal>
        </section>

        {/* ── Contacts ─────────────────────────────────────────── */}
        <section id="contacts" className={`${band} tone-charcoal`}>
          <ScrollReveal className="grid gap-x-12 lg:grid-cols-12">
            <div className="mb-10 lg:col-span-5 lg:mb-0">
              <SectionHeading title="Contact">
                Send a message or reach me directly
              </SectionHeading>
              <ScrollRevealItem>
                <p className="max-w-[36rem] leading-7">
                  I'm open to internships, collaborations and interesting
                  problems across full-stack engineering and AI/ML.
                </p>
                <ul className="mt-6 space-y-1">
                  {contactLinks.map((link) => (
                    <li key={link.href}>
                      <a
                        href={link.href}
                        {...(link.external
                          ? { target: "_blank", rel: "noopener noreferrer" }
                          : {})}
                        className="text-link inline-block break-all py-1"
                      >
                        {link.label}
                      </a>
                    </li>
                  ))}
                </ul>
                <p className="script mt-8">I read every message</p>
              </ScrollRevealItem>
            </div>

            <ScrollRevealItem className="lg:col-span-7">
              <div className="border border-portfolio-line bg-portfolio-card p-4 sm:p-6">
                <h3 className="mb-6 text-xl font-semibold">Send a message</h3>
                <ContactForm />
              </div>
            </ScrollRevealItem>
          </ScrollReveal>
        </section>
      </main>

      {/* Only shown where the page margin is wide enough; the footer has the same links */}
      <SocialLinks className="tone-navy fixed left-2 top-1/2 z-40 hidden -translate-y-1/2 flex-col border border-portfolio-line bg-portfolio-bg xl:flex" />

      <Footer />
    </div>
  );
}
