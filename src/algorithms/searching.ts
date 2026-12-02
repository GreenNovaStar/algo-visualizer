import type { TrackedArray } from "../lib/tracked-array";

/** Returns the index of `target`, or -1. */
export function linearSearch(arr: TrackedArray, target: number): number {
  for (let i = 0; i < arr.length; i++) {
    arr.pointer("i", i);
    if (arr.compareTo(i, target) === 0) {
      arr.markFound(i);
      arr.log(`Found ${target} at index ${i}`);
      return i;
    }
  }
  arr.pointer("i", null);
  arr.log(`${target} not found`);
  return -1;
}

/** Expects `arr` sorted ascending. Returns the index of `target`, or -1. */
export function binarySearch(arr: TrackedArray, target: number): number {
  let lo = 0;
  let hi = arr.length - 1;
  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2);
    arr.range(lo, hi);
    arr.pointer("lo", lo);
    arr.pointer("hi", hi);
    arr.pointer("mid", mid);
    const cmp = arr.compareTo(mid, target);
    if (cmp === 0) {
      arr.markFound(mid);
      arr.log(`Found ${target} at index ${mid}`);
      return mid;
    }
    if (cmp < 0) {
      arr.log(`${arr.get(mid)} < ${target}: search right half`);
      lo = mid + 1;
    } else {
      arr.log(`${arr.get(mid)} > ${target}: search left half`);
      hi = mid - 1;
    }
  }
  ["lo", "hi", "mid"].forEach((p) => arr.pointer(p, null));
  arr.log(`${target} not found`);
  return -1;
}
