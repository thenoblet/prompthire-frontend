# PromptHire — React + Vite Port Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Port `prompthire/PromptHire.html` (single 806-line static HTML file) into a Vite-based React 19 + TypeScript SPA whose toolchain, file layout, and styling architecture mirror the sibling project at `~/personal/projects/aptiveon/website`. Replace the original `window.claude.complete` artifact-runtime call with a `POST /api/generate` call to a (separately built) FastAPI service.

**Architecture:** Single-page SPA. Tailwind v4 (via `@tailwindcss/vite`) reads design tokens from `src/styles/tokens.css` (`@theme` block). Layered styling: tokens → base resets → component CSS files → page CSS files. JSX uses utilities for the easy structural cases; CSS files for blocks utilities cannot express. State for the question generator lives entirely in `<Home>`; sub-sections (`Hero`, `Generator`, `Output`) are stateless w.r.t. data and receive callbacks. The fetch client is wrapped in `lib/generator.ts` with a typed `GeneratorError` and a discriminated-union output state.

**Tech Stack:** React 19, Vite 6, TypeScript ~5.7, Tailwind v4 (`@tailwindcss/vite`), Vitest 3, `@testing-library/react`, ESLint 9, Prettier 3, Docker (multi-stage build → nginx:alpine), GitHub Actions.

**Reference paths used by this plan:**
- Sibling template: `/home/noblet/personal/projects/aptiveon/website/`
- Original source HTML: `/home/noblet/personal/projects/prompthire/PromptHire.html` (will be moved to `legacy/` in Task 4)
- Design spec: `docs/superpowers/specs/2026-05-09-prompthire-vite-port-design.md`

**Pre-flight assumption:** Working directory is `/home/noblet/personal/projects/prompthire/`. Project is **not** yet a git repository — Task 1 initializes git.

---

## File Structure (created by this plan)

```
prompthire/
├─ .git/                                  # initialized by Task 1
├─ .github/workflows/{ci,deploy,cleanup-images}.yml   # Task 17
├─ .gitignore                             # Task 1
├─ .prettierrc.json / .prettierignore     # Task 1
├─ CLAUDE.md                              # Task 18
├─ Dockerfile                             # Task 16
├─ eslint.config.js                       # Task 1
├─ index.html                             # Task 2
├─ legacy/PromptHire.html                 # moved by Task 3
├─ nginx.conf                             # Task 16
├─ package.json / package-lock.json       # Task 1
├─ public/                                # Task 2 (empty)
├─ src/
│  ├─ App.tsx                             # Task 2 (placeholder), Task 15 (final)
│  ├─ main.tsx                            # Task 2
│  ├─ vite-env.d.ts                       # Task 2
│  ├─ components/
│  │  ├─ layout/{Layout,Navbar,Footer}.tsx          # Tasks 5–7
│  │  └─ ui/{Button,Container,Crumb}.tsx            # Task 4
│  ├─ pages/Home.tsx                       # Task 14
│  ├─ sections/{Hero,Generator,Output}.tsx          # Tasks 8, 13, 11–12
│  ├─ hooks/{usePrefersReducedMotion,useElapsed}.ts # Task 10
│  ├─ lib/{generator,generator.mock}.ts             # Task 9
│  ├─ styles/
│  │  ├─ {index,tokens,base}.css           # Task 2
│  │  ├─ components/{wordmark,navbar,footer,button,crumb}.css  # Tasks 4–7
│  │  └─ pages/home.css                    # Tasks 8, 11–13
│  └─ test/setup.ts                        # Task 2
├─ tsconfig.json / tsconfig.app.json / tsconfig.node.json  # Task 1
├─ vite.config.ts                          # Task 2
└─ vitest.config.ts                        # Task 2
```

---

## Task 1: Initialize project toolchain (configs, package.json, git)

**Files:**
- Create: `package.json`, `tsconfig.json`, `tsconfig.app.json`, `tsconfig.node.json`, `eslint.config.js`, `.prettierrc.json`, `.prettierignore`, `.gitignore`
- Initialize: `.git/`

- [ ] **Step 1: `git init` and stage existing files**

```bash
cd /home/noblet/personal/projects/prompthire
git init -b main
git add docs/
git status
```

Expected: `docs/superpowers/specs/2026-05-09-prompthire-vite-port-design.md` and this plan staged.

- [ ] **Step 2: Create `.gitignore` (verbatim copy from aptiveon)**

```bash
cp /home/noblet/personal/projects/aptiveon/website/.gitignore .gitignore
```

Verify the file contains `node_modules`, `dist`, `.idea`, `legacy`, `.claude`, `CLAUDE.md`. (Ignoring `legacy/` is intentional — the moved `PromptHire.html` is reference material, not code we lint or test.)

- [ ] **Step 3: Create `package.json`**

```json
{
  "name": "prompthire",
  "private": true,
  "version": "0.1.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc -b && vite build",
    "preview": "vite preview",
    "lint": "eslint .",
    "format": "prettier --write .",
    "format:check": "prettier --check .",
    "test": "vitest",
    "test:run": "vitest run --passWithNoTests",
    "typecheck": "tsc -b --noEmit"
  },
  "dependencies": {
    "react": "^19.1.0",
    "react-dom": "^19.1.0"
  },
  "devDependencies": {
    "@eslint/js": "^9.17.0",
    "@tailwindcss/vite": "^4.0.0",
    "@testing-library/jest-dom": "^6.6.3",
    "@testing-library/react": "^16.1.0",
    "@types/node": "^22.10.5",
    "@types/react": "^19.0.4",
    "@types/react-dom": "^19.0.2",
    "@vitejs/plugin-react": "^4.3.4",
    "eslint": "^9.17.0",
    "eslint-plugin-react-hooks": "^5.1.0",
    "eslint-plugin-react-refresh": "^0.4.16",
    "globals": "^15.14.0",
    "jsdom": "^25.0.1",
    "prettier": "^3.4.2",
    "tailwindcss": "^4.0.0",
    "typescript": "~5.7.2",
    "typescript-eslint": "^8.19.0",
    "vite": "^6.0.7",
    "vitest": "^3.2.4"
  }
}
```

Note: `react-router-dom` is intentionally absent (PromptHire is single-page).

- [ ] **Step 4: Create TypeScript configs (verbatim copies)**

```bash
cp /home/noblet/personal/projects/aptiveon/website/tsconfig.json tsconfig.json
cp /home/noblet/personal/projects/aptiveon/website/tsconfig.app.json tsconfig.app.json
cp /home/noblet/personal/projects/aptiveon/website/tsconfig.node.json tsconfig.node.json
```

- [ ] **Step 5: Create ESLint config (verbatim copy)**

```bash
cp /home/noblet/personal/projects/aptiveon/website/eslint.config.js eslint.config.js
```

The config already ignores `dist`, `legacy`, `node_modules` — perfect for our setup.

- [ ] **Step 6: Create Prettier config (verbatim copy)**

```bash
cp /home/noblet/personal/projects/aptiveon/website/.prettierrc.json .prettierrc.json
cp /home/noblet/personal/projects/aptiveon/website/.prettierignore .prettierignore
```

- [ ] **Step 7: Install dependencies**

```bash
npm install
```

Expected: `node_modules/` populated, `package-lock.json` generated, no peer-dep errors.

- [ ] **Step 8: Commit**

```bash
git add .gitignore package.json package-lock.json tsconfig.json tsconfig.app.json tsconfig.node.json eslint.config.js .prettierrc.json .prettierignore docs/
git commit -m "chore: initial project toolchain — package.json, tsconfig, eslint, prettier"
```

---

## Task 2: Vite + Tailwind + entry files (placeholder UI)

**Files:**
- Create: `vite.config.ts`, `vitest.config.ts`, `index.html`, `src/main.tsx`, `src/App.tsx` (placeholder), `src/vite-env.d.ts`, `src/test/setup.ts`, `src/styles/index.css`, `public/.gitkeep`

- [ ] **Step 1: Create `vite.config.ts`**

```ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath, URL } from 'node:url';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:8000',
        changeOrigin: true,
      },
    },
  },
});
```

The `/api` proxy lets local dev hit the FastAPI service same-origin from the browser.

- [ ] **Step 2: Create `vitest.config.ts` (verbatim copy from aptiveon)**

```bash
cp /home/noblet/personal/projects/aptiveon/website/vitest.config.ts vitest.config.ts
```

- [ ] **Step 3: Create `src/test/setup.ts` (verbatim copy from aptiveon)**

```bash
mkdir -p src/test
cp /home/noblet/personal/projects/aptiveon/website/src/test/setup.ts src/test/setup.ts
```

The file content is `import '@testing-library/jest-dom/vitest';` — that's the entire setup.

- [ ] **Step 4: Create `index.html`**

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>PromptHire — Interview questions, written for the role.</title>
    <meta
      name="description"
      content="Type a job title. Get three thoughtful, role-specific interview questions you can use in a 30-minute screen."
    />
    <meta name="theme-color" content="#f2eee3" />

    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link
      href="https://fonts.googleapis.com/css2?family=Inter+Tight:wght@400;500;600;700&family=IBM+Plex+Mono:wght@400;500&display=swap"
      rel="stylesheet"
    />
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

- [ ] **Step 5: Create `src/vite-env.d.ts`**

```ts
/// <reference types="vite/client" />
```

- [ ] **Step 6: Create placeholder `src/styles/index.css`**

```css
/*
 * Entry stylesheet — imports, in order:
 *   1. Tailwind core
 *   2. Design tokens (CSS variables) — single source of truth
 *   3. Base resets
 *   4. Component styles (chrome + primitives)
 *   5. Page-specific styles (only for things utilities cannot express)
 */
@import 'tailwindcss';

@import './tokens.css';
@import './base.css';
```

(Component and page imports are added in later tasks as those files are created.)

- [ ] **Step 7: Create placeholder `src/App.tsx`**

```tsx
export default function App() {
  return <div className="p-8 font-sans text-ink">PromptHire — scaffolding…</div>;
}
```

- [ ] **Step 8: Create `src/main.tsx`**

```tsx
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './styles/index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
```

- [ ] **Step 9: Create `public/.gitkeep` so the empty dir is tracked**

```bash
mkdir -p public
touch public/.gitkeep
```

- [ ] **Step 10: Verify dev server boots** (placeholder text will not render correctly until Task 3 lands `tokens.css`/`base.css` — this step only checks Vite + React work)

```bash
npm run dev
```

Expected: server starts on `http://localhost:5173` without errors. `Ctrl+C` to stop. Tokens are missing so `text-ink`/`font-sans` won't apply yet — the page renders unstyled "PromptHire — scaffolding…" text. That's expected at this stage.

- [ ] **Step 11: Verify `npm run build` succeeds**

```bash
npm run build
```

Expected: Build succeeds, `dist/` directory created.

- [ ] **Step 12: Commit**

```bash
git add vite.config.ts vitest.config.ts index.html src/ public/.gitkeep
git commit -m "chore: vite, tailwind, vitest, entry files (placeholder UI)"
```

---

## Task 3: Style foundations (tokens, base resets) and legacy cleanup

**Files:**
- Create: `src/styles/tokens.css`, `src/styles/base.css`
- Move: `PromptHire.html` → `legacy/PromptHire.html`
- Delete: `uploads/` tree (unrelated reference material from the original zip)

- [ ] **Step 1: Copy tokens.css verbatim from aptiveon**

