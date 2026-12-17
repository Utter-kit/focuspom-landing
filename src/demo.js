/* FocusPom landing page interactions */
import { breakSeconds, clockModes, focusChoices, loadSimulator, periodStats, saveSimulator, setRemaining } from "./simulator.mjs";
import { getReply } from "./assistant.mjs";
import { getEnglishReply } from "./assistant-en.mjs";
import { copy, english, scenes, presetName, localizeTasks } from "./locale.mjs";
import { drawTrend } from "./trend.mjs";
import { recentWebCount, watchPresence } from "./presence.mjs";
import { resolveCycle } from "./focus-cycles.mjs";
import fullPrototypeUrl from "../assets/focuspom-prototype-full.png";
import englishScreens from "../assets/focuspom-overview-en.webp";

document.querySelector(".gallery-original").href = copy(fullPrototypeUrl, englishScreens);

const RING_C = 827;
const STATS_DATA = {
  week: { previous: 43, streak: copy("7 天", "7 days"), bars: [6, 8, 5, 9, 7, 4, 8] },
  month: { previous: 166, streak: copy("14 天", "14 days"), bars: [27, 49, 32, 41, 37] },
  year: { previous: 1900, streak: copy("31 天", "31 days"), bars: [140, 165, 178, 192, 201, 188, 210, 195, 220, 205, 198, 248] },
};

const DEFAULT_TASKS = scenes.slice(0, 3).map(scene => ({
  id: scene.id, preset: scene.id, name: presetName(scene), done: 0, total: 1, active: scene.id === 1,
}));

const panel = document.querySelector(".chat-panel");
const chatBody = document.querySelector("#chatBody");
const chatForm = document.querySelector("#chatForm");
const chatInput = document.querySelector("#chatInput");
const reserveModal = document.querySelector("[data-reserve-modal]");
const reserveForm = document.querySelector("#reserveForm");
const reserveStatus = document.querySelector("#reserveStatus");

const timerState = loadSimulator(DEFAULT_TASKS);
localizeTasks(timerState.tasks);
const refreshPresence = watchPresence(timerState);

const els = {
  focusView: document.querySelector('[data-view="focus"]'),
  timerLabel: document.getElementById("timerLabel"),
  timerDisplay: document.getElementById("timerDisplay"),
  ringProgress: document.getElementById("ringProgress"),
  btnPrimary: document.getElementById("btnPrimary"),
  secondaryRow: document.getElementById("secondaryRow"),
  btnPause: document.getElementById("btnPause"),
  btnSkip: document.getElementById("btnSkip"),
  sessionBadge: document.getElementById("sessionBadge"),
  phoneTask: document.getElementById("phoneTask"),
  dynamicIsland: document.getElementById("dynamicIsland"),
  islandTime: document.getElementById("islandTime"),
  islandLabel: document.getElementById("islandLabel"),
  completeOverlay: document.getElementById("completeOverlay"),
  completeMeta: document.getElementById("completeMeta"),
  btnBreak: document.getElementById("btnBreak"),
  btnNext: document.getElementById("btnNext"),
  skipDialog: document.getElementById("skipDialog"),
  btnConfirmSkip: document.getElementById("btnConfirmSkip"),
  btnCancelSkip: document.getElementById("btnCancelSkip"),
  taskList: document.getElementById("taskList"),
  taskEmpty: document.getElementById("taskEmpty"),
  btnAddTask: document.getElementById("btnAddTask"),
  taskComposer: document.getElementById("taskComposer"),
  taskNameInput: document.getElementById("taskNameInput"),
  barChart: document.getElementById("barChart"),
  statsTotal: document.getElementById("statsTotal"),
  statsMinutes: document.getElementById("statsMinutes"),
  statsEmpty: document.getElementById("statsEmpty"),
  durationPicker: document.getElementById("durationPicker"),
  focusDuration: document.getElementById("focusDuration"),
  durationLabel: document.getElementById("durationLabel"),
  timerHint: document.getElementById("timerHint"),
  heroMinutes: document.getElementById("heroMinutes"),
  statsFilters: document.getElementById("statsFilters"),
  pageBarChart: document.getElementById("pageBarChart"),
  pageStatsTotal: document.getElementById("pageStatsTotal"),
  pageStatsTrend: document.getElementById("pageStatsTrend"),
  pageStatsStreak: document.getElementById("pageStatsStreak"),
  pageStatsFilters: document.getElementById("pageStatsFilters"),
  intensitySlider: document.getElementById("intensitySlider"),
  donutFill: document.getElementById("donutFill"),
  donutValue: document.getElementById("donutValue"),
  previewRing: document.getElementById("previewRing"),
  previewTime: document.getElementById("previewTime"),
  previewLabel: document.getElementById("previewLabel"),
  confettiRoot: document.getElementById("confettiRoot"),
};

function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

