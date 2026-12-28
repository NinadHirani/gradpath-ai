/** Create the animation clock in a mounted effect, not during React render. */
export function createSceneClock(now: () => number = () => performance.now()) {
  const startTime = now();
  let lastTime = startTime;
  return {
    getDelta() {
      const timestamp = now();
      const delta = Math.max(0, Math.min((timestamp - lastTime) * 0.001, 0.1));
      lastTime = timestamp;
      return delta;
    },
    getElapsedTime() {
      return Math.max(0, (now() - startTime) * 0.001);
    },
  };
}
