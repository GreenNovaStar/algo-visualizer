import { describe, expect, it } from "vitest";
import { bubbleSort, mergeSort, quickSort } from "../src/algorithms/sorting";
import { binarySearch, linearSearch } from "../src/algorithms/searching";
import { buildFrames } from "../src/lib/frames";
import { buildRace, isOperation, operationTicks, raceTimeline } from "../src/lib/race";
import { record } from "../src/lib/tracked-array";

const input = [9, 4, 7, 1, 8, 2, 6, 3, 5, 0, 11, 10];

describe("operationTicks", () => {
  it("has one tick per operation plus the start, ending on the final frame", () => {
    const rec = record(quickSort, input);
    const frames = buildFrames(rec);
    const ticks = operationTicks(rec.steps, frames);
    const ops = rec.steps.filter(isOperation).length;
    expect(ticks).toHaveLength(ops + 1);
    expect(ticks[0]).toBe(frames[0]);
    expect(ticks.at(-1)).toBe(frames.at(-1));
  });

  it("does not charge for annotations", () => {
    const plain = record((a) => a.swap(0, 1), [2, 1]);
    const chatty = record(
      (a) => {
        a.log("about to swap");
        a.pointer("p", 0);
        a.swap(0, 1);
        a.markSorted(0, 1);
      },
      [2, 1],
    );
    const t1 = operationTicks(plain.steps, buildFrames(plain));
    const t2 = operationTicks(chatty.steps, buildFrames(chatty));
    expect(t2).toHaveLength(t1.length);
    expect(t2.at(-1)!.sorted.size).toBe(2);
  });
});

describe("buildRace", () => {
  it("ranks by operation count", () => {
    const lanes = buildRace(
      [
        { name: "bubble", algorithm: bubbleSort },
        { name: "merge", algorithm: mergeSort },
      ],
      input,
    );
    const [bubble, merge] = lanes;
    expect(merge.operations).toBeLessThan(bubble.operations);
    expect(merge.place).toBe(1);
    expect(bubble.place).toBe(2);
    expect(bubble.recording.final).toEqual(merge.recording.final);
  });

  it("counts merge sort comparisons", () => {
    const [lane] = buildRace([{ name: "merge", algorithm: mergeSort }], input);
    expect(lane.comparisons).toBeGreaterThan(0);
    expect(lane.operations).toBe(lane.comparisons + lane.writes);
  });

  it("ties share a place and args are passed through", () => {
    const sortedInput = [...input].sort((a, b) => a - b);
    const lanes = buildRace(
      [
        { name: "a", algorithm: linearSearch, args: [0] },
        { name: "b", algorithm: linearSearch, args: [0] },
        { name: "c", algorithm: binarySearch, args: [11] },
      ],
      sortedInput,
    );
    expect(lanes.map((l) => l.recording.result)).toEqual([0, 0, 11]);
    expect(lanes[0].place).toBe(1);
    expect(lanes[1].place).toBe(1);
    expect(lanes[2].place).toBe(3);
  });
});

describe("raceTimeline", () => {
  it("is as long as the slowest lane and holds finished lanes on their last frame", () => {
    const lanes = buildRace(
      [
        { name: "bubble", algorithm: bubbleSort },
        { name: "quick", algorithm: quickSort },
      ],
      input,
    );
    const timeline = raceTimeline(lanes);
    const longest = Math.max(...lanes.map((l) => l.ticks.length));
    expect(timeline).toHaveLength(longest);
    const fast = lanes.findIndex((l) => l.ticks.length < longest);
    expect(timeline.at(-1)![fast]).toBe(lanes[fast].ticks.at(-1));
  });

  it("handles no contenders", () => {
    expect(raceTimeline([])).toEqual([[]]);
  });
});
