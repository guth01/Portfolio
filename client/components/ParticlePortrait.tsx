import { useEffect, useRef } from "react";
import { useReducedMotion } from "framer-motion";

/** Waits until the page has loaded and the browser has nothing urgent to do. */
function whenIdle(run: () => void) {
  let idle = 0;
  let timer = 0;
  const schedule = () => {
    // Safari doesn't have requestIdleCallback
    if ("requestIdleCallback" in window) {
      idle = window.requestIdleCallback(run, { timeout: 3000 });
    } else {
      timer = globalThis.setTimeout(run, 1000) as unknown as number;
    }
  };
  if (document.readyState === "complete") schedule();
  else window.addEventListener("load", schedule, { once: true });

  return () => {
    window.removeEventListener("load", schedule);
    if (idle) window.cancelIdleCallback(idle);
    clearTimeout(timer);
  };
}

/**
 * The hero photo, which breaks into dots around the cursor. It stays a plain
 * photo, and three.js never loads, on touchscreens, with reduced motion or with
 * data saver on. It's also a plain photo if the effect can't run smoothly.
 */
export function ParticlePortrait() {
  const boxRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const box = boxRef.current;
    const image = imageRef.current;
    const hasMouse = window.matchMedia(
      "(hover: hover) and (pointer: fine)",
    ).matches;
    const saveData = (
      navigator as Navigator & { connection?: { saveData?: boolean } }
    ).connection?.saveData;
    if (!box || !image || reduceMotion || !hasMouse || saveData) return;

    let cancelled = false;
    let destroy: (() => void) | undefined;

    const start = async () => {
      const [{ createParticles }] = await Promise.all([
        import("@/lib/particles"),
        image.decode(),
      ]);
      if (!cancelled) destroy = createParticles(box, image);
    };
    const cancelIdle = whenIdle(() => {
      start().catch(() => {
        // The photo is already showing, so there's nothing to recover
      });
    });

    return () => {
      cancelled = true;
      cancelIdle();
      destroy?.();
    };
  }, [reduceMotion]);

  return (
    // will-change keeps everything in one layer. Without it, the photo or square
    // can shift by a pixel when the canvas appears at 125% or 150% scaling.
    <div
      ref={boxRef}
      data-own-pointer
      className="relative mx-auto aspect-[4/5] w-full max-w-md lg:ml-auto lg:mr-0 lg:max-w-[min(100%,calc((100svh-8rem)*0.8))]"
    >
      {/* Sits behind the cutout, and shows through when the dots scatter */}
      <div
        aria-hidden
        className="absolute left-[17%] top-[3.5%] aspect-square w-[66%] bg-portfolio-accent"
      />
      <img
        ref={imageRef}
        src="/pic1-cutout.webp"
        alt="Gautham Praveen smiling, wearing a dark navy shirt"
        width={840}
        height={1050}
        className="relative h-full w-full"
      />
    </div>
  );
}
