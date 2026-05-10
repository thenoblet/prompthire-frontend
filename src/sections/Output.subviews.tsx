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
          generating questions for <b style={{ color: 'var(--color-fg-2)' }}>{role}</b>…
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
  status?: number;
  retryable?: boolean;
  referenceId?: string;
  onRetry: () => void;
};

type ErrorView = { title: string; body: string };

/**
 * Map an error to friendly user-facing copy.
 *
 * HTTP status takes precedence over backend `code` for service-level
 * failures (429, 502/503/504) — the status is a more reliable signal than
 * a code that may be misattributed upstream (e.g. a Gemini rate-limit
 * surfacing as `BAD_SHAPE` after retry exhaustion). For 4xx/500 we trust
 * the code, since those can describe genuine logic-level problems.
 */
function presentError(role: string, message: string, code?: string, status?: number): ErrorView {
  if (status === 429) {
    return {
      title: "You're sending requests too quickly",
      body: 'Wait a few seconds, then try again.',
    };
  }
  if (status === 502 || status === 503 || status === 504) {
    return {
      title: 'The generator is busy or upstream timed out',
      body: 'This is usually transient. Wait a moment and try again.',
    };
  }

  switch (code) {
    case 'BAD_SHAPE':
      return {
        title: 'The model returned a malformed response',
        body: 'This usually clears on a second attempt. Try again, or refine the role and resubmit.',
      };
    case 'RATE_LIMIT':
    case 'HTTP_429':
      return {
        title: 'The generator is rate-limited right now',
        body: 'Upstream is throttling requests. Wait a few seconds and try again.',
      };
    case 'HTTP_400':
    case 'VALIDATION':
      return {
        title: "We couldn't process that role",
        body: message || 'Try a more specific job title.',
      };
    case 'HTTP_500':
      return {
        title: 'The generator service hit an internal error',
        body: 'Please try again in a moment.',
      };
  }
  if (!code && !status) {
    return {
      title: "Couldn't reach the generator service",
      body: message || 'Check your connection and try again.',
    };
  }
  return {
    title: `Couldn't generate questions for "${role}"`,
    body: message,
  };
}

export function ErrorState({
  role,
  message,
  code,
  status,
  retryable,
  referenceId,
  onRetry,
}: ErrorProps) {
  const { title, body } = presentError(role, message, code, status);
  const showRetry = retryable !== false;
  const hasRef = code || referenceId;

  return (
    <div className="err">
      <div className="lbl">{status ? `ERROR · ${status}` : 'ERROR'}</div>
      <div className="body">
        <h4>{title}</h4>
        <p>{body}</p>
        {hasRef && (
          <p className="ref">
            {code && (
              <>
                code: <code>{code}</code>
              </>
            )}
            {code && referenceId && ' · '}
            {referenceId && (
              <>
                ref: <code>{referenceId}</code>
              </>
            )}
          </p>
        )}
      </div>
      {showRetry && (
        <button className="retry" type="button" onClick={onRetry}>
          Try again →
        </button>
      )}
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
