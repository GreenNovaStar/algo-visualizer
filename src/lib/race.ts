import { buildFrames } from "./frames";
import { record } from "./tracked-array";
import type { ArrayAlgorithm, Frame, Recording, Step } from "./types";

export interface Contender {
  name: string;
  // Contenders take different extra args, so the type can't be narrowed here.
  algorithm: ArrayAlgorithm<any[]>;
  args?: unknown[];
}

export interface Lane {
  name: string;
  recording: Recording;
  /** ticks[k] is the state after k operations; the last tick is the final state. */
  ticks: Frame[];
  operations: number;
  comparisons: number;
  writes: number;
  /** 1-based finishing place by operation count; ties share a place. */
  place: number;
}

/**
 * Steps that cost time. Annotations (pointers, logs, marks) are free so an
 * algorithm isn't penalized for being well-commented.
 */
export function isOperation(step: Step): boolean {
  return step.type === "compare" || step.type === "swap" || step.type === "set";
}

/** Collapse a frame list to one frame per operation. */
export function operationTicks(steps: Step[], frames: Frame[]): Frame[] {
  const ticks = [frames[0]];
  steps.forEach((step, k) => {
    if (isOperation(step)) ticks.push(frames[k + 1]);
  });
  // Trailing annotations (e.g. a final markSorted) belong to the finish.
  ticks[ticks.length - 1] = frames[frames.length - 1];
  return ticks;
}

/** Run every contender on the same input and rank them by operation count. */
export function buildRace(contenders: Contender[], input: readonly number[]): Lane[] {
  const lanes = contenders.map((c) => {
    const recording = record(c.algorithm, input, ...(c.args ?? []));
    const frames = buildFrames(recording);
    const ticks = operationTicks(recording.steps, frames);
    const { comparisons, writes } = frames[frames.length - 1].stats;
    return {
      name: c.name,
      recording,
      ticks,
      operations: ticks.length - 1,
      comparisons,
      writes,
      place: 0,
    };
  });
  for (const lane of lanes) {
    lane.place = 1 + lanes.filter((o) => o.operations < lane.operations).length;
  }
  return lanes;
}

/** Composite timeline: entry t holds every lane's frame at tick t. */
export function raceTimeline(lanes: Lane[]): Frame[][] {
  const total = Math.max(1, ...lanes.map((l) => l.ticks.length));
  return Array.from({ length: total }, (_, t) =>
    lanes.map((l) => l.ticks[Math.min(t, l.ticks.length - 1)]),
  );
}
