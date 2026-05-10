export type Question = {
  category: string;
  question: string;
  rationale: string;
};

export type GenerateResult = { questions: Question[] };

export class GeneratorError extends Error {
  status?: number;
  code?: string;
  severity?: string;
  retryable?: boolean;
  referenceId?: string;
  details?: unknown[];
  constructor(
    message: string,
    opts: {
      status?: number;
      code?: string;
      severity?: string;
      retryable?: boolean;
      referenceId?: string;
      details?: unknown[];
    } = {},
  ) {
    super(message);
    this.name = 'GeneratorError';
    this.status = opts.status;
    this.code = opts.code;
    this.severity = opts.severity;
    this.retryable = opts.retryable;
    this.referenceId = opts.referenceId;
    this.details = opts.details;
  }
}

type ErrorDetail = {
  message?: string;
  code?: string;
  severity?: string;
  retryable?: boolean;
  reference_id?: string;
  details?: unknown[];
};

const isQuestion = (x: unknown): x is Question =>
  typeof x === 'object' &&
  x !== null &&
  typeof (x as Question).category === 'string' &&
  typeof (x as Question).question === 'string' &&
  typeof (x as Question).rationale === 'string';

const BAD_SHAPE = new GeneratorError('The model returned an unexpected response.', {
  code: 'BAD_SHAPE',
});

const parseJsonOrNull = (text: string): unknown => {
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
};

/**
 * Default frontend deadline. Kept slightly above the backend's
 * REQUEST_BUDGET_SECONDS (45s default) so the backend's 504 reaches the
 * client instead of the network being cut from this side.
 */
const DEFAULT_TIMEOUT_MS = 60_000;

const combineSignals = (
  ...signals: (AbortSignal | undefined)[]
): AbortSignal | undefined => {
  const real = signals.filter((s): s is AbortSignal => s !== undefined);
  if (real.length === 0) return undefined;
  if (real.length === 1) return real[0];
  // Manual combiner — works in any environment without depending on
  // AbortSignal.any (which jsdom and older Safari may lack).
  const ctrl = new AbortController();
  for (const s of real) {
    if (s.aborted) {
      ctrl.abort(s.reason);
      return ctrl.signal;
    }
    s.addEventListener('abort', () => ctrl.abort(s.reason), { once: true });
  }
  return ctrl.signal;
};

export async function generateQuestions(
  role: string,
  opts: { signal?: AbortSignal; timeoutMs?: number } = {},
): Promise<GenerateResult> {
  const base = import.meta.env.VITE_API_BASE_URL ?? '';
  const url = `${base}/api/v1/generate`;
  const timeoutMs = opts.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const timeoutSignal = AbortSignal.timeout(timeoutMs);
  const signal = combineSignals(opts.signal, timeoutSignal);

  let res: Response;
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ role }),
      signal,
    });
  } catch (e) {
    const err = e as Error;
    // Caller-driven abort (resubmit) — propagate so the caller can ignore.
    if (err.name === 'AbortError' && opts.signal?.aborted) throw e;
    // Either AbortError or TimeoutError from our timeoutSignal counts as timeout.
    if (err.name === 'AbortError' || err.name === 'TimeoutError') {
      throw new GeneratorError(
        'The request took too long. Please try again.',
        { code: 'REQUEST_TIMEOUT', retryable: true, severity: 'warning' },
      );
    }
    throw new GeneratorError('Network error — could not reach the generator service.');
  }

  if (!res.ok) {
    const body = parseJsonOrNull(await res.text().catch(() => '')) as
      | { error?: ErrorDetail }
      | null;
    const err = body?.error;
    throw new GeneratorError(err?.message ?? `${res.status} ${res.statusText}`.trim(), {
      status: res.status,
      code: err?.code ?? `HTTP_${res.status}`,
      severity: err?.severity,
      retryable: err?.retryable,
      referenceId: err?.reference_id,
      details: err?.details,
    });
  }

  let json: unknown;
  try {
    json = await res.json();
  } catch {
    throw BAD_SHAPE;
  }

  const questions = (json as { data?: { questions?: unknown } } | null)?.data?.questions;
  if (!Array.isArray(questions) || questions.length < 3) throw BAD_SHAPE;
  const sliced = questions.slice(0, 3);
  if (!sliced.every(isQuestion)) throw BAD_SHAPE;

  return { questions: sliced };
}