```bash
cp /home/noblet/personal/projects/aptiveon/website/src/styles/tokens.css src/styles/tokens.css
```

This file is the single source of truth for colors, fonts, spacing, radii, shadows, z-index, durations, and keyframe defs. PromptHire's CSS variables are a strict subset of aptiveon's — adopting verbatim is the correct choice (zero translation, ensures both projects stay in sync if tokens evolve).

- [ ] **Step 2: Copy base.css verbatim from aptiveon**

```bash
cp /home/noblet/personal/projects/aptiveon/website/src/styles/base.css src/styles/base.css
```

This is the `@layer base` reset block: box-sizing, html font-size, body defaults, link colors, selection color, image/svg defaults, button reset.

- [ ] **Step 3: Move original HTML to `legacy/`**

```bash
mkdir -p legacy
git mv PromptHire.html legacy/PromptHire.html 2>/dev/null || mv PromptHire.html legacy/PromptHire.html
```

(`git mv` only works if the file is already tracked, which it isn't — the `||` falls through to plain `mv`.)

- [ ] **Step 4: Delete the unrelated `uploads/` tree**

```bash
rm -rf uploads
```

Verify: `ls` should no longer show `uploads/`.

- [ ] **Step 5: Verify dev server now applies tokens**

Update `src/App.tsx` temporarily to confirm tokens flow through:

```tsx
export default function App() {
  return (
    <div className="bg-paper text-ink p-8 font-sans">
      <h1 className="text-4xl font-semibold tracking-tight">PromptHire</h1>
      <p className="text-mute mt-2">Tokens are flowing.</p>
    </div>
  );
}
```

```bash
npm run dev
```

Expected: page renders on warm-bone `#F2EEE3` background, dark `#141413` text, Inter Tight font. `Ctrl+C` to stop.

- [ ] **Step 6: Revert App.tsx to its placeholder**

```tsx
export default function App() {
  return <div className="p-8 font-sans text-ink">PromptHire — scaffolding…</div>;
}
```

- [ ] **Step 7: Commit**

```bash
git add src/styles/tokens.css src/styles/base.css legacy/PromptHire.html src/App.tsx
git commit -m "chore: tokens + base resets; move PromptHire.html to legacy/, drop unrelated uploads/"
```

---

## Task 4: UI primitives — Container, Crumb, Button

**Files:**
- Create: `src/components/ui/Container.tsx`, `src/components/ui/Container.test.tsx`
- Create: `src/components/ui/Button.tsx`, `src/components/ui/Button.test.tsx`, `src/styles/components/button.css`
- Create: `src/components/ui/Crumb.tsx`, `src/components/ui/Crumb.test.tsx`, `src/styles/components/crumb.css`
- Modify: `src/styles/index.css` (add `@import` for `button.css` and `crumb.css`)

### Container

- [ ] **Step 1: Write the Container test**

`src/components/ui/Container.test.tsx`:

```tsx
import { render, screen } from '@testing-library/react';
import Container from './Container';

describe('Container', () => {
  it('wraps children in a max-width centered element', () => {
    render(
      <Container>
        <p>hello</p>
      </Container>,
    );
    const el = screen.getByText('hello').parentElement!;
    expect(el).toHaveClass('mx-auto');
    expect(el).toHaveClass('max-w-wrap');
    expect(el).toHaveClass('px-7');
  });

  it('accepts an additional className', () => {
    render(<Container className="bg-paper-2">x</Container>);
    expect(screen.getByText('x').parentElement!).toHaveClass('bg-paper-2');
  });
});
```

- [ ] **Step 2: Run the test — confirm it fails**

```bash
npm run test:run -- src/components/ui/Container.test.tsx
```

Expected: FAIL — `Cannot find module './Container'`.

- [ ] **Step 3: Implement `src/components/ui/Container.tsx`**

```tsx
import type { ReactNode } from 'react';

type Props = {
  children: ReactNode;
  className?: string;
};

export default function Container({ children, className = '' }: Props) {
  return <div className={`mx-auto max-w-wrap px-7 ${className}`.trim()}>{children}</div>;
}
```

(`max-w-wrap` resolves to `--container-wrap: 77.5rem` from tokens.css; `px-7` is `1.75rem` — close to PromptHire's original `padding: 0 28px` on `.nav-inner`.)

- [ ] **Step 4: Run the test — confirm it passes**

```bash
npm run test:run -- src/components/ui/Container.test.tsx
```

Expected: PASS.

### Crumb

- [ ] **Step 5: Write the Crumb test**

`src/components/ui/Crumb.test.tsx`:

```tsx
import { render, screen } from '@testing-library/react';
import Crumb from './Crumb';

describe('Crumb', () => {
  it('renders segments, current path, and stamp', () => {
    render(
      <Crumb
        segments={['home']}
        current="generator"
        stamp="May 9, 2026 · model: claude-haiku-4-5"
      />,
    );
    expect(screen.getByText('home')).toBeInTheDocument();
    expect(screen.getByText('generator')).toBeInTheDocument();
    expect(screen.getByText('May 9, 2026 · model: claude-haiku-4-5')).toBeInTheDocument();
  });

  it('inserts separators between segments', () => {
    const { container } = render(
      <Crumb segments={['home', 'tools']} current="generator" stamp="x" />,
    );
    expect(container.querySelectorAll('.sep')).toHaveLength(2);
  });
});
```

- [ ] **Step 6: Run the test — confirm it fails**

```bash
npm run test:run -- src/components/ui/Crumb.test.tsx
```

Expected: FAIL — module not found.

- [ ] **Step 7: Create `src/styles/components/crumb.css`**

Mirror PromptHire's `.crumb` block (search the legacy file for `.crumb {` to confirm exact properties). Common case:

```css
.crumb {
  max-width: var(--container-wrap);
  margin: 0 auto;
  padding: 0.75rem 1.75rem;
  border-bottom: 1px solid var(--color-rule);
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  color: var(--color-fg-mute);
  display: flex;
  align-items: center;
  gap: var(--space-2);
}
.crumb .sep {
  color: var(--color-rule);
}
.crumb .cur {
  color: var(--color-fg);
}
.crumb .stamp {
  margin-left: auto;
}
```

If the legacy file's `.crumb` block has additional properties (gradients, backgrounds), add them. The engineer should compare line-by-line against `legacy/PromptHire.html` `.crumb { ... }`.

- [ ] **Step 8: Implement `src/components/ui/Crumb.tsx`**

```tsx
type Props = {
  segments: string[];
  current: string;
  stamp: string;
};

export default function Crumb({ segments, current, stamp }: Props) {
  return (
    <div className="crumb">
      {segments.map((seg, i) => (
        <span key={`${seg}-${i}`} className="seg">
          <span className="sep">/</span>
          <span>{seg}</span>
        </span>
      ))}
      <span className="sep">/</span>
      <span className="cur">{current}</span>
      <span className="stamp">{stamp}</span>
    </div>
  );
}
```

- [ ] **Step 9: Add `@import './components/crumb.css';` to `src/styles/index.css`**

```css
@import 'tailwindcss';

@import './tokens.css';
@import './base.css';

@import './components/crumb.css';
```

- [ ] **Step 10: Run the test — confirm it passes**

```bash
npm run test:run -- src/components/ui/Crumb.test.tsx
```

Expected: PASS.

### Button

- [ ] **Step 11: Write the Button test**

`src/components/ui/Button.test.tsx`:

```tsx
import { render, screen, fireEvent } from '@testing-library/react';
import Button from './Button';

describe('Button', () => {
  it('renders children and forwards onClick', () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Submit</Button>);
    fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('applies the variant class', () => {
    render(<Button variant="primary">Go</Button>);
    expect(screen.getByRole('button', { name: 'Go' })).toHaveClass('btn-primary');
  });

  it('respects disabled', () => {
    const onClick = vi.fn();
    render(
      <Button disabled onClick={onClick}>
        Off
      </Button>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Off' }));
    expect(onClick).not.toHaveBeenCalled();
  });

  it('defaults type to button (not submit)', () => {
    render(<Button>X</Button>);
    expect(screen.getByRole('button', { name: 'X' })).toHaveAttribute('type', 'button');
  });
});
```

- [ ] **Step 12: Run the test — confirm it fails**

```bash
npm run test:run -- src/components/ui/Button.test.tsx
```

Expected: FAIL — module not found.

- [ ] **Step 13: Create `src/styles/components/button.css`**

```css
.btn {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  padding: var(--space-2) var(--space-4);
  font-family: var(--font-mono);
  font-size: var(--text-sm);
  border: 1px solid var(--color-rule);
  background: transparent;
  color: var(--color-fg);
  cursor: pointer;
  transition: background var(--duration-fast) ease, border-color var(--duration-fast) ease;
}
.btn:hover {
  background: var(--color-paper-2);
}
.btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.btn-primary {
  background: var(--color-accent);
  color: #fff;
  border-color: var(--color-accent);
}
.btn-primary:hover {
  background: var(--color-accent-ink);
  border-color: var(--color-accent-ink);
}

.btn-ghost {
  border-color: transparent;
}
```

- [ ] **Step 14: Implement `src/components/ui/Button.tsx`**

```tsx
import type { ButtonHTMLAttributes, ReactNode } from 'react';

type Variant = 'default' | 'primary' | 'ghost';

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  children: ReactNode;
  variant?: Variant;
};

const VARIANT_CLASS: Record<Variant, string> = {
  default: 'btn',
  primary: 'btn btn-primary',
  ghost: 'btn btn-ghost',
};

export default function Button({
  children,
  variant = 'default',
  type = 'button',
  className = '',
  ...rest
}: Props) {
  const cls = `${VARIANT_CLASS[variant]} ${className}`.trim();
  return (
    <button {...rest} type={type} className={cls}>
      {children}
    </button>
  );
}
```

- [ ] **Step 15: Add `@import './components/button.css';` to `src/styles/index.css`**

```css
@import 'tailwindcss';

@import './tokens.css';
@import './base.css';

@import './components/button.css';
@import './components/crumb.css';
```

- [ ] **Step 16: Run the test — confirm it passes**

```bash
npm run test:run -- src/components/ui/Button.test.tsx
```

Expected: PASS.

- [ ] **Step 17: Commit**

```bash
git add src/components/ui src/styles/components/{button,crumb}.css src/styles/index.css
git commit -m "feat(ui): Container, Crumb, Button primitives"
```

---

## Task 5: Wordmark + Navbar

**Files:**
- Create: `src/styles/components/wordmark.css`, `src/styles/components/navbar.css`
- Create: `src/components/layout/Navbar.tsx`, `src/components/layout/Navbar.test.tsx`
- Modify: `src/styles/index.css` (add wordmark + navbar imports)

PromptHire's wordmark glyph is **not** the same as aptiveon's (PromptHire uses a chevron carved into an orange tile; aptiveon uses a square cutout). Do **not** copy `wordmark.css` from aptiveon — translate from `legacy/PromptHire.html`.

- [ ] **Step 1: Create `src/styles/components/wordmark.css`** (translated from PromptHire's inline `.wordmark` and `.glyph` rules)

```css
.wordmark {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  font-family: var(--font-sans);
  font-weight: var(--weight-semi);
  font-size: var(--text-lg);
  letter-spacing: var(--tracking-normal);
  color: var(--color-fg);
}
.wordmark:hover {
  color: var(--color-fg);
}

.wordmark .glyph {
  width: 22px;
  height: 22px;
  background: var(--color-accent);
  position: relative;
  display: inline-block;
  flex-shrink: 0;
}
.wordmark .glyph::before,
.wordmark .glyph::after {
  content: '';
  position: absolute;
  background: var(--color-bg);
}
/* Chevron ">" carved into the orange tile */
.wordmark .glyph::before {
  left: 6px;
  top: 6px;
  width: 6px;
  height: 1.5px;
  transform-origin: left center;
  transform: rotate(40deg);
}
.wordmark .glyph::after {
  left: 6px;
  bottom: 6px;
  width: 6px;
  height: 1.5px;
  transform-origin: left center;
  transform: rotate(-40deg);
}
```

- [ ] **Step 2: Write the Navbar test**

`src/components/layout/Navbar.test.tsx`:

```tsx
import { render, screen } from '@testing-library/react';
import Navbar from './Navbar';

describe('Navbar', () => {
  it('renders the wordmark and brand text', () => {
    const { container } = render(<Navbar />);
    expect(screen.getByText('PromptHire')).toBeInTheDocument();
    expect(container.querySelector('.glyph')).toBeInTheDocument();
  });

  it('renders the build chip and github link', () => {
    render(<Navbar />);
    expect(screen.getByText(/v0\.3 · public beta/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /github/i })).toBeInTheDocument();
  });

  it('uses sticky positioning via the .nav class', () => {
    const { container } = render(<Navbar />);
    expect(container.querySelector('nav.nav')).toBeInTheDocument();
  });
});
```

- [ ] **Step 3: Run — confirm fail**

```bash
npm run test:run -- src/components/layout/Navbar.test.tsx
```

Expected: FAIL — module not found.

- [ ] **Step 4: Create `src/styles/components/navbar.css`** (translate from `legacy/PromptHire.html` `.nav`, `.nav-inner`, `.nav-meta`, `.build`, `.dot`, `.gh` blocks)

```css
.nav {
  position: sticky;
  top: 0;
  z-index: var(--z-nav);
  background: var(--color-bg);
  border-bottom: 1px solid var(--color-rule);
}
.nav-inner {
  max-width: var(--container-wrap);
  margin: 0 auto;
  padding: 0 1.75rem;
  height: var(--topbar-height);
  display: flex;
  align-items: center;
  gap: var(--space-6);
}
.nav-meta {
  margin-left: auto;
  display: flex;
  align-items: center;
  gap: var(--space-4);
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  color: var(--color-fg-mute);
}
.nav .build {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
}
.nav .build .dot {
  width: 6px;
  height: 6px;
  border-radius: var(--radius-pill);
  background: var(--color-success);
  animation: var(--animate-livedot);
}
.nav .gh {
  color: var(--color-fg-mute);
}
.nav .gh:hover {
  color: var(--color-fg);
}
```

The engineer should compare against `legacy/PromptHire.html` for any properties this skeleton misses (e.g., backdrop-filter, padding tweaks). When in doubt, prefer the legacy values.

- [ ] **Step 5: Implement `src/components/layout/Navbar.tsx`**

```tsx
export default function Navbar() {
  return (
    <nav className="nav">
      <div className="nav-inner">
        <a href="/" className="wordmark">
          <span className="glyph"></span>
          <span>PromptHire</span>
        </a>
        <div className="nav-meta">
          <span className="build">
            <span className="dot"></span>v0.3 · public beta
          </span>
          <a className="gh" href="#">
            github →
          </a>
        </div>
      </div>
    </nav>
  );
}
```

- [ ] **Step 6: Add wordmark + navbar imports to `src/styles/index.css`**

```css
@import 'tailwindcss';

@import './tokens.css';
@import './base.css';

@import './components/wordmark.css';
@import './components/navbar.css';
@import './components/button.css';
@import './components/crumb.css';
```

- [ ] **Step 7: Run the test — confirm it passes**

```bash
npm run test:run -- src/components/layout/Navbar.test.tsx
```

Expected: PASS.

- [ ] **Step 8: Commit**

```bash
git add src/components/layout/Navbar.tsx src/components/layout/Navbar.test.tsx src/styles/components/{wordmark,navbar}.css src/styles/index.css
git commit -m "feat(layout): Navbar with PromptHire wordmark glyph"
```

---

## Task 6: Footer

**Files:**
- Create: `src/styles/components/footer.css`
- Create: `src/components/layout/Footer.tsx`, `src/components/layout/Footer.test.tsx`
- Modify: `src/styles/index.css` (add footer import)

- [ ] **Step 1: Write the Footer test**

`src/components/layout/Footer.test.tsx`:

```tsx
import { render, screen } from '@testing-library/react';
import Footer from './Footer';

describe('Footer', () => {
  it('renders the wordmark, description, and product/about columns', () => {
    render(<Footer />);
    expect(screen.getByText('PromptHire')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'generator' })).toHaveAttribute('href', '#generator');
    expect(screen.getByRole('link', { name: 'how it works' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'contact' })).toHaveAttribute(
      'href',
      'mailto:hi@prompthire.dev',
    );
  });

  it('renders the bottom stamp', () => {
    render(<Footer />);
    expect(screen.getByText(/© 2026 PromptHire/)).toBeInTheDocument();
    expect(screen.getByText(/made with claude-haiku-4-5/)).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run — confirm fail**

```bash
npm run test:run -- src/components/layout/Footer.test.tsx
```

Expected: FAIL.

- [ ] **Step 3: Create `src/styles/components/footer.css`** (translate from `legacy/PromptHire.html` `footer`, `.foot-inner`, `.left`, `.right`, `.col`, `.foot-stamp` blocks)

```css
footer {
  border-top: 1px solid var(--color-rule);
  background: var(--color-paper-2);
  padding: var(--space-12) 0 var(--space-6);
  margin-top: var(--space-20);
}
.foot-inner {
  max-width: var(--container-wrap);
  margin: 0 auto;
  padding: 0 1.75rem;
  display: grid;
  grid-template-columns: 1fr auto;
  gap: var(--space-12);
}
.foot-inner .left .desc {
  margin-top: var(--space-3);
  max-width: 32ch;
  font-size: var(--text-md);
  color: var(--color-fg-mute);
  line-height: var(--leading-relaxed);
}
.foot-inner .right {
  display: flex;
  gap: var(--space-12);
}
.foot-inner .col h5 {
  margin: 0 0 var(--space-3);
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  text-transform: uppercase;
  letter-spacing: var(--tracking-wider);
  color: var(--color-fg-mute);
}
.foot-inner .col ul {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}
.foot-inner .col a {
  font-size: var(--text-md);
  color: var(--color-fg);
}
.foot-inner .col a:hover {
  color: var(--color-link-hover);
}
.foot-stamp {
  max-width: var(--container-wrap);
  margin: var(--space-12) auto 0;
  padding: var(--space-6) 1.75rem 0;
  border-top: 1px solid var(--color-rule);
  display: flex;
  justify-content: space-between;
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  color: var(--color-fg-mute);
}
```

Cross-check against `legacy/PromptHire.html` and adjust dimensions if any property differs.

- [ ] **Step 4: Implement `src/components/layout/Footer.tsx`**

```tsx
export default function Footer() {
  return (
    <footer>
      <div className="foot-inner">
        <div className="left">
          <a href="/" className="wordmark">
            <span className="glyph"></span>
            <span>PromptHire</span>
          </a>
          <div className="desc">
            A tiny tool for thoughtful first-round interviews. Open-source, free during beta.
          </div>
        </div>
        <div className="right">
          <div className="col">
            <h5>product</h5>
            <ul>
              <li>
                <a href="#generator">generator</a>
              </li>
              <li>
                <a href="#">changelog</a>
              </li>
              <li>
                <a href="#">api (soon)</a>
              </li>
            </ul>
          </div>
          <div className="col">
            <h5>about</h5>
            <ul>
              <li>
                <a href="#">how it works</a>
              </li>
              <li>
                <a href="#">prompt source</a>
              </li>
              <li>
                <a href="mailto:hi@prompthire.dev">contact</a>
              </li>
            </ul>
          </div>
        </div>
      </div>
      <div className="foot-stamp">
        <span>© 2026 PromptHire — built in a weekend.</span>
        <span>made with claude-haiku-4-5</span>
      </div>
    </footer>
  );
}
```

- [ ] **Step 5: Add footer import to `src/styles/index.css`**

After the `navbar.css` import:

```css
@import './components/footer.css';
```

- [ ] **Step 6: Run the test — confirm it passes**

```bash
npm run test:run -- src/components/layout/Footer.test.tsx
```

Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add src/components/layout/Footer.tsx src/components/layout/Footer.test.tsx src/styles/components/footer.css src/styles/index.css
git commit -m "feat(layout): Footer"
```

---

## Task 7: Layout wrapper

**Files:**
- Create: `src/components/layout/Layout.tsx`, `src/components/layout/Layout.test.tsx`

- [ ] **Step 1: Write the Layout test**

`src/components/layout/Layout.test.tsx`:

```tsx
import { render, screen } from '@testing-library/react';
import Layout from './Layout';

describe('Layout', () => {
  it('renders Navbar, children inside <main>, and Footer', () => {
    render(
      <Layout>
        <p>page-content</p>
      </Layout>,
    );
    expect(screen.getByRole('navigation')).toBeInTheDocument();
    expect(screen.getByRole('contentinfo')).toBeInTheDocument(); // <footer>
    expect(screen.getByRole('main')).toContainHTML('<p>page-content</p>');
  });
});
```

- [ ] **Step 2: Run — confirm fail**

```bash
npm run test:run -- src/components/layout/Layout.test.tsx
```

Expected: FAIL.

- [ ] **Step 3: Implement `src/components/layout/Layout.tsx`**

```tsx
import type { ReactNode } from 'react';
import Navbar from './Navbar';
import Footer from './Footer';

type Props = { children: ReactNode };

export default function Layout({ children }: Props) {
  return (
    <>
      <Navbar />
      <main>{children}</main>
      <Footer />
    </>
  );
}
```

- [ ] **Step 4: Run — confirm pass**

```bash
npm run test:run -- src/components/layout/Layout.test.tsx
```

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/components/layout/Layout.tsx src/components/layout/Layout.test.tsx
git commit -m "feat(layout): Layout wrapper"
```

---

## Task 8: Hero section

**Files:**
- Create: `src/sections/Hero.tsx`, `src/sections/Hero.test.tsx`
- Create: `src/styles/pages/home.css` (initial; later tasks append generator/output blocks)
- Modify: `src/styles/index.css` (add home.css import)

- [ ] **Step 1: Write the Hero test**

`src/sections/Hero.test.tsx`:

```tsx
import { render, screen } from '@testing-library/react';
import Hero from './Hero';

describe('Hero', () => {
  it('renders the title and emphasis word', () => {
    render(<Hero />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      /Interview questions, written for the role\./,
    );
    expect(screen.getByText('written')).toHaveClass('mark');
  });

  it('renders the dek paragraph', () => {
    render(<Hero />);
    expect(screen.getByText(/Type a job title/)).toBeInTheDocument();
  });

  it('renders the four hero-meta rows', () => {
    const { container } = render(<Hero />);
    expect(container.querySelectorAll('.hero-meta > div')).toHaveLength(4);
    expect(screen.getByText('built for')).toBeInTheDocument();
    expect(screen.getByText('output')).toBeInTheDocument();
    expect(screen.getByText('model')).toBeInTheDocument();
    expect(screen.getByText('cost')).toBeInTheDocument();
  });

  it('marks the decorative pitch aside as aria-hidden', () => {
    const { container } = render(<Hero />);
    expect(container.querySelector('aside.pitch')).toHaveAttribute('aria-hidden', 'true');
  });
});
```

- [ ] **Step 2: Run — confirm fail**

```bash
npm run test:run -- src/sections/Hero.test.tsx
```

Expected: FAIL.

- [ ] **Step 3: Create initial `src/styles/pages/home.css`** with the hero + pitch blocks

Open `legacy/PromptHire.html` and locate the rule blocks for: `.hero`, `.hero .title`, `.hero .title .mark`, `.hero .dek`, `.hero-meta`, `.pitch`, `.pitch .head`, `.pitch .row`, `.pitch .arr`, `.pitch .foot`. Translate them, replacing raw color/font/spacing values with the matching `--color-*` / `--font-*` / `--text-*` / `--space-*` tokens (zero pixel drift — same numbers, just expressed via tokens).

Skeleton (engineer fills in remaining details from legacy):

```css
.hero {
  max-width: var(--container-wrap);
  margin: 0 auto;
  padding: var(--space-16) 1.75rem var(--space-12);
  display: grid;
  grid-template-columns: 1fr 22rem;
  gap: var(--space-16);
  align-items: start;
}

.hero .title {
  font-family: var(--font-sans);
  font-weight: var(--weight-semi);
  font-size: var(--text-display);
  line-height: var(--leading-tight);
  letter-spacing: var(--tracking-tighter);
  color: var(--color-fg);
  margin: 0;
}
.hero .title .mark {
  background: var(--color-accent);
  color: #fff;
  padding: 0 0.15em;
}

.hero .dek {
  margin-top: var(--space-6);
  max-width: 50ch;
  font-size: var(--text-lg);
  line-height: var(--leading-relaxed);
  color: var(--color-fg-2);
}

.hero-meta {
  margin-top: var(--space-8);
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--space-3) var(--space-8);
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  color: var(--color-fg-mute);
}
.hero-meta > div b {
  display: block;
  color: var(--color-fg-2);
  text-transform: uppercase;
  letter-spacing: var(--tracking-wider);
  margin-bottom: 2px;
}

.pitch {
  border: 1px solid var(--color-rule);
  border-radius: var(--radius-md);
  padding: var(--space-4);
  font-family: var(--font-mono);
  font-size: var(--text-md);
  background: var(--color-paper-2);
}
.pitch .head {
  display: flex;
  justify-content: space-between;
  border-bottom: 1px dashed var(--color-rule);
  padding-bottom: var(--space-2);
  margin-bottom: var(--space-3);
  color: var(--color-fg-mute);
}
.pitch .head .t {
  color: var(--color-fg);
}
.pitch .row {
  display: flex;
  gap: var(--space-2);
  line-height: var(--leading-relaxed);
}
.pitch .arr {
  color: var(--color-accent);
  width: 1ch;
  flex-shrink: 0;
}
.pitch .foot {
  margin-top: var(--space-4);
  border-top: 1px dashed var(--color-rule);
  padding-top: var(--space-2);
  display: flex;
  justify-content: space-between;
  color: var(--color-fg-mute);
}
```

- [ ] **Step 4: Add home.css import to `src/styles/index.css`** (at the bottom of imports)

```css
@import './pages/home.css';
```

- [ ] **Step 5: Implement `src/sections/Hero.tsx`**

```tsx
export default function Hero() {
  return (
    <section className="hero">
      <div>
        <h1 className="title">
          Interview questions, <span className="mark">written</span> for the role.
        </h1>
        <p className="dek">
          Type a job title. Get three thoughtful, role-specific questions you can actually use in a
          30-minute screen. No question banks, no generic checklists — just a small AI that thinks
          about what the role really needs.
        </p>
        <div className="hero-meta">
          <div>
            <b>built for</b>founders, recruiters, hiring managers
          </div>
          <div>
            <b>output</b>3 questions, ~6 sec average
          </div>
          <div>
            <b>model</b>Anthropic claude-haiku-4-5
          </div>
          <div>
            <b>cost</b>free during beta
          </div>
        </div>
      </div>

      <aside className="pitch" aria-hidden="true">
        <div className="head">
          <span className="t">~/prompthire</span>
          <span>readme</span>
        </div>
        <div className="row">
          <span className="arr">›</span>
          <span>one input — a job title.</span>
        </div>
        <div className="row">
          <span className="arr">›</span>
          <span>one output — three questions.</span>
        </div>
        <div className="row">
          <span className="arr">›</span>
          <span>each tagged with a focus area</span>
        </div>
        <div className="row">
          <span className="arr">&nbsp;</span>
          <span style={{ color: 'var(--color-fg-mute)' }}>&nbsp;&nbsp;and a one-line rationale.</span>
        </div>
        <p style={{ marginTop: '10px' }}>
          designed to slot into the first<br />
          screen of an interview loop.
        </p>
        <div className="foot">
          <span>v0.3 · 2026-05-09</span>
          <span>made by 1 person</span>
        </div>
      </aside>
    </section>
  );
}
```

- [ ] **Step 6: Run — confirm pass**

```bash
npm run test:run -- src/sections/Hero.test.tsx
```

Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add src/sections/Hero.tsx src/sections/Hero.test.tsx src/styles/pages/home.css src/styles/index.css
git commit -m "feat(home): Hero section with pitch readme aside"
```

---

## Task 9: Generator data layer (types, fetch client, mock)

**Files:**
- Create: `src/lib/generator.ts`, `src/lib/generator.test.ts`
- Create: `src/lib/generator.mock.ts`

- [ ] **Step 1: Write the generator tests** (TDD: define behavior before fetching anything)

`src/lib/generator.test.ts`:

```ts
import { generateQuestions, GeneratorError } from './generator';

const validPayload = {
  questions: [
    { category: 'Domain Depth', question: 'Q1?', rationale: 'R1' },
    { category: 'Collaboration', question: 'Q2?', rationale: 'R2' },
    { category: 'Edge Cases', question: 'Q3?', rationale: 'R3' },
  ],
};

const mockFetch = (impl: typeof fetch) => {
  vi.stubGlobal('fetch', vi.fn(impl));
};

describe('generateQuestions', () => {
  beforeEach(() => {
    vi.unstubAllGlobals();
  });

  it('resolves with parsed payload on a 200 with valid 3-question shape', async () => {
    mockFetch(
      async () =>
        new Response(JSON.stringify(validPayload), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        }),
    );

    const result = await generateQuestions('Senior backend engineer');
    expect(result.questions).toHaveLength(3);
    expect(result.questions[0]).toEqual({
      category: 'Domain Depth',
      question: 'Q1?',
      rationale: 'R1',
    });
  });

  it('throws GeneratorError with code BAD_SHAPE on fewer than 3 questions', async () => {
    mockFetch(
      async () =>
        new Response(JSON.stringify({ questions: [validPayload.questions[0]] }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        }),
    );

    await expect(generateQuestions('x')).rejects.toMatchObject({
      name: 'GeneratorError',
      code: 'BAD_SHAPE',
    });
  });

  it('throws GeneratorError carrying body.message and body.code on a 500 with JSON body', async () => {
    mockFetch(
      async () =>
        new Response(JSON.stringify({ message: 'upstream timeout', code: 'UPSTREAM' }), {
          status: 500,
          headers: { 'content-type': 'application/json' },
        }),
    );

    await expect(generateQuestions('x')).rejects.toMatchObject({
      name: 'GeneratorError',
      status: 500,
      message: 'upstream timeout',
      code: 'UPSTREAM',
    });
  });

  it('uses HTTP_<status> code on a non-2xx with no JSON body', async () => {
    mockFetch(
      async () =>
        new Response('Service Unavailable', {
          status: 503,
          statusText: 'Service Unavailable',
        }),
    );

    await expect(generateQuestions('x')).rejects.toMatchObject({
      name: 'GeneratorError',
      status: 503,
      code: 'HTTP_503',
    });
  });

  it('wraps a network rejection in a GeneratorError', async () => {
    mockFetch(async () => {
      throw new TypeError('failed to fetch');
    });

    await expect(generateQuestions('x')).rejects.toMatchObject({
      name: 'GeneratorError',
      message: expect.stringMatching(/network/i),
    });
  });

  it('rethrows AbortError when the signal is aborted', async () => {
    mockFetch(async (_url, init) => {
      const signal = (init as RequestInit).signal!;
      return await new Promise<Response>((_resolve, reject) => {
        signal.addEventListener('abort', () => {
          reject(new DOMException('aborted', 'AbortError'));
        });
      });
    });

    const ctrl = new AbortController();
    const p = generateQuestions('x', { signal: ctrl.signal });
    ctrl.abort();
    await expect(p).rejects.toMatchObject({ name: 'AbortError' });
  });

  it('uses VITE_API_BASE_URL when set', async () => {
    const fetchMock = vi.fn(
      async () =>
        new Response(JSON.stringify(validPayload), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        }),
    );
    vi.stubGlobal('fetch', fetchMock);
    vi.stubEnv('VITE_API_BASE_URL', 'https://api.example.com');

    await generateQuestions('x');
    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.example.com/api/generate',
      expect.any(Object),
    );

    vi.unstubAllEnvs();
  });
});
```

- [ ] **Step 2: Run — confirm fail**

```bash
npm run test:run -- src/lib/generator.test.ts
```

Expected: FAIL — module not found.

- [ ] **Step 3: Implement `src/lib/generator.ts`**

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
  constructor(message: string, opts: { status?: number; code?: string } = {}) {
    super(message);
    this.name = 'GeneratorError';
    this.status = opts.status;
    this.code = opts.code;
  }
}

const isQuestion = (x: unknown): x is Question =>
  typeof x === 'object' &&
  x !== null &&
  typeof (x as Question).category === 'string' &&
  typeof (x as Question).question === 'string' &&
  typeof (x as Question).rationale === 'string';

const BAD_SHAPE = new GeneratorError('The model returned an unexpected response.', {
  code: 'BAD_SHAPE',
});

export async function generateQuestions(
  role: string,
  opts: { signal?: AbortSignal } = {},
): Promise<GenerateResult> {
  const base = (import.meta.env.VITE_API_BASE_URL ?? '') as string;
  const url = `${base}/api/generate`;

  let res: Response;
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ role }),
      signal: opts.signal,
    });
  } catch (e) {
    if ((e as Error).name === 'AbortError') throw e;
    throw new GeneratorError('Network error — could not reach the generator service.');
  }

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    let body: { message?: string; code?: string } | null = null;
    try {
      body = text ? (JSON.parse(text) as typeof body) : null;
    } catch {
      body = null;
    }
    throw new GeneratorError(body?.message ?? `${res.status} ${res.statusText}`.trim(), {
      status: res.status,
      code: body?.code ?? `HTTP_${res.status}`,
    });
  }

  let json: unknown;
  try {
    json = await res.json();
  } catch {
    throw BAD_SHAPE;
  }

  const questions = (json as { questions?: unknown }).questions;
  if (!Array.isArray(questions) || questions.length < 3) throw BAD_SHAPE;
  const sliced = questions.slice(0, 3);
  if (!sliced.every(isQuestion)) throw BAD_SHAPE;

  return { questions: sliced };
}
```

- [ ] **Step 4: Run tests — confirm all pass**

```bash
npm run test:run -- src/lib/generator.test.ts
```

Expected: 7 tests PASS.

- [ ] **Step 5: Implement `src/lib/generator.mock.ts`**

```ts
import type { GenerateResult, Question } from './generator';

