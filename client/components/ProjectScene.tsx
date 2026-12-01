import { useEffect, useRef } from "react";
import { useReducedMotion } from "framer-motion";

/*
 * Animated illustrations for the project cards, keyed by project id.
 * Each scene is a function of time drawn on a 480×200 stage. Scenes only run
 * while they are on screen, and stay on a still frame under reduced motion.
 */

const WIDTH = 480;
const HEIGHT = 200;
/** The palette from global.css */
const ACCENT = "#ED8936";
const ACCENT_SOFT = "rgba(237, 137, 54, 0.22)";
const TEXT = "#F8FAFC";
const NEUTRAL = "#94A3B8";
const FAINT = "rgba(148, 163, 184, 0.35)";
const BACKGROUND = "#11161F";
const SURFACE = "#1E293B";
const RAISED = "#2B3B52";

type Ctx = CanvasRenderingContext2D;
type Vec = [number, number];
/** `font` sets the font to a size that stays readable when the stage shrinks. */
type Draw = (ctx: Ctx, t: number, font: string) => void;

const clamp = (v: number) => Math.min(1, Math.max(0, v));
/** Eased 0→1 progress of `t` between `from` and `to`. */
const step = (t: number, from: number, to: number) => {
  const p = clamp((t - from) / (to - from));
  return p * p * (3 - 2 * p);
};
const mix = (a: number, b: number, p: number) => a + (b - a) * p;

function line(ctx: Ctx, pts: Vec[], color: string, width = 1.5) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.stroke();
}

