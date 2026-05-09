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
