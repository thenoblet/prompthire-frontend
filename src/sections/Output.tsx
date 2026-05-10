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
            status={state.status}
            retryable={state.retryable}
            referenceId={state.referenceId}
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