const CANNED: Question[] = [
  {
    category: 'Domain Depth',
    question: 'Walk me through the most complex problem you have shipped in this domain.',
    rationale: 'Reveals what depth they actually own vs. surface familiarity.',
  },
  {
    category: 'Collaboration',
    question: 'Describe a disagreement with an engineer that ended in a better outcome.',
    rationale: 'Shows whether they can hold a position and update on evidence.',
  },
  {
    category: 'Trade-offs',
    question: 'Give an example of a deliberate trade-off you made under deadline pressure.',
    rationale: 'Surfaces judgement: what they cut, what they kept, and why.',
  },
];

type Mode = 'ok' | 'error' | 'short';

export async function mockGenerateQuestions(
  _role: string,
  opts: { delayMs?: number; mode?: Mode } = {},
): Promise<GenerateResult> {
  const { delayMs = 600, mode = 'ok' } = opts;
  await new Promise((r) => setTimeout(r, delayMs));
  if (mode === 'error') throw new Error('mock failure');
  if (mode === 'short') return { questions: [CANNED[0]] };
  return { questions: CANNED };
}
```

(No tests for the mock — it's trivially correct and only used inside other tests.)

- [ ] **Step 6: Commit**

```bash
git add src/lib/generator.ts src/lib/generator.test.ts src/lib/generator.mock.ts
git commit -m "feat(lib): generator API client + GeneratorError + mock"
```

---

## Task 10: Hooks — `usePrefersReducedMotion` and `useElapsed`

**Files:**
- Create: `src/hooks/usePrefersReducedMotion.ts`, `src/hooks/usePrefersReducedMotion.test.ts`
- Create: `src/hooks/useElapsed.ts`, `src/hooks/useElapsed.test.ts`

### usePrefersReducedMotion

- [ ] **Step 1: Copy the hook verbatim from aptiveon**

```bash
mkdir -p src/hooks
cp /home/noblet/personal/projects/aptiveon/website/src/hooks/usePrefersReducedMotion.ts src/hooks/usePrefersReducedMotion.ts
```

- [ ] **Step 2: Write the test**

`src/hooks/usePrefersReducedMotion.test.ts`:

```ts
import { renderHook, act } from '@testing-library/react';
import { usePrefersReducedMotion } from './usePrefersReducedMotion';