function setRingProgress(ratio) {
  const offset = RING_C * (1 - Math.max(0, Math.min(1, ratio)));
  els.ringProgress.style.strokeDashoffset = String(offset);
  document.documentElement.style.setProperty("--ring-offset", String(offset));
}

function getActiveTask() {
  return timerState.tasks.find((t) => t.active) || timerState.tasks[0];
}

function updateTaskLabel() {
  const task = getActiveTask();
  if (!task) {
    els.phoneTask.textContent = copy("未关联任务", "No task selected");
    return;
  }
  els.phoneTask.textContent = `${task.name} ${task.done}/${task.total}`;
}

function updateSessionBadge() {
  els.sessionBadge.textContent = copy(
    `第 ${timerState.round} / ${timerState.totalRounds} 轮`,
    `Session ${timerState.round} of ${timerState.totalRounds}`
  );
}

function updateIsland(show) {
  const enabled = document.querySelector('[data-toggle="liveActivity"]').getAttribute("aria-pressed") === "true";
  if (!show || !enabled || timerState.mode === "idle") {
    els.dynamicIsland.classList.add("is-hidden");
    return;
  }
  els.dynamicIsland.classList.remove("is-hidden");
  els.islandTime.textContent = formatTime(timerState.remaining);
  els.dynamicIsland.classList.remove("theme-green", "theme-blue");

  if (timerState.mode === "shortBreak") {
    els.dynamicIsland.classList.add("theme-green");
    els.islandLabel.textContent = copy("短休息", "Short break");
  } else if (timerState.mode === "longBreak") {
    els.dynamicIsland.classList.add("theme-blue");
    els.islandLabel.textContent = copy("长休息", "Long break");
  } else if (timerState.mode === "paused") {
    els.islandLabel.textContent = copy("已暂停", "Paused");
  } else {
    els.islandLabel.textContent = copy("专注中", "Focusing");
  }
}

function applyFocusTheme() {
  document.documentElement.dataset.phase = timerState.mode;
  els.focusView.classList.remove("theme-green", "theme-blue", "state-paused");
  if (timerState.mode === "shortBreak") els.focusView.classList.add("theme-green");
  if (timerState.mode === "longBreak") els.focusView.classList.add("theme-blue");
  if (timerState.mode === "paused") els.focusView.classList.add("state-paused");
}

const stateSamples = {
  idle: { label: copy("待开始", "Ready"), appearance: "idle" },
  running: { label: copy("专注中", "Focusing"), appearance: "focus" },
  paused: { label: copy("已暂停", "Paused"), appearance: "paused" },
  shortBreak: { label: copy("短休息", "Short break"), appearance: "short" },
  longBreak: { label: copy("长休息", "Long break"), appearance: "long" },
  complete: { label: copy("专注完成", "Session complete"), appearance: "complete" },
};

const phone = document.getElementById("phoneDemo");
const phoneScreen = phone.querySelector(".phone-screen");
const heroAction = document.querySelector("[data-try-timer]");
const previewAction = document.getElementById("tryState");
const stateCards = [...document.querySelectorAll(".state-card")];
let selectedPreview = stateCards.find(card => card.dataset.state === timerState.preview)?.dataset.state ?? "idle";

function durationFor(mode) {
  return breakSeconds[mode] ?? timerState.minutes * 60;
}

function previewSeconds(mode) {
  if (mode === "complete") return 0;
  const total = durationFor(mode);
  return ["running", "paused"].includes(mode) ? total - 60 : total;
}

function chooseDuration(minutes) {
  if (!focusChoices.includes(minutes)) return;
  timerState.minutes = minutes;
  if (timerState.mode === "idle") {
    setMode("idle");
  } else {
    els.focusDuration.value = String(minutes);
    if (breakSeconds[timerState.mode]) els.heroMinutes.textContent = String(minutes);
    saveSimulator(timerState, !els.skipDialog.hidden);
  }
  previewState(selectedPreview);
}
els.durationPicker.addEventListener("click", event => {
  const option = event.target.closest("[data-minutes]");
  if (option && timerState.mode === "idle") chooseDuration(Number(option.dataset.minutes));
});
els.focusDuration.addEventListener("change", () => chooseDuration(Number(els.focusDuration.value)));

function renderTime() {
  const fraction = timerState.remaining / timerState.total;
  setRingProgress(fraction);
  document.querySelector(".orbit").style.setProperty("--elapsed", (1 - fraction) + "turn");
  els.timerDisplay.textContent = formatTime(timerState.remaining);
  els.islandTime.textContent = els.timerDisplay.textContent;
}

