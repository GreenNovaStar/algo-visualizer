import { BarRenderer, defaultTheme, type Theme } from "./bar-renderer";
import { createControls } from "./controls";
import { buildFrames } from "./frames";
import { Player } from "./player";
import { record } from "./tracked-array";
import type { ArrayAlgorithm, Recording } from "./types";

export interface VisualizeOptions<TArgs extends unknown[]> {
  /** Extra arguments passed to the algorithm after the array (e.g. a search target). */
  args?: TArgs;
  theme?: Partial<Theme>;
  /** Render the built-in playback controls. Default true. */
  controls?: boolean;
  autoplay?: boolean;
  speed?: number;
}

export interface Visualization {
  player: Player;
  recording: Recording;
  /** Re-run with a new algorithm and/or input, reusing the same canvas. */
  run<A extends unknown[]>(
    algorithm: ArrayAlgorithm<A>,
    input: readonly number[],
    ...args: A
  ): void;
  destroy(): void;
}

/**
 * One-call setup: records `algorithm` on `input`, then mounts a canvas
 * and controls inside `container`.
 */
export function visualize<TArgs extends unknown[] = []>(
  container: HTMLElement,
  algorithm: ArrayAlgorithm<TArgs>,
  input: readonly number[],
  options: VisualizeOptions<TArgs> = {},
): Visualization {
  const theme: Theme = {
    ...defaultTheme,
    ...options.theme,
    roles: { ...defaultTheme.roles, ...options.theme?.roles },
  };

  const stage = document.createElement("div");
  stage.className = "av-stage";
  stage.style.position = "relative";
  stage.style.height = "100%";
  stage.style.minHeight = "200px";
  container.appendChild(stage);

  const renderer = new BarRenderer(stage, theme);
  let recording = record(algorithm, input, ...((options.args ?? []) as TArgs));
  const player = new Player(buildFrames(recording));
  if (options.speed) player.setSpeed(options.speed);
  const unsubscribe = player.subscribe((s) => renderer.render(s.frame));
  const removeControls = options.controls === false ? null : createControls(container, player);
  if (options.autoplay) player.play();

  return {
    player,
    get recording() {
      return recording;
    },
    run(nextAlgorithm, nextInput, ...args) {
      recording = record(nextAlgorithm, nextInput, ...args);
      player.load(buildFrames(recording));
    },
    destroy() {
      unsubscribe();
      removeControls?.();
      player.destroy();
      renderer.destroy();
      stage.remove();
    },
  };
}
