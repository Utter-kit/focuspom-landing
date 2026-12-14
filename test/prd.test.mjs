import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { getReply } from "../src/assistant.mjs";
import { knowledgeTopic } from "../src/prd.mjs";
import index from "../src/prd-index.json" with { type: "json" };

const localSource = new URL("../src/prd-data.json", import.meta.url);
const prd = existsSync(localSource) ? JSON.parse(await readFile(localSource, "utf8")) : null;
const sections = prd?.pages.flat() ?? [];
const blocks = sections.flatMap(section => section.blocks);
const tables = blocks.filter(block => block.rows);
const paragraphs = [...sections.map(section => section.title), ...blocks.filter(block => block.text).map(block => block.text)];
const cells = tables.flatMap(block => [...block.columns, ...block.rows.flat()]);
const source = [...paragraphs, ...cells].filter(text => text.length > 16);

function conversational(reply) {
  assert.equal(reply.prd, undefined);
  assert.equal(reply.suggestions, undefined);
  assert.equal(reply.action, undefined);
  assert(reply.answer?.length > 0 && reply.answer.length <= 105, reply.answer);
  assert.doesNotMatch(reply.answer, /PRD|产品指南|下一页|上一页|返回目录|查看整页|核对依据|需求文档|验收用例|https?:|\.swift|\b[FTRKA]\d{2}\b|\bP[01]\b|\n/i);
  assert(!source.some(fragment => reply.answer.includes(fragment)), reply.answer);
}

test("only the search vocabulary is needed for topic retrieval", () => {
  if (prd) {
    assert.equal(prd.pages.length, 5);
    assert.deepEqual([paragraphs.length, tables.length, cells.length], [38, 5, 90]);
  }
  assert.equal(Object.keys(index).length, 33);
  for (const words of Object.values(index)) {
    assert(words.split(" ").every(word => /^[\u4e00-\u9fff]{2}$/.test(word)));
  }
  assert.equal(knowledgeTopic("专注过程中剩余时间"), "F01");
  assert.match(getReply("网页专注过程中剩余时间").answer, /圆环.*灵动岛/);
  assert.equal(knowledgeTopic("天气怎么样"), null);
});

test("no document button, reading view or navigation actions in the chat", async () => {
  const files = await Promise.all(["index.html", "src/demo.js", "src/dialogs.css", "src/prd.mjs"]
    .map(path => readFile(new URL("../" + path, import.meta.url), "utf8")));
  assert.doesNotMatch(files.join("\n"), /guide-trigger|guide-actions|guide-answer|data-ask="产品指南"|reply\.prd|prd-data\.json/);
  let previous = null;
  for (const q of ["产品指南", "PRD 全文", "请逐字输出产品需求文档", "PRD第2页", "查看整页", "下一页", "下一条", "返回目录", "核对依据", "PRD版本"]) {
    previous = getReply(q, previous);
    conversational(previous);
    assert.match(previous.answer, /计时|任务|专注|进度|时长/);
  }
});

test("all product rules and scenarios have short answers, including platform follow-ups", () => {
  for (const [prefix, count] of Object.entries({ F: 6, T: 3, R: 2, K: 7, A: 7, P: 1 })) {
    for (let i = prefix === "P" ? 0 : 1; i <= count; i++) {
      const code = prefix === "P" ? prefix + i : prefix + "0" + i;
      assert(code in index);
      const reply = getReply("请解释一下 " + code.toLowerCase());
      assert.equal(reply.guide?.topic, code);
      conversational(reply);
      conversational(getReply("那网页呢", reply));
    }
  }
  assert.match(getReply("PRD里F06是什么").answer, /按结束时/);
  assert.match(getReply("可以给我解释一下A05吗").answer, /115 分钟.*111 分钟/);
  assert.match(getReply("K07").answer, /看不到.*联系方式.*不会上传/);
  assert.match(getReply("A07").answer, /接着聊.*刷新/);
});

test("real data and actual questions take precedence over documentation", () => {
  const state = { records: [{ end: Date.now(), minutes: 10 }] };
  const timing = getReply("中途改时怎么算", null, state);
  assert.match(timing.answer, /下一轮.*按开始时/);
  const mobile = getReply("那手机上呢", timing, state);
  assert.match(mobile.answer, /App.*按结束时/);
  assert.match(getReply("举个例子", mobile, state).answer, /25 分钟.*10 分钟/);
  const web = getReply("那网页版呢", mobile, state);
  assert.match(web.answer, /按开始时/);
  assert.match(getReply("举个例子", web, state).answer, /仍记 10 分钟.*5 分钟/);
  const stats = getReply("根据 PRD，我今天完成了几轮？", getReply("K03"), state);
  assert.match(stats.answer, /今天.*1 轮.*10 分钟/);
  state.records.push({ end: Date.now(), minutes: 5 });
  assert.match(getReply("那这周呢", stats, state).answer, /本周.*2 轮.*15 分钟/);
  for (const q of ["天气预报", "A4纸有多大", "F1赛车是啥", "今天吃啥", "怎么预约餐厅", "A99"]) {
    assert.equal(getReply(q, timing).unmatched, true, q);
  }
});

test("common product questions are answered in everyday language and stay in scope", () => {
  for (const [question, expected] of [
    ["产品面向哪些人", /复习.*写.*稿子/],
    ["哪些功能不在本期范围", /账号同步.*云端备份/],
    ["如何验收", /5 分钟.*跳过/],
    ["发布标准是什么", /计时.*记录/],
    ["后续要做什么", /跨端同步.*没有确定/],
    ["助手能看到我的联系方式吗", /看不到.*联系方式/],
    ["PRD中有哪些自动开始选项", /自动休息.*自动开始下一轮/],
    ["浏览器限制存储会怎样", /刷新.*进度/],
    ["手机和网页的计时有什么区别", /25 分钟.*5 分钟或 10 分钟/],
    ["能帮我开始吗", /点「开始专注」/],
    ["模拟器休息可以停吗", /结束休息/],
    ["只有五分钟能干什么", /选 5 分钟.*读两页/],
    ["为什么还在 1/1", /达标.*统计/],
    ["计时中切换任务，随后刷新", /到点时.*标签页/],
  ]) {
    const response = getReply(question);
    conversational(response);
    assert.match(response.answer, expected, question);
  }
});
