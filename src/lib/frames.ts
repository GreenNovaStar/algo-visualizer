import type { Frame, Recording, Step } from "./types";

export function initialFrame(values: readonly number[]): Frame {
  return {
    values: [...values],
    roles: new Map(),
    pointers: new Map(),
    range: null,
    sorted: new Set(),
    found: null,
    message: "",
    step: null,
    stats: { comparisons: 0, writes: 0 },
  };
}

/**
 * Pure reducer: produces the next frame from the previous one.
 * Roles are transient (only the current step's indices light up);
 * pointers, range, sorted and found persist until changed.
 */
export function applyStep(prev: Frame, step: Step): Frame {
  const next: Frame = {
    values: [...prev.values],
    roles: new Map(),
    pointers: new Map(prev.pointers),
    range: prev.range,
    sorted: new Set(prev.sorted),
    found: prev.found,
    message: prev.message,
    step,
    stats: { ...prev.stats },
  };

  switch (step.type) {
    case "compare":
      next.roles.set(step.i, "compare").set(step.j, "compare");
      next.stats.comparisons++;
      break;
    case "swap":
      [next.values[step.i], next.values[step.j]] = [next.values[step.j], next.values[step.i]];
      next.roles.set(step.i, "swap").set(step.j, "swap");
      next.stats.writes += 2;
      break;
    case "set":
      next.values[step.i] = step.value;
      next.roles.set(step.i, "write");
      next.stats.writes++;
      break;
    case "highlight":
      step.indices.forEach((i) => next.roles.set(i, "highlight"));
      break;
    case "pointer":
      if (step.i === null) next.pointers.delete(step.name);
      else next.pointers.set(step.name, step.i);
      break;
    case "range":
      next.range = [step.lo, step.hi];
      break;
    case "sorted":
      step.indices.forEach((i) => next.sorted.add(i));
      break;
    case "found":
      next.found = step.i;
      break;
    case "message":
      next.message = step.text;
      break;
  }
  return next;
}

/**
 * Precompute every frame so seeking is O(1). Memory is fine for the
 * array sizes that are worth watching (hundreds of bars, thousands of steps).
 */
export function buildFrames(recording: Recording): Frame[] {
  const frames = [initialFrame(recording.initial)];
  for (const step of recording.steps) {
    frames.push(applyStep(frames[frames.length - 1], step));
  }
  return frames;
}
