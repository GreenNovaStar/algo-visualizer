import { describe, expect, it } from "vitest";
import { applyStep, buildFrames, initialFrame } from "../src/lib/frames";
import { bubbleSort, quickSort } from "../src/algorithms/sorting";
import { record } from "../src/lib/tracked-array";

describe("frames", () => {
  it("roles are transient, pointers persist", () => {
    let f = initialFrame([1, 2, 3]);
    f = applyStep(f, { type: "pointer", name: "p", i: 1 });
    f = applyStep(f, { type: "compare", i: 0, j: 2 });
    expect(f.roles.get(0)).toBe("compare");
    expect(f.stats.comparisons).toBe(1);
    f = applyStep(f, { type: "message", text: "hi" });
    expect(f.roles.size).toBe(0);
    expect(f.pointers.get("p")).toBe(1);
    expect(f.message).toBe("hi");
  });

  it("does not mutate the previous frame", () => {
    const a = initialFrame([1, 2]);
    applyStep(a, { type: "swap", i: 0, j: 1 });
    expect(a.values).toEqual([1, 2]);
  });

  it("replaying the steps reproduces the algorithm's final array", () => {
    for (const algo of [bubbleSort, quickSort]) {
      const rec = record(algo, [5, 3, 8, 1, 9, 2]);
      const frames = buildFrames(rec);
      expect(frames).toHaveLength(rec.steps.length + 1);
      expect(frames.at(-1)!.values).toEqual(rec.final);
    }
  });
});
