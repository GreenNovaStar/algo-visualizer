import type { Frame, Role } from "./types";

export interface Theme {
  background: string;
  bar: string;
  dimmed: string;
  sorted: string;
  found: string;
  text: string;
  roles: Record<Role, string>;
}

export const defaultTheme: Theme = {
  background: "#0f172a",
  bar: "#64748b",
  dimmed: "#334155",
  sorted: "#22c55e",
  found: "#eab308",
  text: "#e2e8f0",
  roles: {
    compare: "#3b82f6",
    swap: "#ef4444",
    write: "#f97316",
    highlight: "#a855f7",
    pointer: "#e2e8f0",
  },
};

const POINTER_AREA = 22;

/** Draws a Frame as vertical bars on a canvas that tracks its container size. */
export class BarRenderer {
  readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly resizeObserver: ResizeObserver;
  private readonly theme: Theme;
  private last: Frame | null = null;

  constructor(container: HTMLElement, theme: Theme = defaultTheme) {
    this.theme = theme;
    this.canvas = document.createElement("canvas");
    this.canvas.style.display = "block";
    this.canvas.style.width = "100%";
    this.canvas.style.height = "100%";
    container.appendChild(this.canvas);
    const ctx = this.canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D context unavailable");
    this.ctx = ctx;
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(this.canvas);
    this.resize();
  }

  render(frame: Frame): void {
    this.last = frame;
    const { ctx, theme } = this;
    const dpr = window.devicePixelRatio || 1;
    const w = this.canvas.width / dpr;
    const h = this.canvas.height / dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = theme.background;
    ctx.fillRect(0, 0, w, h);

    const n = frame.values.length;
    if (n === 0) return;
    const max = Math.max(1, ...frame.values.map(Math.abs));
    const slot = w / n;
    const gap = slot > 6 ? Math.min(2, slot * 0.15) : 0;
    const chartH = h - POINTER_AREA;

    for (let i = 0; i < n; i++) {
      const barH = Math.max(1, (Math.abs(frame.values[i]) / max) * (chartH - 4));
      ctx.fillStyle = this.colorFor(frame, i);
      ctx.fillRect(i * slot + gap / 2, chartH - barH, slot - gap, barH);
    }

    ctx.fillStyle = theme.text;
    ctx.font = "11px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    const labelsAt = new Map<number, string[]>();
    frame.pointers.forEach((i, name) => labelsAt.set(i, [...(labelsAt.get(i) ?? []), name]));
    labelsAt.forEach((names, i) => {
      const x = i * slot + slot / 2;
      ctx.fillText("▲ " + names.join(","), x, chartH + 4);
    });
  }

  destroy(): void {
    this.resizeObserver.disconnect();
    this.canvas.remove();
  }

  private colorFor(frame: Frame, i: number): string {
    const role = frame.roles.get(i);
    if (role) return this.theme.roles[role];
    if (frame.found === i) return this.theme.found;
    if (frame.sorted.has(i)) return this.theme.sorted;
    if (frame.range && (i < frame.range[0] || i > frame.range[1])) return this.theme.dimmed;
    return this.theme.bar;
  }

  private resize(): void {
    const dpr = window.devicePixelRatio || 1;
    const rect = this.canvas.getBoundingClientRect();
    this.canvas.width = Math.max(1, Math.round(rect.width * dpr));
    this.canvas.height = Math.max(1, Math.round(rect.height * dpr));
    if (this.last) this.render(this.last);
  }
}
