import { useEffect, useRef, type RefObject } from "react";
import { useReducedMotion } from "framer-motion";

/*
 * Hero background: a field of points running a real k-nearest-neighbor search.
 * The pointer is the query. On load the query sweeps across once, then waits.
 * The loop stops whenever nothing is moving or the hero is off screen.
 */

const K = 12;
const SPACING = 36;
/** Points within this distance of the query brighten and grow. */
const REACH = 280;
const SWEEP_MS = 3200;
const ORANGE = "237, 137, 54";
const TEXT = "248, 250, 252";

type Point = {
  x: number;
  y: number;
  heat: number;
  quiet: boolean;
};

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** Small seeded generator, so the field looks the same on every visit. */
function seeded(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
}

type NeighborFieldProps = {
  className?: string;
  /** Points behind this element are drawn fainter so its text stays readable. */
  quietRef: RefObject<HTMLElement>;
};

export function NeighborField({ className, quietRef }: NeighborFieldProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    let width = 0;
    let height = 0;
    let points: Point[] = [];
    let frame = 0;
    let visible = true;
    let sweepStart: number | null = null;
    let sweeping = !reduceMotion;
    const query = { x: 0, y: 0 };
    const target = { x: 0, y: 0 };

    // When the layout stacks, stay in the empty strip above the headline
    const stacked = () => width < 1024;
    const restPosition = () =>
      stacked()
        ? { x: width * 0.8, y: 24 }
        : { x: width * 0.5, y: height * 0.14 };

    const nearest = () =>
      new Set(
        points
          .map((p) => ({ p, d: (p.x - query.x) ** 2 + (p.y - query.y) ** 2 }))
          .sort((a, b) => a.d - b.d)
          .slice(0, K)
          .map(({ p }) => p),
      );

    const draw = () => {
      ctx.clearRect(0, 0, width, height);

      for (const p of points) {
        if (p.heat < 0.01) continue;
        ctx.strokeStyle = `rgba(${ORANGE}, ${p.heat * (p.quiet ? 0.2 : 0.6)})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(query.x, query.y);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
      }

      for (const p of points) {
        const near = clamp01(
          1 - Math.hypot(p.x - query.x, p.y - query.y) / REACH,
        );
        const base = p.quiet ? 0.12 : 0.3 + near * 0.6;
        const grow = p.quiet ? 0 : near * 0.9;
        ctx.fillStyle =
          p.heat > 0.01
            ? `rgba(${ORANGE}, ${Math.max(base, p.heat * (p.quiet ? 0.4 : 1))})`
            : `rgba(${TEXT}, ${base})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 1.5 + grow + p.heat * 2.25, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.strokeStyle = `rgba(${TEXT}, 0.9)`;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(query.x - 5, query.y - 5, 10, 10);
    };

    const tick = (now: number) => {
      frame = 0;
      if (sweeping) {
        sweepStart ??= now;
        const t = Math.min(1, (now - sweepStart) / SWEEP_MS);
        const eased = t * t * (3 - 2 * t);
        const rest = restPosition();
        target.x = width * 0.04 + (rest.x - width * 0.04) * eased;
        const swing = stacked() ? 0 : height * 0.3;
        target.y = rest.y + Math.sin((1 - eased) * Math.PI * 2) * swing;
        if (t === 1) sweeping = false;
      }

      query.x += (target.x - query.x) * 0.2;
      query.y += (target.y - query.y) * 0.2;

      let moving =
        sweeping ||
        Math.abs(target.x - query.x) + Math.abs(target.y - query.y) > 0.2;
      const hits = nearest();
      for (const p of points) {
        const goal = hits.has(p) ? 1 : 0;
        p.heat += (goal - p.heat) * 0.14;
        if (Math.abs(goal - p.heat) > 0.01) moving = true;
        else p.heat = goal;
      }

      draw();
      if (moving) wake();
    };

    const wake = () => {
      if (!frame && visible && !reduceMotion) {
        frame = requestAnimationFrame(tick);
      }
    };

    const layout = () => {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const previousWidth = width;
      width = rect.width;
      height = rect.height;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const quiet = quietRef.current?.getBoundingClientRect();
      const random = seeded(7);
      points = [];
      for (let y = SPACING / 2; y < height; y += SPACING) {
        for (let x = SPACING / 2; x < width; x += SPACING) {
          const px = x + (random() - 0.5) * SPACING * 0.9;
          const py = y + (random() - 0.5) * SPACING * 0.9;
          const vx = px + rect.left;
          const vy = py + rect.top;
          points.push({
            x: px,
            y: py,
            heat: 0,
            quiet:
              !!quiet &&
              vx > quiet.left - 16 &&
              vx < quiet.right + 16 &&
              vy > quiet.top - 16 &&
              vy < quiet.bottom + 16,
          });
        }
      }

      if (previousWidth === 0 || previousWidth !== width) {
        Object.assign(target, restPosition());
        Object.assign(
          query,
          sweeping ? { x: width * 0.04, y: target.y } : target,
        );
      }
      if (reduceMotion) {
        const hits = nearest();
        for (const p of points) p.heat = hits.has(p) ? 1 : 0;
        draw();
      } else {
        wake();
      }
    };

    const onPointer = (e: PointerEvent) => {
      if (!visible) return;
      // The photo has its own cursor effect
      if (e.target instanceof Element && e.target.closest("[data-own-pointer]"))
        return;
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      if (x < 0 || y < 0 || x > rect.width || y > rect.height) return;
      sweeping = false;
      target.x = x;
      target.y = y;
      wake();
    };

    const resize = new ResizeObserver(layout);
    resize.observe(canvas);
    if (quietRef.current) resize.observe(quietRef.current);

    const intersection = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) {
        wake();
      } else {
        cancelAnimationFrame(frame);
        frame = 0;
      }
    });
    intersection.observe(canvas);

    if (!reduceMotion) {
      window.addEventListener("pointermove", onPointer, { passive: true });
      window.addEventListener("pointerdown", onPointer, { passive: true });
    }

    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      intersection.disconnect();
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("pointerdown", onPointer);
    };
  }, [quietRef, reduceMotion]);

  return <canvas ref={canvasRef} aria-hidden className={className} />;
}
