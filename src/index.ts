export { TrackedArray, record } from "./lib/tracked-array";
export { applyStep, buildFrames, initialFrame } from "./lib/frames";
export { Player, type PlayerState } from "./lib/player";
export { BarRenderer, defaultTheme, type Theme } from "./lib/bar-renderer";
export { createControls, type Describe } from "./lib/controls";
export { visualize, type Visualization, type VisualizeOptions } from "./lib/visualize";
export {
  buildRace,
  isOperation,
  operationTicks,
  raceTimeline,
  type Contender,
  type Lane,
} from "./lib/race";
export { race, type RaceOptions, type RaceVisualization } from "./lib/race-view";
export type { ArrayAlgorithm, Frame, Recording, Role, Step } from "./lib/types";

export * from "./algorithms/sorting";
export * from "./algorithms/searching";
