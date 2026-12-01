# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

This is a single-page personal portfolio built on the Fusion Starter template. `AGENTS.md` covers the template's generic conventions (stack, path aliases, adding routes and endpoints). This file covers what is specific to this project, and where the two disagree, follow this file.

## Commands

`AGENTS.md` prefers pnpm, but `package-lock.json` and `pnpm-lock.yaml` are both committed, and the `build` script itself calls `npm run`. If you change dependencies, keep both lockfiles in sync. `.npmrc` sets `legacy-peer-deps=true`.

```bash
npm run dev          # Vite + Express on :8080
npm run build        # client -> dist/spa, then server -> dist/server/node-build.mjs
npm run build:client # client only (what Netlify runs)
npm start            # run the built Node server (PORT, default 3000); see known issues
npm run typecheck    # tsc, non-strict
npm test             # vitest --run
npx vitest --run client/lib/utils.spec.ts   # one test file
npx vitest --run -t "test name"             # tests matching a name
npm run format.fix   # prettier --write . (reformats the whole repo)
```

There is no linter. `typecheck` only covers `client/`, `server/`, `shared/` and the Vite configs. It does **not** check `api/` or `netlify/`.

## Server entry points

`createServer()` in `server/index.ts` builds the Express app, with full `/api/...` paths in its routes. It is mounted in four ways:

- **Dev:** `expressPlugin` in `vite.config.ts` uses it as Vite middleware.
- **Standalone Node:** `server/node-build.ts` adds static file serving and the SPA fallback.
- **Netlify:** `netlify/functions/api.ts` wraps it in `serverless-http`. `netlify.toml` redirects `/api/*` to this function.
- **Vercel:** `api/index.ts` handles every `/api/*` request except `/api/contact`.

### The contact endpoint is implemented twice

On Vercel, `vercel.json` routes `/api/contact` to `api/contact.ts`. This is a standalone function that doesn't use Express and has its own copy of the Zod schema, `escapeHtml` and the email template. Everywhere else, the endpoint is `server/routes/contact.ts`, which uses the schema in `shared/contact.ts`.

Make any change to validation, email content or response format in both handlers. Schema changes go in `shared/contact.ts`, which `ContactForm.tsx` also uses for client-side validation, **and** in the copy in `api/contact.ts`. Running the app locally never exercises `api/contact.ts`. Both handlers return the `ContactResponse` shape from `shared/contact.ts`, which `ContactForm.tsx` relies on to show errors.

Email is sent through Resend and needs `RESEND_API_KEY`, `CONTACT_EMAIL_TO` and `CONTACT_EMAIL_FROM` (see `.env.example`). If any are missing, the endpoint returns 503. These variables must also be set on the hosting platform.

## Frontend

`client/pages/Index.tsx` holds the whole site. Most of the portfolio content (`projects`, `experience`, `certifications`, `achievements`, `skillBlocks`) lives in arrays at the top of the file, so content updates usually mean editing those arrays. The first entry in `projects` is the full-width lead project. It always appears with `RetrievalPath`, an animated diagram of Cortex AI's retrieval steps, so changing the lead project means changing or removing the diagram too. The other cards get a canvas animation from `SCENES` in `ProjectScene.tsx`, matched by project `id`. If an `id` has no scene, its card has no animation. The rest of the copy, such as the hero and about text, is in the JSX. `PortraitDetector` (the About photo) uses fixed regions, not a vision model. They are percentages of `pic-2.jpeg`, so remeasure them if the photo changes. The headline is the `HEADLINE` array, and each entry stays on one line. The résumé and photos are served from `public/`; the hero's download link points to `/Resume-Gautham.pdf`.

**Sections and navigation:** navigation scrolls to section `id`s on the page instead of using routes. When you add, rename or reorder a section, update its `id` in `Index.tsx` along with `SECTIONS` and `NAV_LINKS` in `client/components/Header.tsx`. `SECTIONS` must follow page order, because `useActiveSection` picks the last listed section whose top has been scrolled past. Labels can differ from ids (the `contacts` section is labelled "Contact"). Scroll to a section with `goToSection` from `client/lib/scroll.ts`.

**Animation:** animations use Framer Motion. `MotionConfig` in `App.tsx` and the smooth-scroll rule in `global.css` both respect reduced motion, so don't pass `behavior: "smooth"` in JavaScript. `NeighborField` (hero background) and `ProjectScene` draw on canvas, so `MotionConfig` doesn't affect them. Any new canvas animation must check `useReducedMotion` itself, draw a still frame when it's on, and stop when off screen. The "Pause animations" button controls the project scenes. For staggered scroll animations, wrap each animated child of `ScrollReveal` in `ScrollRevealItem`.

