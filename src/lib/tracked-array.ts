import type { ArrayAlgorithm, Recording, Step } from "./types";

/**
 * Array wrapper that algorithms operate on. Each meaningful operation
 * mutates the real data *and* appends a Step, so the visualization can
 * never drift from what the algorithm actually did.
 */
export class TrackedArray {
  readonly steps: Step[] = [];
  private readonly data: number[];

  constructor(values: readonly number[]) {
    this.data = [...values];
  }

  get length(): number {
    return this.data.length;
  }

  /** Read without recording; use compare() when the read is a decision. */
  get(i: number): number {
    this.check(i);
    return this.data[i];
  }

  /** Returns a negative, zero, or positive number like a sort comparator. */
  compare(i: number, j: number): number {
    this.check(i);
    this.check(j);
    this.steps.push({ type: "compare", i, j });
    return this.data[i] - this.data[j];
  }

  /** Compare an element against an external value (e.g. a search target). */
  compareTo(i: number, value: number): number {
    this.check(i);
    this.steps.push({ type: "compare", i, j: i });
    return this.data[i] - value;
  }

  /**
   * Compare two values held outside the array (e.g. a merge buffer) while
   * still counting the comparison. `i` and `j` are the bars to light up.
   */
  compareValues(a: number, b: number, i: number, j: number): number {
    this.check(i);
    this.check(j);
    this.steps.push({ type: "compare", i, j });
    return a - b;
  }

  swap(i: number, j: number): void {
    this.check(i);
    this.check(j);
    this.steps.push({ type: "swap", i, j });
    [this.data[i], this.data[j]] = [this.data[j], this.data[i]];
  }

  set(i: number, value: number): void {
    this.check(i);
    this.steps.push({ type: "set", i, value });
    this.data[i] = value;
  }

  highlight(...indices: number[]): void {
    indices.forEach((i) => this.check(i));
    this.steps.push({ type: "highlight", indices });
  }

  /** Named marker drawn under a bar (e.g. "lo", "hi", "pivot"). null removes it. */
  pointer(name: string, i: number | null): void {
    if (i !== null) this.check(i);
    this.steps.push({ type: "pointer", name, i });
  }

  /** Dim everything outside [lo, hi] (inclusive). */
  range(lo: number, hi: number): void {
    this.steps.push({ type: "range", lo, hi });
  }

  markSorted(...indices: number[]): void {
    this.steps.push({ type: "sorted", indices });
  }

  markFound(i: number): void {
    this.check(i);
    this.steps.push({ type: "found", i });
  }

  log(text: string): void {
    this.steps.push({ type: "message", text });
  }

  toArray(): number[] {
    return [...this.data];
  }

  private check(i: number): void {
    if (!Number.isInteger(i) || i < 0 || i >= this.data.length) {
      throw new RangeError(`Index ${i} out of bounds (length ${this.data.length})`);
    }
  }
}

/** Run an algorithm against a copy of `input` and capture every step. */
export function record<TArgs extends unknown[]>(
  algorithm: ArrayAlgorithm<TArgs>,
  input: readonly number[],
  ...args: TArgs
): Recording {
  const arr = new TrackedArray(input);
  const result = algorithm(arr, ...args);
  return { initial: [...input], steps: arr.steps, final: arr.toArray(), result };
}
