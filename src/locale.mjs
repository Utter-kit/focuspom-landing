// Each URL selects its own language, including on a direct visit or reload.
export const english = typeof document !== "undefined" && document.documentElement.lang === "en";
export const copy = (zh, en) => english ? en : zh;

export const scenes = [
  {
    id: 1, minutes: 5, zh: "读两页并记下要点", en: "Read two pages",
    label: copy("阅读", "Reading"),
    title: copy("用 5 分钟读两页。", "Read two pages in 5 minutes."),
    first: 4, steps: copy(["读两页，标出一个关键句。", "合上书，用自己的话复述。"], ["Read two pages and mark a key line.", "Close the book and recall the main idea."]),
    icon: "M12 6C8 3.6 5 3.6 2 4.6v14C5 17.6 8 17.6 12 20c4-2.4 7-2.4 10-1.4v-14C19 3.6 16 3.6 12 6v14",
  },
  {
    id: 2, minutes: 10, zh: "写完开头的第一稿", en: "Draft the opening",
    label: copy("写作", "Writing"),
    title: copy("用 10 分钟写一段。", "Draft a paragraph in 10 minutes."),
    first: 2, steps: copy(["写下想让读者记住的一句话。", "用一个例子把它写成一段。"], ["Write down the point you want to make.", "Build a paragraph around one example."]),
    icon: "M4 15 16.5 2.5a2 2 0 0 1 3 0l2 2a2 2 0 0 1 0 3L9 20l-6 1 1-6Zm10-10 5 5M14 20h7",
  },
  {
    id: 3, minutes: 10, zh: "重做一道错题", en: "Retry a question",
    label: copy("备考", "Exam prep"),
    title: copy("用 10 分钟重做一题。", "Retry a question in 10 minutes."),
    first: 7, steps: copy(["盖住答案，独立做完一道错题。", "对照答案，标出上次出错的那一步。"], ["Cover the answer and try the question again.", "Compare solutions and mark the tricky step."]),
    icon: "m1.5 9 10.5-5 10.5 5L12 14 1.5 9ZM5 11v6q7 5 14 0v-6m3-2v7",
  },
  {
    id: 4, minutes: 10, zh: "修好一个小问题", en: "Fix one bug",
    label: copy("编程", "Coding"),
    title: copy("用 10 分钟修一个小问题。", "Fix a small bug in 10 minutes."),
    first: 3, steps: copy(["找一个能复现问题的最小例子。", "只改相关代码，重新运行这个例子。"], ["Find the smallest example that fails.", "Make one change and rerun the example."]),
    icon: "m7 6-5.5 6L7 18m10-12 5.5 6-5.5 6M14 3l-4 18",
  },
  {
    id: 5, minutes: 5, zh: "列好会议议程", en: "Plan the meeting",
    label: copy("会议", "Meetings"),
    title: copy("用 5 分钟准备一次会议。", "Plan a meeting in 5 minutes."),
    first: 2, steps: copy(["写下这次会要做的一个决定。", "列出两个问题，发给参会人。"], ["Name one decision the group needs to make.", "Send everyone two questions to consider."]),
    icon: "M12 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM1 21v-1a6 5 0 0 1 6-5h2a6 5 0 0 1 6 5v1m.5-17a4 4 0 0 1 0 8m1.5 3q5 0 5 6",
  },
  {
    id: 6, minutes: 10, zh: "画两版页面草图", en: "Sketch two layouts",
    label: copy("设计", "Design"),
    title: copy("用 10 分钟画两版草图。", "Sketch two layouts in 10 minutes."),
    first: 8, steps: copy(["每版 4 分钟，只画内容和按钮的位置。", "选出一眼就能看懂下一步的那版。"], ["Give each layout four minutes. Block in text and buttons.", "Pick the one with the clearest next step."]),
    icon: "M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM3 9h18M10 9v12",
  },
];

export function presetName(scene, en = english) {
  return en ? scene.en : scene.zh;
}

// The first release identified its three built-in tasks by numeric ID only.
// Never translate text that someone typed, even if it matches a preset name.
export function localizeTasks(tasks, en = english) {
  for (const task of tasks) {
    const id = task.preset ?? (task.id <= 3 ? task.id : null);
    const preset = scenes.find(scene => scene.id === id);
    if (!preset || (!task.preset && task.name !== preset.zh && task.name !== preset.en)) continue;
    task.preset = preset.id;
    task.name = presetName(preset, en);
  }
}
