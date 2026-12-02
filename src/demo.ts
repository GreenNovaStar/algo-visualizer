import "./style.css";
import {
  binarySearch,
  bubbleSort,
  insertionSort,
  linearSearch,
  mergeSort,
  quickSort,
  race,
  selectionSort,
  visualize,
  type Contender,
  type TrackedArray,
} from "./index";

type Run = (arr: TrackedArray, target: number) => unknown;

interface Entry {
  label: string;
  run: Run;
  search?: boolean;
  needsSorted?: boolean;
}

const ALGORITHMS: Record<string, Entry> = {
  bubble: { label: "Bubble sort", run: bubbleSort },
  selection: { label: "Selection sort", run: selectionSort },
  insertion: { label: "Insertion sort", run: insertionSort },
  quick: { label: "Quicksort", run: quickSort },
  merge: { label: "Merge sort", run: mergeSort },
  linear: { label: "Linear search", run: linearSearch, search: true },
  binary: { label: "Binary search", run: binarySearch, search: true, needsSorted: true },
};

const CUSTOM_KEY = "custom";
const DEFAULT_CONTENDERS = new Set(["bubble", "insertion", "quick", "merge"]);
const MAX_CONTENDERS = 4;

const CUSTOM_EXAMPLE = `// Cocktail shaker sort
let lo = 0, hi = arr.length - 1;
while (lo < hi) {
  for (let i = lo; i < hi; i++)
    if (arr.compare(i, i + 1) > 0) arr.swap(i, i + 1);
  arr.markSorted(hi--);
  for (let i = hi; i > lo; i--)
    if (arr.compare(i - 1, i) > 0) arr.swap(i - 1, i);
  arr.markSorted(lo++);
}
arr.markSorted(lo);`;

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const algoWrap = $<HTMLLabelElement>("algorithm-wrap");
const algoSelect = $<HTMLSelectElement>("algorithm");
const sizeInput = $<HTMLInputElement>("size");
const sizeLabel = $<HTMLSpanElement>("size-label");
const targetWrap = $<HTMLLabelElement>("target-wrap");
const targetInput = $<HTMLInputElement>("target");
const contendersBox = $<HTMLFieldSetElement>("contenders");
const vizBox = $("viz");
const raceBox = $("race");
const customInput = $<HTMLTextAreaElement>("custom");
const customError = $<HTMLPreElement>("custom-error");
const modeTabs = [...document.querySelectorAll<HTMLButtonElement>(".mode [data-mode]")];

let mode: "single" | "race" = "single";
let data = randomArray(Number(sizeInput.value));
customInput.value = CUSTOM_EXAMPLE;

for (const [key, { label }] of Object.entries(ALGORITHMS)) {
  algoSelect.add(new Option(label, key));
}

const checkboxes = new Map<string, HTMLInputElement>();
for (const [key, label] of [
  ...Object.entries(ALGORITHMS).map(([k, e]) => [k, e.label] as const),
  [CUSTOM_KEY, "Custom (editor below)"] as const,
]) {
  const wrap = document.createElement("label");
  const box = Object.assign(document.createElement("input"), {
    type: "checkbox",
    checked: DEFAULT_CONTENDERS.has(key),
  });
  box.onchange = () => onContenderToggle(key, box);
  wrap.append(box, ` ${label}`);
  contendersBox.appendChild(wrap);
  checkboxes.set(key, box);
}

function randomArray(n: number): number[] {
  return Array.from({ length: n }, () => 1 + Math.floor(Math.random() * 100));
}

const sorted = (xs: number[]) => [...xs].sort((a, b) => a - b);
const isSearch = (key: string) => ALGORITHMS[key]?.search === true;

function compileCustom(): Run | null {
  customError.textContent = "";
  try {
    // The user is running their own code in their own browser.
    return new Function("arr", customInput.value) as Run;
  } catch (err) {
    customError.textContent = String(err);
    return null;
  }
}

/**
 * Racing a sort against a search is meaningless, so picking one kind
 * clears the other; the cap keeps lanes big enough to read.
 */
function onContenderToggle(key: string, box: HTMLInputElement): void {
  if (box.checked) {
    for (const [other, otherBox] of checkboxes) {
      if (isSearch(other) !== isSearch(key)) otherBox.checked = false;
    }
    const picked = [...checkboxes.values()].filter((b) => b.checked);
    if (picked.length > MAX_CONTENDERS) {
      box.checked = false;
      return;
    }
  }
  rerun();
}

function selectedContenders(): { contenders: Contender[]; input: number[]; search: boolean } {
  const target = Number(targetInput.value);
  const contenders: Contender[] = [];
  let needsSorted = false;
  let search = false;
  for (const [key, box] of checkboxes) {
    if (!box.checked) continue;
    if (key === CUSTOM_KEY) {
      const fn = compileCustom();
      if (fn) contenders.push({ name: "Custom", algorithm: fn });
      continue;
    }
    const entry = ALGORITHMS[key];
    needsSorted ||= entry.needsSorted === true;
    search ||= entry.search === true;
    contenders.push({ name: entry.label, algorithm: entry.run, args: [target] });
  }
  return { contenders, input: needsSorted ? sorted(data) : data, search };
}

function singleInput(): { entry: Entry; input: number[]; target: number } {
  const entry = ALGORITHMS[algoSelect.value];
  return {
    entry,
    input: entry.needsSorted ? sorted(data) : data,
    target: Number(targetInput.value),
  };
}

const first = singleInput();
const viz = visualize(vizBox, first.entry.run, first.input, { args: [first.target] });
let raceViz: ReturnType<typeof race> | null = null;

function rerun(): void {
  // Custom code can throw while it runs, not just when it compiles.
  try {
    if (mode === "single") {
      const { entry, input, target } = singleInput();
      targetWrap.hidden = !entry.search;
      viz.run(entry.run, input, target);
      return;
    }
    const { contenders, input, search } = selectedContenders();
    targetWrap.hidden = !search;
    if (raceViz) raceViz.run(contenders, input);
    else raceViz = race(raceBox, contenders, input, { speed: 4 });
  } catch (err) {
    customError.textContent = String(err);
  }
}

function setMode(next: "single" | "race"): void {
  mode = next;
  modeTabs.forEach((t) => t.setAttribute("aria-selected", String(t.dataset.mode === next)));
  algoWrap.hidden = next !== "single";
  vizBox.hidden = next !== "single";
  contendersBox.hidden = next !== "race";
  raceBox.hidden = next !== "race";
  viz.player.pause();
  raceViz?.player.pause();
  rerun();
}

function shuffle(): void {
  data = randomArray(Number(sizeInput.value));
  // Pick a target that exists so searches usually succeed.
  targetInput.value = String(data[Math.floor(Math.random() * data.length)]);
  rerun();
}

modeTabs.forEach((t) => (t.onclick = () => setMode(t.dataset.mode as "single" | "race")));
algoSelect.onchange = rerun;
targetInput.onchange = rerun;
sizeInput.oninput = () => {
  sizeLabel.textContent = sizeInput.value;
  shuffle();
};
$("shuffle").onclick = shuffle;

$("run-custom").onclick = () => {
  if (mode === "race") {
    const box = checkboxes.get(CUSTOM_KEY)!;
    box.checked = true;
    onContenderToggle(CUSTOM_KEY, box);
    raceViz?.player.play();
    return;
  }
  const fn = compileCustom();
  if (!fn) return;
  try {
    viz.run(fn, data, Number(targetInput.value));
    viz.player.play();
  } catch (err) {
    customError.textContent = String(err);
  }
};

shuffle();
