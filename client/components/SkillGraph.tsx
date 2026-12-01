import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentType,
} from "react";
import { useInView, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

/*
 * Skills as a network, drawn with react-force-graph-2d. Every skill links to
 * its group, to related skills, and to each project or job that used it.
 * Related skills don't affect the layout. The library is loaded
 * when the section is close to the screen. Screen readers get a plain list,
 * which everyone sees if the graph can't load.
 */

type Group = { title: string; items: string[] };

/** A skill and the skills it relates to. Each pair is listed once. */
type Related = [string, string[]][];

type GraphNode = {
  id: string;
  label: string;
  kind: "group" | "skill" | "work";
  group?: string;
  w: number;
  h: number;
  x?: number;
  y?: number;
  vx?: number;
  vy?: number;
};

type GraphLink = {
  source: string | GraphNode;
  target: string | GraphNode;
  kind: "group" | "work" | "related";
};

type Palette = Record<
  "bg" | "card" | "line" | "text" | "muted" | "orange" | "navy",
  string
>;

const ALL = "All";
/** Below this width the labels don't all fit, so one group shows at a time. */
const MIN_WIDTH_FOR_ALL = 700;
const FONTS = {
  group: '600 14px "Syne", sans-serif',
  skill: '500 13px "DM Sans", sans-serif',
  work: '600 13px "DM Sans", sans-serif',
};

const idOf = (end: string | GraphNode) =>
  typeof end === "string" ? end : end.id;

const joinWords = (words: string[]) =>
  words.length < 2
    ? words.join("")
    : `${words.slice(0, -1).join(", ")} and ${words[words.length - 1]}`;

const relatedTo = (skill: string, related: Related) =>
  related.flatMap(([from, others]) => {
    if (from === skill) return others;
    return others.includes(skill) ? [from] : [];
  });

/** Builds every node once, so positions survive a change of filter. */
function buildNodes(groups: Group[], uses: Record<string, string[]>) {
  const ctx = document.createElement("canvas").getContext("2d");
  const nodes = new Map<string, GraphNode>();
  const add = (
    id: string,
    label: string,
    kind: GraphNode["kind"],
    group?: string,
  ) => {
    if (nodes.has(id)) return;
    if (ctx) ctx.font = FONTS[kind];
    const textWidth = ctx?.measureText(label).width ?? label.length * 8;
    nodes.set(id, {
      id,
      label,
      kind,
      group,
      w: Math.ceil(textWidth) + 24,
      h: kind === "group" ? 36 : 30,
    });
  };

  for (const group of groups) {
    add(`group:${group.title}`, group.title, "group", group.title);
    for (const skill of group.items) {
      add(`skill:${skill}`, skill, "skill", group.title);
      for (const work of uses[skill] ?? []) add(`work:${work}`, work, "work");
    }
  }
  return nodes;
}

function buildLinks(
  groups: Group[],
  uses: Record<string, string[]>,
  related: Related,
) {
  const skills = new Set(groups.flatMap((group) => group.items));
  // Only link related skills when both are showing
  const relatedLinks = related.flatMap(([from, others]) =>
    others
      .filter((to) => skills.has(from) && skills.has(to))
      .map(
        (to): GraphLink => ({
          source: `skill:${from}`,
          target: `skill:${to}`,
          kind: "related",
        }),
      ),
  );
  const otherLinks = groups.flatMap((group) =>
    group.items.flatMap((skill): GraphLink[] => [
      {
        source: `group:${group.title}`,
        target: `skill:${skill}`,
        kind: "group",
      },
      ...(uses[skill] ?? []).map(
        (work): GraphLink => ({
          source: `skill:${skill}`,
          target: `work:${work}`,
          kind: "work",
        }),
      ),
    ]),
  );
  // Drawn first, so they sit behind the other links
  return [...relatedLinks, ...otherLinks];
}

/** Pulls each node towards its area, then keeps labels apart and in bounds. */
function createLayoutForce(
  groups: Group[],
  area: { width: number; height: number },
  showAll: boolean,
) {
  let nodes: GraphNode[] = [];

  const anchorOf = (node: GraphNode) => {
    if (!showAll || !node.group) return { x: 0, y: 0 };
    const i = groups.findIndex((g) => g.title === node.group);
    return {
      x: (i % 2 ? 1 : -1) * area.width * 0.3,
      y: (i < 2 ? -1 : 1) * area.height * 0.26,
    };
  };

  const force = (alpha: number) => {
    for (const node of nodes) {
      const anchor = anchorOf(node);
      let pull = showAll ? 0.12 : 0.04;
      if (node.kind === "group") pull = 0.5;
      if (node.kind === "work") pull = 0.04;
      // The area is wider than it is tall, so a weaker sideways pull fills it
      const pullX =
        node.kind === "group" ? pull : pull * (area.height / area.width);
      node.vx = (node.vx ?? 0) + (anchor.x - (node.x ?? 0)) * pullX * alpha;
      node.vy = (node.vy ?? 0) + (anchor.y - (node.y ?? 0)) * pull * alpha;
    }

    for (let pass = 0; pass < 3; pass++) {
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const a = nodes[i];
          const b = nodes[j];
          const dx = (b.x ?? 0) - (a.x ?? 0);
          const dy = (b.y ?? 0) - (a.y ?? 0);
          const overlapX = (a.w + b.w) / 2 + 12 - Math.abs(dx);
          const overlapY = (a.h + b.h) / 2 + 12 - Math.abs(dy);
          if (overlapX <= 0 || overlapY <= 0) continue;
          if (overlapX < overlapY) {
            const push = (overlapX / 2) * (dx < 0 ? -1 : 1);
            a.x = (a.x ?? 0) - push;
            b.x = (b.x ?? 0) + push;
          } else {
            const push = (overlapY / 2) * (dy < 0 ? -1 : 1);
            a.y = (a.y ?? 0) - push;
            b.y = (b.y ?? 0) + push;
          }
        }
      }
      for (const node of nodes) {
        const maxX = Math.max(0, (area.width - node.w) / 2 - 4);
        const maxY = Math.max(0, (area.height - node.h) / 2 - 4);
        node.x = Math.min(maxX, Math.max(-maxX, node.x ?? 0));
        node.y = Math.min(maxY, Math.max(-maxY, node.y ?? 0));
      }
    }
  };
  force.initialize = (next: GraphNode[]) => {
    nodes = next;
  };
  return force;
}

