// Each URL selects its own language, including on a direct visit or reload.
export const english = typeof document !== "undefined" && document.documentElement.lang === "en";
export const copy = (zh, en) => english ? en : zh;

export const scenes = [
  {
    id: 1, minutes: 5, zh: "读两页并记下要点", en: "Read two pages",
    label: copy("阅读", "Reading"),
    title: copy("用 5 分钟读两页。", "Read two pages in 5 minutes."),
    description: copy("合上书，用一句话复述作者的观点。", "Close the book and sum up the main idea in one sentence."),
  },
  {
    id: 2, minutes: 10, zh: "写完开头的第一稿", en: "Draft the opening",
    label: copy("写作", "Writing"),
    title: copy("用 10 分钟写一段。", "Write a paragraph in 10 minutes."),
    description: copy("先写完开头，把润色留给下一轮。", "Get the first draft down. Save the edits for your next session."),
  },
  {
    id: 3, minutes: 10, zh: "重做一道错题", en: "Retry a question",
    label: copy("备考", "Exam prep"),
    title: copy("用 10 分钟重做一题。", "Retry a question in 10 minutes."),
    description: copy("盖住答案重做一遍，找出走偏的那一步。", "Cover the answer, try again and find the step where you went wrong."),
  },
];

export function presetName(scene, en = english) {
  return en ? scene.en : scene.zh;
}

// The first release identified its three built-in tasks by numeric ID only.
// Never translate text that someone typed, even if it matches a preset name.
export function localizeTasks(tasks, en = english) {
  for (const task of tasks) {
    const preset = scenes.find(scene => scene.id === (task.preset ?? task.id));
    if (!preset || (!task.preset && task.name !== preset.zh && task.name !== preset.en)) continue;
    task.preset = preset.id;
    task.name = presetName(preset, en);
  }
}
