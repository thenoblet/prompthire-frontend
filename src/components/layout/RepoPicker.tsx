import { useEffect, useId, useRef } from 'react';

type Props = {
  open: boolean;
  onClose: () => void;
};

const REPOS = [
  {
    label: 'Frontend',
    name: 'prompthire-frontend',
    href: 'https://github.com/thenoblet/prompthire-frontend',
    desc: 'React 19 · Vite 6 · TypeScript SPA',
  },
  {
    label: 'Backend',
    name: 'prompthire-backend',
    href: 'https://github.com/thenoblet/prompthire-backend',
    desc: 'FastAPI · LiteLLM · Python',
  },
] as const;

/**
 * Modal that lets a visitor pick which PromptHire repo to open on GitHub.
 *
 * - Closes on ESC, on click outside the dialog, and via the × button.
 * - Locks body scroll while open and restores prior focus on close.
 * - Initial focus lands on the first repo card. Tab + Shift+Tab cycle
 *   inside the dialog (lightweight focus trap, sufficient for 3 nodes).
 */
export default function RepoPicker({ open, onClose }: Props) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const previousFocus = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;

    previousFocus.current = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusables = () =>
      Array.from(
        dialogRef.current?.querySelectorAll<HTMLElement>('a[href], button:not([disabled])') ?? [],
      );

    focusables()[0]?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
        return;
      }
      if (e.key === 'Tab') {
        const list = focusables();
        if (list.length === 0) return;
        const first = list[0];
        const last = list[list.length - 1];
        const active = document.activeElement as HTMLElement | null;
        if (e.shiftKey && active === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && active === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
      previousFocus.current?.focus();
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="modal-shroud" onClick={onClose} data-testid="modal-shroud">
      <div
        ref={dialogRef}
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(e) => e.stopPropagation()}
      >
        <header className="modal-head">
          <span className="modal-num">~/repos</span>
          <h2 id={titleId} className="modal-title">
            View source on GitHub
          </h2>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Close">
            ×
          </button>
        </header>
        <div className="modal-body">
          <p className="modal-dek">PromptHire is two repos — pick the one you want to read.</p>
          <div className="repo-grid">
            {REPOS.map((r) => (
              <a
                key={r.href}
                className="repo-card"
                href={r.href}
                target="_blank"
                rel="noopener noreferrer"
              >
                <span className="repo-label">{r.label}</span>
                <span className="repo-name">{r.name}</span>
                <span className="repo-desc">{r.desc}</span>
                <span className="repo-arr" aria-hidden="true">
                  →
                </span>
              </a>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
