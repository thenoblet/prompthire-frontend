# PromptHire Frontend -

A focused single-page app: type a job title, get three role-specific interview questions for a 30-minute screen. Built as a React 19 + Vite 6 SPA with a strict token-first design system, hooks-discipline rules from the original specification, and a typed client for the [PromptHire backend](../prompthire-backend) that handles the full `ApiResponse[T]` / `ErrorResponse` envelope.

## What this frontend does

- One-screen flow: input a job title → submit → render three structured questions (`category`, `question`, `rationale`) returned by the backend.
- Talks to the backend at `POST /api/v1/generate` through a typed client (`src/lib/generator.ts`) that unwraps the success envelope and turns errors into a typed `GeneratorError` carrying `code`, `severity`, `retryable`, and a server-side `referenceId` for support correlation.
- Cancels in-flight requests on resubmit via `AbortController`.
- Surfaces backend-classified errors distinctly: rate-limit, capacity, upstream, schema, validation — each with its own user-facing copy.

## Tech stack

| Layer | Choice | Why |
|---|---|---|
| Framework | **React 19** | Latest hooks API; treat hooks as a discipline (see §State & effects). |
| Build | **Vite 6** | Fast HMR; TS-first; transparent dev-proxy to the backend. |
| Language | **TypeScript (strict)** | `strict`, `noUnusedLocals`, `noUnusedParameters`, `verbatimModuleSyntax`. No `any`. |
| Styling | **Tailwind v4** + token-first CSS | `@theme` block in `tokens.css` is the only place design values are defined; Tailwind reads them and custom CSS references them via `var(--*)`. |
| Tests | **Vitest** + **Testing Library** + jsdom | Behavioural tests over unit tests; 15 test files covering hooks, components, sections, and the generator client. |
| Lint / format | **ESLint** + **Prettier** | `react-hooks` rule never silenced; `prettier --check` in CI-style scripts. |
| Container | **node:20-alpine** build → **nginx:alpine** serve | Multi-stage Dockerfile with custom `nginx.conf` for routing `/api/*` to the backend in prod. |

## Design system (token-first)

All design values live in `src/styles/tokens.css` inside `@theme { ... }` and nowhere else. Tailwind v4 generates utilities from these; custom CSS references them via `var(--*)`.

```
--text-xs … --text-7xl       type scale (rem) + fluid hero/display
--space-0 … --space-40       4-pt spacing grid (rem)
--color-paper / --color-ink  raw palette
--color-bg / --color-fg ...  semantic role aliases
--radius-* / --shadow-* / --z-*
--font-sans / --font-mono
--ease-* / --duration-*
```

The litmus test (from the original spec): change a single token and the entire UI shifts consistently. If editing CSS feels like changing the same number in five places, the token isn't being used right.

**No magic numbers.** No inline `style={{ fontSize: 15 }}`. No hex codes scattered across components. `1px` hairline borders are the only acceptable raw px.

## App architecture

```
src/
├── main.tsx                # Vite entrypoint
├── App.tsx                 # Mounts Layout → Home
│
├── pages/
│   └── Home.tsx            # Owns generator state; coordinates Hero / Generator / Output
│
├── sections/               # Page-level sub-units (not routes)
│   ├── Hero.tsx
│   ├── Generator.tsx       # The form: input + submit + abort
│   ├── Output.tsx          # Loading / error / results switch
│   ├── Output.subviews.tsx # Card, ErrorCard, EmptyState
│   └── Output.types.ts
│
├── components/
│   ├── layout/             # Site chrome: Layout, Navbar, Footer
│   └── ui/                 # Atomic primitives: Button, Container, Crumb
│
├── hooks/
│   ├── useElapsed.ts       # rAF-driven elapsed-time counter
│   └── usePrefersReducedMotion.ts
│
├── lib/
│   ├── generator.ts        # Typed backend client; envelope unwrap; GeneratorError
│   └── generator.mock.ts   # Canned responses for offline dev / tests
│
├── styles/
│   ├── tokens.css          # @theme — single source of truth
│   ├── base.css            # resets, body, links, focus
│   ├── components/*.css    # button, navbar, footer
│   ├── pages/*.css         # page-only styles
│   └── index.css           # imports the above in order
│
└── test/setup.ts           # @testing-library/jest-dom matchers
```

