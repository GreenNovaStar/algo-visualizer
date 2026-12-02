# algo-visualizer

A small TypeScript library for visualizing algorithms in the browser. You write the algorithm
against a `TrackedArray`. Every compare, swap and write is recorded as a step, then played back as
animated bars with play/pause, step, scrub and speed controls.

v1 supports array algorithms (sorting and searching).

## Setup

```bash
npm install
npm run dev      # demo page at http://localhost:5173
```

## Usage

```ts
import { visualize, type TrackedArray } from "algo-visualizer";

function bubbleSort(arr: TrackedArray) {
  for (let end = arr.length - 1; end > 0; end--) {
    for (let i = 0; i < end; i++) {
      if (arr.compare(i, i + 1) > 0) arr.swap(i, i + 1);
    }
    arr.markSorted(end);
  }
  arr.markSorted(0);
}

visualize(document.getElementById("viz")!, bubbleSort, [5, 3, 8, 1, 9, 2], {
  autoplay: true,
});
```

Extra algorithm arguments go in `args`:

```ts
import { visualize, binarySearch } from "algo-visualizer";
visualize(el, binarySearch, [1, 3, 5, 7, 9], { args: [7] });
```

### `TrackedArray` API

| Method                              | Effect                                                                                            |
| ----------------------------------- | ------------------------------------------------------------------------------------------------- |
| `compare(i, j)`                     | Returns `a[i] - a[j]`; highlights both, counts a comparison                                       |
| `compareTo(i, value)`               | Returns `a[i] - value` (e.g. a search target)                                                     |
| `compareValues(a, b, i, j)`         | Returns `a - b` for values outside the array (e.g. a merge buffer); counted, lights bars `i`, `j` |
| `swap(i, j)` / `set(i, v)`          | Mutate and animate                                                                                |
| `get(i)`                            | Untracked read                                                                                    |
| `highlight(...i)`                   | Flash indices for one step                                                                        |
| `pointer(name, i \| null)`          | Persistent labeled marker under a bar                                                             |
| `range(lo, hi)`                     | Dim everything outside the active range                                                           |
| `markSorted(...i)` / `markFound(i)` | Persistent final-state colors                                                                     |
| `log(text)`                         | Caption shown under the controls                                                                  |

### Comparing algorithms (race)

`race()` runs several algorithms on the same input in side-by-side lanes under one playback bar:

```ts
import { race, bubbleSort, quickSort, mergeSort } from "algo-visualizer";

race(
  el,
  [
    { name: "Bubble", algorithm: bubbleSort },
    { name: "Quick", algorithm: quickSort },
    { name: "Merge", algorithm: mergeSort },
  ],
  input,
  { autoplay: true, speed: 4 },
);
```

Every lane advances one **operation** (a `compare`, `swap` or `set`) per tick, so the algorithm
doing the least work finishes first. Annotations like `log`, `pointer` and `markSorted` are free.
Each lane shows its running ops, comparisons and writes, and its finishing place (ties share a
place). Speed is measured in operations, not wall-clock time. The recording overhead would
dominate real timings at these sizes.

To be counted, an algorithm's comparisons must go through `compare`, `compareTo` or
`compareValues`. A comparison made on raw `get()` values is invisible and makes the algorithm look
cheaper than it is.

`buildRace(contenders, input)` returns the per-lane results (`operations`, `comparisons`, `writes`,
`place`) without any DOM, if you only want the numbers.

### Lower-level pieces

`visualize()` just wires these together. You can use them directly for custom UIs:

- `record(algorithm, input, ...args)` returns `{ initial, steps, final, result }`
- `buildFrames(recording)` returns a precomputed `Frame[]` (one per step, so seeking is instant)
- `new Player<T>(frames)` gives a timeline with `play/pause/seek/stepForward/setSpeed/subscribe`
- `new BarRenderer(container, theme)` draws a `Frame` on a canvas
- `createControls(container, player, describe?)` adds the DOM playback bar (Space and ←/→ shortcuts)

Built-in algorithms: `bubbleSort`, `selectionSort`, `insertionSort`, `quickSort`, `mergeSort`,
`linearSearch`, `binarySearch`.

## Scripts

| Script               | What it does                                             |
| -------------------- | -------------------------------------------------------- |
| `npm run dev`        | Demo page with hot reload                                |
| `npm run build`      | Type-check, build library to `dist/` (ESM, UMD, `.d.ts`) |
| `npm run build:demo` | Build the demo site to `dist-demo/`                      |
| `npm run format`     | Prettier                                                 |
| `npm test`           | Vitest                                                   |