function renderTimerUI() {
  const mode = timerState.mode;
  const resting = mode === "shortBreak" || mode === "longBreak";
  heroAction.querySelector("span").textContent = mode === "idle" ? copy("体验计时", "Start timer") : mode === "paused" ? copy("继续计时", "Resume timer") : copy("查看计时", "View timer");
  previewAction.firstChild.textContent = mode === "idle" ? copy("体验此状态 ", "Preview in timer ") : copy("返回当前计时 ", "Back to timer ");
  applyFocusTheme();
  updateSessionBadge();
  updateTaskLabel();
  renderTime();
  els.timerLabel.textContent = stateSamples[mode].label;
  els.durationPicker.hidden = mode !== "idle";
  els.durationPicker.querySelectorAll("[data-minutes]").forEach(button => {
    button.setAttribute("aria-pressed", String(Number(button.dataset.minutes) === timerState.minutes));
  });
  els.focusDuration.value = String(timerState.minutes);
  els.durationLabel.textContent = mode === "idle" ? copy("专注时长", "Focus time") : copy("下轮专注时长", "Next session");
  els.heroMinutes.textContent = String(resting || mode === "idle" ? timerState.minutes : timerState.total / 60);
  els.timerHint.hidden = mode === "idle";
  els.timerHint.textContent = timerState.sample ? copy("状态预览 · 不计入统计", "Preview · Not recorded") :
    (resting ? copy("本次休息", "Break") : copy("本轮专注", "Focus")) + " · " + timerState.total / 60 + copy(" 分钟", " min");
  els.btnPrimary.hidden = mode !== "idle" && mode !== "paused";
  els.btnPrimary.textContent = mode === "paused" ? copy("继续专注", "Resume") : copy("开始专注", "Start focus");
  els.secondaryRow.hidden = mode === "idle" || mode === "complete";
  els.btnPause.hidden = mode !== "running";
  els.btnSkip.textContent = resting ? copy("结束休息", "End break") : copy("跳过", "Skip");
  updateIsland(mode !== "idle" && mode !== "complete");
  els.completeOverlay.hidden = mode !== "complete" || els.focusView.hidden;
  els.skipDialog.hidden = true;
  phoneScreen.inert = !els.completeOverlay.hidden;
  if (mode === "complete") {
    const longBreak = timerState.round === timerState.totalRounds;
    els.completeMeta.textContent = timerState.sample ? copy("状态预览 · 不计入统计", "Preview · Not recorded") :
      copy(`第 ${timerState.round} 轮 · 已记录 ${timerState.total / 60} 分钟`,
      `Session ${timerState.round} · ${timerState.total / 60} min logged`);
    els.btnBreak.textContent = longBreak ? copy("开始长休息", "Start long break") : copy("开始短休息", "Start short break");
  }
}

function stopTimer() {
  clearInterval(timerState.timerId);
  timerState.timerId = null;
  timerState.deadline = 0;
}

function focusAction() {
  let control = els.btnPrimary;
  if (timerState.mode === "complete") control = els.btnBreak;
  else if (timerState.mode === "running") control = els.btnPause;
  else if (els.btnPrimary.hidden) control = els.btnSkip;
  control.focus({ preventScroll: true });
}

function tick() {
  if (!timerState.deadline) return;
  const previous = timerState.remaining;
  setRemaining(timerState, timerState.deadline - Date.now());
  if (timerState.remaining === previous && previous > 0) return;
  renderTime();
  if (timerState.remaining > 0) return;

  const restoreFocus = phone.contains(document.activeElement);
  if (timerState.mode === "running") {
    const task = getActiveTask();
    if (!timerState.sample) {
      timerState.records.push({ end: timerState.deadline, minutes: timerState.total / 60 });
      if (task && task.done < task.total) {
        task.done += 1;
        renderTasks();
      }
      updatePhoneStats();
    }
    setMode("complete", 0, timerState.total);
    fireConfetti();
    if (document.querySelector('[data-toggle="notifications"]').getAttribute("aria-pressed") === "true") {
      navigator.vibrate?.(20);
    }
  } else {
    finishBreak();
  }
  if (restoreFocus && !els.focusView.hidden) focusAction();
}

function startTimer(deadline = Date.now() + timerState.remainingMs) {
  stopTimer();
  timerState.deadline = deadline;
  timerState.timerId = setInterval(tick, 200);
}
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) { tick(); updatePhoneStats(); }
});

function advanceRound() {
  timerState.round = timerState.round % timerState.totalRounds + 1;
}

function finishBreak() {
  if (!timerState.sample) advanceRound();
  setMode("idle");
}

function setMode(mode, remainingMs, total = durationFor(mode)) {
  stopTimer();
  timerState.mode = mode;
  timerState.total = total;
  if (mode === "idle") timerState.sample = false;
  setRemaining(timerState, remainingMs ?? (mode === "complete" ? 0 : timerState.total * 1000));
  renderTimerUI();
  if (clockModes.includes(mode)) startTimer();
  saveSimulator(timerState);
  refreshPresence();
}

function showPhone(view = "focus") {
  if (!els.skipDialog.hidden) cancelSkip();
  switchTab(view);
  phone.scrollIntoView({ block: "center" });
  if (view === "focus") focusAction();
  else phone.querySelector('[data-tab="' + view + '"]').focus({ preventScroll: true });
}

