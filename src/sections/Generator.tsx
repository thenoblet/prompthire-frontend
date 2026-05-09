import { useRef, useState } from 'react';

type Props = {
  onSubmit: (role: string) => void;
  loading: boolean;
};

/**
 * Quick-fill suggestions — verbatim from legacy/PromptHire.html `data-fill`.
 * Keep these strings in sync with the legacy if you ever re-shoot them.
 */
const SUGGESTIONS: ReadonlyArray<{ fill: string; label: string }> = [
  { fill: 'Founding Engineer at a developer tools startup', label: 'Founding Engineer' },
  { fill: 'Senior Product Designer (B2B SaaS)', label: 'Sr. Product Designer' },
  { fill: 'Head of Sales, Series A SaaS', label: 'Head of Sales' },
  { fill: 'Junior Data Analyst, e-commerce', label: 'Jr. Data Analyst' },
];

/**
 * `01 · Input` — the only input on the page.
 *
 * - Trims the role on submit; ignores empty/whitespace-only input
 *   (and re-focuses the field so the user knows where to type).
 * - Quick-fill chips populate the input and refocus it.
 * - The submit button is disabled while a generation is in flight.
 */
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
            <span>— be specific (e.g. &ldquo;Senior Customer Success Manager, SMB&rdquo;)</span>
          </label>
          <form className="field" onSubmit={submit} autoComplete="off">
            <input
              id="roleInput"
              ref={inputRef}
              type="text"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              aria-label="JOB_TITLE"
              placeholder="Customer Success Manager"
            />
            <button type="submit" disabled={loading} aria-label="Generate questions">
              <span>Generate Questions</span>
              <span className="arr">→</span>
            </button>
          </form>

          <div className="quick">
            <span className="q-lbl">try:</span>
            {SUGGESTIONS.map((s) => (
              <button
                key={s.fill}
                type="button"
                data-fill={s.fill}
                onClick={() => {
                  setValue(s.fill);
                  inputRef.current?.focus();
                }}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        <div className="gen-foot">
          <span>questions written for your role, in seconds</span>
          <span>
            <kbd>↵</kbd> to submit
          </span>
        </div>
      </div>
    </section>
  );
}
