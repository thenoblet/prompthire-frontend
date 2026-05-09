# PromptHire — Port to React + Vite (Aptiveon-mirror)

**Date:** 2026-05-09
**Status:** Approved (design phase). Implementation plan not yet written.

## 1. Context and goal

`prompthire/PromptHire.html` is a single 806-line static HTML file with a large inline `<style>` block and an inline `<script>` block. The page has a marketing top (nav, hero, "pitch" readme aside) and a working interactive feature: enter a job title, generate three role-specific interview screening questions, with empty / loading / error / results states. The original calls `window.claude.complete(prompt)` (the Claude artifact runtime) — that runtime does not exist outside Claude.ai.

The goal is to port PromptHire into a Vite-based React 19 + TypeScript SPA whose toolchain, file layout, and styling architecture mirror the sibling project at `~/personal/projects/aptiveon/website`. The two sites already share the same design tokens (colors, fonts, scale), so this is a direct adoption of aptiveon's idiom rather than a fresh design system.

The `window.claude.complete` call is replaced with a same-origin `POST /api/generate` call to a separate FastAPI service that will be built as its own project.

### Out of scope

- The FastAPI backend itself. This spec only fixes the HTTP contract the frontend will call.
- Authentication, rate limiting, analytics, persistence between page loads.
- Multi-page support / additional routes.
- Visual redesign. The port preserves the existing PromptHire look.

## 2. Approach (chosen)

**Aptiveon-mirror, single-page.** The Vite project mirrors aptiveon's toolchain (React 19, Vite 6, Tailwind v4 via `@tailwindcss/vite`, TypeScript, Vitest, ESLint, Prettier, Dockerfile, nginx.conf, GitHub Actions). It mirrors aptiveon's styles architecture: `tokens.css` (`@theme`) → `base.css` → component CSS files → page CSS files, all imported by `src/styles/index.css`. JSX uses Tailwind utilities for the easy structural cases and CSS files for blocks utilities cannot express (pseudo-elements, complex selectors, keyframes).

Differences from aptiveon:

- **No `react-router-dom`.** PromptHire is a single page; `App.tsx` renders `<Layout><Home /></Layout>` directly. Adding the router later is mechanical.
- **No `SplashScreen`, no `lib/imagery.ts`.** Not needed for the single landing page.
- New folder `src/sections/` for the three large sub-units of the home page (Hero, Generator, Output). They are not routes, so they do not belong in `pages/`.
- New `src/lib/generator.ts` for the API client.
- A Vite dev proxy maps `/api` → `http://localhost:8000` so local development calls the FastAPI service same-origin.