function startFocus() {
  if (timerState.mode === "paused") setMode("running", timerState.remainingMs, timerState.total);
  else setMode("running");
  focusAction();
}
els.btnPrimary.addEventListener("click", startFocus);
els.btnPause.addEventListener("click", () => {
  tick();
  if (timerState.mode !== "running") return;
  setMode("paused", timerState.remainingMs, timerState.total);
  focusAction();
});

els.btnSkip.addEventListener("click", () => {
  const initialMode = timerState.mode;
  tick();
  if (timerState.mode !== initialMode) return;
  if (timerState.mode === "running" || timerState.mode === "paused") {
    stopTimer();
    els.skipDialog.hidden = false;
    refreshPresence();
    saveSimulator(timerState, true);
    phoneScreen.inert = true;
    els.btnCancelSkip.focus({ preventScroll: true });
    return;
  }
  finishBreak();
  focusAction();
});

function cancelSkip() {
  els.skipDialog.hidden = true;
  phoneScreen.inert = false;
  if (timerState.mode === "running") startTimer();
  refreshPresence();
  saveSimulator(timerState);
  els.btnSkip.focus({ preventScroll: true });
}
// Explicitly choosing "Keep focusing" resumes a paused session. Escape only
// dismisses the prompt and preserves the state from before it opened.
els.btnCancelSkip.addEventListener("click", () => {
  if (timerState.mode === "paused") startFocus();
  else cancelSkip();
});
els.btnConfirmSkip.addEventListener("click", () => {
  setMode("idle");
  focusAction();
});
phone.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !els.skipDialog.hidden) {
    event.preventDefault();
    event.stopPropagation();
    cancelSkip();
  }
});

function nextRound(rest) {
  const last = timerState.round === timerState.totalRounds;
  if (!rest) {
    if (!timerState.sample) advanceRound();
    timerState.sample = false;
  }
  switchTab("focus");
  setMode(rest ? (last ? "longBreak" : "shortBreak") : "running");
  focusAction();
}
els.btnBreak.addEventListener("click", () => nextRound(true));
els.btnNext.addEventListener("click", () => nextRound(false));
document.getElementById("btnViewRecords").addEventListener("click", () => {
  switchTab("stats");
  phone.querySelector('[data-tab="stats"]').focus({ preventScroll: true });
});

heroAction.addEventListener("click", () => {
  if (!els.skipDialog.hidden) cancelSkip();
  if (timerState.mode === "idle" || timerState.mode === "paused") startFocus();
  showPhone();
});

export function tryGuideTask(scene) {
  const name = presetName(scene);
  const { minutes } = scene;
  if (timerState.mode === "idle") chooseDuration(minutes);
  let task = timerState.tasks.find(item => item.preset === scene.id);
  if (!task && lastRemoval?.task.preset === scene.id) task = restoreRemovedTask();
  if (!task) {
    task = { id: Date.now(), preset: scene.id, name, done: 0, total: 1, active: false };
    timerState.tasks.push(task);
  }
  timerState.tasks.forEach((item) => { item.active = item === task; });
  renderTasks();
  updateTaskLabel();
  saveSimulator(timerState, !els.skipDialog.hidden);
  showPhone();
}

function previewState(mode) {
  selectedPreview = mode;
  const sample = stateSamples[mode];
  els.previewRing.className = "mini-ring " + sample.appearance;
  els.previewTime.textContent = formatTime(previewSeconds(mode));
  els.previewLabel.textContent = sample.label;
  stateCards.forEach((card) => {
    const selected = card.dataset.state === mode;
    card.classList.toggle("is-active", selected);
    card.setAttribute("aria-pressed", String(selected));
  });
}
stateCards.forEach((card) => {
  card.addEventListener("click", () => {
    previewState(card.dataset.state);
    timerState.preview = selectedPreview;
    saveSimulator(timerState, !els.skipDialog.hidden);
  });
});
previewAction.addEventListener("click", () => {
  if (timerState.mode === "idle") {
    timerState.sample = selectedPreview !== "idle";
    setMode(selectedPreview, previewSeconds(selectedPreview) * 1000);
  }
  showPhone();
});
previewState(selectedPreview);

