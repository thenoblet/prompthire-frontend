export type Question = {
  category: string;
  question: string;
  rationale: string;
};

export type GenerateResult = { questions: Question[] };

export class GeneratorError extends Error {
  status?: number;
  code?: string;
  constructor(message: string, opts: { status?: number; code?: string } = {}) {
    super(message);
    this.name = 'GeneratorError';
    this.status = opts.status;
    this.code = opts.code;
  }
}

const isQuestion = (x: unknown): x is Question =>
  typeof x === 'object' &&
  x !== null &&
  typeof (x as Question).category === 'string' &&
  typeof (x as Question).question === 'string' &&
  typeof (x as Question).rationale === 'string';

const BAD_SHAPE = new GeneratorError('The model returned an unexpected response.', {
  code: 'BAD_SHAPE',
});

export async function generateQuestions(
  role: string,
  opts: { signal?: AbortSignal } = {},
): Promise<GenerateResult> {
  const base = (import.meta.env.VITE_API_BASE_URL ?? '') as string;
  const url = `${base}/api/generate`;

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
    const text = await res.text().catch(() => '');
    let body: { message?: string; code?: string } | null = null;
    if (text) {
      try {
        body = JSON.parse(text) as { message?: string; code?: string };
      } catch {
        body = null;
      }
    }
    throw new GeneratorError(body?.message ?? `${res.status} ${res.statusText}`.trim(), {
      status: res.status,
      code: body?.code ?? `HTTP_${res.status}`,
    });
  }

  let json: unknown;
  try {
    json = await res.json();
  } catch {
    throw BAD_SHAPE;
  }

  const questions = (json as { questions?: unknown }).questions;
  if (!Array.isArray(questions) || questions.length < 3) throw BAD_SHAPE;
  const sliced = questions.slice(0, 3);
  if (!sliced.every(isQuestion)) throw BAD_SHAPE;

  return { questions: sliced };
}