**Hero photo:** `ParticlePortrait` shows `pic1-cutout.webp`, a transparent 4:5 cutout made from `pic1.jpeg`, in front of an orange square. The light edge on the shirt and the loose dots at the bottom are part of the image. The cursor pushes about 90,000 dots, and only grid cells with some of the cutout in them get one. `client/lib/particles.ts` does this with three.js and runs the springs on the graphics card. Only import it dynamically, so three.js stays out of the main bundle. The plain photo shows whenever the dots are idle. three.js doesn't load on touchscreens, with reduced motion or with data saver on. The photo also stays if WebGL can't run the effect or it runs slowly. `ASPECT` must match the cutout's shape. If the cutout changes, adjust `COLUMNS` and `ROWS` to keep about 90,000 dots, and keep the grid's cells square. Still tiles must not overlap, because that thickens see-through edges such as hair. `NeighborField` ignores the pointer over `data-own-pointer` elements.

**Styling:** the site has a cool dark theme with one orange accent, three fonts and square corners. Don't add more colours or fonts.
- **Colours:** these are set in `client/global.css`. Section backgrounds are `--navy` (#1B2738) and `--charcoal` (#11161F). Cards and secondary buttons are `--surface` (#1E293B). Card borders, dividers, the active nav link and the secondary button hover are `--line` (#2B3B52). Headings and body text are `--text` (#F8FAFC), and captions and other secondary text are `--muted-text` (#94A3B8). `--orange` (#ED8936) is for primary buttons, detection frames and corner marks, the active parts of animations and the skills graph, and small highlights. `--orange-hover` is the primary button's hover colour.
- **Contrast:** text needs at least 4.5:1. Text on orange must be navy, because off-white only reaches 2.4:1. Don't put orange or muted text on `--line`, where both fall just short. Form fields use the lighter `--input` border because `--line` doesn't reach 3:1.
- **Tones:** `.tone-navy` (the default) and `.tone-charcoal` only change the section background, which is `portfolio-bg` in Tailwind. Cards look the same in both.
- **Bands:** `.band` extends a section's background to both window edges and needs `overflow-x-clip` on the page wrapper. `band` in `Index.tsx` also adds `.band-divided`, a 1px line where the background changes. Use `bandEnd` for a section that shares the tone of the one above.
- **Fonts:** Syne (`font-display`) is for `h1` to `h3`, DM Sans (`font-sans`) is for everything else, and Yellowtail, a cursive font, is used only through the `.script` class. Use `.script` only for the hero intro, the About signature and the Contact line. Set the families in `global.css` and load them in `index.html`. Syne's numerals are old-style, so use `font-sans` for headings with numbers. Use `tabular-nums` for dates.
- **Hard-coded colours:** `ProjectScene.tsx`, `NeighborField.tsx` and `RetrievalPath.tsx` repeat the palette because canvas and SVG artwork doesn't read the variables. The shadcn/ui components use the HSL variables in `global.css`. A palette change must cover all of these. `SURFACE` in `RetrievalPath.tsx` and `BACKGROUND` in `ProjectScene.tsx` must match `--charcoal`.
- Shared button, link and container classes are in `global.css`.
- `rounded-sm`, `rounded-md` and `rounded-lg` are set to `0`, so they have no visible effect.

**Skills graph:** `SkillGraph.tsx` draws the skills with `react-force-graph-2d`, which is imported dynamically to keep it out of the main bundle. Keep it that way. The skills come from `skillBlocks` in `Index.tsx`. Links to projects come from matching `tags`, and `otherSkillUses` covers work experience and names that don't match. Only add links that the site's content supports. `relatedSkills` is for general facts about how the tools relate, not where they were used. List each pair once. These links are dotted, don't affect the layout, and only show when both skills are in view. The canvas is hidden from screen readers, which get `SkillList` instead, and everyone sees that list if the graph can't load. Dragging is off on touchscreens, and a `touch-action` rule in `global.css` keeps the page scrollable. Below 700px of graph width, it shows one group at a time.

**Toasts:** both the Radix and Sonner toasters are mounted in `App.tsx`. The contact form uses Sonner (`import { toast } from "sonner"`).

## Known issues

- `npm start` fails with Express 5 because `app.get("*")` in `server/node-build.ts` is no longer a valid route pattern. Express 5 needs a named wildcard, such as `/{*splat}`. Dev, Vercel and Netlify don't use this file.
