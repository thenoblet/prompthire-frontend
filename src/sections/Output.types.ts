import type { Question } from '@/lib/generator';

export type OutputState =
  | { kind: 'empty' }
  | { kind: 'loading'; role: string; startedAt: number }
  | {
      kind: 'error';
      role: string;
      message: string;
      code?: string;
      status?: number;
      retryable?: boolean;
      referenceId?: string;
    }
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