Path alias `@/*` resolves to `src/*` (Vite + tsconfig). No `../../../` imports.

## Backend integration

The frontend posts to `POST /api/v1/generate` and expects the backend's typed envelope:

```ts
// src/lib/generator.ts (excerpt)

export type Question = { category: string; question: string; rationale: string };
export type GenerateResult = { questions: Question[] };

export class GeneratorError extends Error {
  status?: number;
  code?: string;          // e.g. "RATE_LIMITED" | "SERVICE_AT_CAPACITY" | "UPSTREAM_ERROR"
  severity?: string;      // "error" | "warning"
  retryable?: boolean;
  referenceId?: string;   // backend uuid for log correlation
  details?: unknown[];
}
```

Behaviour:

- **200** → unwraps `body.data.questions` and validates exactly 3 with the right shape; otherwise throws `GeneratorError({ code: 'BAD_SHAPE' })`.
- **Non-2xx** → reads `body.error.{message, code, severity, retryable, reference_id, details}` into `GeneratorError`. Falls back to `HTTP_<status>` if the body isn't shaped (defensive only — backend always sends a code).
- **Network error** → `GeneratorError("Network error — could not reach the generator service.")`.
- **AbortError** → re-thrown unchanged so the caller can ignore user-cancelled requests.

In dev, Vite's `server.proxy` forwards `/api/*` → `http://localhost:8000` (see `vite.config.ts`). In prod, nginx (in the Docker image) does the same routing. No `VITE_API_BASE_URL` needed for same-origin deploys; it's available as an override for cross-origin setups.

## State & effects (hooks discipline)

This codebase treats React hooks as a discipline, not a habit. Rules from the original spec, applied throughout:

- **`useState` only for render-driving state.** Timer ids, `AbortController`s, and DOM nodes go in `useRef`. Derived values are computed on render, not stored.
- **`useEffect` only for synchronising with the outside world.** Browser APIs, timers, observers, third-party widgets. Always returns a cleanup if it sets up listeners/timers/observers — required for StrictMode double-mount and to prevent leaks on unmount.
- **`useEffect` is never used to fetch data, mirror props into state, or run logic in response to a click.** Click handlers run logic; props get computed inline.
- **Dependency arrays are exhaustive.** `react-hooks/exhaustive-deps` is on; never silenced casually.
- **`useMemo`/`useCallback` only with measured benefit** or when referential identity actually matters for a `memo`'d child. No prophylactic memoisation.

## Accessibility (non-negotiable)

- Every interactive element is a real `<button>` / `<a>` / `<input>`. No fake interactivity on `<div>`.
- Form inputs always paired `<label htmlFor>` with `id`.
- Visible focus rings — never `outline: none` without a replacement.
- `prefers-reduced-motion` honoured for non-essential animation (see `usePrefersReducedMotion`).
- Colour contrast checked against WCAG AA.

## Setup

```bash
# 1. Install deps (Node 20+)
npm install

# 2. Run the dev server (Vite, port 5173 by default)
npm run dev
```

The dev server expects the backend on `http://localhost:8000` (proxied via `/api/*`). Start the backend separately — see [../prompthire-backend/README.md](../prompthire-backend/README.md).

## Scripts