function dot(ctx: Ctx, x: number, y: number, r: number, color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function label(
  ctx: Ctx,
  text: string,
  x: number,
  y: number,
  color: string,
  align: CanvasTextAlign = "left",
) {
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillText(text, x, y);
}

/* ── Basketball: tracked players, their trails and the ball ─────────── */

const PLAYERS = [
  { x: 120, y: 70, ax: 44, ay: 22, w: 0.8, p: 0, home: true },
  { x: 232, y: 142, ax: 56, ay: 18, w: 0.65, p: 1.8, home: true },
  { x: 356, y: 78, ax: 46, ay: 24, w: 0.75, p: 3.6, home: true },
  { x: 164, y: 124, ax: 42, ay: 24, w: 0.7, p: 4.4, home: false },
  { x: 282, y: 72, ax: 48, ay: 20, w: 0.85, p: 2.6, home: false },
  { x: 384, y: 138, ax: 34, ay: 20, w: 0.6, p: 0.9, home: false },
];
const HOME = PLAYERS.filter((player) => player.home);
const PASS_EVERY = 2.6;

const playerAt = (i: number, t: number): Vec => {
  const { x, y, ax, ay, w, p } = PLAYERS[i];
  return [x + Math.sin(w * t + p) * ax, y + Math.cos(w * 1.3 * t + p) * ay];
};

const basketball: Draw = (ctx, t, font) => {
  // Court
  ctx.strokeStyle = FAINT;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(24, 16, 432, 168);
  line(
    ctx,
    [
      [240, 16],
      [240, 184],
    ],
    FAINT,
  );
  ctx.beginPath();
  ctx.arc(240, 100, 26, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeRect(24, 72, 64, 56);
  ctx.strokeRect(392, 72, 64, 56);
  ctx.beginPath();
  ctx.arc(40, 100, 72, -Math.PI / 2.4, Math.PI / 2.4);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(440, 100, 72, Math.PI - Math.PI / 2.4, Math.PI + Math.PI / 2.4);
  ctx.stroke();

  const turn = Math.floor(t / PASS_EVERY);
  const holder = turn % HOME.length;
  const receiver = (holder + 1) % HOME.length;
  const flight = step(t % PASS_EVERY, PASS_EVERY - 0.7, PASS_EVERY);

  ctx.font = font;
  PLAYERS.forEach((player, i) => {
    const color = player.home ? ACCENT : TEXT;
    for (let k = 12; k >= 1; k--) {
      const [tx, ty] = playerAt(i, t - k * 0.11);
      ctx.globalAlpha = (1 - k / 13) * 0.5;
      dot(ctx, tx, ty + 12, 1.5, color);
    }
    ctx.globalAlpha = 1;

    const [x, y] = playerAt(i, t);
    const hasBall = i === holder && flight === 0;
    if (hasBall) {
      ctx.fillStyle = ACCENT_SOFT;
      ctx.fillRect(x - 12, y - 12, 24, 24);
    }
    dot(ctx, x, y, 5, color);
    ctx.strokeStyle = color;
    ctx.lineWidth = hasBall ? 2 : 1;
    ctx.strokeRect(x - 12, y - 12, 24, 24);
    label(ctx, String(i + 1), x + 16, y - 8, color);
  });

  const [ax, ay] = playerAt(holder, t);
  const [bx, by] = playerAt(receiver, t);
  const ballX = mix(ax, bx, flight) + 14;
  const ballY = mix(ay, by, flight) + 8 - Math.sin(flight * Math.PI) * 18;
  dot(ctx, ballX, ballY, 4.5, TEXT);
};

/* ── DeskGuardian: a pose skeleton that slouches and recovers ───────── */

const deskguardian: Draw = (ctx, t, font) => {
  const c = t % 8;
  const slouch = step(c, 1.8, 4) - step(c, 5.8, 7);
  const alert = slouch > 0.6;
  const color = alert ? ACCENT : TEXT;

  const trunk = ((4 + 26 * slouch) * Math.PI) / 180;
  const neck = trunk + ((6 + 24 * slouch) * Math.PI) / 180;
  const hip: Vec = [204, 150];
  const shoulder: Vec = [
    hip[0] + Math.sin(trunk) * 74,
    hip[1] - Math.cos(trunk) * 74,
  ];
  const head: Vec = [
    shoulder[0] + Math.sin(neck) * 34,
    shoulder[1] - Math.cos(neck) * 34,
  ];
  const hand: Vec = [308, 118];
  const elbow: Vec = [
    (shoulder[0] + hand[0]) / 2 - 8,
    (shoulder[1] + hand[1]) / 2 + 20,
  ];
  const knee: Vec = [270, 150];
  const foot: Vec = [270, 186];

  // Chair, desk and screen
  line(
    ctx,
    [
      [172, 84],
      [180, 158],
      [240, 158],
    ],
    FAINT,
    3,
  );
  line(
    ctx,
    [
      [210, 158],
      [210, 186],
    ],
    FAINT,
    3,
  );
  line(
    ctx,
    [
      [294, 124],
      [424, 124],
      [424, 186],
    ],
    FAINT,
    3,
  );
  line(
    ctx,
    [
      [372, 124],
      [372, 56],
    ],
    NEUTRAL,
    4,
  );
  line(
    ctx,
    [
      [24, 186],
      [456, 186],
    ],
    FAINT,
  );

  // The webcam's view of the head
  const cam: Vec = [366, 54];
  ctx.fillStyle = alert ? ACCENT_SOFT : "rgba(248, 250, 252, 0.05)";
  ctx.beginPath();
  ctx.moveTo(...cam);
  ctx.lineTo(head[0], head[1] - 22);
  ctx.lineTo(head[0], head[1] + 22);
  ctx.closePath();
  ctx.fill();
  dot(ctx, cam[0], cam[1], 4, color);

  // Trunk angle against vertical
  ctx.setLineDash([4, 4]);
  line(
    ctx,
    [
      [hip[0], hip[1]],
      [hip[0], hip[1] - 88],
    ],
    NEUTRAL,
    1,
  );
  ctx.setLineDash([]);
  ctx.fillStyle = ACCENT_SOFT;
  ctx.beginPath();
  ctx.moveTo(...hip);
  ctx.arc(hip[0], hip[1], 52, -Math.PI / 2, -Math.PI / 2 + trunk);
  ctx.closePath();
  ctx.fill();

  // Skeleton
  line(ctx, [head, shoulder, hip, knee, foot], color, 2);
  line(ctx, [shoulder, elbow, hand], color, 2);
  ctx.fillStyle = BACKGROUND;
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(head[0], head[1], 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  for (const [x, y] of [shoulder, elbow, hand, hip, knee, foot]) {
    dot(ctx, x, y, 4, color);
  }

  ctx.font = font;
  label(ctx, alert ? "Posture alert" : "Posture", 24, 32, color);
  label(ctx, `Trunk ${Math.round((trunk * 180) / Math.PI)}°`, 24, 52, NEUTRAL);
};

/* ── TaskForge: a card crosses the board and earns XP ───────────────── */

const COLUMNS = [
  { title: "To do", x: 24 },
  { title: "Doing", x: 172 },
  { title: "Done", x: 320 },
];
const CARD_WIDTH = 120;

function taskCard(ctx: Ctx, x: number, y: number, active: boolean) {
  ctx.fillStyle = active ? ACCENT_SOFT : RAISED;
  ctx.strokeStyle = active ? ACCENT : FAINT;
  ctx.lineWidth = active ? 1.5 : 1;
  ctx.fillRect(x, y, CARD_WIDTH, 28);
  ctx.strokeRect(x, y, CARD_WIDTH, 28);
  const color = active ? ACCENT : NEUTRAL;
  line(
    ctx,
    [
      [x + 12, y + 10],
      [x + 84, y + 10],
    ],
    color,
    2,
  );
  line(
    ctx,
    [
      [x + 12, y + 18],
      [x + 52, y + 18],
    ],
    color,
    2,
  );
}

const taskforge: Draw = (ctx, t, font) => {
  const c = t % 6;
  const level = Math.floor(t / 6) % 4;
  ctx.font = font;

  COLUMNS.forEach(({ title, x }) => {
    ctx.fillStyle = SURFACE;
    ctx.fillRect(x, 12, 136, 148);
    label(ctx, title, x + 8, 28, NEUTRAL);
  });
  taskCard(ctx, COLUMNS[0].x + 8, 80, false);
  taskCard(ctx, COLUMNS[0].x + 8, 116, false);
  taskCard(ctx, COLUMNS[1].x + 8, 80, false);
  taskCard(ctx, COLUMNS[2].x + 8, 80, false);
  taskCard(ctx, COLUMNS[2].x + 8, 116, false);

  // XP bar, which fills over four tasks and then empties
  const gain = step(c, 3.7, 4.7);
  const reset = level === 3 ? 1 - step(c, 5.3, 5.9) : 1;
  const xp = ((level + gain) / 4) * reset;
  ctx.fillStyle = RAISED;
  ctx.fillRect(24, 176, 432, 8);
  ctx.fillStyle = ACCENT;
  ctx.fillRect(24, 176, 432 * xp, 8);

  const first = step(c, 0.8, 1.7);
  const second = step(c, 2.6, 3.5);
  const x = COLUMNS[0].x + 8 + 148 * (first + second);
  const lift = Math.sin(first * Math.PI) * 6 + Math.sin(second * Math.PI) * 6;
  ctx.globalAlpha = step(c, 0, 0.4) * (1 - step(c, 5.5, 5.95));
  taskCard(ctx, x, 44 - lift, true);

  ctx.globalAlpha = step(c, 3.6, 3.9) * (1 - step(c, 4.6, 5.1));
  label(ctx, "+XP", 448, 28 - step(c, 3.6, 5.1) * 6, ACCENT, "right");
  ctx.globalAlpha = 1;
};

/* ── EventsOrg MCP: a model calls tools through the server ──────────── */

const TOOLS = [
  { title: "Sheets", y: 40 },
  { title: "Maps", y: 100 },
  { title: "Weather", y: 160 },
];
const CALL_SECONDS = 2.8;

function along(pts: Vec[], p: number): Vec {
  const lengths = pts
    .slice(1)
    .map(([x, y], i) => Math.hypot(x - pts[i][0], y - pts[i][1]));
  let left = lengths.reduce((a, b) => a + b, 0) * p;
  for (let i = 0; i < lengths.length; i++) {
    if (left <= lengths[i]) {
      const q = lengths[i] ? left / lengths[i] : 0;
      return [
        mix(pts[i][0], pts[i + 1][0], q),
        mix(pts[i][1], pts[i + 1][1], q),
      ];
    }
    left -= lengths[i];
  }
  return pts[pts.length - 1];
}

function node(
  ctx: Ctx,
  text: string,
  x: number,
  y: number,
  width: number,
  heat: number,
) {
  ctx.fillStyle = SURFACE;
  ctx.fillRect(x, y - 18, width, 36);
  ctx.globalAlpha = heat;
  ctx.fillStyle = ACCENT_SOFT;
  ctx.fillRect(x, y - 18, width, 36);
  ctx.globalAlpha = 1;
  ctx.strokeStyle = heat > 0.4 ? ACCENT : NEUTRAL;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x, y - 18, width, 36);
  label(ctx, text, x + width / 2, y, TEXT, "center");
}

const eventsorg: Draw = (ctx, t, font) => {
  const c = t % CALL_SECONDS;
  const active = Math.floor(t / CALL_SECONDS) % TOOLS.length;
  const route = (y: number): Vec[] => [
    [88, 100],
    [316, 100],
    [316, y],
    [352, y],
  ];

  TOOLS.forEach(({ y }) => line(ctx, route(y), FAINT));

  const out = step(c, 0.1, 1.1);
  const back = step(c, 1.5, 2.5);
  const path = route(TOOLS[active].y);
  ctx.globalAlpha = step(c, 0, 0.3) * (1 - step(c, 2.4, 2.8));
  line(ctx, path, ACCENT);
  ctx.globalAlpha = 1;

  const progress = out - back;
  if (c > 0.1 && c < 2.5) {
    for (let k = 0; k < 5; k++) {
      const behind = (back > 0 ? 1 : -1) * k * 0.025;
      const [x, y] = along(path, clamp(progress + behind));
      ctx.globalAlpha = 1 - k / 5;
      dot(ctx, x, y, 4 - k * 0.5, ACCENT);
    }
    ctx.globalAlpha = 1;
  }

  ctx.font = font;
  node(ctx, "LLM", 24, 100, 72, 1 - step(c, 0.1, 0.5) + step(c, 2.3, 2.6));
  node(ctx, "MCP server", 168, 100, 116, 0);
  TOOLS.forEach(({ title, y }, i) =>
    node(
      ctx,
      title,
      352,
      y,
      104,
      i === active ? step(c, 0.9, 1.2) - step(c, 1.8, 2.3) : 0,
    ),
  );
};

/** Each scene, and the moment it shows when it can't move. */
const SCENES: Record<string, { draw: Draw; still: number }> = {
  taskforge: { draw: taskforge, still: 2.2 },
  "eventsorg-mcp": { draw: eventsorg, still: 1.3 },
  deskguardian: { draw: deskguardian, still: 5 },
  "basketball-cv": { draw: basketball, still: 1 },
};

export function ProjectScene({ id, paused }: { id: string; paused: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const timeRef = useRef<number | null>(null);
  const reduceMotion = useReducedMotion();
  const scene = SCENES[id];
  const still = paused || !!reduceMotion;

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx || !scene) return;

    let frame = 0;
    let last: number | null = null;
    let time = timeRef.current ?? scene.still;

    const render = () => {
      const scale = canvas.clientWidth / WIDTH;
      if (!scale) return;
      const ratio = scale * Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.round(WIDTH * ratio);
      const height = Math.round(HEIGHT * ratio);
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.clearRect(0, 0, WIDTH, HEIGHT);
      scene.draw(
        ctx,
        time,
        `${11 / Math.min(scale, 1)}px "DM Sans", sans-serif`,
      );
    };

    const tick = (now: number) => {
      // Cap the step so a background tab doesn't jump ahead when it returns
      if (last !== null) time += Math.min(now - last, 50) / 1000;
      last = now;
      render();
      frame = requestAnimationFrame(tick);
    };

    const resize = new ResizeObserver(render);
    resize.observe(canvas);
    const intersection = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      last = null;
      if (entry.isIntersecting && !still) frame = requestAnimationFrame(tick);
    });
    intersection.observe(canvas);

    return () => {
      timeRef.current = time;
      cancelAnimationFrame(frame);
      resize.disconnect();
      intersection.disconnect();
    };
  }, [scene, still]);

  if (!scene) return null;
  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      className="block aspect-[12/5] w-full border-b border-portfolio-line"
      style={{ backgroundColor: BACKGROUND }}
    />
  );
}
