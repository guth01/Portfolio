import { useEffect, useRef, useState, type PointerEvent } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";

type Region = {
  label: string;
  left: number;
  top: number;
  width: number;
  height: number;
};

/*
 * Regions are percentages of pic-2.jpeg, which isn't cropped. Remeasure them if
 * the photo changes. The pointer picks the first match, so small regions come
 * before the larger ones that contain them.
 */
const PERSON: Region = {
  label: "person",
  left: 46,
  top: 30.5,
  width: 46.5,
  height: 48.5,
};
const FACE: Region = {
  label: "Gautham Praveen",
  left: 56,
  top: 30.5,
  width: 20,
  height: 16,
};
const REGIONS: Region[] = [
  { label: "smile", left: 58, top: 41, width: 6, height: 4 },
  FACE,
  { label: "CodeChef", left: 61, top: 54.8, width: 11.5, height: 3.2 },
  { label: "mic", left: 36, top: 52.5, width: 14, height: 10.5 },
  { label: "screen", left: 10.5, top: 62.3, width: 50, height: 5.5 },
  { label: "watch", left: 75, top: 76.2, width: 5.5, height: 2.6 },
  { label: "VIT", left: 17.5, top: 73, width: 31, height: 9.5 },
  { label: "T-shirt", left: 46, top: 46.5, width: 46.5, height: 21 },
  { label: "podium", left: 1, top: 67.5, width: 82, height: 32 },
  { label: "light", left: 21, top: 9.7, width: 10, height: 3.2 },
  { label: "light", left: 69.5, top: 2.6, width: 11, height: 3.9 },
];

const EASE = [0.22, 1, 0.36, 1] as const;

const wipeIn = {
  hidden: { clipPath: "inset(100% 0% 0% 0%)" },
  visible: {
    clipPath: "inset(0% 0% 0% 0%)",
    transition: { duration: 0.9, ease: EASE },
  },
};

const contains = (r: Region, x: number, y: number) =>
  x >= r.left && x <= r.left + r.width && y >= r.top && y <= r.top + r.height;

/** The About photo. Use it inside ScrollReveal, which starts the photo's wipe. */
export function PortraitDetector() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.4 });
  const reduceMotion = useReducedMotion();
  const [region, setRegion] = useState<Region>(PERSON);

  // Once the photo is showing, find the person, then lock onto the face
  useEffect(() => {
    if (!inView) return;
    const timer = window.setTimeout(
      () => setRegion((current) => (current === PERSON ? FACE : current)),
      reduceMotion ? 0 : 2200,
    );
    return () => window.clearTimeout(timer);
  }, [inView, reduceMotion]);

  const detect = (e: PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setRegion(REGIONS.find((r) => contains(r, x, y)) ?? PERSON);
  };

  return (
    <div
      ref={ref}
      className="relative mx-auto w-full max-w-md lg:mr-0"
      onPointerMove={detect}
      onPointerDown={detect}
      onPointerLeave={(e) => {
        // On touch, keep showing what was tapped
        if (e.pointerType === "mouse") setRegion(FACE);
      }}
    >
      {/* The photo wipes in from the bottom */}
      <motion.img
        variants={reduceMotion ? undefined : wipeIn}
        src="/pic-2.jpeg"
        alt="Gautham Praveen in a CodeChef T-shirt, speaking at a VIT podium"
        width={984}
        height={1322}
        loading="lazy"
        className="h-auto w-full"
      />
      {/* Animates its box rather than a scale, so the border stays 2px wide */}
      <motion.div
        aria-hidden
        className="pointer-events-none absolute border-2 border-portfolio-accent"
        initial={false}
        animate={{
          opacity: inView ? 1 : 0,
          left: `${region.left}%`,
          top: `${region.top}%`,
          width: `${region.width}%`,
          height: `${region.height}%`,
        }}
        transition={{
          duration: reduceMotion ? 0 : 0.45,
          ease: EASE,
          // Wait for the photo to wipe in
          opacity: reduceMotion
            ? { duration: 0 }
            : { delay: 0.8, duration: 0.2 },
        }}
      >
        <span className="absolute -left-0.5 bottom-full whitespace-nowrap bg-portfolio-accent px-2 py-1 tabular-nums text-xs leading-4 text-portfolio-navy">
          {region.label}
        </span>
      </motion.div>
    </div>
  );
}