type Listener = (e: MediaQueryListEvent) => void;

function installMatchMedia(initialMatches: boolean) {
  const listeners = new Set<Listener>();
  const mql = {
    matches: initialMatches,
    addEventListener: (_: string, l: Listener) => listeners.add(l),
    removeEventListener: (_: string, l: Listener) => listeners.delete(l),
  };
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => mql),
  );
  return {
    fire(matches: boolean) {
      mql.matches = matches;
      listeners.forEach((l) => l({ matches } as MediaQueryListEvent));
    },
  };
}

afterEach(() => vi.unstubAllGlobals());

describe('usePrefersReducedMotion', () => {
  it('reflects initial matchMedia.matches', () => {
    installMatchMedia(true);
    const { result } = renderHook(() => usePrefersReducedMotion());
    expect(result.current).toBe(true);
  });

  it('updates on change events', () => {
    const ctl = installMatchMedia(false);
    const { result } = renderHook(() => usePrefersReducedMotion());
    expect(result.current).toBe(false);
    act(() => ctl.fire(true));
    expect(result.current).toBe(true);
  });
});
```

- [ ] **Step 3: Run — confirm pass** (the hook is already implemented from the copy)

```bash
npm run test:run -- src/hooks/usePrefersReducedMotion.test.ts
```

Expected: PASS.

### useElapsed

- [ ] **Step 4: Write the test**

`src/hooks/useElapsed.test.ts`:

```ts
import { renderHook, act } from '@testing-library/react';
import { useElapsed } from './useElapsed';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('useElapsed', () => {
  it('returns "0.0s" before any tick', () => {
    const start = performance.now();
    const { result } = renderHook(() => useElapsed(start));
    expect(result.current).toMatch(/^\d+\.\d{1}s$/);
  });

  it('updates the elapsed string as time advances', () => {
    const start = performance.now();
    const { result } = renderHook(() => useElapsed(start));
    act(() => {
      vi.advanceTimersByTime(500);
    });
    expect(parseFloat(result.current)).toBeGreaterThanOrEqual(0.4);
  });

  it('clears its interval on unmount', () => {
    const start = performance.now();
    const { unmount } = renderHook(() => useElapsed(start));
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('respects reduced-motion (1s tick) when enabled', () => {
    const start = performance.now();
    const { result } = renderHook(() => useElapsed(start, { reduced: true }));
    act(() => {
      vi.advanceTimersByTime(900);
    });
    // With reduced=true, tick is 1000ms, so 900ms should not have triggered yet
    expect(result.current).toMatch(/^0\.0s$/);
    act(() => {
      vi.advanceTimersByTime(200);
    });
    expect(parseFloat(result.current)).toBeGreaterThanOrEqual(1.0);
  });
});
```

- [ ] **Step 5: Run — confirm fail**

```bash
npm run test:run -- src/hooks/useElapsed.test.ts
```

Expected: FAIL — module not found.

- [ ] **Step 6: Implement `src/hooks/useElapsed.ts`**

```ts
import { useEffect, useState } from 'react';

/**
 * Returns the seconds elapsed since `startedAt` (a `performance.now()` value)
 * formatted as `"X.Xs"`, updated every 80ms by default. Pass `reduced: true`
 * to update at 1s intervals (for prefers-reduced-motion).
 */
export function useElapsed(
  startedAt: number,
  opts: { reduced?: boolean } = {},
): string {
  const tickMs = opts.reduced ? 1000 : 80;
  const compute = () => `${((performance.now() - startedAt) / 1000).toFixed(1)}s`;
  const [text, setText] = useState(compute);

  useEffect(() => {
    setText(compute());
    const id = setInterval(() => setText(compute()), tickMs);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [startedAt, tickMs]);

  return text;
}
```

- [ ] **Step 7: Run — confirm pass**

```bash
npm run test:run -- src/hooks/useElapsed.test.ts
```

Expected: PASS.

- [ ] **Step 8: Commit**

```bash
git add src/hooks
git commit -m "feat(hooks): usePrefersReducedMotion (port), useElapsed"
```

---

## Task 11: Output state types + Empty / Loading / Error / Results subviews

**Files:**
- Create: `src/sections/Output.types.ts`
- Create: `src/sections/Output.subviews.tsx`, `src/sections/Output.subviews.test.tsx`
- Modify: `src/styles/pages/home.css` (append generator/output styling — `.sec`, `.sec-head`, `.sec-num`, `.sec-title`, `.empty`, `.loading-bar`, `.qlist`, `.q`, `.sk-bar`, `.err`)

- [ ] **Step 1: Create `src/sections/Output.types.ts`**

```ts
import type { Question } from '@/lib/generator';

export type OutputState =
  | { kind: 'empty' }
  | { kind: 'loading'; role: string; startedAt: number }
  | { kind: 'error'; role: string; message: string; code?: string }
  | { kind: 'results'; role: string; items: Question[] };

export const stateLabel = (state: OutputState): { label: string; sub: string } => {
  switch (state.kind) {
    case 'empty':
      return { label: 'idle', sub: 'awaiting input' };
    case 'loading':
      return { label: 'generating', sub: 'streaming from model' };
    case 'error':
      return { label: 'error', sub: 'request failed' };
    case 'results':
      return { label: 'ready', sub: `${state.items.length} questions for "${state.role}"` };
  }
};
```

- [ ] **Step 2: Append section/output styling to `src/styles/pages/home.css`**

Translate from `legacy/PromptHire.html` blocks: `.sec`, `.sec-head`, `.sec-num`, `.sec-title`, `.sec-meta`, `.empty`, `.empty .big`, `.loading-bar`, `.loading-bar .fill`, `.loading-meta`, `.qlist`, `.q`, `.q .num`, `.q .body`, `.q .cat`, `.q .text`, `.q .why`, `.q .actions`, `.sk-bar`, `.sk-cat`, `.sk-line`, `.sk-why`, `.err`, `.err .lbl`, `.err .body`, `.err .retry`. Sample skeleton (engineer fills in remaining details from legacy):

```css
.sec {
  max-width: var(--container-wrap);
  margin: 0 auto;
  padding: var(--space-12) 1.75rem;
  border-top: 1px solid var(--color-rule);
}
.sec-head {
  display: grid;
  grid-template-columns: auto 1fr auto;
  gap: var(--space-6);
  align-items: baseline;
  margin-bottom: var(--space-8);
}
.sec-num {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  color: var(--color-fg-mute);
  text-transform: uppercase;
  letter-spacing: var(--tracking-wider);
}
.sec-title {
  margin: 0;
  font-size: var(--text-2xl);
  font-weight: var(--weight-semi);
  letter-spacing: var(--tracking-tight);
}
.sec-meta {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  color: var(--color-fg-mute);
}

.empty {
  border: 1px dashed var(--color-rule);
  border-radius: var(--radius-md);
  padding: var(--space-8);
  text-align: center;
  color: var(--color-fg-mute);
  font-family: var(--font-mono);
  font-size: var(--text-md);
}
.empty .big {
  color: var(--color-fg);
  font-size: var(--text-lg);
  margin-bottom: var(--space-2);
}

.loading-bar {
  height: 2px;
  background: var(--color-rule);
  overflow: hidden;
  border-radius: var(--radius-pill);
}
.loading-bar .fill {
  height: 100%;
  width: 30%;
  background: var(--color-accent);
  animation: loadbar 1.4s var(--ease-out-quart) infinite;
}
.loading-meta {
  display: flex;
  justify-content: space-between;
  margin-top: var(--space-2);
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  color: var(--color-fg-mute);
}
@keyframes loadbar {
  0% {
    transform: translateX(-100%);
  }
  100% {
    transform: translateX(400%);
  }
}

.qlist {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}
.q {
  display: grid;
  grid-template-columns: auto 1fr auto;
  gap: var(--space-4);
  border: 1px solid var(--color-rule);
  border-radius: var(--radius-md);
  padding: var(--space-4);
  background: var(--color-paper-2);
}
.q .num {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  color: var(--color-fg-mute);
}
.q .cat {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  color: var(--color-accent-ink);
  text-transform: uppercase;
  letter-spacing: var(--tracking-wider);
}
.q .text {
  margin: var(--space-2) 0 var(--space-3);
  font-size: var(--text-lg);
  line-height: var(--leading-relaxed);
}
.q .why {
  margin: 0;
  font-size: var(--text-md);
  color: var(--color-fg-mute);
}
.q .why b {
  display: block;
  font-family: var(--font-mono);
  font-size: var(--text-2xs);
  text-transform: uppercase;
  letter-spacing: var(--tracking-wider);
  color: var(--color-fg-2);
}
.q .actions {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: var(--space-2);
}

.sk-bar {
  height: 0.6rem;
  background: var(--color-rule);
  border-radius: var(--radius-sm);
  margin: 4px 0;
  animation: var(--animate-breathe);
}
.sk-cat {
  width: 30%;
}
.sk-line {
  width: 90%;
}
.sk-line.s2 {
  width: 80%;
}
.sk-line.s3 {
  width: 60%;
}
.sk-why {
  width: 70%;
  margin-top: var(--space-3);
}
.sk-why2 {
  width: 50%;
}

.err {
  border: 1px solid var(--color-rust);
  background: rgba(154, 42, 26, 0.05);
  border-radius: var(--radius-md);
  padding: var(--space-6);
  display: grid;
  grid-template-columns: auto 1fr auto;
  gap: var(--space-4);
}
.err .lbl {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  color: var(--color-rust, #9a2a1a);
  text-transform: uppercase;
  letter-spacing: var(--tracking-wider);
}
.err .body h4 {
  margin: 0 0 var(--space-2);
}
.err .retry {
  border: 1px solid var(--color-fg);
  background: transparent;
  font-family: var(--font-mono);
  font-size: var(--text-sm);
  padding: var(--space-2) var(--space-3);
  cursor: pointer;
}
```

(Cross-check against `legacy/PromptHire.html` and adjust where the legacy values differ — the goal is pixel parity.)

- [ ] **Step 3: Write the subview tests**

`src/sections/Output.subviews.test.tsx`:

```tsx
import { render, screen, fireEvent } from '@testing-library/react';
import {
  EmptyState,
  LoadingState,
  ErrorState,
  ResultsList,
} from './Output.subviews';

describe('EmptyState', () => {
  it('shows the headline and prompt', () => {
    render(<EmptyState />);
    expect(screen.getByText('No questions yet')).toBeInTheDocument();
    expect(screen.getByText(/Enter a role above/)).toBeInTheDocument();
  });
});

describe('LoadingState', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('renders the role being generated', () => {
    render(<LoadingState role="Senior backend engineer" startedAt={performance.now()} />);
    expect(screen.getByText(/Senior backend engineer/)).toBeInTheDocument();
  });

  it('renders three skeleton cards', () => {
    const { container } = render(<LoadingState role="x" startedAt={performance.now()} />);
    expect(container.querySelectorAll('.q.sk')).toHaveLength(3);
  });
});

describe('ErrorState', () => {
  it('renders the message and fires onRetry on Retry click', () => {
    const onRetry = vi.fn();
    render(
      <ErrorState
        role="x"
        message="upstream timeout"
        code="UPSTREAM"
        onRetry={onRetry}
      />,
    );
    expect(screen.getByText(/Couldn't generate questions for "x"/)).toBeInTheDocument();
    expect(screen.getByText(/upstream timeout/)).toBeInTheDocument();
    expect(screen.getByText('UPSTREAM')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /try again/i }));
    expect(onRetry).toHaveBeenCalledOnce();
  });
});

describe('ResultsList', () => {
  const items = [
    { category: 'A', question: 'Q1?', rationale: 'R1' },
    { category: 'B', question: 'Q2?', rationale: 'R2' },
    { category: 'C', question: 'Q3?', rationale: 'R3' },
  ];

  it('renders each question with category, text, rationale', () => {
    render(<ResultsList role="x" items={items} onCopy={vi.fn()} onRegen={vi.fn()} />);
    expect(screen.getByText('Q1?')).toBeInTheDocument();
    expect(screen.getByText('R2')).toBeInTheDocument();
    expect(screen.getByText('A')).toBeInTheDocument();
  });

  it('calls onCopy with the question text on click', () => {
    const onCopy = vi.fn();
    render(<ResultsList role="x" items={items} onCopy={onCopy} onRegen={vi.fn()} />);
    fireEvent.click(screen.getAllByRole('button', { name: /copy/i })[0]);
    expect(onCopy).toHaveBeenCalledWith('Q1?');
  });

  it('calls onRegen on Regenerate click', () => {
    const onRegen = vi.fn();
    render(<ResultsList role="x" items={items} onCopy={vi.fn()} onRegen={onRegen} />);
    fireEvent.click(screen.getByRole('button', { name: /regenerate/i }));
    expect(onRegen).toHaveBeenCalledOnce();
  });
});
```

- [ ] **Step 4: Run — confirm fail**

```bash
npm run test:run -- src/sections/Output.subviews.test.tsx
```

Expected: FAIL — module not found.

- [ ] **Step 5: Implement `src/sections/Output.subviews.tsx`**

```tsx
import { useState } from 'react';
import type { Question } from '@/lib/generator';
import { useElapsed } from '@/hooks/useElapsed';
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion';

export function EmptyState() {
  return (
    <div className="empty">
      <div className="big">No questions yet</div>
      <div>Enter a role above to generate three.</div>
    </div>
  );
}

type LoadingProps = { role: string; startedAt: number };

export function LoadingState({ role, startedAt }: LoadingProps) {
  const reduced = usePrefersReducedMotion();
  const elapsed = useElapsed(startedAt, { reduced });

  return (
    <>
      {!reduced && (
        <div className="loading-bar">
          <div className="fill"></div>
        </div>
      )}
      <div className="loading-meta">
        <span>
          generating questions for{' '}
          <b style={{ color: 'var(--color-fg-2)' }}>{role}</b>…
        </span>
        <span>{elapsed}</span>
      </div>
      <div className="qlist skel" style={{ marginTop: 18 }}>
        {[1, 2, 3].map((n) => (
          <div className="q sk" key={n}>
            <div className="num">{String(n).padStart(2, '0')}</div>
            <div className="body">
              <div className="sk-bar sk-cat"></div>
              <div className="sk-bar sk-line"></div>
              <div className="sk-bar sk-line s2"></div>
              <div className="sk-bar sk-line s3"></div>
              <div className="sk-bar sk-why"></div>
              <div className="sk-bar sk-why2"></div>
            </div>
            <div className="actions"></div>
          </div>
        ))}
      </div>
    </>
  );
}

type ErrorProps = {
  role: string;
  message: string;
  code?: string;
  onRetry: () => void;
};

export function ErrorState({ role, message, code, onRetry }: ErrorProps) {
  return (
    <div className="err">
      <div className="lbl">ERROR · 500</div>
      <div className="body">
        <h4>Couldn't generate questions for "{role}"</h4>
        <p>
          {message} {code ? <code>{code}</code> : null}
        </p>
      </div>
      <button className="retry" type="button" onClick={onRetry}>
        Try again →
      </button>
    </div>
  );
}

type ResultsProps = {
  role: string;
  items: Question[];
  onCopy: (question: string) => void;
  onRegen: () => void;
};

export function ResultsList({ role, items, onCopy, onRegen }: ResultsProps) {
  return (
    <>
      <div className="qlist">
        {items.map((it, i) => (
          <ResultCard key={i} index={i} item={it} onCopy={onCopy} />
        ))}
      </div>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginTop: 14,
          fontFamily: 'var(--font-mono)',
          fontSize: '11.5px',
          color: 'var(--color-fg-mute)',
        }}
      >
        <span>
          {items.length} of {items.length} questions · for{' '}
          <b style={{ color: 'var(--color-fg-2)' }}>{role}</b>
        </span>
        <button
          type="button"
          onClick={onRegen}
          style={{
            background: 'transparent',
            border: 0,
            color: 'var(--color-fg)',
            fontFamily: 'var(--font-mono)',
            fontSize: '11.5px',
            borderBottom: '1px solid var(--color-fg)',
            padding: '0 0 1px',
            cursor: 'pointer',
          }}
        >
          regenerate ↻
        </button>
      </div>
    </>
  );
}

type CardProps = {
  index: number;
  item: Question;
  onCopy: (question: string) => void;
};

function ResultCard({ index, item, onCopy }: CardProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    onCopy(item.question);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1400);
  };

  return (
    <div className="q">
      <div className="num">{String(index + 1).padStart(2, '0')}</div>
      <div className="body">
        <span className="cat">{item.category || 'General'}</span>
        <p className="text">{item.question}</p>
        <p className="why">
          <b>What it surfaces</b>
          {item.rationale || ''}
        </p>
      </div>
      <div className="actions">
        <button type="button" onClick={handleCopy} className={copied ? 'copied' : ''}>
          {copied ? 'copied ✓' : 'copy →'}
        </button>
        <span className="hint" style={{ color: 'var(--color-fg-mute)', fontSize: 11 }}>
          ~5 min
        </span>
      </div>
    </div>
  );
}
```

- [ ] **Step 6: Run — confirm pass**

```bash
npm run test:run -- src/sections/Output.subviews.test.tsx
```

Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add src/sections/Output.types.ts src/sections/Output.subviews.tsx src/sections/Output.subviews.test.tsx src/styles/pages/home.css
git commit -m "feat(home): Output state types + empty/loading/error/results subviews"
```

