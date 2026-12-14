import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { getReply } from "../src/assistant.mjs";
import { cycleDirectory, cycleRow, resolveCycle, settings } from "../src/focus-cycles.mjs";

test("the assistant keeps product introductions, onboarding and natural follow-ups", () => {
  const intro = getReply("这是啥");
  assert.match(intro.answer, /FocusTime/);
  const fit = getReply("好用吗", intro);
  assert.match(fit.answer, /任务进度/);
  assert.match(getReply("举个例子", fit).answer, /1\/2/);
  for (const text of ["怎么用", "你好，请问这个怎么用呀？", "那这个咋用", "第一次打开，从哪里开始？"]) {
    assert.match(getReply(text).answer, /计时/);
  }
  assert.match(getReply("网页怎么用").answer, /5 分钟.*10 分钟/);
});

test("unrelated requests never get a recipe, an encyclopedia entry or a reservation action", () => {
  let previous = getReply("如何添加任务");
  for (const question of ["今天吃啥", "番茄炒蛋怎么做", "光年是什么意思", "冰箱怎么收纳", "今天天气怎么样",
    "现在几点了", "帮我写封邮件", "介绍一下钢琴", "这是什么菜", "怎么安装洗衣机", "如何预约餐厅", "统计一道菜要多少热量", "只剩15分钟，做什么菜"]) {
    const reply = getReply(question, previous);
    assert.equal(reply.unmatched, true, question);
    assert.equal(reply.action, undefined);
    assert.match(reply.answer, /番茄钟的使用问题/);
    previous = reply;
  }
  assert.match(getReply("举个例子", previous).answer, /计时/);
  assert.match(getReply("如何给做饭这件事添加一个任务").answer, /保存/);
  assert.equal(getReply("我想预约试用").action, "reserve");
});

test("answers match the native app, including differences from the web demo", () => {
  for (const [q,answer] of [
    ["怎么调整专注时长", /1–60 分钟/], ["长休间隔怎么改", /2–8/],
    ["怎么开启自动开始下一轮", /默认关闭/], ["能关闭自动休息吗", /默认开启/],
    ["怎么编辑任务", /…/], ["预计番茄数最多几个", /1–20/],
    ["不选任务能计时吗", /自由专注/], ["任务找不到了", /进行中/],
    ["如何查看统计", /最近七天/], ["怎么计算连续天数", /今天/],
    ["数据存在哪", /本机/], ["开启振动提醒", /声音提醒/],
    ["支持灵动岛吗", /模拟预览/], ["支持什么 iOS 版本", /26.5/],
    ["网页跳过计时", /确认跳过/], ["官网预约资料保存在哪", /浏览器/],
  ]) assert.match(getReply(q).answer, answer, q);
  const app = getReply("如何添加任务");
  assert.match(app.answer, /预计番茄数/);
  assert.match(getReply("那网页版呢", app).answer, /模拟手机/);
  assert.match(getReply("手机 App 呢", getReply("网页演示的统计")).answer, /最近七天/);
});

test("a lookup uses the matching product settings, supports changes, and survives offline mode", async (t) => {
  const requests = [];
  t.mock.method(globalThis, "fetch", async (path) => {
    requests.push(path);
    const bytes = await readFile(new URL("../public" + path, import.meta.url));
    return { ok: true, json: () => JSON.parse(bytes) };
  });
  const basic = await resolveCycle(getReply("默认一组用时多久"));
  assert.match(basic.answer, /整组共 130 分钟.*专注 100 分钟.*第 115 分钟开始长休.*15 分钟/);
  assert.match((await resolveCycle(getReply("专注30分钟、短休6分钟、长休20分钟，每3轮长休一共多久"))).answer, /整组共 122 分钟/);
  assert.match((await resolveCycle(getReply("每三轮长休", basic))).answer, /整组共 100 分钟/);
  assert.deepEqual(requests, [cycleDirectory + "25.json", cycleDirectory + "30.json"]);
  assert.match(getReply("专注改成61分钟", basic).answer, /1–60/);
  assert.equal(getReply("今天吃啥", basic).unmatched, true);
  t.mock.method(globalThis, "fetch", async () => { throw Error("offline"); });
  assert.match((await resolveCycle(getReply("专注20分钟，每3轮长休"))).answer, /整组共 85 分钟/);
});

test("all published plan rows correspond to valid and distinct native configurations", async () => {
  let bytes = 0;
  let count = 0;
  for (let f = settings.focus.min; f <= settings.focus.max; f++) {
    const raw = await readFile(new URL("../public" + cycleDirectory + f + ".json", import.meta.url));
    bytes += raw.length;
    const rows = JSON.parse(raw);
    let index = 0;
    for (let s = 1; s <= 30; s++) {
      for (let l = 5; l <= 60; l++) {
        for (let n = 2; n <= 8; n++) {
          assert.deepEqual(rows[index++], cycleRow({ focus: f, short: s, long: l, interval: n }));
        }
      }
    }
    assert.equal(index, rows.length);
    count += index;
  }
  assert.equal(count, 705600);
  assert(bytes > 16_000_000 && bytes < 17_000_000);
});

test("uses native completion, task attribution and reporting rules", () => {
  for (const [question, answer] of [
    ["怎样设置长休息？", /长休可选 5–60 分钟/],
    ["今天我专注了多久？", /对应星期的柱子/],
    ["中途换任务算给谁？", /结束时.*当时选中的任务/],
    ["手动勾选完成会增加统计吗？", /手动勾选任务不会增加/],
    ["改分类会影响以前的统计吗？", /之前完成的记录/],
    ["专注中修改了专注时长", /倒计时照常走.*按结束时/],
    ["为什么保存按钮是灰的？", /任务名称/],
    ["专注跨过零点算哪一天？", /完成的日期/],
    ["总专注时长包括休息吗？", /仍是 25 分钟/],
    ["倒计时下面的小圆点是啥？", /默认有 4 个/],
    ["2/4 是什么意思？", /已经完成两轮/],
  ]) assert.match(getReply(question).answer, answer, question);
  for (const question of ["月相一个周期多久", "这道菜叫什么", "番茄炒蛋需要什么食材"]) {
    assert.equal(getReply(question).unmatched, true, question);
  }
});

test("cycle follow-ups distinguish native settings, demo time, and an explicit reset to defaults", async () => {
  const custom = await resolveCycle(getReply("专注30分钟、短休6分钟、长休20分钟，每3轮长休"));
  assert.match(getReply("那网页版呢", custom).answer, /28 分钟.*48 分钟/);
  const back = getReply("那手机端呢", getReply("那网页版呢", custom));
  assert.deepEqual(back.cycle, custom.cycle);
  assert.match((await resolveCycle(getReply("默认一组用时多久", custom))).answer, /共 130 分钟/);
  assert.match(getReply("专注30秒，短休5秒", custom).answer, /整分钟/);
});
