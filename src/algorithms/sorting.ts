import type { TrackedArray } from "../lib/tracked-array";

export function bubbleSort(arr: TrackedArray): void {
  const n = arr.length;
  for (let end = n - 1; end > 0; end--) {
    let swapped = false;
    for (let i = 0; i < end; i++) {
      if (arr.compare(i, i + 1) > 0) {
        arr.swap(i, i + 1);
        swapped = true;
      }
    }
    arr.markSorted(end);
    if (!swapped) {
      // Early exit: everything left of `end` is already in order.
      arr.markSorted(...Array.from({ length: end }, (_, k) => k));
      return;
    }
  }
  if (n > 0) arr.markSorted(0);
}

export function selectionSort(arr: TrackedArray): void {
  const n = arr.length;
  for (let i = 0; i < n - 1; i++) {
    let min = i;
    arr.pointer("min", min);
    for (let j = i + 1; j < n; j++) {
      if (arr.compare(j, min) < 0) {
        min = j;
        arr.pointer("min", min);
      }
    }
    if (min !== i) arr.swap(i, min);
    arr.markSorted(i);
  }
  arr.pointer("min", null);
  if (n > 0) arr.markSorted(n - 1);
}

export function insertionSort(arr: TrackedArray): void {
  for (let i = 1; i < arr.length; i++) {
    let j = i;
    while (j > 0 && arr.compare(j - 1, j) > 0) {
      arr.swap(j - 1, j);
      j--;
    }
  }
  arr.markSorted(...Array.from({ length: arr.length }, (_, k) => k));
}

export function quickSort(arr: TrackedArray): void {
  const sort = (lo: number, hi: number): void => {
    if (lo > hi) return;
    if (lo === hi) {
      arr.markSorted(lo);
      return;
    }
    arr.range(lo, hi);
    arr.log(`Partition [${lo}..${hi}] around pivot at ${hi}`);
    arr.pointer("pivot", hi);
    // Lomuto partition: everything < pivot ends up left of `store`.
    let store = lo;
    arr.pointer("store", store);
    for (let i = lo; i < hi; i++) {
      if (arr.compare(i, hi) < 0) {
        if (i !== store) arr.swap(i, store);
        store++;
        arr.pointer("store", Math.min(store, hi));
      }
    }
    if (store !== hi) arr.swap(store, hi);
    arr.pointer("pivot", null);
    arr.pointer("store", null);
    arr.markSorted(store);
    sort(lo, store - 1);
    sort(store + 1, hi);
  };
  sort(0, arr.length - 1);
  arr.range(0, arr.length - 1);
  arr.log("Done");
}

export function mergeSort(arr: TrackedArray): void {
  const sort = (lo: number, hi: number): void => {
    if (lo >= hi) return;
    const mid = Math.floor((lo + hi) / 2);
    sort(lo, mid);
    sort(mid + 1, hi);
    arr.range(lo, hi);
    arr.log(`Merge [${lo}..${mid}] with [${mid + 1}..${hi}]`);

    // Merging reads from a scratch buffer, so comparisons go through
    // compareValues() to stay counted; otherwise merge sort would look
    // artificially cheap in a race.
    const left: number[] = [];
    const right: number[] = [];
    for (let k = lo; k <= mid; k++) left.push(arr.get(k));
    for (let k = mid + 1; k <= hi; k++) right.push(arr.get(k));

    let i = 0;
    let j = 0;
    let k = lo;
    while (i < left.length && j < right.length) {
      if (arr.compareValues(left[i], right[j], k, mid + 1 + j) <= 0) arr.set(k++, left[i++]);
      else arr.set(k++, right[j++]);
    }
    while (i < left.length) arr.set(k++, left[i++]);
    while (j < right.length) arr.set(k++, right[j++]);
  };
  sort(0, arr.length - 1);
  arr.range(0, arr.length - 1);
  arr.markSorted(...Array.from({ length: arr.length }, (_, k) => k));
  arr.log("Done");
}