---

## Task 12: Output state machine

**Files:**
- Create: `src/sections/Output.tsx`, `src/sections/Output.test.tsx`

- [ ] **Step 1: Write the Output test**

`src/sections/Output.test.tsx`:

```tsx
import { render, screen, fireEvent } from '@testing-library/react';
import Output from './Output';
import type { OutputState } from './Output.types';

const baseProps = {
  onRetry: vi.fn(),
  onRegen: vi.fn(),
  onCopy: vi.fn(),
};

describe('Output', () => {
  it('renders the empty state and the idle / awaiting input label', () => {
    render(<Output state={{ kind: 'empty' }} {...baseProps} />);
    expect(screen.getByText('No questions yet')).toBeInTheDocument();
    expect(screen.getByText(/idle/)).toBeInTheDocument();
    expect(screen.getByText(/awaiting input/)).toBeInTheDocument();
  });

  it('renders the loading state with skeleton cards', () => {
    const state: OutputState = { kind: 'loading', role: 'x', startedAt: performance.now() };
    const { container } = render(<Output state={state} {...baseProps} />);
    expect(container.querySelectorAll('.q.sk')).toHaveLength(3);
    expect(screen.getByText(/generating/)).toBeInTheDocument();
  });

  it('renders the error state and routes Retry to onRetry', () => {
    const onRetry = vi.fn();
    render(
      <Output
        state={{ kind: 'error', role: 'x', message: 'oops', code: 'X' }}
        onRetry={onRetry}
        onRegen={vi.fn()}
        onCopy={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: /try again/i }));
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it('renders the results state and routes Regenerate to onRegen', () => {
    const onRegen = vi.fn();
    render(
      <Output
        state={{
          kind: 'results',
          role: 'x',
          items: [
            { category: 'A', question: 'Q1', rationale: 'R1' },
            { category: 'B', question: 'Q2', rationale: 'R2' },
            { category: 'C', question: 'Q3', rationale: 'R3' },
          ],
        }}
        onRetry={vi.fn()}
        onRegen={onRegen}
        onCopy={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: /regenerate/i }));
    expect(onRegen).toHaveBeenCalledOnce();
  });

  it('marks the state container with role=status and aria-live=polite', () => {
    const { container } = render(<Output state={{ kind: 'empty' }} {...baseProps} />);
    const live = container.querySelector('[role="status"]');
    expect(live).toBeInTheDocument();
    expect(live).toHaveAttribute('aria-live', 'polite');
  });
});
```

