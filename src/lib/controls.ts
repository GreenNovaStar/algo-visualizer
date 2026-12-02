import type { Player, PlayerState } from "./player";
import type { Frame } from "./types";

const SPEEDS = [0.25, 0.5, 1, 2, 4, 10, 25];

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: Partial<HTMLElementTagNameMap[K]> = {},
): HTMLElementTagNameMap[K] {
  return Object.assign(document.createElement(tag), props);
}

export type Describe<T> = (state: PlayerState<T>) => { status: string; message: string };

const describeFrame: Describe<Frame> = (s) => {
  const { comparisons, writes } = s.frame.stats;
  return {
    status: `Step ${s.index}/${s.total - 1} · ${comparisons} comparisons · ${writes} writes`,
    message: s.frame.message,
  };
};

/**
 * Plain-DOM playback bar: step back, play/pause, step forward, scrubber,
 * speed, plus a status line. Keyboard: Space toggles, ←/→ step.
 * Pass `describe` when the player's frames aren't plain `Frame`s.
 */
export function createControls(container: HTMLElement, player: Player<Frame>): () => void;
export function createControls<T>(
  container: HTMLElement,
  player: Player<T>,
  describe: Describe<T>,
): () => void;
export function createControls<T>(
  container: HTMLElement,
  player: Player<T>,
  describe: Describe<T> = describeFrame as unknown as Describe<T>,
): () => void {
  const root = el("div", { className: "av-controls" });
  const back = el("button", { type: "button", textContent: "⏮", title: "Step back (←)" });
  const play = el("button", { type: "button", textContent: "▶", title: "Play/Pause (Space)" });
  const fwd = el("button", { type: "button", textContent: "⏭", title: "Step forward (→)" });
  const scrub = el("input", { type: "range", min: "0", value: "0", className: "av-scrub" });
  const speed = el("select", { title: "Speed" });
  SPEEDS.forEach((s) => speed.add(new Option(`${s}×`, String(s), s === 1, s === 1)));
  const status = el("div", { className: "av-status" });
  const message = el("div", { className: "av-message" });

  root.append(back, play, fwd, scrub, speed);
  container.append(root, status, message);

  back.onclick = () => player.stepBack();
  fwd.onclick = () => player.stepForward();
  play.onclick = () => player.toggle();
  scrub.oninput = () => {
    player.pause();
    player.seek(Number(scrub.value));
  };
  speed.onchange = () => player.setSpeed(Number(speed.value));

  const onKey = (e: KeyboardEvent) => {
    // Several visualizations can share a page; only a visible one reacts.
    if (root.offsetParent === null) return;
    const target = e.target as HTMLElement | null;
    if (target && ["INPUT", "SELECT", "TEXTAREA"].includes(target.tagName)) return;
    if (e.key === " ") player.toggle();
    else if (e.key === "ArrowLeft") player.stepBack();
    else if (e.key === "ArrowRight") player.stepForward();
    else return;
    e.preventDefault();
  };
  document.addEventListener("keydown", onKey);

  const unsubscribe = player.subscribe((s) => {
    play.textContent = s.playing ? "⏸" : "▶";
    scrub.max = String(s.total - 1);
    scrub.value = String(s.index);
    const text = describe(s);
    status.textContent = text.status;
    message.textContent = text.message;
  });

  return () => {
    unsubscribe();
    document.removeEventListener("keydown", onKey);
    root.remove();
    status.remove();
    message.remove();
  };
}
