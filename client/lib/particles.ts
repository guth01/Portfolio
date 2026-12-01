import {
  BufferAttribute,
  BufferGeometry,
  FloatType,
  LinearFilter,
  Mesh,
  NearestFilter,
  NoBlending,
  OrthographicCamera,
  PlaneGeometry,
  Points,
  Scene,
  ShaderMaterial,
  Texture,
  Vector2,
  WebGLRenderer,
  WebGLRenderTarget,
} from "three";

/*
 * The hero cutout as about 90,000 dots on springs. Import this file
 * dynamically, because it pulls in three.js.
 *
 * The springs run on the graphics card. A texture holds each dot's offset from
 * home (xy) and its velocity (zw). Positions use photo units: the photo is
 * 1 tall, ASPECT wide, and starts at the bottom left. Only grid cells with some
 * of the cutout in them get a dot.
 *
 * At rest the dots are square tiles that add up to the full-resolution cutout,
 * so swapping between the canvas and the real <img> can't be seen. The <img>
 * shows, and nothing is drawn, whenever the dots are idle.
 */

/** Matches the cutout, which is 4:5. */
const ASPECT = 0.8;
/** The cutout fills about 40% of this grid. */
const COLUMNS = 424;
const ROWS = 530;
/** Room around the photo for dots to fly into, in CSS pixels. */
const MARGIN = 64;

const STEP = 1 / 120;
const MAX_STEPS = 5;
/** How long the dots get to spring home before drawing stops, in seconds. */
const SETTLE = 3;
/** The push fades once the cursor has been still for this long, in seconds. */
const STILL = 0.3;

const DEMO_SECONDS = 1.8;
const DEMO_FROM = new Vector2(-0.05, 0.1);
const DEMO_TO = new Vector2(0.85, 0.5);

/** Give up if this many frames in a row average slower than SLOW_FRAME. */
const SAMPLE_FRAMES = 60;
const SLOW_FRAME = 0.036;

const simVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const simFragment = /* glsl */ `
  uniform sampler2D uState;
  uniform vec2 uFrom;
  uniform vec2 uTo;
  uniform vec2 uDrag;
  uniform float uPush;
  varying vec2 vUv;

  const float RADIUS = 0.13;

  float random(vec2 p) {
    return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
  }

  void main() {
    vec4 state = texture2D(uState, vUv);
    vec2 offset = state.xy;
    vec2 velocity = state.zw;
    float a = random(vUv);
    float b = random(vUv + 0.37);

    // Push away from the line the cursor moved along, so quick moves leave no gaps
    vec2 place = vUv * vec2(${ASPECT}, 1.0) + offset;
    vec2 path = uTo - uFrom;
    float along = clamp(dot(place - uFrom, path) / max(dot(path, path), 1e-6), 0.0, 1.0);
    vec2 away = place - (uFrom + path * along);
    float d = length(away);
    float strength = (1.0 - smoothstep(0.0, RADIUS, d)) * uPush;

    float turn = (b - 0.5) * 1.6;
    vec2 direction = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * away / max(d, 1e-4);
    vec2 force = (direction * (8.0 + 14.0 * a) + uDrag * 5.0) * strength;
    force -= offset * mix(40.0, 80.0, b);
    force -= velocity * mix(6.0, 10.0, a);

    velocity += force * ${STEP};
    offset += velocity * ${STEP};
    gl_FragColor = vec4(offset, velocity);
  }
`;

const dotVertex = /* glsl */ `
  uniform sampler2D uState;
  uniform vec2 uPhoto;
  uniform vec2 uCanvas;
  uniform vec2 uOrigin;
  varying vec2 vHome;
  varying float vRound;
  varying float vFade;
  varying vec2 vCell;
  varying vec2 vOffset;
  varying float vSpread;

  void main() {
    vec2 offset = texture2D(uState, position.xy).xy;
    float moved = length(offset);
    float cell = uPhoto.y / ${ROWS}.0;
    // Only dots that have moved turn round. Round dots in their home grid don't
    // line up with the screen's pixels, which shows as a plaid pattern.
    vRound = smoothstep(0.001, 0.012, moved);

    // Tiles overlap slightly at rest, so there are no gaps between them
    float size = mix(cell + 3.0, cell * mix(1.3, 2.1, smoothstep(0.0, 0.04, moved)), vRound);
    vec2 place = uOrigin + (position.xy + offset / vec2(${ASPECT}, 1.0)) * uPhoto;
    vec2 edge = min(place, uCanvas - place);

    vHome = position.xy;
    vCell = floor(position.xy * vec2(${COLUMNS}.0, ${ROWS}.0));
    vOffset = offset / vec2(${ASPECT}, 1.0);
    // Once a tile moves, it grows slightly to hide the gaps around it
    vSpread = smoothstep(0.0, 0.0006, moved) / cell;
    vFade = smoothstep(0.0, uOrigin.x * 0.5, min(edge.x, edge.y));
    gl_PointSize = size;
    gl_Position = vec4(place / uCanvas * 2.0 - 1.0, 0.0, 1.0);
  }
`;