const phoneTabs = [...document.querySelectorAll(".phone-tabs .tab")];
function switchTab(tab) {
  if (tab !== timerState.tab) {
    timerState.tab = tab;
    saveSimulator(timerState, !els.skipDialog.hidden);
  }
  document.querySelectorAll(".phone-view").forEach((view) => {
    const active = view.dataset.view === tab;
    view.classList.toggle("is-active", active);
    view.hidden = !active;
  });
  phoneTabs.forEach((button) => {
    const active = button.dataset.tab === tab;
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-selected", String(active));
    button.tabIndex = active ? 0 : -1;
  });
  els.completeOverlay.hidden = timerState.mode !== "complete" || tab !== "focus";
  phoneScreen.inert = !els.completeOverlay.hidden || !els.skipDialog.hidden;
}
document.querySelector(".phone-tabs").setAttribute("role", "tablist");
phoneTabs.forEach((button, index) => {
  const tab = button.dataset.tab;
  const view = document.querySelector('[data-view="' + tab + '"]');
  button.id = "tab-" + tab;
  view.id = "view-" + tab;
  button.setAttribute("role", "tab");
  button.setAttribute("aria-controls", view.id);
  view.setAttribute("role", "tabpanel");
  view.setAttribute("aria-labelledby", button.id);
  button.addEventListener("click", () => {
    switchTab(tab);
    if (!els.completeOverlay.hidden) focusAction();
  });
  button.addEventListener("keydown", (event) => {
    const last = phoneTabs.length - 1;
    const next = { ArrowLeft: index === 0 ? last : index - 1, ArrowRight: index === last ? 0 : index + 1, Home: 0, End: last }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    switchTab(phoneTabs[next].dataset.tab);
    phoneTabs[next].focus();
  });
});
switchTab(phoneTabs.some(button => button.dataset.tab === timerState.tab) ? timerState.tab : "focus");

const gallery = document.querySelector(".screen-gallery");
const previews = [...gallery.querySelectorAll("[data-demo-view]")];
const galleryArrows = document.querySelector(".gallery-arrows");
const [previousScreen, nextScreen] = galleryArrows.querySelectorAll("button");
document.querySelectorAll("[data-demo-view]").forEach((preview) => {
  preview.addEventListener("click", () => showPhone(preview.dataset.demoView));
});
function syncGalleryArrows() {
  const end = gallery.scrollWidth - gallery.clientWidth;
  galleryArrows.hidden = end <= 2;
  previousScreen.disabled = gallery.scrollLeft <= 2;
  nextScreen.disabled = gallery.scrollLeft >= end - 2;
}
galleryArrows.addEventListener("click", (event) => {
  const arrow = event.target.closest("[data-slide]");
  if (!arrow) return;
  const step = previews[1].offsetLeft - previews[0].offsetLeft;
  gallery.scrollBy({ left: Number(arrow.dataset.slide) * step });
});
gallery.addEventListener("scroll", syncGalleryArrows, { passive: true });
new ResizeObserver(syncGalleryArrows).observe(gallery);
syncGalleryArrows();

const undoTask = document.createElement("div");
undoTask.className = "task-undo";
undoTask.hidden = true;
undoTask.innerHTML = `<span role="status"></span><button type="button">${copy("撤销", "Undo")}</button>`;
els.taskList.after(undoTask);
let lastRemoval = null;

function focusTask(id) {
  const button = els.taskList.querySelector('[data-select-task="' + id + '"]') || els.btnAddTask;
  button.focus({ preventScroll: true });
}

function renderTasks() {
  els.taskList.replaceChildren();
  els.taskEmpty.hidden = timerState.tasks.length > 0;
  timerState.tasks.forEach((task) => {
    const li = document.createElement("li");
    li.className = task.active ? "task-item is-active" : "task-item";
    li.innerHTML = `
      <button type="button" class="task-select"><strong></strong><span></span></button>
      <button type="button" class="task-remove">${copy("删除", "Delete")}</button>
    `;
    const select = li.querySelector(".task-select");
    select.dataset.selectTask = String(task.id);
    select.setAttribute("aria-pressed", String(task.active));
    select.querySelector("strong").textContent = task.name;
    select.querySelector("span").textContent = task.done + "/" + task.total;
    select.addEventListener("click", () => {
      timerState.tasks.forEach((item) => { item.active = item === task; });
      renderTasks();
      updateTaskLabel();
      saveSimulator(timerState, !els.skipDialog.hidden);
      focusTask(task.id);
    });
    const remove = li.querySelector(".task-remove");
    remove.setAttribute("aria-label", copy("删除任务“", "Delete “") + task.name + "”");
    remove.addEventListener("click", () => {
      const index = timerState.tasks.indexOf(task);
      lastRemoval = { task, index };
      timerState.tasks.splice(index, 1);
      if (task.active && timerState.tasks[0]) timerState.tasks[0].active = true;
      renderTasks();
      updateTaskLabel();
      saveSimulator(timerState, !els.skipDialog.hidden);
      undoTask.hidden = false;
      undoTask.querySelector("span").textContent = copy("已删除任务", "Task deleted");
      undoTask.querySelector("button").focus({ preventScroll: true });
    });
    els.taskList.appendChild(li);
  });
}
function restoreRemovedTask() {
  const { task, index } = lastRemoval;
  const wasEmpty = timerState.tasks.length === 0;
  if (task.active) timerState.tasks.forEach((item) => { item.active = false; });
  task.active = task.active || wasEmpty;
  timerState.tasks.splice(index, 0, task);
  lastRemoval = null;
  undoTask.hidden = true;
  return task;
}
undoTask.querySelector("button").addEventListener("click", () => {
  if (!lastRemoval) return;
  const task = restoreRemovedTask();
  renderTasks();
  updateTaskLabel();
  saveSimulator(timerState, !els.skipDialog.hidden);
  focusTask(task.id);
});

