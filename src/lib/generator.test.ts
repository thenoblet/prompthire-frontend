import { generateQuestions } from './generator';

const validPayload = {
  data: {
    questions: [
      { category: 'Domain Depth', question: 'Q1?', rationale: 'R1' },
      { category: 'Collaboration', question: 'Q2?', rationale: 'R2' },
      { category: 'Edge Cases', question: 'Q3?', rationale: 'R3' },
    ],
  },
  meta: null,
};

const mockFetch = (impl: typeof fetch) => {
  vi.stubGlobal('fetch', vi.fn(impl));
};

describe('generateQuestions', () => {
  beforeEach(() => {
    vi.unstubAllGlobals();
  });

  it('resolves with parsed payload on a 200 with valid 3-question shape', async () => {
    mockFetch(
      async () =>
        new Response(JSON.stringify(validPayload), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        }),
    );

    const result = await generateQuestions('Senior backend engineer');
    expect(result.questions).toHaveLength(3);
    expect(result.questions[0]).toEqual({
      category: 'Domain Depth',
      question: 'Q1?',
      rationale: 'R1',
    });
  });

  it('throws GeneratorError with code BAD_SHAPE on fewer than 3 questions', async () => {
    mockFetch(
      async () =>
        new Response(
          JSON.stringify({ data: { questions: [validPayload.data.questions[0]] }, meta: null }),
          {
            status: 200,
            headers: { 'content-type': 'application/json' },
          },
        ),
    );

    await expect(generateQuestions('x')).rejects.toMatchObject({
      name: 'GeneratorError',
      code: 'BAD_SHAPE',
    });
  });

  it('throws GeneratorError carrying error.message and error.code on a 500 with JSON envelope', async () => {
    mockFetch(
      async () =>
        new Response(
          JSON.stringify({
            error: {
              message: 'upstream timeout',
              code: 'UPSTREAM_ERROR',
              severity: 'error',
              retryable: true,
              reference_id: 'abc123',
            },
          }),
          {
            status: 500,
            headers: { 'content-type': 'application/json' },
          },
        ),
    );

    await expect(generateQuestions('x')).rejects.toMatchObject({
      name: 'GeneratorError',
      status: 500,
      message: 'upstream timeout',
      code: 'UPSTREAM_ERROR',
      severity: 'error',
      retryable: true,
      referenceId: 'abc123',
    });
  });

  it('uses HTTP_<status> code on a non-2xx with no JSON body', async () => {
    mockFetch(
      async () =>
        new Response('Service Unavailable', {
          status: 503,
          statusText: 'Service Unavailable',
        }),
    );

    await expect(generateQuestions('x')).rejects.toMatchObject({
      name: 'GeneratorError',
      status: 503,
      code: 'HTTP_503',
    });
  });

  it('wraps a network rejection in a GeneratorError', async () => {
    mockFetch(async () => {
      throw new TypeError('failed to fetch');
    });

    await expect(generateQuestions('x')).rejects.toMatchObject({
      name: 'GeneratorError',
      message: expect.stringMatching(/network/i),
    });
  });

  it('rethrows AbortError when the signal is aborted', async () => {
    mockFetch(async (_url, init) => {
      const signal = (init as RequestInit).signal!;
      return await new Promise<Response>((_resolve, reject) => {
        signal.addEventListener('abort', () => {
          reject(new DOMException('aborted', 'AbortError'));
        });
      });
    });

    const ctrl = new AbortController();
    const p = generateQuestions('x', { signal: ctrl.signal });
    ctrl.abort();
    await expect(p).rejects.toMatchObject({ name: 'AbortError' });
  });

  it('uses VITE_API_BASE_URL when set', async () => {
    const fetchMock = vi.fn(
      async () =>
        new Response(JSON.stringify(validPayload), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        }),
    );
    vi.stubGlobal('fetch', fetchMock);
    vi.stubEnv('VITE_API_BASE_URL', 'https://api.example.com');

    await generateQuestions('x');
    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.example.com/api/v1/generate',
      expect.any(Object),
    );

    vi.unstubAllEnvs();
  });
});