const dotFragment = /* glsl */ `
  uniform sampler2D uImage;
  uniform vec2 uPhoto;
  uniform vec2 uOrigin;
  varying vec2 vHome;
  varying float vRound;
  varying float vFade;
  varying vec2 vCell;
  varying vec2 vOffset;
  varying float vSpread;

  void main() {
    // A tile shows its piece of the photo, and a dot is a single colour
    vec2 point = vec2(gl_PointCoord.x, 1.0 - gl_PointCoord.y) - 0.5;
    vec2 onTile = (gl_FragCoord.xy - uOrigin) / uPhoto - vOffset;
    vec2 at = mix(onTile, vHome, vRound);
    if (vRound == 0.0) {
      // Worked out from the screen pixel, so each one belongs to exactly one
      // tile. Overlaps would thicken see-through edges such as hair.
      vec2 inCell = onTile * vec2(${COLUMNS}.0, ${ROWS}.0) - vCell;
      if (any(lessThan(inCell, vec2(-vSpread))) ||
          any(greaterThanEqual(inCell, vec2(1.0 + vSpread)))) discard;
    }
    if (at.x < 0.0 || at.y < 0.0 || at.x > 1.0 || at.y > 1.0) discard;

    float circle = 1.0 - smoothstep(0.7, 1.0, length(point) * 2.0);
    float alpha = mix(1.0, circle, vRound) * vFade;
    vec4 color = texture2D(uImage, at);
    gl_FragColor = vec4(color.rgb, color.a * alpha);
  }
`;

/** Finds the grid cells, counted from the bottom left, with some of the cutout in them. */
function findFilledCells(image: HTMLImageElement) {
  const { naturalWidth: width, naturalHeight: height } = image;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("Couldn't read the photo");
  ctx.drawImage(image, 0, 0);
  const { data } = ctx.getImageData(0, 0, width, height);

  const columnAt = (x: number) =>
    Math.floor(((Math.min(width - 1, Math.max(0, x)) + 0.5) / width) * COLUMNS);
  const rowAt = (y: number) =>
    ROWS -
    1 -
    Math.floor(((Math.min(height - 1, Math.max(0, y)) + 0.5) / height) * ROWS);

  // Smoothing spreads each pixel into its neighbors, so mark their cells too
  const marked = new Uint8Array(COLUMNS * ROWS);
  for (let y = 0; y < height; y++) {
    const below = rowAt(y + 1) * COLUMNS;
    const above = rowAt(y - 1) * COLUMNS;
    for (let x = 0; x < width; x++) {
      if (!data[(y * width + x) * 4 + 3]) continue;
      const left = columnAt(x - 1);
      const right = columnAt(x + 1);
      marked[below + left] = 1;
      marked[below + right] = 1;
      marked[above + left] = 1;
      marked[above + right] = 1;
    }
  }

  const cells: number[] = [];
  marked.forEach((isMarked, cell) => {
    if (isMarked) cells.push(cell);
  });
  return cells;
}

/**
 * Starts the effect and returns a function that removes it. `box` holds the
 * photo and takes the pointer events. Throws if the browser can't run it.
 */
