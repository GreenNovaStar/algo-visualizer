import { describe, expect, it } from "vitest";
import { TrackedArray, record } from "../src/lib/tracked-array";

describe("TrackedArray", () => {
  it("records operations while mutating the real data", () => {
    const arr = new TrackedArray([3, 1, 2]);
    expect(arr.compare(0, 1)).toBeGreaterThan(0);
    arr.swap(0, 1);
    arr.set(2, 9);
    expect(arr.toArray()).toEqual([1, 3, 9]);
    expect(arr.steps).toEqual([
      { type: "compare", i: 0, j: 1 },
      { type: "swap", i: 0, j: 1 },
      { type: "set", i: 2, value: 9 },
    ]);
  });

  it("does not record plain reads", () => {
    const arr = new TrackedArray([5]);
    expect(arr.get(0)).toBe(5);
    expect(arr.steps).toEqual([]);
  });

  it("rejects out-of-bounds indices", () => {
    const arr = new TrackedArray([1, 2]);
    expect(() => arr.swap(0, 2)).toThrow(RangeError);
    expect(() => arr.get(-1)).toThrow(RangeError);
  });

  it("record() leaves the input untouched and captures the result", () => {
    const input = [2, 1];
    const rec = record(
      (a, n: number) => {
        a.swap(0, 1);
        return n * 2;
      },
      input,
      21,
    );
    expect(input).toEqual([2, 1]);
    expect(rec.initial).toEqual([2, 1]);
    expect(rec.final).toEqual([1, 2]);
    expect(rec.result).toBe(42);
  });
});
