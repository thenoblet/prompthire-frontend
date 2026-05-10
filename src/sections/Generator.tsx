import { useEffect, useId, useRef, useState } from 'react';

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

const EMPTY_INPUT_MESSAGE = 'Please enter a job title to continue.';

/**
 * `01 · Input` — the only input on the page.
 *
 * - Trims the role on submit; an empty submit shakes the input and shows an
 *   inline error until the user types or picks a quick-fill chip.
 * - Quick-fill chips populate the input and refocus it.
 * - The submit button is disabled while a generation is in flight.
 */
export default function Generator({ onSubmit, loading }: Props) {
  const [value, setValue] = useState('');
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const errorId = useId();

  useEffect(() => {
    const el = formRef.current;
    if (!el) return;
    const onEnd = () => el.classList.remove('shake');
    el.addEventListener('animationend', onEnd);
    return () => el.removeEventListener('animationend', onEnd);
  }, []);

  const triggerShake = () => {
    const el = formRef.current;
    if (!el) return;
    el.classList.remove('shake');
    // Force reflow so the animation re-triggers on consecutive empty submits.
    void el.offsetWidth;
    el.classList.add('shake');
  };

  const clearError = () => {
    if (error) setError(null);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const role = value.trim();
    if (!role) {
      setError(EMPTY_INPUT_MESSAGE);
      triggerShake();
      inputRef.current?.focus();
      return;
    }
    setError(null);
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
          <form ref={formRef} className="field" onSubmit={submit} autoComplete="off">
            <input
              id="roleInput"
              ref={inputRef}
              type="text"
              value={value}
              onChange={(e) => {
                setValue(e.target.value);
                clearError();
              }}
              aria-label="JOB_TITLE"
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? errorId : undefined}
              placeholder="Customer Success Manager"
            />
            <button type="submit" disabled={loading} aria-label="Generate questions">
              <span>Generate Questions</span>
              <span className="arr">→</span>
            </button>
          </form>

          <p
            id={errorId}
            className="err-text"
            role="alert"
            aria-live="polite"
            data-visible={error ? true : undefined}
          >
            {error ?? ''}
          </p>

          <div className="quick">
            <span className="q-lbl">try:</span>
            {SUGGESTIONS.map((s) => (
              <button
                key={s.fill}
                type="button"
                data-fill={s.fill}
                onClick={() => {
                  setValue(s.fill);
                  clearError();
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
