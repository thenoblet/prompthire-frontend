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

export async function generateQuestions(
  role: string,
  opts: { signal?: AbortSignal } = {},
): Promise<GenerateResult> {
  const base = import.meta.env.VITE_API_BASE_URL ?? '';
  const url = `${base}/api/v1/generate`;

  let res: Response;
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ role }),
      signal: opts.signal,
    });
  } catch (e) {
    if ((e as Error).name === 'AbortError') throw e;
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
