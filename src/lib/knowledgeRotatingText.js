const DEFAULT_TIMINGS = { letter: 95, hold: 5500, exit: 200, enter: 200, start: 180 };

export function createRotatingText({ lines, onUpdate, clock, random = Math.random, timings = {} }) {
  const time = { ...DEFAULT_TIMINGS, ...timings };
  const scheduler = clock || {
    now: () => performance.now(),
    setTimeout: (callback, delay) => setTimeout(callback, delay),
    clearTimeout: timer => clearTimeout(timer),
  };
  const normalize = values => [...new Set((values || []).filter(value => typeof value === 'string')
    .map(value => value.trim()).filter(Boolean))];
  let pool = normalize(lines);
  if (!pool.length) pool = ['让知识看得更清楚'];
  let index = -1, visible = 0, phase = 'typing';
  let running = true, reduced = false, disposed = false;
  let timer = null, pending = null, remaining = 0, due = 0, generation = 0;

  function getState() {
    const text = pool[Math.max(0, index)];
    return { text, visibleText: Array.from(text).slice(0, visible).join(''), phase, running, reduced };
  }
  const emit = () => { if (!disposed) onUpdate(getState()); };
  function cancel() {
    if (timer !== null) scheduler.clearTimeout(timer);
    timer = null; pending = null; remaining = 0; generation++;
  }
  function arm() {
    if (!pending || !running || reduced || disposed) return;
    const token = generation;
    due = scheduler.now() + remaining;
    timer = scheduler.setTimeout(() => {
      if (disposed || token !== generation) return;
      const callback = pending;
      timer = null; pending = null; remaining = 0;
      callback?.();
    }, remaining);
  }
  function schedule(callback, delay) {
    cancel();
    pending = callback; remaining = delay;
    arm();
  }
  function pick() {
    const choices = pool.map((_, position) => position).filter(position => pool.length === 1 || position !== index);
    index = choices[Math.min(choices.length - 1, Math.floor(random() * choices.length))];
  }
  function hold() {
    phase = 'holding'; emit();
    if (!reduced) schedule(exitLine, time.hold);
  }
  function typeNext() {
    visible = Math.min(visible + 1, Array.from(pool[index]).length);
    if (visible === Array.from(pool[index]).length) hold();
    else { phase = 'typing'; emit(); schedule(typeNext, time.letter); }
  }
  function exitLine() {
    phase = 'exiting'; emit();
    schedule(() => startLine(false), time.exit);
  }
  function startLine(first, keep = false) {
    cancel();
    if (!keep || index < 0) pick();
    visible = 0;
    if (reduced) {
      visible = Array.from(pool[index]).length; phase = 'holding'; emit(); return;
    }
    phase = first ? 'typing' : 'entering'; emit();
    if (first) schedule(typeNext, time.start);
    else schedule(() => {
      phase = 'typing'; emit(); schedule(typeNext, time.letter);
    }, time.enter);
  }
  function setRunning(value) {
    if (disposed || running === value) return;
    running = value;
    if (!running && timer !== null) {
      remaining = Math.max(0, due - scheduler.now());
      scheduler.clearTimeout(timer); timer = null;
    } else if (running) arm();
  }
  function setReducedMotion(value) {
    if (disposed || reduced === value) return;
    reduced = value;
    startLine(true, true);
  }
  function setLines(values) {
    if (disposed) return;
    const nextPool = normalize(values);
    if (!nextPool.length) return;
    pool = nextPool; index = -1;
    startLine(true);
    // Changing the theme while paused should still provide readable new copy.
    if (!running && !reduced) {
      cancel(); visible = Array.from(pool[index]).length; hold();
    }
  }
  function replay() { if (!disposed) startLine(true, true); }
  function dispose() { cancel(); disposed = true; }

  startLine(true);
  return { getState, setRunning, setReducedMotion, setLines, replay, dispose };
}
