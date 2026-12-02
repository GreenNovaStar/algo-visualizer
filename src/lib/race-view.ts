import { BarRenderer, defaultTheme, type Theme } from "./bar-renderer";
import { createControls } from "./controls";
import { Player } from "./player";
import { buildRace, raceTimeline, type Contender, type Lane } from "./race";
import type { Frame } from "./types";

export interface RaceOptions {
  theme?: Partial<Theme>;
  autoplay?: boolean;
  speed?: number;
}

export interface RaceVisualization {
  player: Player<Frame[]>;
  readonly lanes: Lane[];
  /** Re-run with new contenders and/or input. */
  run(contenders: Contender[], input: readonly number[]): void;
  destroy(): void;
}

/**
 * Side-by-side race: every contender sorts/searches the same input and all
 * lanes advance one operation per tick under one shared playback bar, so
 * the algorithm doing less work visibly finishes first.
 */
export function race(
  container: HTMLElement,
  contenders: Contender[],
  input: readonly number[],
  options: RaceOptions = {},
): RaceVisualization {
  const theme: Theme = {
    ...defaultTheme,
    ...options.theme,
    roles: { ...defaultTheme.roles, ...options.theme?.roles },
  };

  const grid = document.createElement("div");
  grid.className = "av-race";
  container.appendChild(grid);

  let lanes: Lane[] = [];
  let panels: { root: HTMLElement; stats: HTMLElement; renderer: BarRenderer }[] = [];

  const buildPanels = () => {
    panels.forEach((p) => {
      p.renderer.destroy();
      p.root.remove();
    });
    panels = lanes.map((lane) => {
      const root = document.createElement("div");
      root.className = "av-lane";
      const header = document.createElement("div");
      header.className = "av-lane-header";
      const label = document.createElement("strong");
      label.textContent = lane.name;
      const stats = document.createElement("span");
      stats.className = "av-lane-stats";
      header.append(label, stats);
      const stage = document.createElement("div");
      stage.className = "av-stage";
      stage.style.position = "relative";
      stage.style.flex = "1";
      stage.style.minHeight = "80px";
      root.append(header, stage);
      grid.appendChild(root);
      return { root, stats, renderer: new BarRenderer(stage, theme) };
    });
  };

  lanes = buildRace(contenders, input);
  buildPanels();
  const player = new Player<Frame[]>(raceTimeline(lanes));
  if (options.speed) player.setSpeed(options.speed);

  const unsubscribe = player.subscribe((s) => {
    s.frame.forEach((frame, i) => {
      const lane = lanes[i];
      const panel = panels[i];
      if (!lane || !panel) return;
      panel.renderer.render(frame);
      const done = s.index >= lane.operations;
      const ops = Math.min(s.index, lane.operations);
      const { comparisons, writes } = frame.stats;
      panel.stats.textContent =
        `${ops} ops · ${comparisons} comparisons · ${writes} writes` +
        (done ? ` · finished #${lane.place}` : "");
      panel.root.classList.toggle("av-lane-done", done);
      panel.root.dataset.place = done ? String(lane.place) : "";
    });
  });

  const removeControls = createControls(container, player, (s) => {
    const finished = lanes.filter((l) => s.index >= l.operations).length;
    return {
      status: `Operation ${s.index}/${s.total - 1} · ${finished}/${lanes.length} finished`,
      message: "",
    };
  });
  if (options.autoplay) player.play();

  return {
    player,
    get lanes() {
      return lanes;
    },
    run(nextContenders, nextInput) {
      lanes = buildRace(nextContenders, nextInput);
      buildPanels();
      player.load(raceTimeline(lanes));
    },
    destroy() {
      unsubscribe();
      removeControls();
      player.destroy();
      panels.forEach((p) => p.renderer.destroy());
      grid.remove();
    },
  };
}
