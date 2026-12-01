import { useEffect, useId, useRef, useState } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";

/*
 * High-level LangGraph workflow for Cortex AI.
 * Plays when scrolled into view, cycling through the five router branches.
 * Dashed lines mark conditional fallbacks and human-in-the-loop steps.
 */

const ACCENT = "#ED8936";
const ACCENT_SOFT = "rgba(237, 137, 54, 0.16)";
const NEUTRAL = "#94A3B8";
const FAINT = "rgba(148, 163, 184, 0.35)";
/** Matches --charcoal and --surface in global.css */
const CHARCOAL = "#11161F";
const SURFACE = "#1E293B";
const TEXT = "#F8FAFC";
const EASE = [0.22, 1, 0.36, 1] as const;

type RouteId = "rag" | "content" | "study" | "chitchat" | "end";

type NodeId =
  | "router"
  | "rag"
  | "judge"
  | "userChoice"
  | "fallback"
  | "planner"
  | "generators"
  | "gapAnalysis"
  | "planBuilder"
  | "userConfirm"
  | "calendar"
  | "evaluator"
  | "summary"
  | "save"
  | "synthesis"
  | "end";

interface GraphNode {
  id: NodeId;
  label: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

const NODES: GraphNode[] = [
  { id: "router", label: "Router", x: 44, y: 74, w: 72, h: 80 },
  { id: "rag", label: "RAG", x: 206, y: 12, w: 62, h: 24 },
  { id: "judge", label: "Sufficiency Judge", x: 296, y: 12, w: 116, h: 24 },
  { id: "userChoice", label: "User Choice", x: 430, y: 46, w: 88, h: 24 },
  { id: "fallback", label: "Gemini / Tavily", x: 546, y: 46, w: 114, h: 24 },
  { id: "planner", label: "Planner", x: 206, y: 82, w: 78, h: 24 },
  {
    id: "generators",
    label: "Flashcards · Revision · RAG",
    x: 342,
    y: 82,
    w: 176,
    h: 24,
  },
  { id: "gapAnalysis", label: "Gap Analysis", x: 206, y: 118, w: 94, h: 24 },
  { id: "planBuilder", label: "Plan Builder", x: 326, y: 118, w: 92, h: 24 },
  { id: "userConfirm", label: "User Confirm", x: 452, y: 152, w: 92, h: 24 },
  { id: "calendar", label: "Calendar", x: 570, y: 152, w: 84, h: 24 },
  { id: "evaluator", label: "Evaluator", x: 206, y: 212, w: 84, h: 24 },
  { id: "summary", label: "Summary", x: 326, y: 212, w: 80, h: 24 },
  { id: "save", label: "Save", x: 442, y: 212, w: 64, h: 24 },
  { id: "synthesis", label: "Synthesis", x: 706, y: 12, w: 80, h: 188 },
];

interface StaticEdge {
  d: string;
  dashed?: boolean;
  label?: string;
  labelX?: number;
  labelY?: number;
  route?: RouteId;
}

const BASE_EDGES: StaticEdge[] = [
  { d: "M22 114H44" },
  {
    d: "M116 86H136V24H206",
    label: "rag_query",
    labelX: 142,
    labelY: 17,
    route: "rag",
  },
  { d: "M268 24H296" },
  {
    d: "M412 24H706",
    label: "sufficient",
    labelX: 536,
    labelY: 17,
  },
  {
    d: "M354 36V58H430",
    dashed: true,
    label: "insufficient",
    labelX: 361,
    labelY: 51,
    route: "rag",
  },
  { d: "M518 58H546" },
  { d: "M660 58H706" },
  {
    d: "M116 94H206",
    label: "content_gen",
    labelX: 132,
    labelY: 87,
    route: "content",
  },
  { d: "M284 94H342" },
  { d: "M518 94H706" },
  {
    d: "M116 114H136V130H206",
    label: "study_plan",
    labelX: 142,
    labelY: 123,
    route: "study",
  },
  { d: "M300 130H326" },
  {
    d: "M418 130H706",
    label: "no auth",
    labelX: 544,
    labelY: 123,
  },
  {
    d: "M372 142V164H452",
    dashed: true,
    label: "cal auth",
    labelX: 380,
    labelY: 157,
    route: "study",
  },
  { d: "M544 164H570" },
  { d: "M654 164H706" },
  {
    d: "M116 138H128V192H706",
    label: "chitchat",
    labelX: 142,
    labelY: 185,
    route: "chitchat",
  },
  {
    d: "M80 154V224H206",
    label: "session_end",
    labelX: 142,
    labelY: 217,
    route: "end",
  },
  { d: "M290 224H326" },
  { d: "M406 224H442" },
  { d: "M506 224H834V114" },
  { d: "M786 106H827" },
];

interface ActiveSegment {
  d: string;
  at: number;
  duration: number;
  dashed?: boolean;
}

interface RouteConfig {
  id: RouteId;
  label: string;
  chain: string[];
  segments: ActiveSegment[];
  nodeTimes: Partial<Record<NodeId, number>>;
}

const ROUTES: RouteConfig[] = [
  {
    id: "rag",
    label: "RAG query",
    chain: [
      "Router",
      "RAG",
      "Sufficiency Judge",
      "User Choice",
      "Gemini / Tavily",
      "Synthesis",
    ],
    segments: [
      { d: "M22 114H44", at: 0, duration: 0.22 },
      { d: "M116 86H136V24H206", at: 0.3, duration: 0.35 },
      { d: "M268 24H296", at: 0.72, duration: 0.22 },
      { d: "M354 36V58H430", at: 1.06, duration: 0.35, dashed: true },
      { d: "M518 58H546", at: 1.48, duration: 0.22 },
      { d: "M660 58H706", at: 1.8, duration: 0.28 },
      { d: "M786 106H827", at: 2.16, duration: 0.24 },
    ],
    nodeTimes: {
      router: 0.18,
      rag: 0.58,
      judge: 0.88,
      userChoice: 1.34,
      fallback: 1.66,
      synthesis: 2.02,
      end: 2.34,
    },
  },
  {
    id: "content",
    label: "Content gen",
    chain: ["Router", "Planner", "Flashcards · Revision · RAG", "Synthesis"],
    segments: [
      { d: "M22 114H44", at: 0, duration: 0.22 },
      { d: "M116 94H206", at: 0.3, duration: 0.32 },
      { d: "M284 94H342", at: 0.7, duration: 0.28 },
      { d: "M518 94H706", at: 1.08, duration: 0.45 },
      { d: "M786 106H827", at: 1.64, duration: 0.24 },
    ],
    nodeTimes: {
      router: 0.18,
      planner: 0.56,
      generators: 0.92,
      synthesis: 1.48,
      end: 1.84,
    },
  },
  {
    id: "study",
    label: "Study plan",
    chain: [
      "Router",
      "Gap Analysis",
      "Plan Builder",
      "User Confirm",
      "Calendar",
      "Synthesis",
    ],
    segments: [
      { d: "M22 114H44", at: 0, duration: 0.22 },
      { d: "M116 114H136V130H206", at: 0.3, duration: 0.34 },
      { d: "M300 130H326", at: 0.72, duration: 0.22 },
      { d: "M372 142V164H452", at: 1.06, duration: 0.35, dashed: true },
      { d: "M544 164H570", at: 1.48, duration: 0.22 },
      { d: "M654 164H706", at: 1.8, duration: 0.28 },
      { d: "M786 106H827", at: 2.16, duration: 0.24 },
    ],
    nodeTimes: {
      router: 0.18,
      gapAnalysis: 0.58,
      planBuilder: 0.88,
      userConfirm: 1.34,
      calendar: 1.66,
      synthesis: 2.02,
      end: 2.34,
    },
  },
  {
    id: "chitchat",
    label: "Chitchat",
    chain: ["Router", "chitchat", "Synthesis"],
    segments: [
      { d: "M22 114H44", at: 0, duration: 0.22 },
      { d: "M116 138H128V192H706", at: 0.3, duration: 0.72 },
      { d: "M786 106H827", at: 1.12, duration: 0.24 },
    ],
    nodeTimes: {
      router: 0.18,
      synthesis: 0.96,
      end: 1.32,
    },
  },
  {
    id: "end",
    label: "Session end",
    chain: ["Router", "Evaluator", "Summary", "Save"],
    segments: [
      { d: "M22 114H44", at: 0, duration: 0.22 },
      { d: "M80 154V224H206", at: 0.3, duration: 0.44 },
      { d: "M290 224H326", at: 0.82, duration: 0.24 },
      { d: "M406 224H442", at: 1.14, duration: 0.24 },
      { d: "M506 224H834V114", at: 1.48, duration: 0.58 },
    ],
    nodeTimes: {
      router: 0.18,
      evaluator: 0.68,
      summary: 1.0,
      save: 1.32,
      end: 2.02,
    },
  },
];

function AnimatedSegment({
  segment,
  instant,
  maskId,
}: {
  segment: ActiveSegment;
  instant: boolean;
  maskId: string;
}) {
  const transition = instant
    ? { duration: 0 }
    : { delay: segment.at, duration: segment.duration, ease: EASE };

  if (segment.dashed) {
    return (
      <g>
        <defs>
          <mask id={maskId}>
            <motion.path
              d={segment.d}
              stroke="white"
              strokeWidth={4}
              fill="none"
              initial={instant ? { pathLength: 1 } : { pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={transition}
            />
          </mask>
        </defs>
        <path
          d={segment.d}
          stroke={ACCENT}
          strokeWidth={1.75}
          strokeDasharray="4 4"
          mask={`url(#${maskId})`}
        />
      </g>
    );
  }

  return (
    <motion.path
      d={segment.d}
      stroke={ACCENT}
      strokeWidth={1.75}
      initial={
        instant ? { pathLength: 1, opacity: 1 } : { pathLength: 0, opacity: 0 }
      }
      animate={{ pathLength: 1, opacity: 1 }}
      transition={{
        pathLength: transition,
        opacity: instant
          ? { duration: 0 }
          : { delay: segment.at, duration: 0.01 },
      }}
    />
  );
}

export function RetrievalPath({ paused = false }: { paused?: boolean }) {
  const ref = useRef<HTMLElement>(null);
  const inView = useInView(ref, { amount: 0.35 });
  const reduceMotion = useReducedMotion();
  const baseId = useId();
  const [activeIndex, setActiveIndex] = useState(0);
  const [run, setRun] = useState(0);
  const [manual, setManual] = useState(false);

  const instant = !!reduceMotion;
  const activeRoute = ROUTES[activeIndex];

  useEffect(() => {
    if (!inView || paused || reduceMotion || manual) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % ROUTES.length);
      setRun((n) => n + 1);
    }, 3600);
    return () => window.clearInterval(timer);
  }, [inView, paused, reduceMotion, manual]);

