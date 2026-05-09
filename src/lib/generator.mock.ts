import type { GenerateResult, Question } from './generator';

const CANNED: Question[] = [
  {
    category: 'Domain Depth',
    question: 'Walk me through the most complex problem you have shipped in this domain.',
    rationale: 'Reveals what depth they actually own vs. surface familiarity.',
  },
  {
    category: 'Collaboration',
    question: 'Describe a disagreement with an engineer that ended in a better outcome.',
    rationale: 'Shows whether they can hold a position and update on evidence.',
  },
  {
    category: 'Trade-offs',
    question: 'Give an example of a deliberate trade-off you made under deadline pressure.',
    rationale: 'Surfaces judgement: what they cut, what they kept, and why.',
  },
];

type Mode = 'ok' | 'error' | 'short';

export async function mockGenerateQuestions(
  _role: string,
  opts: { delayMs?: number; mode?: Mode } = {},
): Promise<GenerateResult> {
  const { delayMs = 600, mode = 'ok' } = opts;
  await new Promise((r) => setTimeout(r, delayMs));
  if (mode === 'error') throw new Error('mock failure');
  if (mode === 'short') return { questions: [CANNED[0]] };
  return { questions: CANNED };
}
