import "./style.css";
import {
  binarySearch,
  bubbleSort,
  insertionSort,
  linearSearch,
  mergeSort,
  quickSort,
  selectionSort,
  visualize,
  type TrackedArray,
} from "./index";

interface Entry {
  label: string;
  run: (arr: TrackedArray, target: number) => unknown;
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
const algoSelect = $<HTMLSelectElement>("algorithm");
const sizeInput = $<HTMLInputElement>("size");
const sizeLabel = $<HTMLSpanElement>("size-label");
const targetWrap = $<HTMLLabelElement>("target-wrap");
const targetInput = $<HTMLInputElement>("target");
const customInput = $<HTMLTextAreaElement>("custom");
const customError = $<HTMLPreElement>("custom-error");

for (const [key, { label }] of Object.entries(ALGORITHMS)) {
  algoSelect.add(new Option(label, key));
}
customInput.value = CUSTOM_EXAMPLE;

let data = randomArray(Number(sizeInput.value));

function randomArray(n: number): number[] {
  return Array.from({ length: n }, () => 1 + Math.floor(Math.random() * 100));
}

function current(): { entry: Entry; input: number[]; target: number } {
  const entry = ALGORITHMS[algoSelect.value];
  const input = entry.needsSorted ? [...data].sort((a, b) => a - b) : data;
  return { entry, input, target: Number(targetInput.value) };
}

const first = current();
const viz = visualize($("viz"), first.entry.run, first.input, { args: [first.target] });

function rerun(): void {
  const { entry, input, target } = current();
  targetWrap.hidden = !entry.search;
  viz.run(entry.run, input, target);
}

function shuffle(): void {
  data = randomArray(Number(sizeInput.value));
  // Pick a target that exists most of the time so searches usually succeed.
  targetInput.value = String(data[Math.floor(Math.random() * data.length)]);
  rerun();
}

algoSelect.onchange = rerun;
targetInput.onchange = rerun;
sizeInput.oninput = () => {
  sizeLabel.textContent = sizeInput.value;
  shuffle();
};
$("shuffle").onclick = shuffle;

$("run-custom").onclick = () => {
  customError.textContent = "";
  try {
    // The user is running their own code in their own browser.
    const fn = new Function("arr", customInput.value) as (arr: TrackedArray) => unknown;
    viz.run(fn, data);
    viz.player.play();
  } catch (err) {
    customError.textContent = String(err);
  }
};

shuffle();