| Command | What it runs |
|---|---|
| `npm run dev` | Vite dev server with HMR. |
| `npm run build` | TypeScript build + Vite production bundle. |
| `npm run preview` | Serves the production bundle locally. |
| `npm run typecheck` | `tsc -b --noEmit` — strict-mode type check, no emit. |
| `npm run lint` | ESLint across the repo. |
| `npm run format` | Prettier write. |
| `npm run format:check` | Prettier check (CI-style). |
| `npm test` | Vitest watch mode. |
| `npm run test:run` | Vitest single run; passes with no tests. |

## Testing

15 test files in `src/`, behavioural rather than unit:

- **`lib/generator.test.ts`** — full envelope handling: 200 success, schema mismatch (`BAD_SHAPE`), non-2xx with JSON error envelope, non-2xx without body (`HTTP_<status>` fallback), network failure, abort propagation, `VITE_API_BASE_URL` override.
- **`pages/Home.test.tsx`** — coordination behaviour across sections.
- **`sections/*.test.tsx`** — Hero, Generator, Output (and Output sub-views).
- **`components/ui/*.test.tsx`** — atomic primitives.
- **`components/layout/*.test.tsx`** — Layout, Navbar, Footer.
- **`hooks/*.test.ts`** — `useElapsed` and `usePrefersReducedMotion` driven through a host component (no internal-ref reaching).

Tests assert visible behaviour, not implementation. No HTML snapshots.

## Production / Docker

Multi-stage build:

```
Stage 1 (node:20-alpine):  npm ci → npm run build → /app/dist
Stage 2 (nginx:alpine):    serves /usr/share/nginx/html with custom nginx.conf
```

`nginx.conf` does the same `/api/*` → backend routing as the dev proxy, so the API base URL stays empty/same-origin in prod. Build:

```bash
docker build -t prompthire-frontend:dev .
docker run --rm -p 8080:80 prompthire-frontend:dev
```

For a full local stack, run the backend's `docker compose up -d postgres` plus `uvicorn app.main:app` separately, then point this container at it via the nginx config.

## Engineering decisions worth a closer look

If a reviewer is scrolling, these are the spots that demonstrate non-obvious thinking:

- **`src/lib/generator.ts`** — the typed client. Notice the envelope unwrap, the `parseJsonOrNull` helper, the AbortError pass-through, and how it never depends on a JSON-schema lib (defensive parsing inline).
- **`src/styles/tokens.css`** — the design system foundation. Single `@theme` block; everything downstream references these.
- **`src/lib/generator.test.ts`** — covers every documented contract path including the non-2xx-no-body fallback and the abort-mid-flight case.
- **`src/sections/Output.tsx` + `Output.subviews.tsx`** — clean state-machine rendering: idle, loading, error, results, each with its own subview.
- **`src/hooks/useElapsed.ts`** — rAF-driven counter with a cancellable cleanup; an example of "use the right primitive for the side effect" rather than `setInterval`.
- **`vite.config.ts`** — minimal but intentional: `@/*` alias and the dev proxy that lets `lib/generator.ts` always use a same-origin path regardless of environment.
- **`CLAUDE.md`** — the engineering standards document for the repo. Worth reading on its own as evidence of how the codebase is meant to evolve.

## Things deliberately *not* in this version

Listed so a reviewer knows they were considered, not missed:

- **Routing.** Single page; React Router would be ceremony. URL-as-state would arrive when the first feature needs it.
- **Global state library.** Generator state lives in `Home.tsx` and is passed down. Lift-and-derive beats reach-for-Redux until shared mutation across distant components actually appears.
- **Server-state library.** No TanStack Query / SWR. There's exactly one fetch surface (`generateQuestions`); a client-side cache lives in the backend instead. Adding a query lib becomes worth it on a second fetch surface.
- **CSS-in-JS.** Token system + Tailwind + scoped CSS files are sufficient and faster.
- **E2E tests.** Vitest behavioural tests cover the integration points; Playwright would be the next step when the surface grows.
- **Error boundary.** Will land at the route level when the first real failure mode appears; not pre-emptively.

## License

For demonstration / portfolio use.