  const selectRoute = (index: number) => {
    setActiveIndex(index);
    setRun((n) => n + 1);
    setManual(true);
  };

  return (
    <figure
      ref={ref}
      className="border-b border-portfolio-line bg-portfolio-bg px-4 py-5 sm:px-6 lg:px-8 lg:py-6"
    >
      {/* Desktop / tablet: compact horizontal LangGraph diagram */}
      <div className="hidden md:block">
        <svg
          viewBox="0 0 860 248"
          fill="none"
          strokeWidth="1.5"
          className="block h-auto w-full"
          aria-hidden
        >
          {/* Base graph edges */}
          {BASE_EDGES.map((edge, i) => {
            const labelActive = edge.route === activeRoute.id;
            return (
              <g key={i}>
                <path
                  d={edge.d}
                  stroke={FAINT}
                  strokeDasharray={edge.dashed ? "4 4" : undefined}
                />
                {edge.label &&
                  edge.labelX !== undefined &&
                  edge.labelY !== undefined && (
                    <motion.text
                      x={edge.labelX}
                      y={edge.labelY}
                      fontSize="9"
                      fill={labelActive ? ACCENT : NEUTRAL}
                      animate={{ fill: labelActive ? ACCENT : NEUTRAL }}
                      transition={
                        instant
                          ? { duration: 0 }
                          : { delay: labelActive ? 0.32 : 0, duration: 0.25 }
                      }
                    >
                      {edge.label}
                    </motion.text>
                  )}
              </g>
            );
          })}

          {/* Base node boxes */}
          {NODES.map((node) => (
            <g key={node.id}>
              <rect
                x={node.x}
                y={node.y}
                width={node.w}
                height={node.h}
                fill={SURFACE}
                stroke={FAINT}
              />
              <text
                x={node.x + node.w / 2}
                y={node.y + node.h / 2}
                fontSize={node.id === "generators" ? "10" : "10.5"}
                fill={NEUTRAL}
                textAnchor="middle"
                dominantBaseline="central"
              >
                {node.label}
              </text>
            </g>
          ))}

          {/* Start & End markers */}
          <circle cx="18" cy="114" r="4" fill={ACCENT} />
          <circle cx="834" cy="106" r="7" stroke={FAINT} fill={CHARCOAL} />
          <circle cx="834" cy="106" r="3" fill={NEUTRAL} />

          {/* Active route trace */}
          {(inView || instant) && (
            <g key={`${activeRoute.id}-${run}`}>
              {activeRoute.segments.map((segment, i) => (
                <AnimatedSegment
                  key={`${activeRoute.id}-${i}`}
                  segment={segment}
                  instant={instant}
                  maskId={`${baseId}-${activeRoute.id}-${run}-${i}`}
                />
              ))}

              {NODES.map((node) => {
                const at = activeRoute.nodeTimes[node.id];
                if (at === undefined) return null;
                const transition = instant
                  ? { duration: 0 }
                  : { delay: at, duration: 0.25, ease: EASE };
                return (
                  <motion.g
                    key={`active-${node.id}`}
                    initial={instant ? { opacity: 1 } : { opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={transition}
                  >
                    <rect
                      x={node.x}
                      y={node.y}
                      width={node.w}
                      height={node.h}
                      fill={SURFACE}
                    />
                    <rect
                      x={node.x}
                      y={node.y}
                      width={node.w}
                      height={node.h}
                      fill={ACCENT_SOFT}
                      stroke={ACCENT}
                    />
                    <text
                      x={node.x + node.w / 2}
                      y={node.y + node.h / 2}
                      fontSize={node.id === "generators" ? "10" : "10.5"}
                      fill={TEXT}
                      textAnchor="middle"
                      dominantBaseline="central"
                    >
                      {node.label}
                    </text>
                  </motion.g>
                );
              })}

              {activeRoute.nodeTimes.end !== undefined && (
                <motion.g
                  initial={instant ? { opacity: 1 } : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={
                    instant
                      ? { duration: 0 }
                      : {
                          delay: activeRoute.nodeTimes.end,
                          duration: 0.2,
                          ease: EASE,
                        }
                  }
                >
                  <circle
                    cx="834"
                    cy="106"
                    r="7"
                    stroke={ACCENT}
                    fill={CHARCOAL}
                  />
                  <circle cx="834" cy="106" r="3" fill={ACCENT} />
                </motion.g>
              )}
            </g>
          )}
        </svg>
      </div>

      {/* Mobile: compact high-level route list */}
      <div className="space-y-2 md:hidden">
        {ROUTES.map((route, i) => {
          const active = i === activeIndex;
          return (
            <button
              key={route.id}
              type="button"
              aria-pressed={active}
              onClick={() => selectRoute(i)}
              className={`w-full border px-3 py-2 text-left transition-colors ${
                active
                  ? "border-portfolio-accent bg-portfolio-accent/15 text-portfolio-white"
                  : "border-portfolio-line bg-portfolio-card text-portfolio-muted"
              }`}
            >
              <span className="block text-xs font-medium">{route.label}</span>
              <span className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs leading-4 text-portfolio-muted">
                {route.chain.map((step, stepIndex) => (
                  <span key={step} className="inline-flex items-center gap-1.5">
                    {stepIndex > 0 && (
                      <span
                        className={
                          active
                            ? "text-portfolio-accent"
                            : "text-portfolio-muted"
                        }
                      >
                        →
                      </span>
                    )}
                    <span className={active ? "text-portfolio-white" : ""}>
                      {step}
                    </span>
                  </span>
                ))}
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
        <figcaption className="max-w-[36rem] text-xs leading-4 text-portfolio-muted">
          High-level LangGraph workflow. Orange traces the active route; dashed
          paths are conditional fallbacks and confirmations.
        </figcaption>
        <div className="flex flex-wrap items-center gap-1.5">
          {ROUTES.map((route, i) => {
            const active = i === activeIndex;
            return (
              <button
                key={route.id}
                type="button"
                aria-pressed={active}
                onClick={() => selectRoute(i)}
                className={`hidden border px-2.5 py-1 text-xs leading-4 transition-colors duration-150 md:inline-flex ${
                  active
                    ? "border-portfolio-accent bg-portfolio-accent/15 text-portfolio-white"
                    : "border-portfolio-line bg-portfolio-card text-portfolio-muted hover:text-portfolio-white"
                }`}
              >
                {route.label}
              </button>
            );
          })}
          {manual && !paused && !reduceMotion && (
            <button
              type="button"
              onClick={() => {
                setManual(false);
                setActiveIndex((prev) => (prev + 1) % ROUTES.length);
                setRun((n) => n + 1);
              }}
              className="border border-portfolio-line bg-portfolio-card px-2.5 py-1 text-xs leading-4 text-portfolio-muted transition-colors duration-150 hover:text-portfolio-white"
            >
              Auto
            </button>
          )}
        </div>
      </div>
    </figure>
  );
}