- [ ] **Step 2: Run — confirm fail**

```bash
npm run test:run -- src/sections/Output.test.tsx
```

Expected: FAIL.

- [ ] **Step 3: Implement `src/sections/Output.tsx`**

```tsx
import type { OutputState } from './Output.types';
import { stateLabel } from './Output.types';
import {
  EmptyState,
  LoadingState,
  ErrorState,
  ResultsList,
} from './Output.subviews';

type Props = {
  state: OutputState;
  onRetry: () => void;
  onRegen: () => void;
  onCopy: (question: string) => void;
};

export default function Output({ state, onRetry, onRegen, onCopy }: Props) {
  const { label, sub } = stateLabel(state);

  return (
    <section className="sec" id="output">
      <div className="sec-head">
        <div className="sec-num">02 · Questions</div>
        <h2 className="sec-title">Generated for screening</h2>
        <div className="sec-meta out-state">
          <b>{label}</b> · {sub}
        </div>
      </div>
      <div role="status" aria-live="polite">
        {state.kind === 'empty' && <EmptyState />}
        {state.kind === 'loading' && (
          <LoadingState role={state.role} startedAt={state.startedAt} />
        )}
        {state.kind === 'error' && (
          <ErrorState
            role={state.role}
            message={state.message}
            code={state.code}
            onRetry={onRetry}
          />
        )}
        {state.kind === 'results' && (
          <ResultsList
            role={state.role}
            items={state.items}
            onCopy={onCopy}
            onRegen={onRegen}
          />
        )}
      </div>
    </section>
  );
}
```

