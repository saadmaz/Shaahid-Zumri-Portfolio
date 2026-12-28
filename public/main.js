import { createMatch, STILL } from "./match.js";

const root = document.documentElement;
const canvas = document.querySelector("canvas");
const ctx = canvas.getContext("2d");
const match = createMatch(ctx);
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

let clock = still ? STILL : 0;
let last = 0;
let request = 0;

const paint = () => match.draw(clock);
const loop = (now) => {
  // Long gaps (a hidden tab, a stall) pause the match instead of skipping ahead.
  clock += Math.min(0.05, (now - last) / 1000);
  last = now;
  paint();
  request = requestAnimationFrame(loop);
};
const resize = () => {
  const ratio = Math.min(devicePixelRatio, 1.5);
  const { clientWidth: w, clientHeight: h } = canvas;
  canvas.width = Math.round(w * ratio);
  canvas.height = Math.round(h * ratio);
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  match.resize(w, h);
  paint();
};

match.setTheme(root.dataset.theme);
new ResizeObserver(resize).observe(canvas);
document.fonts.load('italic 800 20px "Barlow Condensed"').then(paint, () => {});
if (!still) request = requestAnimationFrame(loop);

document.querySelector(".switch").addEventListener("click", () => {
  root.dataset.theme = root.dataset.theme === "night" ? "day" : "night";
  match.setTheme(root.dataset.theme);
  paint();
  try {
    localStorage.setItem("theme", root.dataset.theme);
  } catch {
    // Storage can be blocked; the choice then lasts for this visit only.
  }
});