function describeSkill(skill: string, work: string[], others: string[]) {
  const parts = [
    work.length > 0 && `used in ${joinWords(work)}`,
    others.length > 0 && `related to ${joinWords(others)}`,
  ].filter(Boolean);
  return parts.length ? `${skill}: ${parts.join("; ")}` : null;
}

function SkillList({
  groups,
  uses,
  related,
  className,
}: {
  groups: Group[];
  uses: Record<string, string[]>;
  related: Related;
  className?: string;
}) {
  return (
    <div className={className}>
      {groups.map((group) => (
        <div key={group.title}>
          <h3 className="font-semibold">{group.title}</h3>
          <ul className="mt-4 space-y-2 text-sm">
            {group.items.map((skill) => (
              <li key={skill}>
                {describeSkill(
                  skill,
                  uses[skill] ?? [],
                  relatedTo(skill, related),
                ) ?? skill}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

type SkillGraphProps = {
  groups: Group[];
  /** The projects and jobs that used each skill. */
  uses: Record<string, string[]>;
  related: Related;
};

export function SkillGraph({ groups, uses, related }: SkillGraphProps) {
  const boxRef = useRef<HTMLDivElement>(null);
  // The library's generic types don't survive a dynamic import
  const graphRef = useRef<any>();
  const [Graph, setGraph] = useState<ComponentType<any> | null>(null);
  const [failed, setFailed] = useState(false);
  const [nodes, setNodes] = useState<Map<string, GraphNode> | null>(null);
  const [palette, setPalette] = useState<Palette | null>(null);
  const [width, setWidth] = useState(0);
  const [filter, setFilter] = useState(ALL);
  const [hovered, setHovered] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [canDrag, setCanDrag] = useState(false);
  const reduceMotion = useReducedMotion();
  const near = useInView(boxRef, { once: true, margin: "600px 0px" });
  const visible = useInView(boxRef);

  const canShowAll = width >= MIN_WIDTH_FOR_ALL;
  const view = filter === ALL && !canShowAll ? groups[0].title : filter;
  const showAll = view === ALL;
  const height = showAll ? 640 : 480;

  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const observer = new ResizeObserver(([entry]) =>
      setWidth(Math.floor(entry.contentRect.width)),
    );
    observer.observe(box);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const query = window.matchMedia("(hover: hover) and (pointer: fine)");
    const update = () => setCanDrag(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (!near) return;
    let cancelled = false;

    const load = async () => {
      const [module] = await Promise.all([
        import("react-force-graph-2d"),
        // Labels are measured for layout, so the fonts have to be ready.
        // If they can't load, the fallback font is measured instead.
        Promise.all(
          Object.values(FONTS).map((font) => document.fonts.load(font)),
        ).catch(() => undefined),
      ]);
      const box = boxRef.current;
      if (cancelled || !box) return;

      const styles = getComputedStyle(box);
      const read = (name: string) =>
        `rgb(${styles.getPropertyValue(name).trim()})`;
      setPalette({
        bg: read("--p-bg"),
        card: read("--surface"),
        line: read("--line"),
        text: read("--text"),
        muted: read("--muted-text"),
        orange: read("--orange"),
        navy: read("--navy"),
      });
      setNodes(buildNodes(groups, uses));
      setGraph(() => module.default);
    };

    load().catch(() => {
      if (!cancelled) setFailed(true);
    });
    return () => {
      cancelled = true;
    };
  }, [near, groups, uses]);

  const data = useMemo(() => {
    if (!nodes) return { nodes: [], links: [] };
    const links = buildLinks(
      view === ALL ? groups : groups.filter((g) => g.title === view),
      uses,
      related,
    );
    const ids = new Set(
      links.flatMap((link) => [idOf(link.source), idOf(link.target)]),
    );
    return { nodes: [...nodes.values()].filter((n) => ids.has(n.id)), links };
  }, [nodes, groups, uses, related, view]);

  // Set up the forces, and restart them when the view or size changes
  useEffect(() => {
    const graph = graphRef.current;
    if (!graph || !width) return;
    graph.d3Force("center", null);
    // With one group showing, spread it out to fill the space
    const reach = Math.min(width, 900);
    graph
      .d3Force("charge")
      ?.strength((node: GraphNode) =>
        showAll ? (node.kind === "work" ? -600 : -120) : -reach * 1.1,
      );
    graph
      .d3Force("link")
      ?.distance((link: GraphLink) => {
        if (!showAll) return reach * (link.kind === "group" ? 0.22 : 0.2);
        return link.kind === "group" ? 90 : 140;
      })
      .strength(
        (link: GraphLink) =>
          ({ group: 0.25, work: 0.04, related: 0 })[link.kind],
      );
    graph.d3Force(
      "layout",
      createLayoutForce(groups, { width, height }, showAll),
    );
    graph.zoom(1);
    graph.centerAt(0, 0);
    graph.d3ReheatSimulation();
  }, [Graph, data, groups, width, height, showAll]);

  useEffect(() => {
    const graph = graphRef.current;
    if (!graph) return;
    if (visible) graph.resumeAnimation();
    else graph.pauseAnimation();
  }, [Graph, visible]);

  const shown = (id: string | null) =>
    id && data.nodes.some((node) => node.id === id) ? id : null;
  const activeId = shown(hovered) ?? shown(selected);
  const active = activeId ? nodes?.get(activeId) : undefined;

  const connected = useMemo(() => {
    const ids = new Set<string>();
    if (!activeId) return ids;
    ids.add(activeId);
    for (const link of data.links) {
      const source = idOf(link.source);
      const target = idOf(link.target);
      if (source === activeId) ids.add(target);
      if (target === activeId) ids.add(source);
    }
    return ids;
  }, [activeId, data]);

  const isActiveLink = (link: GraphLink) =>
    !!activeId &&
    (idOf(link.source) === activeId || idOf(link.target) === activeId);

  const describe = () => {
    if (!active) {
      return canDrag
        ? "Hover over anything to see its connections, or drag it around"
        : "Tap anything to see its connections";
    }
    if (active.kind === "group") {
      const count = groups.find((g) => g.title === active.label)?.items.length;
      return `${active.label}: ${count} skills`;
    }
    if (active.kind === "work") {
      const skills = Object.keys(uses).filter((skill) =>
        uses[skill].includes(active.label),
      );
      return `${active.label}: ${joinWords(skills)}`;
    }
    // Only mention related skills that are in this view
    const others = relatedTo(active.label, related).filter((skill) =>
      connected.has(`skill:${skill}`),
    );
    return (
      describeSkill(active.label, uses[active.label] ?? [], others) ??
      `${active.label}: ${active.group}`
    );
  };

  const drawNode = (node: GraphNode, ctx: CanvasRenderingContext2D) => {
    if (!palette) return;
    const x = (node.x ?? 0) - node.w / 2;
    const y = (node.y ?? 0) - node.h / 2;
    const isLit = connected.has(node.id);
    // Dimmed labels change colour instead of fading, so they stay readable
    const isDim = !!activeId && !isLit;
    const isSolid = node.kind === "group" && !isDim;

    // An opaque fill, so links don't show through
    if (node.id === activeId) {
      ctx.shadowColor = palette.orange;
      ctx.shadowBlur = 16;
    }
    ctx.fillStyle = palette.bg;
    if (node.kind !== "work") ctx.fillStyle = palette.card;
    if (isSolid) ctx.fillStyle = palette.orange;
    ctx.fillRect(x, y, node.w, node.h);
    ctx.shadowBlur = 0;

    if (!isSolid) {
      ctx.strokeStyle = palette.muted;
      if (node.kind === "work" || isLit) ctx.strokeStyle = palette.orange;
      if (isDim) ctx.strokeStyle = palette.line;
      ctx.lineWidth = node.id === activeId ? 2 : 1;
      ctx.setLineDash(node.kind === "work" ? [4, 3] : []);
      ctx.strokeRect(x, y, node.w, node.h);
      ctx.setLineDash([]);
    }
    ctx.font = FONTS[node.kind];
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = isDim
      ? palette.muted
      : {
          group: palette.navy,
          skill: palette.text,
          work: palette.orange,
        }[node.kind];
    ctx.fillText(node.label, node.x ?? 0, (node.y ?? 0) + 1);
  };

  const paintHitArea = (
    node: GraphNode,
    color: string,
    ctx: CanvasRenderingContext2D,
  ) => {
    ctx.fillStyle = color;
    ctx.fillRect(
      (node.x ?? 0) - node.w / 2,
      (node.y ?? 0) - node.h / 2,
      node.w,
      node.h,
    );
  };

  if (failed) {
    return (
      <SkillList
        groups={groups}
        uses={uses}
        related={related}
        className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4"
      />
    );
  }

  const filters = [...(canShowAll ? [ALL] : []), ...groups.map((g) => g.title)];

  return (
    <div>
      <SkillList
        groups={groups}
        uses={uses}
        related={related}
        className="sr-only"
      />

      <div
        role="group"
        aria-label="Filter the skills graph"
        className="flex flex-wrap gap-2"
      >
        {filters.map((title) => (
          <button
            key={title}
            type="button"
            aria-pressed={view === title}
            onClick={() => {
              setFilter(title);
              setSelected(null);
              setHovered(null);
            }}
            className={cn(
              "btn btn-sm",
              view === title ? "btn-primary" : "btn-secondary",
            )}
          >
            {title}
          </button>
        ))}
      </div>

      <div
        ref={boxRef}
        aria-hidden
        className="skill-graph mt-4 overflow-hidden border border-portfolio-line"
        style={{ height }}
      >
        {Graph && palette && width > 0 && (
          <Graph
            ref={graphRef}
            width={width}
            height={height}
            graphData={data}
            minZoom={1}
            maxZoom={1}
            enableZoomInteraction={false}
            enablePanInteraction={false}
            enableNodeDrag={canDrag}
            warmupTicks={reduceMotion ? 300 : 0}
            cooldownTicks={reduceMotion ? 0 : 300}
            nodeLabel={() => ""}
            nodeCanvasObject={drawNode}
            nodePointerAreaPaint={paintHitArea}
            onNodeHover={(node: GraphNode | null) =>
              setHovered(node?.id ?? null)
            }
            onNodeClick={(node: GraphNode) =>
              setSelected((id) => (id === node.id ? null : node.id))
            }
            onBackgroundClick={() => setSelected(null)}
            linkColor={(link: GraphLink) =>
              isActiveLink(link) ? palette.orange : palette.muted
            }
            linkWidth={(link: GraphLink) => (isActiveLink(link) ? 2 : 0.5)}
            linkLineDash={(link: GraphLink) =>
              ({ group: null, work: [4, 3], related: [1, 4] })[link.kind]
            }
            linkDirectionalParticles={(link: GraphLink) =>
              !reduceMotion && isActiveLink(link) ? 2 : 0
            }
            linkDirectionalParticleWidth={5}
            linkDirectionalParticleColor={() => palette.orange}
          />
        )}
      </div>

      <div
        aria-hidden
        className="mt-4 flex flex-col gap-2 text-sm sm:flex-row sm:justify-between sm:gap-8"
      >
        <p className="min-h-10">{describe()}</p>
        <p className="text-portfolio-muted sm:max-w-64 sm:shrink-0">
          Dashed boxes are projects and work. Dotted lines join related skills.
        </p>
      </div>
    </div>
  );
}