export function createParticles(box: HTMLElement, image: HTMLImageElement) {
  const renderer = new WebGLRenderer({
    alpha: true,
    antialias: false,
    depth: false,
    // Throws instead of falling back to slow software drawing
    failIfMajorPerformanceCaveat: true,
  });
  const canvas = renderer.domElement;
  if (!renderer.extensions.has("EXT_color_buffer_float")) {
    renderer.dispose();
    renderer.forceContextLoss();
    throw new Error("Float render targets aren't supported");
  }
  // Sizes are set in canvas pixels, because three.js rounds them down
  renderer.setPixelRatio(1);
  renderer.setClearColor(0x000000, 0);
  renderer.autoClear = false;

  canvas.setAttribute("aria-hidden", "true");
  Object.assign(canvas.style, {
    position: "absolute",
    maxWidth: "none",
    pointerEvents: "none",
    visibility: "hidden",
  });
  box.append(canvas);

  const texture = new Texture(image);
  texture.minFilter = LinearFilter;
  texture.generateMipmaps = false;
  texture.needsUpdate = true;

  const createTarget = () =>
    new WebGLRenderTarget(COLUMNS, ROWS, {
      type: FloatType,
      minFilter: NearestFilter,
      magFilter: NearestFilter,
      depthBuffer: false,
    });
  let current = createTarget();
  let next = createTarget();

  const camera = new OrthographicCamera();
  const simMaterial = new ShaderMaterial({
    vertexShader: simVertex,
    fragmentShader: simFragment,
    blending: NoBlending,
    depthTest: false,
    depthWrite: false,
    uniforms: {
      uState: { value: current.texture },
      uFrom: { value: new Vector2() },
      uTo: { value: new Vector2() },
      uDrag: { value: new Vector2() },
      uPush: { value: 0 },
    },
  });
  const plane = new PlaneGeometry(2, 2);
  const quad = new Mesh(plane, simMaterial);
  quad.frustumCulled = false;
  const simScene = new Scene().add(quad);

  const filled = findFilledCells(image);
  const homes = new Float32Array(filled.length * 3);
  filled.forEach((cell, i) => {
    homes[i * 3] = ((cell % COLUMNS) + 0.5) / COLUMNS;
    homes[i * 3 + 1] = (Math.floor(cell / COLUMNS) + 0.5) / ROWS;
  });
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(homes, 3));
  const dotMaterial = new ShaderMaterial({
    vertexShader: dotVertex,
    fragmentShader: dotFragment,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    uniforms: {
      uState: { value: current.texture },
      uImage: { value: texture },
      uPhoto: { value: new Vector2(1, 1) },
      uCanvas: { value: new Vector2(1, 1) },
      uOrigin: { value: new Vector2() },
    },
  });
  const points = new Points(geometry, dotMaterial);
  points.frustumCulled = false;
  const dotScene = new Scene().add(points);

  const sim = simMaterial.uniforms;
  const dots = dotMaterial.uniforms;
  const pointer = new Vector2();
  const lastPointer = new Vector2();

  let frame = 0;
  let last: number | null = null;
  let leftover = 0;
  let hovering = false;
  let visible = false;
  let demo: number | null = 0;
  let sinceMove = Infinity;
  let sampleCount = 0;
  let sampleTime = 0;
  let destroyed = false;

  const showDots = (show: boolean) => {
    canvas.style.visibility = show ? "visible" : "hidden";
    image.style.opacity = show ? "0" : "";
  };

  const clearState = () => {
    for (const target of [current, next]) {
      renderer.setRenderTarget(target);
      renderer.clear();
    }
    renderer.setRenderTarget(null);
  };

  const simulate = () => {
    sim.uState.value = current.texture;
    renderer.setRenderTarget(next);
    renderer.render(simScene, camera);
    [current, next] = [next, current];
  };

  const draw = () => {
    dots.uState.value = current.texture;
    renderer.setRenderTarget(null);
    renderer.clear();
    renderer.render(dotScene, camera);
  };

  /** Goes back to the plain photo and stops drawing. */
  const rest = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    last = null;
    leftover = 0;
    sinceMove = Infinity;
    clearState();
    showDots(false);
  };

  const isTooSlow = (elapsed: number) => {
    // A long gap means the tab was in the background
    if (elapsed > 0.25) {
      sampleCount = 0;
      sampleTime = 0;
      return false;
    }
    sampleCount++;
    sampleTime += elapsed;
    if (sampleCount < SAMPLE_FRAMES) return false;
    const average = sampleTime / sampleCount;
    sampleCount = 0;
    sampleTime = 0;
    return average > SLOW_FRAME;
  };

  const tick = (now: number) => {
    frame = 0;
    const elapsed = last === null ? STEP : (now - last) / 1000;
    if (last !== null && isTooSlow(elapsed)) {
      destroy();
      return;
    }
    last = now;
    const delta = Math.min(elapsed, STEP * MAX_STEPS);

    if (demo !== null) {
      const starting = demo === 0;
      demo += delta;
      const t = Math.min(1, demo / DEMO_SECONDS);
      pointer.lerpVectors(DEMO_FROM, DEMO_TO, t * t * (3 - 2 * t));
      if (starting) lastPointer.copy(pointer);
      sinceMove = 0;
      if (t === 1) demo = null;
    } else {
      sinceMove += delta;
    }

    const push = Math.max(0, 1 - Math.max(0, sinceMove - STILL) / STILL);
    sim.uFrom.value.copy(lastPointer);
    sim.uTo.value.copy(pointer);
    sim.uDrag.value
      .subVectors(pointer, lastPointer)
      .divideScalar(Math.max(delta, STEP))
      .clampLength(0, 3);
    sim.uPush.value = hovering || demo !== null ? push : 0;
    lastPointer.copy(pointer);

    leftover += delta;
    while (leftover >= STEP) {
      simulate();
      leftover -= STEP;
    }

    if (sinceMove > SETTLE) {
      rest();
      return;
    }
    draw();
    showDots(true);
    frame = requestAnimationFrame(tick);
  };

  const wake = () => {
    if (frame || !visible || destroyed) return;
    last = null;
    sampleCount = 0;
    sampleTime = 0;
    frame = requestAnimationFrame(tick);
  };

  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    const rect = box.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * ASPECT;
    const y = 1 - (e.clientY - rect.top) / rect.height;
    // Browsers can repeat the event when the page changes under a still cursor
    if (hovering && x === pointer.x && y === pointer.y) return;
    pointer.set(x, y);
    // Start a new path on entry, or the dots would be swept from the old position
    if (!hovering) lastPointer.copy(pointer);
    hovering = true;
    demo = null;
    sinceMove = 0;
    wake();
  };

  const onLeave = () => {
    hovering = false;
  };

  const onLost = () => destroy();

  const resize = new ResizeObserver(() => {
    const rect = box.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    // Browsers round images to whole screen pixels, so do the same here. The
    // box has its own layer, so these only need to line up within it.
    const screen = window.devicePixelRatio || 1;
    const snap = (value: number) => Math.round(value * screen) / screen;
    const width = snap(rect.width);
    const height = snap(rect.height);
    const margin = snap(MARGIN);

    const ratio = Math.min(screen, 2);
    const canvasWidth = Math.round((width + margin * 2) * ratio);
    const canvasHeight = Math.round((height + margin * 2) * ratio);
    renderer.setSize(canvasWidth, canvasHeight, false);
    Object.assign(canvas.style, {
      left: `${-margin}px`,
      top: `${-margin}px`,
      width: `${width + margin * 2}px`,
      height: `${height + margin * 2}px`,
    });
    dots.uPhoto.value.set(width, height).multiplyScalar(ratio);
    dots.uCanvas.value.set(canvasWidth, canvasHeight);
    // Measured from the bottom left
    dots.uOrigin.value.setScalar(margin * ratio);
    if (frame) draw();
  });

  const intersection = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (!visible) rest();
    else if (demo !== null) wake();
  });

  function destroy() {
    if (destroyed) return;
    destroyed = true;
    cancelAnimationFrame(frame);
    resize.disconnect();
    intersection.disconnect();
    box.removeEventListener("pointermove", onMove);
    box.removeEventListener("pointerleave", onLeave);
    canvas.removeEventListener("webglcontextlost", onLost);
    showDots(false);
    canvas.remove();
    current.dispose();
    next.dispose();
    texture.dispose();
    plane.dispose();
    geometry.dispose();
    simMaterial.dispose();
    dotMaterial.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  }

  clearState();
  // Compile and upload everything now, so the first movement doesn't stutter
  simulate();
  draw();

  resize.observe(box);
  intersection.observe(box);
  box.addEventListener("pointermove", onMove, { passive: true });
  box.addEventListener("pointerleave", onLeave);
  canvas.addEventListener("webglcontextlost", onLost);

  return destroy;
}
