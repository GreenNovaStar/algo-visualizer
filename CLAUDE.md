# algo-visualizer

Browser library (TypeScript, Vite library mode, no runtime deps) that visualizes algorithms written
against an instrumented `TrackedArray`.

## Architecture

The data flows one way: algorithm → steps → frames → player → renderer.

- `src/lib/tracked-array.ts`: `TrackedArray` mutates real data and appends a `Step` for each op. `record()` runs an algorithm on a copy.
- `src/lib/frames.ts`: the pure `applyStep` reducer. `buildFrames` precomputes every `Frame` so seeking is O(1). Roles (compare/swap/write/highlight) last one step; pointers, range, sorted and found persist.
- `src/lib/player.ts`: generic `Player<T>` timeline (play/pause/seek/speed) with `subscribe`. No DOM. A race uses `Player<Frame[]>` with one entry per lane per tick.
- `src/lib/race.ts`: pure race logic. `operationTicks` keeps one frame per operation (compare/swap/set, since annotations are free), `buildRace` ranks lanes, and `raceTimeline` builds the composite timeline.
- `src/lib/race-view.ts`: `race()` handles the DOM, with one `BarRenderer` per lane and shared controls.
- `src/lib/bar-renderer.ts`: canvas drawing with DPR and ResizeObserver handling.
- `src/lib/controls.ts`: plain-DOM playback bar. The optional `describe` callback supplies the status text for non-`Frame` players.
- `src/lib/visualize.ts`: a one-call convenience that wires everything together.
- `src/algorithms/`: built-in algorithms, which also serve as API examples.
- `src/index.ts`: the public exports. `src/demo.ts` and `index.html` are the demo page (not part of the library).

## Conventions

- `erasableSyntaxOnly` is on, so no TS parameter properties or enums.
- Keep `frames.ts`, `player.ts` and `tracked-array.ts` DOM-free so they stay testable in Node.
- Race fairness depends on every comparison being recorded. Built-ins must never decide on untracked `get()` values (merge sort uses `compareValues` for this reason).
- A new step type needs updates to `Step` in `types.ts`, a `TrackedArray` method, and a case in `applyStep`.

## Commands

- Build: `npm run build` (also `npm run build:demo` for the demo site)
- Format: `npm run format` (check only: `npm run format:check`)
- Test: `npm test`
- Dev: `npm run dev`
