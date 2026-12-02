import { afterEach, describe, expect, it, vi } from "vitest";
import { buildFrames } from "../src/lib/frames";
import { Player } from "../src/lib/player";
import { record } from "../src/lib/tracked-array";
import { bubbleSort } from "../src/algorithms/sorting";

const frames = () => buildFrames(record(bubbleSort, [3, 2, 1]));

describe("Player", () => {
  afterEach(() => vi.useRealTimers());

  it("clamps seek and steps", () => {
    const p = new Player(frames());
    p.stepBack();
    expect(p.state.index).toBe(0);
    p.seek(1e9);
    expect(p.state.index).toBe(p.state.total - 1);
  });

  it("plays to the end then stops", () => {
    vi.useFakeTimers();
    const p = new Player(frames());
    const seen: number[] = [];
    p.subscribe((s) => seen.push(s.index));
    p.play();
    vi.runAllTimers();
    expect(p.state.playing).toBe(false);
    expect(p.state.index).toBe(p.state.total - 1);
    expect(seen.at(-1)).toBe(p.state.total - 1);
  });

  it("restarts from the beginning when played at the end", () => {
    vi.useFakeTimers();
    const p = new Player(frames());
    p.seek(Infinity);
    p.play();
    expect(p.state.index).toBe(0);
    p.destroy();
  });
});
