import assert from "node:assert/strict";
import { test } from "node:test";
import { createMatch, LOOP, move, STILL } from "../public/match.js";

const { PASSES, FLIGHT, TRY, TRY_LINE, attacker, hero } = move;

/** A canvas context that rejects broken numbers and remembers the text it was given. */
function recorder() {
  const words = new Set();
  const gradient = { addColorStop() {} };
  const context = new Proxy(
    {},
    {
      get:
        (_, name) =>
        (...args) => {
          for (const arg of args) if (typeof arg === "number") assert.ok(Number.isFinite(arg), `${String(name)} got ${arg}`);
          if (name === "fillText") words.add(args[0]);
          if (name === "measureText") return { width: 60 };
          if (String(name).startsWith("create")) return gradient;
        },
      set: () => true,
    },
  );
  return { context, words };
}
globalThis.document = { createElement: () => ({ getContext: () => recorder().context }) };

const receiver = (i, t) => (i === 3 ? hero(t) : attacker(i + 1, t));

test("no pass goes forward", () => {
  PASSES.forEach((pass, i) => {
    assert.ok(receiver(i, pass).x < attacker(i, pass).x, `pass ${i + 1} starts forward`);
  });
});

test("there is never more than one ball carrier", () => {
  for (let t = 0; t < LOOP; t += 0.02) {
    const holders = [0, 1, 2, 3].filter((i) => attacker(i, t).holds).length + Number(hero(t).holds);
    const inFlight = PASSES.some((pass) => t >= pass && t < pass + FLIGHT);
    assert.equal(holders, inFlight ? 0 : 1, `${holders} carriers at ${t.toFixed(2)}s`);
  }
});

test("Shaahid finishes over the try line with the ball", () => {
  const end = hero(TRY + 0.2);
  assert.ok(end.holds);
  assert.ok(end.x + 60 > TRY_LINE);
});

test("the whole loop draws cleanly on phones and wide screens, day and night", () => {
  for (const [width, height] of [
    [360, 740],
    [1920, 900],
  ]) {
    for (const theme of ["day", "night"]) {
      const { context, words } = recorder();
      const match = createMatch(context);
      match.setTheme(theme);
      match.resize(width, height);
      for (let t = 0; t < LOOP * 1.1; t += 0.1) match.draw(t);
      assert.ok(words.has("TRY!"));
      assert.ok(words.has("SHAAHID"));
    }
  }
});

test("the still for reduced motion shows Shaahid with the ball", () => {
  assert.ok(hero(STILL).holds);
});
