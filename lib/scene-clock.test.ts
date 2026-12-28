import { describe, expect, it } from 'vitest';
import { createSceneClock } from './scene-clock';

describe('mounted scene clock', () => {
  it('measures elapsed seconds and frame intervals, not render time', () => {
    let time = 1000;
    const clock = createSceneClock(() => time);
    time = 1016;
    expect(clock.getDelta()).toBeCloseTo(0.016);
    expect(clock.getElapsedTime()).toBeCloseTo(0.016);
    time = 1032;
    expect(clock.getDelta()).toBeCloseTo(0.016);
    expect(clock.getElapsedTime()).toBeCloseTo(0.032);
  });

  it('clamps the frame delta after a long pause and never returns a negative interval', () => {
    let time = 1000;
    const clock = createSceneClock(() => time);
    time = 2000;
    expect(clock.getDelta()).toBe(0.1);
    expect(clock.getElapsedTime()).toBe(1);
    time = 1999;
    expect(clock.getDelta()).toBe(0);
    expect(clock.getElapsedTime()).toBeCloseTo(0.999);
  });
});
