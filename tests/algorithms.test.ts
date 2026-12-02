import { describe, expect, it } from "vitest";
import {
  bubbleSort,
  insertionSort,
  mergeSort,
  quickSort,
  selectionSort,
} from "../src/algorithms/sorting";
import { binarySearch, linearSearch } from "../src/algorithms/searching";
import { buildFrames } from "../src/lib/frames";
import { record } from "../src/lib/tracked-array";

const cases = [[], [1], [2, 1], [3, 3, 1, 2, 3], [9, 8, 7, 6, 5, 4, 3, 2, 1], [1, 2, 3, 4]];
const random = Array.from({ length: 60 }, (_, i) => (i * 37) % 23);

describe.each([
  ["bubble", bubbleSort],
  ["selection", selectionSort],
  ["insertion", insertionSort],
  ["quick", quickSort],
  ["merge", mergeSort],
])("%s sort", (_, sort) => {
  it.each([...cases, random].map((c) => [c]))("sorts %j", (input) => {
    const rec = record(sort, input);
    expect(rec.final).toEqual([...input].sort((a, b) => a - b));
  });

  it("marks every index sorted by the end", () => {
    const last = buildFrames(record(sort, random)).at(-1)!;
    expect(last.sorted.size).toBe(random.length);
  });
});

describe("search", () => {
  const sorted = [1, 3, 5, 7, 9, 11];

  it.each([1, 7, 11])("binary search finds %i", (t) => {
    const rec = record(binarySearch, sorted, t);
    expect(rec.result).toBe(sorted.indexOf(t));
    expect(buildFrames(rec).at(-1)!.found).toBe(sorted.indexOf(t));
  });

  it("binary search returns -1 when missing", () => {
    expect(record(binarySearch, sorted, 4).result).toBe(-1);
    expect(record(binarySearch, [], 4).result).toBe(-1);
  });

  it("linear search finds first match or -1", () => {
    expect(record(linearSearch, [4, 2, 2], 2).result).toBe(1);
    expect(record(linearSearch, [4, 2], 9).result).toBe(-1);
  });
});
