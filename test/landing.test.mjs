import assert from "node:assert/strict";
import test from "node:test";
import { activeBrowsers, default as handleCount } from "../netlify/functions/focusing.mjs";
import { focusToken, isFocusing } from "../src/presence.mjs";
import { localizeTasks, scenes } from "../src/locale.mjs";
import { focusChoices } from "../src/simulator.mjs";
import { getReply } from "../src/assistant.mjs";
import { getEnglishReply } from "../src/assistant-en.mjs";

test("each task has a distinct name and a two-part plan that fits the web timer", () => {
  for (const key of ["id", "zh", "en"]) assert.equal(new Set(scenes.map(s => s[key])).size, scenes.length);
  for (const scene of scenes) {
    assert.ok(focusChoices.includes(scene.minutes));
    assert.equal(scene.steps.length, 2);
    assert.ok(scene.first > 0 && scene.first < scene.minutes);
    const tasks = [{ id: 123, preset: scene.id, name: scene.zh }];
    localizeTasks(tasks, true);
    assert.equal(tasks[0].name, scene.en);
    localizeTasks(tasks, false);
    assert.equal(tasks[0].name, scene.zh);
  }
  const custom = [{ id: 4, name: scenes[3].zh }];
  localizeTasks(custom, true);
  assert.equal(custom[0].name, scenes[3].zh);
});

test("only real, unexpired focus sessions can contribute to presence", () => {
  const active = { mode: "running", deadline: 12345, sample: false };
  assert.ok(isFocusing(active, 12344));
  assert.ok(!isFocusing(active, active.deadline));
  assert.ok(!isFocusing({ ...active, sample: true }, 12344));
  assert.ok(!isFocusing({ ...active, deadline: 0 }, 12344));
  for (const mode of ["idle", "paused", "shortBreak", "longBreak", "complete"]) {
    assert.ok(!isFocusing({ ...active, mode }, 12344));
  }
});

test("the same browser keeps a short-lived code across tabs and languages", () => {
  const storage = { getItem() { return this.value; }, setItem(key, value) { this.value = value; } };
  const a = "a".repeat(32), b = "b".repeat(32);
  assert.equal(focusToken(storage, 100, () => a), a);
  assert.equal(focusToken(storage, 60000, () => b), a);
  assert.equal(focusToken(storage, 150001, () => b), b);
});

test("web presence deduplicates pings, expires at 60 seconds, and stores no raw codes", async () => {
  const keys = new Set();
  const store = {
    set: async key => keys.add(key),
    list: async () => ({ blobs: Array.from(keys, key => ({ key })) }),
    delete: async key => keys.delete(key),
  };
  const a = "a".repeat(32), b = "b".repeat(32);
  assert.equal(await activeBrowsers(store, null, 1000), 0);
  assert.equal(await activeBrowsers(store, a, 1000), 1);
  assert.equal(await activeBrowsers(store, a, 2000), 1);
  assert.equal(await activeBrowsers(store, b, 3000), 2);
  for (const key of keys) assert.ok(!key.includes(a) && !key.includes(b));
  assert.equal(await activeBrowsers(store, null, 61000), 2);
  assert.equal(await activeBrowsers(store, null, 62000), 1);
  assert.equal(await activeBrowsers(store, null, 63000), 0);
  assert.equal(keys.size, 0);
});

test("presence rejects invalid codes, cross-origin updates, and other methods", async () => {
  const site = "https://example.org";
  const url = site + "/.netlify/functions/focusing";
  const send = (origin, token) => handleCount(new Request(url, {
    method: "POST", headers: { Origin: origin, "X-Focus-Token": token },
  }));
  assert.equal((await send("https://other.example", "b".repeat(32))).status, 400);
  assert.equal((await send(site, "invalid")).status, 400);
  assert.equal((await handleCount(new Request(url, { method: "DELETE" }))).status, 405);
});

test("assistant distinguishes web activity from app user totals", () => {
  assert.match(getReply("有多少人正在专注？", null, { webCount: 2 }).answer, /2 个浏览器/);
  assert.match(getEnglishReply("How many people are focusing?", null, { webCount: 1 }).answer, /1 browser /);
  assert.match(getReply("目前有多少用户？", null, { webCount: 0 }).answer, /0 个浏览器/);
  assert.match(getEnglishReply("How many users are on the app?", null, { webCount: 3 }).answer, /app user count/i);
  assert.doesNotMatch(getEnglishReply("How many users are online?").answer, /0 users|0 browsers/);
});
