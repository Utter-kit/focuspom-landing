import assert from "node:assert/strict";
import test from "node:test";
import { getReply } from "../src/assistant.mjs";
import { loadSimulator, periodStats } from "../src/simulator.mjs";
import { resolveCycle } from "../src/focus-cycles.mjs";

function simulator() {
  return loadSimulator([{ name: "写开头", total: 1, done: 0, active: true }]);
}

test("K01: platform switches retain the intent and use that platform's controls", () => {
  const web = getReply("模拟器怎么改时长？");
  assert.match(web.answer, /5 分钟或 10 分钟/);
  const app = getReply("那手机上呢？", web);
  assert.match(app.answer, /1–60 分钟/);
  const back = getReply("那网页端呢", app);
  assert.match(getReply("举个例子", back).answer, /下轮/);
  assert.match(getReply("网页怎么改专注时间").answer, /模拟器/);
  assert.match(getReply("网页上的休息能暂停吗").answer, /结束休息/);
  assert.match(getReply("手机 App 如何暂停休息").answer, /播放键/);
});

test("K02: read the current timer and task without modifying state", () => {
  const s = simulator();
  const ask = q => getReply(q, null, s).answer;
  assert.match(ask("我这轮还剩多久"), /第 1 轮还没开始.*5 分钟.*开始专注/);
  Object.assign(s, { mode: "running", remaining: 190 });
  const before = structuredClone(s);
  for (const q of ["我还有多久结束", "还剩几分钟", "这轮进行到哪了"]) assert.match(ask(q), /3 分 10 秒/, q);
  for (const q of ["我现在在做什么任务", "我正在做哪项任务", "我选了哪个任务", "可以查询我的任务吗"]) {
    assert.match(ask(q), /写开头.*0\/1/, q);
  }
  assert.match(ask("帮我启动计时"), /点「开始专注」/);
  assert.deepEqual(s, before);
  s.mode = "paused"; assert.match(ask("当前进度"), /暂停.*3 分 10 秒/);
  s.mode = "shortBreak"; assert.match(ask("现在是第几轮"), /短休息/);
  s.mode = "longBreak"; assert.match(ask("当前进度"), /长休息/);
  s.mode = "complete"; s.sample = true; assert.match(ask("当前进度"), /状态预览.*已完成/);
  s.tasks = []; assert.match(ask("当前任务是什么"), /还没选任务/);
  assert.doesNotMatch(ask("手机 App 当前任务是什么"), /写开头|还没选任务/);
});

test("K03: a fresh local summary on each turn, never inferred from the sample chart", () => {
  const s = simulator();
  let reply = getReply("今天完成了几轮？", null, s);
  assert.match(reply.answer, /今天.*还没有完成记录.*开始专注/);
  assert.equal(periodStats(s.records, "today").rounds, 0);
  assert.equal(periodStats(s.records, "today").minutes, 0);
  s.records.push({ end: Date.now(), minutes: 10 }, { end: Date.now(), minutes: 5 });
  for (const [question, expected] of [["那这周呢", "本周"], ["这个月呢", "本月"], ["今年呢", "今年"], ["今天呢", "今天"]]) {
    reply = getReply(question, reply, s);
    assert.match(reply.answer, new RegExp(expected + ".*做完了 2 轮.*15 分钟"));
  }
  const app = getReply("手机上呢", reply, s);
  assert.match(app.answer, /App.*统计/);
  assert.doesNotMatch(app.answer, /15 分钟/);
  const midnight = new Date(2026, 0, 1);
  const records = [{ end: +midnight - 1, minutes: 10 }, { end: +midnight, minutes: 5 }];
  assert.equal(periodStats(records, "yesterday", midnight).minutes, 10);
  assert.equal(periodStats(records, "today", midnight).minutes, 5);
});

test("advice reflects a real paused session without confusing this round and the next", () => {
  const s = { ...simulator(), mode: "running", total: 600, minutes: 5 };
  const pending = getReply("我今天做了几轮", null, s);
  assert.match(pending.answer, /这轮还在计时/);
  s.mode = "paused";
  assert.match(getReply("今天呢", pending, s).answer, /继续专注/);
  const timing = getReply("中途改时间怎么算", null, s);
  assert.match(timing.answer, /这轮.*10 分钟.*下一轮.*5 分钟/);
  const app = getReply("那手机呢", timing, s);
  assert.match(app.answer, /按结束时/);
  s.minutes = 10;
  assert.match(getReply("网页呢", app, s).answer, /10 分钟.*只会影响下一轮/);
  s.sample = true;
  assert.match(getReply("我今天做了几轮", null, s).answer, /预览/);
});

test("K04: 5/10 minute suggestions retain the task when the duration changes", () => {
  for (const [activity, expected, extended = expected] of [["读书", "读两页", "读一小节"], ["写作", "写完开头"], ["备考", "错题"], ["背单词", "单词"],
    ["写代码", "复现"], ["汇报", "汇报"], ["分心", "一小步", "一件小事"]]) {
    const plan = getReply("只有5分钟怎么安排" + activity);
    assert.match(plan.answer, new RegExp("选 5 分钟.*" + expected));
    const longer = getReply("那十分钟呢？", plan);
    assert.match(longer.answer, new RegExp("选 10 分钟.*" + extended));
    assert.equal(longer.plan, plan.plan);
    assert.match(getReply("那手机上呢", longer).answer, /设置 → 计时器.*10 分钟/);
  }
});

test("K05–K07: explain discrepancies, handle follow-up calculations and respect product scope", async t => {
  for (const [q, expected] of [
    ["为什么还在1/1", /仍显示 1\/1/], ["状态预览怎么没记录", /预览.*真实记录/],
    ["为什么统计对不上", /示例图表/], ["模拟器为什么没有提醒", /支持振动/],
    ["点预约能收到邮件吗", /不会自动发邮件/], ["网页版一组多久", /28 分钟.*48 分钟/],
    ["模拟器怎么改下轮时长", /下轮/], ["如何下载", /下载链接/],
  ]) assert.match(getReply(q).answer, expected, q);
  t.mock.method(globalThis, "fetch", async () => { throw Error("offline"); });
  const custom = await resolveCycle(getReply("专注 30 分钟、每 3 轮长休"));
  assert.match(custom.answer, /共 115 分钟/);
  assert.match((await resolveCycle(getReply("再把短休改成3分钟", custom))).answer, /共 111 分钟/);
  for (const text of ["今天吃啥", "还有多久下雨", "5分钟怎么做饭", "给我订一个餐厅", "我今天写了几行代码"]) {
    const reply = getReply(text, custom, simulator());
    assert.equal(reply.unmatched, true, text);
    assert.equal(reply.action, undefined);
  }
  assert.equal(getReply("我要预约试用").action, "reserve");
});
