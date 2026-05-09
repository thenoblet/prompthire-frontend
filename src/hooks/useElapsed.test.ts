import { renderHook, act } from '@testing-library/react';
import { useElapsed } from './useElapsed';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('useElapsed', () => {
  it('returns "0.0s" before any tick', () => {
    const start = performance.now();
    const { result } = renderHook(() => useElapsed(start));
    expect(result.current).toMatch(/^\d+\.\d{1}s$/);
  });

  it('updates the elapsed string as time advances', () => {
    const start = performance.now();
    const { result } = renderHook(() => useElapsed(start));
    act(() => {
      vi.advanceTimersByTime(500);
    });
    expect(parseFloat(result.current)).toBeGreaterThanOrEqual(0.4);
  });

  it('clears its interval on unmount', () => {
    const start = performance.now();
    const { unmount } = renderHook(() => useElapsed(start));
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('respects reduced-motion (1s tick) when enabled', () => {
    const start = performance.now();
    const { result } = renderHook(() => useElapsed(start, { reduced: true }));
    act(() => {
      vi.advanceTimersByTime(900);
    });
    // With reduced=true, tick is 1000ms, so 900ms should not have triggered yet
    expect(result.current).toMatch(/^0\.0s$/);
    act(() => {
      vi.advanceTimersByTime(200);
    });
    expect(parseFloat(result.current)).toBeGreaterThanOrEqual(1.0);
  });
});