Two approaches were considered and rejected: adding `react-router-dom` for parity (over-engineering for one page), and a CSS-file-heavy port that uses fewer Tailwind utilities (defer; we'll naturally end up there if utilities prove awkward).

## 3. Project layout

```
prompthire/
├─ .github/workflows/                  # adapted from aptiveon, image retagged
├─ .claude/                            # existing, untouched
├─ legacy/
│  └─ PromptHire.html                  # original moved here, untouched
├─ public/                             # empty initially (no images yet)
├─ src/
│  ├─ App.tsx                          # <Layout><Home /></Layout>
│  ├─ main.tsx                         # createRoot, imports './styles/index.css'
│  ├─ vite-env.d.ts
│  ├─ components/
│  │  ├─ layout/{Layout,Navbar,Footer}.tsx
│  │  └─ ui/{Button,Container,Crumb}.tsx   # primitives reused across sections
│  ├─ pages/
│  │  └─ Home.tsx
│  ├─ sections/
│  │  ├─ Hero.tsx
│  │  ├─ Generator.tsx
│  │  └─ Output.tsx                    # renders Empty | Loading | Error | Results
│  ├─ hooks/
│  │  ├─ useElapsed.ts
│  │  └─ usePrefersReducedMotion.ts    # ported from aptiveon
│  ├─ lib/
│  │  ├─ generator.ts                  # real API client
│  │  └─ generator.mock.ts             # tests / offline dev only, not bundled
│  ├─ styles/
│  │  ├─ index.css
│  │  ├─ tokens.css                    # copied from aptiveon
│  │  ├─ base.css                      # copied from aptiveon
│  │  ├─ components/
│  │  │  ├─ wordmark.css
│  │  │  ├─ navbar.css
│  │  │  ├─ footer.css
│  │  │  ├─ button.css
│  │  │  └─ crumb.css
│  │  └─ pages/
│  │     └─ home.css
│  └─ test/setup.ts
├─ index.html                          # adapted from aptiveon's; new title + meta
├─ package.json                        # same deps as aptiveon, minus react-router-dom
├─ vite.config.ts                      # plugins: react, tailwindcss; @ alias; /api proxy
├─ vitest.config.ts                    # copied verbatim
├─ tsconfig.json / .app.json / .node.json   # copied verbatim
├─ eslint.config.js                    # copied verbatim
├─ .prettierrc.json / .prettierignore  # copied verbatim
├─ Dockerfile                          # copied verbatim
├─ nginx.conf                          # copied verbatim (see §7 for /api routing)
├─ CLAUDE.md                           # adapted from aptiveon
└─ .gitignore                          # copied verbatim
```

The `uploads/` tree extracted from the original zip is unrelated reference material (it contains aptiveon HTML, not PromptHire content) and will be deleted as part of the implementation.

## 4. Styling architecture

### Tokens

Copy aptiveon's `src/styles/tokens.css` verbatim into `src/styles/tokens.css`. The PromptHire HTML's CSS variables (`--paper`, `--ink`, `--orange`, `--cobalt`, `--moss`, `--sans`, `--mono`, etc.) are a strict subset of aptiveon's `@theme` block, so adopting aptiveon's tokens incurs zero translation work. Tailwind v4 reads `@theme` to generate utility classes (`bg-paper`, `text-ink`, `border-rule`, etc.).

### Base resets

Copy aptiveon's `src/styles/base.css` verbatim. Body font, smooth scroll, selection color, default link colors all match.

### `src/styles/index.css` import order

```css
@import 'tailwindcss';

@import './tokens.css';
@import './base.css';

@import './components/wordmark.css';
@import './components/navbar.css';
@import './components/footer.css';
@import './components/button.css';
@import './components/crumb.css';

@import './pages/home.css';
```

### Per-block split policy

- **Tailwind utilities in JSX** for layout, spacing, typography sizing, basic flex/grid, and simple token-based colors.
- **Component CSS file** when the source uses pseudo-elements, complex `::before / ::after`, intricate gradients, keyframes, or selectors that would fight utility composition. The `.crumb`, `.nav`, `.wordmark` blocks fall here.
- **`pages/home.css`** absorbs section-specific blocks: `.hero` and `.pitch` aside (the readme card with `.row`/`.arr`), `.gen` form chrome, `.qlist`/`.q` result cards, `.sk-bar` skeleton bars and `loading-bar` keyframes, error/empty state cards. These have nested selectors and animation that hand-translating to utilities would be lossy.

Net effect: all 806 lines of inline CSS land in two layers — global tokens reused from aptiveon, plus ~5 component CSS files and one `home.css`.

## 5. Component breakdown and state ownership

```
<App>
  <Layout>                                  components/layout/Layout.tsx
    <Navbar />                              components/layout/Navbar.tsx
    {children}
    <Footer />                              components/layout/Footer.tsx
  </Layout>
</App>

<Home>                                      pages/Home.tsx
  <Crumb segments=[...] current="..."       components/ui/Crumb.tsx
         stamp="..." />
  <Hero />                                  sections/Hero.tsx
  <Generator onSubmit={run} />              sections/Generator.tsx
  <Output state={state}                     sections/Output.tsx
          onRetry={retry}
          onRegen={regen}
          onCopy={copy} />
</Home>
```

### Responsibilities

- **Button / Container** — UI primitives used inside the layout and sections (submit, retry, regen, copy buttons; max-width centered wrappers replacing the original `--maxw`/`.nav-inner`/`.foot-inner` pattern). Not represented in the tree above because they are leaf primitives, not structural nodes.
- **Layout** — paper background, sticky `<Navbar>`, `<main>` for children, `<Footer>`. Stateless.
- **Navbar** — wordmark + glyph, build chip (`v0.3 · public beta`), GitHub link. Static.
- **Footer** — wordmark, tagline, two link columns, bottom stamp. Static.
- **Crumb** — presentational. Props: `segments: string[]`, `current: string`, `stamp: string`. Renders the `home / generator · May 9, 2026 · model: ...` row.
- **Hero** — title, dek, hero-meta, decorative `.pitch` readme aside (`aria-hidden="true"`). Static.
- **Generator** — `01 · Input` section. Owns the controlled `role` input, quick-fill chips, submit button. Calls `onSubmit(role)`. Disables the submit button while parent reports `loading`.
- **Output** — `02 · Questions` section. Driven by a discriminated-union `state` prop. Renders subviews internally and derives the section state label (`idle · awaiting input` / `generating · streaming from model` / `error · request failed` / `ready · 3 questions for "X"`).

### State types

```ts
export type Question = {
  category: string;
  question: string;
  rationale: string;
};

export type OutputState =
  | { kind: 'empty' }
  | { kind: 'loading'; role: string; startedAt: number }
  | { kind: 'error'; role: string; message: string; code?: string }
  | { kind: 'results'; role: string; items: Question[] };
```

### Where state lives

`Home` owns `outputState`, `lastRole`, the in-flight `AbortController` (in a ref), and the async `run(role)` function. `Generator` and `Output` are otherwise stateless w.r.t. data — they receive callbacks. This keeps sections testable in isolation with fixed props.

## 6. Data flow and API contract

### Generator client

`src/lib/generator.ts` exports:

```ts
export type Question = {
  category: string;
  question: string;
  rationale: string;
};

export type GenerateResult = { questions: Question[] };

export class GeneratorError extends Error {
  status?: number;
  code?: string;
}

export async function generateQuestions(
  role: string,
  opts?: { signal?: AbortSignal }
): Promise<GenerateResult>;
```

Implementation:

- `fetch(\`${BASE}/api/generate\`, { method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify({ role }), signal })`, where `BASE = import.meta.env.VITE_API_BASE_URL ?? ''`. The `/api` prefix is always part of the path so the FastAPI service must mount routes under `/api/*` (matching the Vite dev proxy and the production routing in §7-8). Dev: `BASE=''` → request to `/api/generate`, caught by Vite proxy. Same-origin prod: `BASE=''` → nginx routes `/api/*` to FastAPI. Cross-origin prod: `BASE='https://api.example.com'` → request to `https://api.example.com/api/generate`.
- On non-2xx: parse JSON body if present and throw `GeneratorError` with `status`, `message` (from `body.message` or `\`${status} ${statusText}\``), and `code` (from `body.code` or `\`HTTP_${status}\``).
- On JSON parse / shape mismatch (not exactly 3 valid questions): throw `GeneratorError` with `code: 'BAD_SHAPE'`, `message: 'The model returned an unexpected response.'`.
- Aborted requests reject with the underlying `AbortError`; callers filter these and do not surface as user-visible errors.

### API base URL

Same-origin by default. Configurable via `import.meta.env.VITE_API_BASE_URL` (empty string = same-origin). In dev, `vite.config.ts` adds `server.proxy = { '/api': 'http://localhost:8000' }` so local dev calls the FastAPI service same-origin. In production (Docker + nginx), `/api/*` is routed to FastAPI either by an upstream gateway or by an `nginx.conf` `proxy_pass` block (see §7).

### Endpoint contract (frontend's expectation of the FastAPI service)

```
POST /api/generate
Content-Type: application/json
Request body:
  { "role": string }

Response 200:
  { "questions": [
      { "category": string, "question": string, "rationale": string },
      { "category": string, "question": string, "rationale": string },
      { "category": string, "question": string, "rationale": string }
    ] }

Response 4xx/5xx:
  { "message": string, "code"?: string }
```

The frontend always expects exactly 3 questions; fewer is treated as an error. `category` is shown as a chip; `rationale` follows a "What it surfaces" label.

### Run flow inside `Home`

1. On submit: trim role; if empty, focus input and return.
2. Abort any in-flight `AbortController`.
3. Set `state = { kind: 'loading', role, startedAt: performance.now() }`.
4. `await generateQuestions(role, { signal })`.
5. Resolve → `state = { kind: 'results', role, items }`.
6. Reject (non-abort) → `state = { kind: 'error', role, message, code }`.
7. Cleanup: cancel in-flight on unmount.

### Mock for tests / offline dev

`src/lib/generator.mock.ts` exports `mockGenerateQuestions(role, { delayMs?, mode?: 'ok' | 'error' | 'short' })` resolving canned data after a delay. Tests stub the real client via `vi.mock('@/lib/generator')`. Not bundled in production.

## 7. Error handling, edge cases, accessibility

### Error sources and surfaces

| Source                          | `state.error.message`                                 | `state.error.code`     |
| ------------------------------- | ----------------------------------------------------- | ---------------------- |
| Network / DNS / CORS failure    | "Network error — could not reach the generator service." | (unset)                |
| Non-2xx HTTP, JSON body present | `body.message`                                        | `body.code` if present |
| Non-2xx HTTP, no JSON body      | `\`${status} ${statusText}\``                         | `\`HTTP_${status}\``   |
| Wrong shape / fewer than 3      | "The model returned an unexpected response."          | `'BAD_SHAPE'`          |
| Aborted (user re-submits)       | (silent — not shown)                                  | n/a                    |

All non-aborted errors render through one `<ErrorState>` card with a Retry button that re-invokes `run(lastRole)`.

### Empty / blank input

Trim the role; if empty, focus the input and do not transition state. (Matches original.)

### In-flight UX

- Submit button disabled while `state.kind === 'loading'`; pressing Enter again is a no-op.
- A new submission while loading aborts the previous request, then starts the new one (loading state resets `startedAt`).
- `<LoadingState>` shows the elapsed timer via `useElapsed(startedAt)` returning `'X.Xs'`, updated every 80ms via `setInterval`, cleared on unmount.

### Copy interaction

`<ResultsList>` per-item Copy button uses `navigator.clipboard.writeText`. On success: button text → `'copied ✓'` plus `.copied` class for 1400ms (preserved from original). If the clipboard API is unavailable or rejects, silently no-op.

### Regenerate

Button calls `run(lastRole)`. Same retry path as Error.

### Accessibility

- `<form>` keeps native submit semantics (Enter key works).
- The `.pitch` readme aside keeps `aria-hidden="true"` (decorative, like the original).
- Output subviews wrapped in a container with `role="status" aria-live="polite"` so empty/loading/error/results transitions are announced.
- Buttons retain visible focus rings — Tailwind reset must not eat them.
- Quick-fill chips are real `<button type="button">` elements.
- Color contrast inherits the aptiveon palette (re-check with axe / Lighthouse during implementation rather than assuming).

### Reduced motion

When `prefers-reduced-motion: reduce`, the loading-bar shimmer is disabled and the elapsed timer updates at 1s instead of 80ms. `usePrefersReducedMotion` is ported from aptiveon.

### Explicitly out of scope for the port

No analytics, no client-side rate limiting, no auth (deferred to FastAPI), no persistence between reloads.

## 8. Testing, build, deploy

### Tests

`vitest.config.ts` and `src/test/setup.ts` are copied verbatim from aptiveon (jsdom, `@testing-library/jest-dom`, `css: true`). `package.json` scripts mirror aptiveon's: `dev`, `build`, `preview`, `lint`, `format`, `format:check`, `test`, `test:run`, `typecheck`.

Targeted coverage (kept tight, not exhaustive):

- **`lib/generator.test.ts`** — `vi.fn` for `fetch`:
  - 200 with valid 3-question payload → resolves with parsed shape.
  - 200 with 2 questions → throws `GeneratorError` with `code: 'BAD_SHAPE'`.
  - 500 with `{message, code}` body → throws `GeneratorError` carrying both.
  - Network reject → throws with the network message.
  - Aborted → rejects with `AbortError` (caller filters).
- **`sections/Output.test.tsx`** — render each `state.kind` and assert user-visible copy plus key roles (`role="status"`, retry button in error, copy buttons in results).
- **`sections/Generator.test.tsx`** — submitting empty input does not call `onSubmit`; submitting with text does; quick-fill chips populate the input and focus it.
- **`pages/Home.test.tsx`** — happy-path integration with `vi.mock('@/lib/generator')` returning canned data: type a role, submit, see results render. Plus one error path: mock rejects → error card with retry.
- **`hooks/useElapsed.test.ts`** — fake timers; advances increment the value; cleanup clears the interval.

No coverage targets, no snapshot tests.

### Build

`npm run build` runs `tsc -b && vite build` (same as aptiveon).

### Deploy

`Dockerfile` and `nginx.conf` are copied verbatim from aptiveon. The nginx SPA fallback (`try_files ... /index.html`) handles a single-page app; the bot-probe blocklist and security headers transfer cleanly.

The frontend talks to FastAPI same-origin at `/api/*`. Two valid deploy shapes:

1. **Upstream gateway** (recommended): a load balancer / API gateway routes `/api/*` to FastAPI and everything else to the frontend nginx container. Nothing changes in `nginx.conf`.
2. **Frontend nginx fronting both**: add a `location /api/ { proxy_pass http://fastapi:8000/; }` block to `nginx.conf` if frontend nginx is the public edge. The exact block is decided in implementation once the FastAPI deploy target is known.

`.github/workflows/` is adapted from aptiveon — image name retagged to `prompthire`. Aptiveon-specific deploy targets are not copied; concrete deploy targets are deferred until specified.

`CLAUDE.md` is adapted from aptiveon: project description swapped, aptiveon-specific notes removed; the toolchain/idiom guidance is kept (it's the same).

### Cleanup at end of port

- Move `PromptHire.html` → `legacy/PromptHire.html` (untouched).
- Delete the `uploads/` tree from the original zip (unrelated reference material).
- `git init` if not already a repo.

## 9. Open questions deferred to implementation phase

- Exact set of `nginx.conf` edits (if any) — depends on chosen FastAPI deploy shape.
- GitHub Actions deploy step targets — depends on host (the build/test job copies cleanly; the deploy job does not).
- Whether `lib/generator.mock.ts` should be wired into a runtime feature flag (e.g. `VITE_USE_MOCK=1`) for offline UI work, or stay tests-only. Default: tests-only.
