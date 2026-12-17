import test from "node:test";
import assert from "node:assert/strict";
import { loadSimulator, periodStats, saveSimulator, setRemaining } from "../src/simulator.mjs";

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

function useTabStorage(t) {
  const entries = new Map();
  const original = Object.getOwnPropertyDescriptor(globalThis, "sessionStorage");
  Object.defineProperty(globalThis, "sessionStorage", { configurable: true, value: {
    getItem: key => entries.get(key) ?? null, setItem: (key, value) => entries.set(key, value),
  } });
  t.after(() => {
    if (original) Object.defineProperty(globalThis, "sessionStorage", original);
    else delete globalThis.sessionStorage;
  });
}

test("reload keeps the original deadline and restores a skip prompt as paused", t => {
  useTabStorage(t);
  const state = loadSimulator([]);
  Object.assign(state, { mode: "running", total: 600, remaining: 250, deadline: Date.now() + 250000 });
  saveSimulator(state);
  assert.equal(loadSimulator([]).deadline, state.deadline);
  saveSimulator(state, true);
  assert.equal(loadSimulator([]).mode, "paused");
  assert.equal(loadSimulator([]).remaining, 250);
  assert.equal(loadSimulator([]).total, 600);
});

test("pausing and reloading preserve fractional seconds without rounding up the session", t => {
  useTabStorage(t);
  const session = loadSimulator([]);
  session.mode = "paused";
  setRemaining(session, 299250);
  assert.equal(session.remaining, 300);
  saveSimulator(session);
  const restored = loadSimulator([]);
  assert.equal(restored.remainingMs, 299250);
  setRemaining(restored, restored.remainingMs - 250);
  assert.equal(restored.remaining, 299);
  setRemaining(restored, -1);
  assert.equal(restored.remainingMs, 0);
  assert.equal(restored.remaining, 0);
});

test("legacy sessions recover milliseconds and keep separate ranges for real and sample stats", t => {
  useTabStorage(t);
  const session = loadSimulator([]);
  delete session.remainingMs;
  Object.assign(session, { mode: "paused", remaining: 82, statsRange: "year", exampleRange: "month",
    exampleRate: 85, preview: "shortBreak" });
  saveSimulator(session);
  assert.deepEqual(loadSimulator([]), { ...session, remainingMs: 82000 });
});

test("duplicate presets merge their progress without merging user-created tasks of the same name", t => {
  useTabStorage(t);
  const task = { id: 1, name: "Read two pages", total: 1, done: 0, active: false };
  const custom = { ...task, id: 101 };
  const state = loadSimulator([]);
  state.tasks = [{ ...task, preset: 1, done: 1 }, custom, { ...task, preset: 1, id: 102, active: true }];
  saveSimulator(state);
  assert.deepEqual(loadSimulator([]).tasks, [{ ...task, preset: 1, done: 1, active: true }, custom]);
});

test("an invalid task, record or timer does not erase valid data in the same tab", t => {
  useTabStorage(t);
  const task = { id: 105, name: "Draft", total: 1, done: 0, active: true };
  const record = { end: Date.now(), minutes: 5 };
  const state = loadSimulator([]);
  state.tasks = [null, task, { id: 107, name: 42 }];
  state.records = [null, { minutes: "5" }, record];
  state.mode = "running";
  state.deadline = 0;
  saveSimulator(state);
  const restored = loadSimulator([]);
  assert.equal(restored.mode, "idle");
  assert.deepEqual(restored.tasks, [task]);
  assert.deepEqual(restored.records, [record]);
});