function showComposer(open) {
  els.taskComposer.hidden = !open;
  els.btnAddTask.setAttribute("aria-expanded", String(open));
  els.btnAddTask.setAttribute("aria-label", open ? copy("收起添加任务", "Close task form") : copy("添加任务", "Add a task"));
  els.btnAddTask.textContent = open ? "×" : "+";
  if (open) els.taskNameInput.focus();
}
els.btnAddTask.setAttribute("aria-controls", els.taskComposer.id);
els.btnAddTask.setAttribute("aria-expanded", "false");
els.btnAddTask.addEventListener("click", () => showComposer(els.taskComposer.hidden));
els.taskComposer.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    event.stopPropagation();
    showComposer(false);
    els.btnAddTask.focus();
  }
});
els.taskNameInput.addEventListener("input", () => els.taskNameInput.setCustomValidity(""));
els.taskComposer.addEventListener("submit", (event) => {
  event.preventDefault();
  const name = els.taskNameInput.value.trim();
  if (!name) {
    els.taskNameInput.setCustomValidity(copy("请输入任务名称", "Enter a task name"));
    els.taskNameInput.reportValidity();
    return;
  }
  const task = { id: Date.now(), name, done: 0, total: 1, active: timerState.tasks.length === 0 };
  timerState.tasks.push(task);
  els.taskComposer.reset();
  showComposer(false);
  renderTasks();
  updateTaskLabel();
  saveSimulator(timerState, !els.skipDialog.hidden);
  focusTask(task.id);
});

function renderBarChart(container, values, max = Math.max(...values, 1)) {
  if (container.childElementCount !== values.length) {
    container.replaceChildren(...values.map(() => {
      const bar = document.createElement("div");
      bar.className = "bar";
      return bar;
    }));
  }
  container.setAttribute("aria-label", copy("各时段完成的番茄数，", "Completed sessions by period, ") + values.join(copy("、", ", ")));
  values.forEach((value, i) => {
    const bar = container.children[i];
    bar.style.height = `${(value / max) * 100}%`;
    bar.title = value + copy(" 个番茄", value === 1 ? " session" : " sessions");
  });
}

function updatePhoneStats(range = els.statsFilters.querySelector(".is-active").dataset.range) {
  const stats = periodStats(timerState.records, range);
  els.statsTotal.textContent = String(stats.rounds);
  els.statsMinutes.textContent = stats.minutes + copy(" 分钟", " min");
  els.statsEmpty.hidden = stats.rounds > 0;
  els.barChart.hidden = !stats.rounds;
  renderBarChart(els.barChart, stats.bars);
}

function updatePageStats(range, intensity) {
  const data = STATS_DATA[range];
  const values = data.bars.map(value => Math.max(1, Math.round(value * intensity / 68)));
  const total = values.reduce((sum, value) => sum + value, 0);
  const change = Math.round((total / data.previous - 1) * 100);
  els.pageStatsTotal.textContent = total.toLocaleString(english ? "en" : "zh-CN");
  els.pageStatsTrend.textContent = (change > 0 ? "+" : "") + change + "%";
  els.pageStatsTrend.classList.toggle("trend-up", change > 0);
  els.pageStatsStreak.textContent = data.streak;
  drawTrend(els.pageBarChart, range, values, Math.ceil(Math.max(...data.bars) * 100 / 68));

  const offset = 301.59 * (1 - intensity / 100);
  els.donutFill.style.strokeDashoffset = String(offset);
  els.donutValue.textContent = `${intensity}%`;
}

function bindFilterChips(container, key, onChange) {
  const chips = [...container.querySelectorAll(".chip")];
  function select(selected) {
    for (const chip of chips) {
      chip.classList.toggle("is-active", chip === selected);
      chip.setAttribute("aria-pressed", String(chip === selected));
    }
    timerState[key] = selected.dataset.range;
    onChange(selected.dataset.range);
  }
  select(chips.find(chip => chip.dataset.range === timerState[key]) ?? chips[0]);
  chips.forEach((chip) => {
    chip.addEventListener("click", () => {
      if (chip.classList.contains("is-active")) return;
      select(chip);
      saveSimulator(timerState, !els.skipDialog.hidden);
    });
  });
}

if (Number.isFinite(timerState.exampleRate)) els.intensitySlider.value = String(timerState.exampleRate);
bindFilterChips(els.statsFilters, "statsRange", updatePhoneStats);
bindFilterChips(els.pageStatsFilters, "exampleRange", range => updatePageStats(range, els.intensitySlider.valueAsNumber));

els.intensitySlider.addEventListener("input", () => {
  timerState.exampleRate = els.intensitySlider.valueAsNumber;
  updatePageStats(timerState.exampleRange, timerState.exampleRate);
});
els.intensitySlider.addEventListener("change", () => saveSimulator(timerState, !els.skipDialog.hidden));

