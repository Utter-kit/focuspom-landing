import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { getEnglishReply } from "../src/assistant-en.mjs";
import { resolveCycle } from "../src/focus-cycles.mjs";
import { localizeTasks, scenes } from "../src/locale.mjs";
import { loadSimulator } from "../src/simulator.mjs";

const [zh, en] = await Promise.all(["../index.html", "../en/index.html"].map(path =>
  readFile(new URL(path, import.meta.url), "utf8")));
const simulator = () => loadSimulator([{ id: 1, name: "Read two pages", total: 1, done: 0, active: true }]);

test("both HTML entries expose the same controls, with reciprocal language links and localized images", () => {
  assert.match(zh, /<html lang="zh-CN">/);
  assert.match(en, /<html lang="en">/);
  for (const html of [zh, en]) {
    assert.match(html, /rel="alternate" hreflang="zh-CN"/);
    assert.match(html, /rel="alternate" hreflang="en"/);
    assert.match(html, /rel="alternate" hreflang="x-default"/);
    const ids = Array.from(html.matchAll(/\bid="([^"]+)"/g), m => m[1]);
    assert.equal(new Set(ids).size, ids.length);
  }
  const hooks = html => html.match(/\b(?:id|name|data-(?!ask)[\w-]+)="[^"]*"/g);
  assert.deepEqual(hooks(en), hooks(zh));
  assert.doesNotMatch(en, /\p{Script=Han}/u);
  for (const screen of ["focus", "tasks", "stats"]) {
    assert(en.includes("app-" + screen + "-en.webp"));
    assert(zh.includes("app-" + screen + ".webp"));
  }
});

test("the language button and its accessible label show the current page language", () => {
  for (const [html, current] of [[zh, "CN"], [en, "EN"]]) {
    const button = html.match(/<button ([^>]*data-language[^>]*)>(.*?)<\/button>/s);
    assert.ok(button);
    assert.match(button[1], /aria-expanded="false" aria-controls="language-options"/);
    assert.equal(button[1].match(/aria-label="([A-Z]{2})/)?.[1], current);
    assert.equal(button[2].replace(/<[^>]+>/g, "").trim(), current);
    const menu = html.match(/<nav [^>]*id="language-options"[^>]* hidden>(.*?)<\/nav>/s)?.[1];
    assert.ok(menu);
    const options = [...menu.matchAll(/<a href="([^"]+)" hreflang="([^"]+)"([^>]*)>([^<]*)<\/a>/g)];
    assert.deepEqual(options.map(([, href, lang, , text]) => [href, lang, text]), [
      ["/", "zh-CN", "CN"], ["/en/", "en", "EN"],
    ]);
    assert.deepEqual(options.filter(option => option[3].includes('aria-current="page"')).map(option => option[4]), [current]);
  }
});

test("switching languages translates presets only, including older sessions", () => {
  const records = [{ end: Date.now(), minutes: 5 }];
  const tasks = [
    { id: 1, name: scenes[0].zh, total: 1, done: 1, active: true },
    { id: 1700000000011, name: scenes[0].zh },
    { id: 1700000000012, name: "自定义 Research" },
    { id: 1700000000013, name: scenes[1].zh, preset: 2 },
  ];
  const before = structuredClone(tasks);
  localizeTasks(tasks, true);
  assert.equal(tasks[0].name, scenes[0].en);
  assert.equal(tasks[3].name, scenes[1].en);
  assert.match(getEnglishReply("Which task is selected?", null, { tasks, records }).answer, /Read two pages.*1\/1/);
  localizeTasks(tasks, false);
  assert.deepEqual(tasks, [{ ...before[0], preset: 1 }, ...before.slice(1)]);
});

test("all English quick prompts work and live answers reflect changes in this tab", () => {
  const state = simulator();
  const prompts = Array.from(en.matchAll(/data-ask="([^"]+)"/g), m => m[1]);
  assert.equal(prompts.length, 3);
  const ask = (q, prev) => getEnglishReply(q, prev, state);
  assert.match(ask(prompts[0]).answer, /hasn’t started.*5 minutes/);
  assert.match(ask(prompts[1]).answer, /No completed sessions today/);
  assert.match(ask(prompts[2]).answer, /5 min.*Read/);
  Object.assign(state, {mode:"paused",total:600,minutes:5,remaining:125});
  assert.match(ask("Time remaining?").answer, /paused.*2:05/);
  assert.match(ask("What if I change the timer halfway through?").answer, /10 minutes.*5 minutes/);
  state.records.push({end:Date.now(),minutes:10});
  const today = ask("How many sessions have I finished today?");
  assert.match(today.answer, /1 session today.*10 minutes/);
  state.records.push({end:Date.now(),minutes:5});
  const week = ask("What about this week?",today);
  assert.match(week.answer, /2 sessions this week.*15 minutes/);
  const mobile = ask("What about on my phone?",week);
  assert.match(mobile.answer, /Open Stats in the app/);
  assert.doesNotMatch(mobile.answer,/15 minutes/);
});

test("English plans, feature help and product boundaries stay conversational", () => {
  const plan = getEnglishReply("How can I study for 5 minutes?");
  assert.match(plan.answer, /5 min.*question/);
  assert.match(getEnglishReply("What about 10 minutes?",plan).answer, /10 min.*question/);
  const timer = getEnglishReply("How do I change the duration?");
  assert.match(timer.answer, /5 or 10/);
  assert.match(getEnglishReply("What about the app?",timer).answer, /1–60/);
  assert.match(getEnglishReply("How do I add a task?").answer, /Tasks.*Add/);
  assert.match(getEnglishReply("Why is my task still at 1\/1?").answer, /1\/1.*Stats/);
  assert.match(getEnglishReply("Why wasn’t my preview recorded?").answer, /Previews/);
  assert.equal(getEnglishReply("Can I sign up for a trial?").action, "reserve");
  assert.equal(getEnglishReply("Will the trial send me an email?").action, undefined);
  for (const q of ["What’s the weather?", "Can you reserve a restaurant?", "Book a table", "What should I eat?"]) {
    const result = getEnglishReply(q);
    assert.equal(result.unmatched, true, q);
    assert.equal(result.action, undefined);
  }
});

test("English cycle questions share the same calculation and offline fallback", async t => {
  t.mock.method(globalThis,"fetch",async()=>{throw new Error("offline")});
  const cycle=await resolveCycle(getEnglishReply("30 minutes of focus every 3 sessions"));
  assert.match(cycle.answer,/115 minutes.*90 minutes/);
  const changed=await resolveCycle(getEnglishReply("Make the short break 3 minutes",cycle));
  assert.match(changed.answer,/111 minutes/);
  assert.match(getEnglishReply("What about the web?",changed).answer,/28 minutes.*48 minutes/);
  assert.match(getEnglishReply("Focus for 70 minutes every 3 sessions").answer,/1 to 60/);
});