- [ ] **Step 4: Run — confirm pass**

```bash
npm run test:run -- src/sections/Output.test.tsx
```

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/sections/Output.tsx src/sections/Output.test.tsx
git commit -m "feat(home): Output state machine wiring subviews"
```

---

## Task 13: Generator section (form + quick-fill chips)

**Files:**
- Create: `src/sections/Generator.tsx`, `src/sections/Generator.test.tsx`
- Modify: `src/styles/pages/home.css` (append `.gen`, `.gen-body`, `.lbl`, `.field`, input/button, `.quick`, `.q-lbl`, `.gen-foot` blocks)

- [ ] **Step 1: Append generator styling to `src/styles/pages/home.css`**

Translate from `legacy/PromptHire.html` `.gen`, `.gen-body`, `.lbl`, `.lbl .id`, `.field`, the input styling, the submit button, `.quick`, `.q-lbl`, `.gen-foot`. Skeleton:

```css
.gen {
  border: 1px solid var(--color-rule);
  border-radius: var(--radius-md);
  background: var(--color-paper-2);
}
.gen-body {
  padding: var(--space-6);
}
.gen .lbl {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  color: var(--color-fg-mute);
  text-transform: uppercase;
  letter-spacing: var(--tracking-wider);
  margin-bottom: var(--space-2);
}
.gen .lbl .id {
  color: var(--color-fg);
}
.gen .field {
  display: flex;
  gap: var(--space-3);
  align-items: stretch;
}
.gen .field input {
  flex: 1;
  padding: var(--space-3) var(--space-4);
  border: 1px solid var(--color-rule);
  background: var(--color-bg);
  font-size: var(--text-lg);
  color: var(--color-fg);
  border-radius: var(--radius-sm);
}
.gen .field input:focus {
  outline: none;
  border-color: var(--color-fg);
}
.gen .field button {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  padding: 0 var(--space-5);
  background: var(--color-fg);
  color: var(--color-bg);
  border: 1px solid var(--color-fg);
  font-family: var(--font-mono);
  font-size: var(--text-sm);
  cursor: pointer;
}
.gen .field button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
.gen .field button .arr {
  font-size: 16px;
}
.gen .quick {
  margin-top: var(--space-4);
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--space-2);
}
.gen .quick .q-lbl {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  color: var(--color-fg-mute);
  margin-right: var(--space-1);
}
.gen .quick button {
  border: 1px solid var(--color-rule);
  background: transparent;
  padding: var(--space-1) var(--space-3);
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  color: var(--color-fg-2);
  cursor: pointer;
  border-radius: var(--radius-pill);
}
.gen .quick button:hover {
  border-color: var(--color-fg);
  color: var(--color-fg);
}
.gen-foot {
  border-top: 1px solid var(--color-rule);
  padding: var(--space-3) var(--space-6);
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  color: var(--color-fg-mute);
}
```

- [ ] **Step 2: Write the Generator test**

`src/sections/Generator.test.tsx`:

```tsx
import { render, screen, fireEvent } from '@testing-library/react';
import Generator from './Generator';