document.querySelectorAll(".toggle").forEach((toggle) => {
  if (typeof timerState.options?.[toggle.dataset.toggle] === "boolean") {
    toggle.setAttribute("aria-pressed", String(timerState.options[toggle.dataset.toggle]));
  }
  toggle.addEventListener("click", () => {
    const pressed = toggle.getAttribute("aria-pressed") === "true";
    toggle.setAttribute("aria-pressed", String(!pressed));
    timerState.options = { ...timerState.options, [toggle.dataset.toggle]: !pressed };
    saveSimulator(timerState, !els.skipDialog.hidden);
    if (toggle.dataset.toggle === "liveActivity") updateIsland(timerState.mode !== "idle" && timerState.mode !== "complete");
    navigator.vibrate?.(8);
  });
});

const swatches = document.querySelectorAll(".swatch");
swatches.forEach((swatch) => {
  swatch.addEventListener("click", () => {
    swatches.forEach((item) => {
      item.classList.toggle("is-active", item === swatch);
      item.setAttribute("aria-pressed", String(item === swatch));
    });
    document.documentElement.style.setProperty("--accent", swatch.style.getPropertyValue("--swatch"));
    timerState.accent = swatch.dataset.swatch;
    saveSimulator(timerState, !els.skipDialog.hidden);
  });
  if (swatch.dataset.swatch === timerState.accent) swatch.click();
});

function fireConfetti() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const colors = ["#ff6b4a", "#34c759", "#007aff", "#ffd60a", "#ff375f"];
  for (let i = 0; i < 36; i += 1) {
    const piece = document.createElement("span");
    piece.className = "confetti-piece";
    piece.style.left = `${Math.random() * 100}%`;
    piece.style.background = colors[i % colors.length];
    piece.style.setProperty("--dur", `${1.4 + Math.random() * 1.2}s`);
    piece.style.animationDelay = `${Math.random() * 0.4}s`;
    els.confettiRoot.appendChild(piece);
    piece.addEventListener("animationend", () => piece.remove());
  }
}

const revealObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        revealObserver.unobserve(entry.target);
      }
    });
  },
  { threshold: 0 }
);

document.querySelectorAll(".reveal").forEach((el) => revealObserver.observe(el));

function bindDialog(dialog, openSelector, closeSelector) {
  let opener;
  let pressedBackdrop = false;
  const outside = (event) => {
    if (event.target !== dialog) return false;
    const box = dialog.getBoundingClientRect();
    return event.clientX < box.left || event.clientX > box.right ||
      event.clientY < box.top || event.clientY > box.bottom;
  };

  document.addEventListener("click", (event) => {
    const trigger = event.target.closest(openSelector);
    if (!trigger || dialog.open) return;
    opener = trigger;
    dialog.classList.add("is-open");
    dialog.showModal();
  });
  dialog.addEventListener("click", (event) => {
    if (event.target.closest(closeSelector) || (pressedBackdrop && outside(event))) dialog.close();
    pressedBackdrop = false;
  });
  dialog.addEventListener("pointerdown", (event) => { pressedBackdrop = outside(event); });
  dialog.addEventListener("close", () => {
    if (dialog.open) return;
    dialog.classList.remove("is-open");
    const target = opener?.getClientRects().length ? opener : document.querySelector(".menu-toggle");
    target?.focus({ preventScroll: true });
  });
  document.querySelectorAll(openSelector).forEach((trigger) => trigger.setAttribute("aria-haspopup", "dialog"));
}

bindDialog(panel, "[data-open-chat]", "[data-close-chat]");
bindDialog(reserveModal, "[data-open-reserve]", "[data-close-reserve]");

const viewport = window.visualViewport;
function sizeDialogs() {
  if (!viewport || !(panel.open || reserveModal.open)) return;
  document.documentElement.style.setProperty("--dialog-height", `${viewport.height}px`);
  const inset = Math.max(0, innerHeight - viewport.height - viewport.offsetTop);
  document.documentElement.style.setProperty("--dialog-bottom", `${inset}px`);
}
viewport?.addEventListener("resize", sizeDialogs);
viewport?.addEventListener("scroll", sizeDialogs);
panel.addEventListener("toggle", sizeDialogs);
reserveModal.addEventListener("toggle", sizeDialogs);

chatBody.setAttribute("role", "log");
chatBody.setAttribute("aria-label", copy("问答记录", "Conversation"));
const sendButton = chatForm.querySelector("button[type=submit]");
const updateSendButton = () => { sendButton.disabled = !chatInput.value.trim(); };
chatInput.addEventListener("input", updateSendButton);
updateSendButton();

function appendMessage(text, type) {
  const item = document.createElement("div");
  item.className = `message ${type}`;
  item.textContent = text;
  chatBody.appendChild(item);
  return item;
}

