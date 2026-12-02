import type { Frame } from "./types";

export interface PlayerState<T = Frame> {
  index: number;
  total: number;
  playing: boolean;
  speed: number;
  frame: T;
}

type Listener<T> = (state: PlayerState<T>) => void;

/** Frames per second at speed 1. */
const BASE_RATE = 20;

/**
 * Timeline over precomputed frames: play, pause, step, seek, speed.
 * Generic so a race can drive one composite frame (all lanes) per tick.
 */
export class Player<T = Frame> {
  private index = 0;
  private playing = false;
  private speed = 1;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private readonly listeners = new Set<Listener<T>>();
  private frames: T[];

  constructor(frames: T[]) {
    if (frames.length === 0) throw new Error("Player needs at least one frame");
    this.frames = frames;
  }

  get state(): PlayerState<T> {
    return {
      index: this.index,
      total: this.frames.length,
      playing: this.playing,
      speed: this.speed,
      frame: this.frames[this.index],
    };
  }

  /** Subscribe; the listener is called immediately with the current state. */
  subscribe(listener: Listener<T>): () => void {
    this.listeners.add(listener);
    listener(this.state);
    return () => this.listeners.delete(listener);
  }

  load(frames: T[]): void {
    if (frames.length === 0) throw new Error("Player needs at least one frame");
    this.pause();
    this.frames = frames;
    this.index = 0;
    this.emit();
  }

  play(): void {
    if (this.playing) return;
    if (this.index >= this.frames.length - 1) this.index = 0;
    this.playing = true;
    this.emit();
    this.schedule();
  }

  pause(): void {
    this.playing = false;
    if (this.timer !== null) clearTimeout(this.timer);
    this.timer = null;
    this.emit();
  }

  toggle(): void {
    if (this.playing) this.pause();
    else this.play();
  }

  stepForward(): void {
    this.seek(this.index + 1);
  }

  stepBack(): void {
    this.seek(this.index - 1);
  }

  seek(index: number): void {
    this.index = Math.max(0, Math.min(this.frames.length - 1, Math.round(index)));
    this.emit();
  }

  setSpeed(speed: number): void {
    this.speed = Math.max(0.05, speed);
    this.emit();
  }

  destroy(): void {
    this.pause();
    this.listeners.clear();
  }

  private schedule(): void {
    this.timer = setTimeout(
      () => {
        if (!this.playing) return;
        if (this.index >= this.frames.length - 1) {
          this.pause();
          return;
        }
        this.index++;
        this.emit();
        this.schedule();
      },
      1000 / (BASE_RATE * this.speed),
    );
  }

  private emit(): void {
    const s = this.state;
    this.listeners.forEach((l) => l(s));
  }
}
