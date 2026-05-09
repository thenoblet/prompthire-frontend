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