describe('Generator', () => {
  it('does not call onSubmit when input is empty or whitespace', () => {
    const onSubmit = vi.fn();
    render(<Generator onSubmit={onSubmit} loading={false} />);
    fireEvent.submit(screen.getByRole('button', { name: /generate/i }).closest('form')!);
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('calls onSubmit with trimmed role on submit', () => {
    const onSubmit = vi.fn();
    render(<Generator onSubmit={onSubmit} loading={false} />);
    const input = screen.getByLabelText('JOB_TITLE') as HTMLInputElement;
    fireEvent.change(input, { target: { value: '  Senior backend engineer  ' } });
    fireEvent.submit(input.closest('form')!);
    expect(onSubmit).toHaveBeenCalledWith('Senior backend engineer');
  });

  it('quick-fill chips populate the input', () => {
    const onSubmit = vi.fn();
    render(<Generator onSubmit={onSubmit} loading={false} />);
    const chips = screen.getAllByRole('button').filter((b) => b.hasAttribute('data-fill'));
    expect(chips.length).toBeGreaterThan(0);
    fireEvent.click(chips[0]);
    const input = screen.getByLabelText('JOB_TITLE') as HTMLInputElement;
    expect(input.value).toBe(chips[0].getAttribute('data-fill'));
  });

  it('disables the submit button when loading is true', () => {
    render(<Generator onSubmit={vi.fn()} loading={true} />);
    expect(screen.getByRole('button', { name: /generate/i })).toBeDisabled();
  });
});
```

- [ ] **Step 3: Run — confirm fail**

```bash
npm run test:run -- src/sections/Generator.test.tsx
```

Expected: FAIL.

- [ ] **Step 4: Implement `src/sections/Generator.tsx`**

Note: extract the quick-fill role suggestions from `legacy/PromptHire.html` (search for `data-fill="..."`). Common samples: "Senior backend engineer", "Product designer", "Customer success lead", "Founding engineer".

```tsx
import { useRef, useState } from 'react';

type Props = {
  onSubmit: (role: string) => void;
  loading: boolean;
};

const SUGGESTIONS = [
  'Senior backend engineer',
  'Product designer',
  'Customer success lead',
  'Founding engineer',
];

export default function Generator({ onSubmit, loading }: Props) {
  const [value, setValue] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const role = value.trim();
    if (!role) {
      inputRef.current?.focus();
      return;
    }
    onSubmit(role);
  };

  return (
    <section className="sec" id="generator">
      <div className="sec-head">
        <div className="sec-num">01 · Input</div>
        <h2 className="sec-title">What role are you hiring for?</h2>
        <div className="sec-meta">required · text</div>
      </div>

      <div className="gen">
        <div className="gen-body">
          <label className="lbl" htmlFor="roleInput">
            <span className="id">JOB_TITLE</span>
          </label>
          <form className="field" onSubmit={submit} autoComplete="off">
            <input
              id="roleInput"
              ref={inputRef}
              value={value}
              onChange={(e) => setValue(e.target.value)}
              aria-label="JOB_TITLE"
              placeholder="e.g. Senior backend engineer"
            />
            <button type="submit" disabled={loading} aria-label="Generate questions">
              <span>generate</span>
              <span className="arr">→</span>
            </button>
          </form>

          <div className="quick">
            <span className="q-lbl">try:</span>
            {SUGGESTIONS.map((s) => (
              <button
                key={s}
                type="button"
                data-fill={s}
                onClick={() => {
                  setValue(s);
                  inputRef.current?.focus();
                }}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        <div className="gen-foot">
          press enter — questions generate in ~6 seconds.
        </div>
      </div>
    </section>
  );
}
```

- [ ] **Step 5: Run — confirm pass**

```bash
npm run test:run -- src/sections/Generator.test.tsx
```

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/sections/Generator.tsx src/sections/Generator.test.tsx src/styles/pages/home.css
git commit -m "feat(home): Generator section (form + quick-fill chips)"
```

---

## Task 14: Home page (run flow with AbortController)

**Files:**
- Create: `src/pages/Home.tsx`, `src/pages/Home.test.tsx`

- [ ] **Step 1: Write the Home integration test**

`src/pages/Home.test.tsx`:

```tsx
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import Home from './Home';

vi.mock('@/lib/generator', async () => {
  const actual = await vi.importActual<typeof import('@/lib/generator')>('@/lib/generator');
  return {
    ...actual,
    generateQuestions: vi.fn(),
  };
});

import { generateQuestions } from '@/lib/generator';

const happyPayload = {
  questions: [
    { category: 'A', question: 'Q1?', rationale: 'R1' },
    { category: 'B', question: 'Q2?', rationale: 'R2' },
    { category: 'C', question: 'Q3?', rationale: 'R3' },
  ],
};

describe('Home', () => {
  beforeEach(() => {
    vi.mocked(generateQuestions).mockReset();
  });

  it('happy path: typing a role and submitting renders three results', async () => {
    vi.mocked(generateQuestions).mockResolvedValue(happyPayload);

    render(<Home />);
    fireEvent.change(screen.getByLabelText('JOB_TITLE'), {
      target: { value: 'Senior backend engineer' },
    });
    fireEvent.submit(screen.getByLabelText('JOB_TITLE').closest('form')!);

    await waitFor(() => expect(screen.getByText('Q1?')).toBeInTheDocument());
    expect(screen.getByText('Q2?')).toBeInTheDocument();
    expect(screen.getByText('Q3?')).toBeInTheDocument();
    expect(screen.getByText(/ready/)).toBeInTheDocument();
  });

  it('error path: rejected fetch shows the error card with retry', async () => {
    const { GeneratorError } = await vi.importActual<typeof import('@/lib/generator')>(
      '@/lib/generator',
    );
    vi.mocked(generateQuestions).mockRejectedValue(
      new GeneratorError('upstream timeout', { status: 500, code: 'UPSTREAM' }),
    );

    render(<Home />);
    fireEvent.change(screen.getByLabelText('JOB_TITLE'), {
      target: { value: 'Senior backend engineer' },
    });
    fireEvent.submit(screen.getByLabelText('JOB_TITLE').closest('form')!);

    await waitFor(() =>
      expect(screen.getByText(/Couldn't generate questions/)).toBeInTheDocument(),
    );
    expect(screen.getByText(/upstream timeout/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /try again/i })).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run — confirm fail**

```bash
npm run test:run -- src/pages/Home.test.tsx
```

Expected: FAIL — module not found.

- [ ] **Step 3: Implement `src/pages/Home.tsx`**

```tsx
import { useCallback, useRef, useState } from 'react';
import Crumb from '@/components/ui/Crumb';
import Hero from '@/sections/Hero';
import Generator from '@/sections/Generator';
import Output from '@/sections/Output';
import type { OutputState } from '@/sections/Output.types';
import { generateQuestions, GeneratorError } from '@/lib/generator';

export default function Home() {
  const [state, setState] = useState<OutputState>({ kind: 'empty' });
  const lastRoleRef = useRef<string>('');
  const abortRef = useRef<AbortController | null>(null);

  const run = useCallback(async (role: string) => {
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    lastRoleRef.current = role;

    setState({ kind: 'loading', role, startedAt: performance.now() });

    try {
      const result = await generateQuestions(role, { signal: ctrl.signal });
      if (ctrl.signal.aborted) return;
      setState({ kind: 'results', role, items: result.questions });
    } catch (e) {
      if ((e as Error).name === 'AbortError') return;
      const err = e instanceof GeneratorError ? e : new GeneratorError((e as Error).message);
      setState({
        kind: 'error',
        role,
        message: err.message,
        code: err.code,
      });
    }
  }, []);

  const onRetry = useCallback(() => {
    if (lastRoleRef.current) void run(lastRoleRef.current);
  }, [run]);

  const onRegen = onRetry;

  const onCopy = useCallback(async (question: string) => {
    try {
      await navigator.clipboard.writeText(question);
    } catch {
      // Clipboard API unavailable — silently no-op (matches original behavior)
    }
  }, []);

  return (
    <>
      <Crumb
        segments={['home']}
        current="generator"
        stamp="May 9, 2026 · model: claude-haiku-4-5"
      />
      <Hero />
      <Generator onSubmit={run} loading={state.kind === 'loading'} />
      <Output state={state} onRetry={onRetry} onRegen={onRegen} onCopy={onCopy} />
    </>
  );
}
```

- [ ] **Step 4: Run — confirm pass**

```bash
npm run test:run -- src/pages/Home.test.tsx
```

Expected: 2 tests PASS.

- [ ] **Step 5: Commit**

```bash
git add src/pages/Home.tsx src/pages/Home.test.tsx
git commit -m "feat(home): Home page integration with AbortController-backed run flow"
```

---

## Task 15: Final wiring & verification

**Files:**
- Modify: `src/App.tsx`

- [ ] **Step 1: Replace `src/App.tsx` with the final composition**

```tsx
import Layout from '@/components/layout/Layout';
import Home from '@/pages/Home';

export default function App() {
  return (
    <Layout>
      <Home />
    </Layout>
  );
}
```

- [ ] **Step 2: Run the full test suite**

```bash
npm run test:run
```

Expected: All tests across `lib`, `hooks`, `components`, `sections`, `pages` pass.

- [ ] **Step 3: Run typecheck**

```bash
npm run typecheck
```

Expected: No errors.

- [ ] **Step 4: Run linter**

```bash
npm run lint
```

Expected: No errors. Fix any minor issues inline (unused imports, unused vars).

- [ ] **Step 5: Run formatter check, then format**

```bash
npm run format:check || npm run format
```

- [ ] **Step 6: Boot the dev server and smoke-test in a browser**

```bash
npm run dev
```

In a browser at `http://localhost:5173`:
- [ ] Navbar renders with the orange chevron glyph and "PromptHire" wordmark.
- [ ] Hero renders with the "written" word highlighted in orange.
- [ ] Pitch readme aside renders to the right of the hero.
- [ ] Crumb shows `home / generator · May 9, 2026 · model: claude-haiku-4-5`.
- [ ] Generator section: typing a role and clicking the quick-fill chips works; pressing Enter without text does nothing.
- [ ] Output state label starts as `idle · awaiting input`.
- [ ] Submitting transitions Output to `generating · streaming from model` (skeleton cards visible). Without a backend running, after a moment the request fails with a "Network error" card → Retry button visible.
- [ ] (If a FastAPI service is running on `:8000` with the contract from §6 of the spec, results render with three `.q` cards and a Regenerate button.)
- [ ] Footer renders with "© 2026 PromptHire — built in a weekend."
- [ ] No console errors.

Stop the server with `Ctrl+C`.

- [ ] **Step 7: Run the production build**

```bash
npm run build
```

Expected: `dist/` produced, no errors.

- [ ] **Step 8: Preview the production build**

```bash
npm run preview
```

Visit `http://localhost:4173` and confirm the page loads identically to dev.

- [ ] **Step 9: Commit**

```bash
git add src/App.tsx
git commit -m "feat: wire App with Layout + Home; full build green"
```

---

## Task 16: Dockerfile + nginx.conf

**Files:**
- Create: `Dockerfile`, `nginx.conf`

- [ ] **Step 1: Copy Dockerfile verbatim from aptiveon**

```bash
cp /home/noblet/personal/projects/aptiveon/website/Dockerfile Dockerfile
```

- [ ] **Step 2: Copy nginx.conf verbatim from aptiveon**

```bash
cp /home/noblet/personal/projects/aptiveon/website/nginx.conf nginx.conf
```

The bot-probe blocklist, SPA fallback, asset caching, security headers, and gzip transfer cleanly. The `/api/*` routing is **not** added here — it's deferred until the FastAPI deploy target is decided (per spec §7-8). For deploy shape #1 (upstream gateway routes `/api`), no edit is needed. For deploy shape #2 (frontend nginx fronts both), add this block above the `location /` block when you know the FastAPI hostname:

```nginx
location /api/ {
    proxy_pass http://fastapi:8000;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
}
```

- [ ] **Step 3: Smoke-test the Docker build (optional but recommended)**

```bash
docker build -t prompthire:local .
docker run --rm -p 8080:80 prompthire:local
```

In a browser, visit `http://localhost:8080`. Confirm the page renders. Stop with `Ctrl+C`. (If Docker isn't installed locally, skip this step — the CI build in Task 17 will validate it.)

- [ ] **Step 4: Commit**

```bash
git add Dockerfile nginx.conf
git commit -m "chore: Dockerfile (multi-stage) + nginx.conf"
```

---

## Task 17: GitHub Actions workflows

**Files:**
- Create: `.github/workflows/ci.yml`, `.github/workflows/deploy.yml`, `.github/workflows/cleanup-images.yml`

- [ ] **Step 1: Copy aptiveon workflows verbatim**

```bash
mkdir -p .github/workflows
cp /home/noblet/personal/projects/aptiveon/website/.github/workflows/ci.yml .github/workflows/ci.yml
cp /home/noblet/personal/projects/aptiveon/website/.github/workflows/deploy.yml .github/workflows/deploy.yml
cp /home/noblet/personal/projects/aptiveon/website/.github/workflows/cleanup-images.yml .github/workflows/cleanup-images.yml
```

- [ ] **Step 2: Retag the deploy workflow's project name in comments**

Edit `.github/workflows/ci.yml` and `.github/workflows/deploy.yml` and replace the comment header `Aptiveon Website` with `PromptHire`. Also replace the deploy notification echo text:

In `.github/workflows/deploy.yml`, change:

```yaml
- name: Deployment notification
  if: success()
  run: echo "Aptiveon website deployment triggered successfully."
```

to:

```yaml
- name: Deployment notification
  if: success()
  run: echo "PromptHire deployment triggered successfully."
```

The image name is derived from `${{ github.repository }}` automatically — no other change needed.

- [ ] **Step 3: Note about deploy secrets**

The `deploy.yml` workflow expects `DOKPLOY_WEBHOOK_URL` as a repo secret. If you don't have a Dokploy target yet, the deploy job will fail at the curl step until the secret is set. The CI and build jobs run independently and will continue to work without the secret.

If you want to disable the deploy job until ready, comment out or delete the `deploy:` job from `deploy.yml`. (The `build:` step still pushes to ghcr.io.)

- [ ] **Step 4: Commit**

```bash
git add .github/workflows
git commit -m "ci: GitHub Actions — CI checks, build & push, image cleanup"
```

---

## Task 18: CLAUDE.md

**Files:**
- Create: `CLAUDE.md`

- [ ] **Step 1: Read aptiveon's CLAUDE.md to understand the structure**

```bash
cat /home/noblet/personal/projects/aptiveon/website/CLAUDE.md
```

It contains: project overview, tech stack, scripts, file layout conventions, styling architecture conventions, testing conventions, and any project-specific rules.

- [ ] **Step 2: Create `CLAUDE.md`** based on the aptiveon version

Strategy: copy aptiveon's CLAUDE.md, then:
- Replace project overview text (PromptHire is a single-page tool that generates 3 interview questions for a given role; calls a FastAPI `/api/generate` backend).
- Remove aptiveon-specific notes about multi-page routing, splash screen, imagery library — none of those apply here.
- Keep tech stack, scripts, file layout, styling architecture, and testing sections — they all transfer.
- Add a short note: "The original 806-line static HTML lives at `legacy/PromptHire.html`. Treat it as the source of truth for any visual detail not yet captured in the React port."
- Add a note about the API contract: "Frontend talks to FastAPI at `/api/generate`; see `docs/superpowers/specs/2026-05-09-prompthire-vite-port-design.md` §6 for the contract. Local dev: Vite proxies `/api` → `http://localhost:8000`."

- [ ] **Step 3: Verify the file does not get committed accidentally**

`.gitignore` includes `CLAUDE.md` (per the verbatim copy from aptiveon). To track CLAUDE.md in git for this project, decide:

(a) Leave it ignored (private guidance file). No further action.

(b) Track it: edit `.gitignore` and remove the `CLAUDE.md` line.

Pick (a) by default unless you want CLAUDE.md to ship with the repo.

- [ ] **Step 4: Commit**

If (b) was chosen above:

```bash
git add .gitignore CLAUDE.md
git commit -m "docs: CLAUDE.md guidance for this project"
```

If (a): no commit needed — the file stays local.

---

## Task 19: Final verification & wrap

- [ ] **Step 1: Re-run the full test suite, lint, typecheck, format check, and build**

```bash
npm run test:run && npm run typecheck && npm run lint && npm run format:check && npm run build
```

Expected: every command exits 0.

- [ ] **Step 2: View the file tree to confirm structure matches the plan**

```bash
find . -maxdepth 4 -type d -not -path '*/node_modules*' -not -path '*/.git*' -not -path '*/dist*' | sort
```

Expected directories: `./.github/workflows`, `./docs/superpowers/{specs,plans}`, `./legacy`, `./public`, `./src/{components/layout, components/ui, hooks, lib, pages, sections, styles/components, styles/pages, test}`.

- [ ] **Step 3: Confirm `legacy/PromptHire.html` still exists and `uploads/` is gone**

```bash
ls legacy/PromptHire.html && ls uploads 2>&1 | grep -q "No such file"
```

Expected: legacy file present; uploads error indicates deletion succeeded.

- [ ] **Step 4: Final commit only if anything is uncommitted**

```bash
git status
```

If clean: nothing to commit. If anything is left, commit it with a clear message.

- [ ] **Step 5: Print the summary**

```bash
git log --oneline
```

Expected: a clean linear history from "chore: initial project toolchain" through "ci: GitHub Actions". The implementation is complete.

---

## Notes for the executor

- **TDD discipline:** Every component task follows test-first. Don't skip the "Run test, confirm fail" step — it catches setup mistakes (wrong import path, missing config) before they masquerade as unrelated bugs later.
- **CSS skeletons in this plan are starting points.** The legacy file (`legacy/PromptHire.html`) is the source of truth for any pixel detail not captured. When in doubt, open the relevant rule block in legacy and bring those exact values into the corresponding `*.css` file (substituting `var(--color-*)` / `var(--text-*)` / `var(--space-*)` for the original raw values where a token exists).
- **No backend yet.** All UI states (empty, loading, error, results) are reachable in tests via the mocked `generateQuestions`. Browser-side, you'll only see results once a FastAPI service implementing the spec contract is running on `:8000`. The error and empty states are reachable without a backend.
- **Commits are frequent on purpose.** If a step fails, you can roll back to a known-good commit without losing 200 lines of unrelated work.
