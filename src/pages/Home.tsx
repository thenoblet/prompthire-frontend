import { useCallback, useEffect, useRef, useState } from 'react';
import Container from '@/components/ui/Container';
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

  useEffect(() => () => abortRef.current?.abort(), []);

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
        status: err.status,
        retryable: err.retryable,
        referenceId: err.referenceId,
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
    <Container>
      <Crumb
        segments={['home']}
        current="generator"
        stamp="May 9, 2026"
      />
      <Hero />
      <Generator onSubmit={run} loading={state.kind === 'loading'} />
      <Output state={state} onRetry={onRetry} onRegen={onRegen} onCopy={onCopy} />
    </Container>
  );
}
