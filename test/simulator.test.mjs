import test from "node:test";
import assert from "node:assert/strict";
import { loadSimulator, periodStats, saveSimulator } from "../src/simulator.mjs";

test("period totals use the completion date across month and year boundaries", () => {
  const records = [
    { end: new Date(2025, 11, 28, 12).getTime(), minutes: 10 },
    { end: new Date(2025, 11, 31, 23, 59).getTime(), minutes: 5 },
    { end: new Date(2026, 0, 1, 0, 4).getTime(), minutes: 10 },
  ];
  const now = new Date(2026, 0, 1, 1);
  assert.deepEqual(periodStats(records, "week", now), { bars: [0, 0, 1, 1, 0, 0, 0], minutes: 15, rounds: 2 });
  assert.equal(periodStats(records, "month", now).minutes, 10);
  assert.equal(periodStats(records, "year", now).rounds, 1);
});

test("reload keeps the original deadline and restores a skip prompt as paused", t => {
  const entries = new Map();
  const original = Object.getOwnPropertyDescriptor(globalThis, "sessionStorage");
  Object.defineProperty(globalThis, "sessionStorage", { configurable: true, value: {
    getItem: key => entries.get(key) ?? null, setItem: (key, value) => entries.set(key, value),
  } });
  t.after(() => {
    if (original) Object.defineProperty(globalThis, "sessionStorage", original);
    else delete globalThis.sessionStorage;
  });
  const state = loadSimulator([]);
  Object.assign(state, { mode: "running", total: 600, remaining: 250, deadline: Date.now() + 250000 });
  saveSimulator(state);
  assert.equal(loadSimulator([]).deadline, state.deadline);
  saveSimulator(state, true);
  assert.equal(loadSimulator([]).mode, "paused");
  assert.equal(loadSimulator([]).remaining, 250);
  assert.equal(loadSimulator([]).total, 600);
});