let previousReply = null;
let replies = Promise.resolve();

async function answerQuestion(question) {
  appendMessage(question, "user");
  chatBody.scrollTop = chatBody.scrollHeight;
  let pending;
  const waiting = setTimeout(() => {
    pending = appendMessage(copy("正在查询专注周期…", "Calculating your focus cycle…"), "bot");
    chatBody.scrollTop = chatBody.scrollHeight;
  }, 240);
  let reply;
  try {
    tick();
    const { mode, minutes, total, remaining, round, totalRounds, sample, tasks, records } = timerState;
    const context = { mode, minutes, total, remaining, round, totalRounds, sample, tasks, records,
      webCount: recentWebCount(), confirmingSkip: !els.skipDialog.hidden };
    const answer = english ? getEnglishReply : getReply;
    reply = await resolveCycle(answer(question, previousReply, context));
  } finally {
    clearTimeout(waiting);
    pending?.remove();
  }
  previousReply = reply;
  appendMessage(reply.answer, "bot");
  if (reply.action === "reserve") {
    const action = document.createElement("button");
    action.type = "button";
    action.className = "chat-inline-action";
    action.textContent = copy("预约试用", "App trial");
    action.dataset.openReserve = "";
    action.setAttribute("aria-haspopup", "dialog");
    chatBody.appendChild(action);
  }
  chatBody.scrollTop = chatBody.scrollHeight;
}

function askQuestion(value) {
  const question = value.trim();
  if (!question) return;
  replies = replies.then(() => answerQuestion(question)).catch(() => {
    appendMessage(copy("这次回答没能显示，请再试一次。", "I couldn’t load that answer. Please try again."), "bot");
  });
}

chatBody.addEventListener("click", (event) => {
  const button = event.target.closest("[data-ask]");
  if (button) askQuestion(button.dataset.ask);
});
chatForm.addEventListener("submit", (event) => {
  event.preventDefault();
  askQuestion(chatInput.value);
  chatInput.value = "";
  updateSendButton();
  chatInput.focus({ preventScroll: true });
});

const saveButton = reserveForm.querySelector("button[type=submit]");
const originalSaveLabel = saveButton.textContent;
reserveForm.noValidate = true;

function fieldError(field, message) {
  field.setAttribute("aria-invalid", "true");
  field.setAttribute("aria-describedby", reserveStatus.id);
  reserveStatus.textContent = message;
  field.focus();
}

function clearFieldError() {
  const field = reserveForm.querySelector("[aria-invalid]");
  field?.removeAttribute("aria-invalid");
  field?.removeAttribute("aria-describedby");
  reserveStatus.textContent = "";
}
reserveForm.addEventListener("input", (event) => {
  if (event.target.hasAttribute("aria-invalid")) clearFieldError();
});

reserveForm.addEventListener("submit", (event) => {
  event.preventDefault();
  if (reserveForm.dataset.saved) {
    reserveModal.close();
    return;
  }
  clearFieldError();
  const data = Object.fromEntries(new FormData(reserveForm));
  const fields = reserveForm.elements;
  data.name = data.name.trim();
  data.contact = data.contact.trim();
  if (!data.name) return fieldError(fields.namedItem("name"), copy("请填写姓名。", "Enter your name."));
  const email = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const phone = /^\+?\d{7,15}$/;
  if (!email.test(data.contact) && !phone.test(data.contact.replace(/[ ()-]/g, ""))) {
    return fieldError(fields.namedItem("contact"), copy("请输入有效的邮箱或手机号。", "Enter a valid email address or phone number."));
  }
  if (!data.scene) return fieldError(fields.namedItem("scene"), copy("请选择一个使用场景。", "Choose a use case."));
  saveButton.disabled = true;
  try {
    const saved = JSON.parse(localStorage.getItem("focuspomReservations") || "[]");
    saved.push({ ...data, createdAt: new Date().toISOString() });
    localStorage.setItem("focuspomReservations", JSON.stringify(saved));
    reserveForm.dataset.saved = "true";
    reserveStatus.classList.add("is-success");
    reserveStatus.textContent = copy("试用意向已保存在此浏览器。", "Your interest is saved in this browser.");
    saveButton.textContent = copy("完成", "Done");
  } catch {
    reserveStatus.textContent = copy("浏览器暂时无法保存，请检查存储设置后重试。", "Couldn’t save your details. Check your browser’s storage settings and try again.");
  } finally {
    saveButton.disabled = false;
    saveButton.focus();
  }
});

reserveModal.addEventListener("close", () => {
  if (reserveForm.dataset.saved) reserveForm.reset();
  delete reserveForm.dataset.saved;
  saveButton.textContent = originalSaveLabel;
  reserveStatus.classList.remove("is-success");
  clearFieldError();
});

renderTimerUI();
renderTasks();
if (clockModes.includes(timerState.mode)) {
  startTimer(timerState.deadline);
  tick();
}
