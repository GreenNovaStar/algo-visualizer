import type { TrackedArray } from "./tracked-array";

/** Visual role of a single index in a given frame. */
export type Role = "compare" | "swap" | "write" | "highlight" | "pointer";

export type Step =
  | { type: "compare"; i: number; j: number }
  | { type: "swap"; i: number; j: number }
  | { type: "set"; i: number; value: number }
  | { type: "highlight"; indices: number[] }
  | { type: "pointer"; name: string; i: number | null }
  | { type: "range"; lo: number; hi: number }
  | { type: "sorted"; indices: number[] }
  | { type: "found"; i: number }
  | { type: "message"; text: string };

/** Snapshot of everything the renderer needs for one point in time. */
export interface Frame {
  values: number[];
  roles: Map<number, Role>;
  pointers: Map<string, number>;
  /** Active sub-range, e.g. the partition in quicksort or search window. */
  range: [number, number] | null;
  sorted: Set<number>;
  found: number | null;
  message: string;
  step: Step | null;
  stats: { comparisons: number; writes: number };
}

export interface Recording {
  initial: number[];
  steps: Step[];
  final: number[];
  /** Whatever the algorithm returned, e.g. the index from a search. */
  result: unknown;
}

export type ArrayAlgorithm<TArgs extends unknown[] = []> = (
  arr: TrackedArray,
  ...args: TArgs
) => unknown;
