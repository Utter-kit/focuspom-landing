import "./dialogs.css";
/* FocusPom landing page interactions */
import "./timer.css";
import { breakSeconds, clockModes, focusChoices, loadSimulator, periodStats, saveSimulator } from "./simulator.mjs";
import { getReply } from "./assistant.mjs";
import { resolveCycle } from "./focus-cycles.mjs";
import fullPrototypeUrl from "../assets/focuspom-prototype-full.png";

document.querySelector(".gallery-original").href = fullPrototypeUrl;

const RING_C = 827;
const STATS_DATA = {
  week: { total: 47, trend: "+8%", streak: "6 天", bars: [6, 8, 5, 9, 7, 4, 8] },
  month: { total: 186, trend: "+12%", streak: "14 天", bars: [12, 18, 15, 22, 19, 16, 20, 14, 21, 17, 19, 13] },
  year: { total: 2140, trend: "+23%", streak: "31 天", bars: [140, 165, 178, 192, 201, 188, 210, 195, 220, 205, 198, 248] },
};

const DEFAULT_TASKS = [
  { id: 1, name: "读两页并记下要点", done: 0, total: 1, active: true },
  { id: 2, name: "写完开头的第一稿", done: 0, total: 1, active: false },
  { id: 3, name: "重做一道错题", done: 0, total: 1, active: false },
];

const panel = document.querySelector(".chat-panel");
const chatBody = document.querySelector("#chatBody");
const chatForm = document.querySelector("#chatForm");
const chatInput = document.querySelector("#chatInput");
const reserveModal = document.querySelector("[data-reserve-modal]");
const reserveForm = document.querySelector("#reserveForm");
const reserveStatus = document.querySelector("#reserveStatus");

const timerState = loadSimulator(DEFAULT_TASKS);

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
    els.phoneTask.textContent = "未关联任务";
    return;
  }
  els.phoneTask.textContent = `${task.name} ${task.done}/${task.total}`;
}

function updateSessionBadge() {
  els.sessionBadge.textContent = `第 ${timerState.round} / ${timerState.totalRounds} 轮`;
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
    els.islandLabel.textContent = "短休息";
  } else if (timerState.mode === "longBreak") {
    els.dynamicIsland.classList.add("theme-blue");
    els.islandLabel.textContent = "长休息";
  } else if (timerState.mode === "paused") {
    els.islandLabel.textContent = "已暂停";
  } else {
    els.islandLabel.textContent = "专注中";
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
  idle: { label: "待开始", appearance: "idle" },
  running: { label: "专注中", appearance: "focus" },
  paused: { label: "已暂停", appearance: "paused" },
  shortBreak: { label: "短休息", appearance: "short" },
  longBreak: { label: "长休息", appearance: "long" },
  complete: { label: "专注完成", appearance: "complete" },
};

const phone = document.getElementById("phoneDemo");
const phoneScreen = phone.querySelector(".phone-screen");
const heroAction = document.querySelector("[data-try-timer]");
const previewAction = document.getElementById("tryState");
const stateCards = [...document.querySelectorAll(".state-card")];
let selectedPreview = "idle";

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
  setRingProgress(timerState.remaining / timerState.total);
  els.timerDisplay.textContent = formatTime(timerState.remaining);
  els.islandTime.textContent = els.timerDisplay.textContent;
}

function renderTimerUI() {
  const mode = timerState.mode;
  const resting = mode === "shortBreak" || mode === "longBreak";
  heroAction.textContent = mode === "idle" ? "体验计时" : mode === "paused" ? "继续计时" : "查看计时";
  previewAction.firstChild.textContent = mode === "idle" ? "体验此状态 " : "返回当前计时 ";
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
  els.durationLabel.textContent = mode === "idle" ? "专注时长" : "下轮专注时长";
  els.heroMinutes.textContent = String(resting || mode === "idle" ? timerState.minutes : timerState.total / 60);
  els.timerHint.hidden = mode === "idle";
  els.timerHint.textContent = timerState.sample ? "状态预览 · 不计入统计" :
    (resting ? "本次休息" : "本轮专注") + " · " + timerState.total / 60 + " 分钟";
  els.btnPrimary.hidden = mode !== "idle" && mode !== "paused";
  els.btnPrimary.textContent = mode === "paused" ? "继续专注" : "开始专注";
  els.secondaryRow.hidden = mode === "idle" || mode === "complete";
  els.btnPause.hidden = mode !== "running";
  els.btnSkip.textContent = resting ? "结束休息" : "跳过";
  updateIsland(mode !== "idle" && mode !== "complete");
  els.completeOverlay.hidden = mode !== "complete" || els.focusView.hidden;
  els.skipDialog.hidden = true;
  phoneScreen.inert = !els.completeOverlay.hidden;
  if (mode === "complete") {
    const longBreak = timerState.round === timerState.totalRounds;
    els.completeMeta.textContent = timerState.sample ? "状态预览 · 不计入统计" :
      "第 " + timerState.round + " 轮 · 已记录 " + timerState.total / 60 + " 分钟";
    els.btnBreak.textContent = longBreak ? "开始长休息" : "开始短休息";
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
  const remaining = Math.max(0, Math.ceil((timerState.deadline - Date.now()) / 1000));
  if (remaining === timerState.remaining) return;
  timerState.remaining = remaining;
  renderTime();
  if (remaining > 0) return;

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

function startTimer(deadline = Date.now() + timerState.remaining * 1000) {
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

function setMode(mode, remaining, total = durationFor(mode)) {
  stopTimer();
  timerState.mode = mode;
  timerState.total = total;
  if (mode === "idle") timerState.sample = false;
  timerState.remaining = remaining ?? (mode === "complete" ? 0 : timerState.total);
  renderTimerUI();
  if (clockModes.includes(mode)) startTimer();
  saveSimulator(timerState);
}

function showPhone(view = "focus") {
  if (!els.skipDialog.hidden) cancelSkip();
  switchTab(view);
  phone.scrollIntoView({ block: "center" });
  if (view === "focus") focusAction();
  else phone.querySelector('[data-tab="' + view + '"]').focus({ preventScroll: true });
}

els.btnPrimary.addEventListener("click", () => {
  if (timerState.mode === "paused") setMode("running", timerState.remaining, timerState.total);
  else setMode("running");
  focusAction();
});
els.btnPause.addEventListener("click", () => {
  tick();
  if (timerState.mode !== "running") return;
  setMode("paused", timerState.remaining, timerState.total);
  focusAction();
});

els.btnSkip.addEventListener("click", () => {
  const initialMode = timerState.mode;
  tick();
  if (timerState.mode !== initialMode) return;
  if (timerState.mode === "running" || timerState.mode === "paused") {
    stopTimer();
    els.skipDialog.hidden = false;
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
  saveSimulator(timerState);
  els.btnSkip.focus({ preventScroll: true });
}
els.btnCancelSkip.addEventListener("click", cancelSkip);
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
  if (timerState.mode === "idle" || timerState.mode === "paused") els.btnPrimary.click();
  showPhone();
});

export function tryGuideTask(name, minutes) {
  if (timerState.mode === "idle") chooseDuration(minutes);
  let task = timerState.tasks.find((item) => item.name === name);
  if (!task) {
    task = { id: Date.now(), name, done: 0, total: 1, active: false };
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
  card.addEventListener("click", () => previewState(card.dataset.state));
});
previewAction.addEventListener("click", () => {
  if (timerState.mode === "idle") {
    timerState.sample = selectedPreview !== "idle";
    setMode(selectedPreview, previewSeconds(selectedPreview));
  }
  showPhone();
});
previewState("idle");

const phoneTabs = [...document.querySelectorAll(".phone-tabs .tab")];
function switchTab(tab) {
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
switchTab("focus");

const gallery = document.querySelector(".screen-gallery");
const previews = [...gallery.querySelectorAll("[data-demo-view]")];
const galleryArrows = document.querySelector(".gallery-arrows");
const [previousScreen, nextScreen] = galleryArrows.querySelectorAll("button");
previews.forEach((preview) => {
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
undoTask.innerHTML = '<span role="status"></span><button type="button">撤销</button>';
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
      <button type="button" class="task-remove">删除</button>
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
    remove.setAttribute("aria-label", "删除任务“" + task.name + "”");
    remove.addEventListener("click", () => {
      const index = timerState.tasks.indexOf(task);
      lastRemoval = { task, index };
      timerState.tasks.splice(index, 1);
      if (task.active && timerState.tasks[0]) timerState.tasks[0].active = true;
      renderTasks();
      updateTaskLabel();
      saveSimulator(timerState, !els.skipDialog.hidden);
      undoTask.hidden = false;
      undoTask.querySelector("span").textContent = "已删除任务";
      undoTask.querySelector("button").focus({ preventScroll: true });
    });
    els.taskList.appendChild(li);
  });
}
undoTask.querySelector("button").addEventListener("click", () => {
  if (!lastRemoval) return;
  const { task, index } = lastRemoval;
  const wasEmpty = timerState.tasks.length === 0;
  if (task.active) timerState.tasks.forEach((item) => { item.active = false; });
  task.active = task.active || wasEmpty;
  timerState.tasks.splice(index, 0, task);
  lastRemoval = null;
  undoTask.hidden = true;
  renderTasks();
  updateTaskLabel();
  saveSimulator(timerState, !els.skipDialog.hidden);
  focusTask(task.id);
});

function showComposer(open) {
  els.taskComposer.hidden = !open;
  els.btnAddTask.setAttribute("aria-expanded", String(open));
  els.btnAddTask.setAttribute("aria-label", open ? "收起添加任务" : "添加任务");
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
    els.taskNameInput.setCustomValidity("请输入任务名称");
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
  container.setAttribute("aria-label", "各时段完成的番茄数，" + values.join("、"));
  values.forEach((value, i) => {
    const bar = container.children[i];
    bar.style.height = `${(value / max) * 100}%`;
    bar.title = value + " 个番茄";
  });
}

function updatePhoneStats(range = els.statsFilters.querySelector(".is-active").dataset.range) {
  const stats = periodStats(timerState.records, range);
  els.statsTotal.textContent = String(stats.rounds);
  els.statsMinutes.textContent = stats.minutes + " 分钟";
  els.statsEmpty.hidden = stats.rounds > 0;
  els.barChart.hidden = !stats.rounds;
  renderBarChart(els.barChart, stats.bars);
}

function updatePageStats(range, intensity) {
  const data = STATS_DATA[range];
  els.pageStatsTotal.textContent = String(Math.round(data.total * (intensity / 68)));
  els.pageStatsTrend.textContent = data.trend;
  els.pageStatsStreak.textContent = data.streak;
  const max = Math.ceil(Math.max(...data.bars) * 100 / 68);
  renderBarChart(els.pageBarChart, data.bars.map((v) => Math.round(v * (intensity / 68))), max);

  const offset = 301.59 * (1 - intensity / 100);
  els.donutFill.style.strokeDashoffset = String(offset);
  els.donutValue.textContent = `${intensity}%`;
}

function bindFilterChips(container, onChange) {
  const chips = container.querySelectorAll(".chip");
  chips.forEach((chip) => {
    chip.setAttribute("aria-pressed", String(chip.classList.contains("is-active")));
    chip.addEventListener("click", () => {
      if (chip.classList.contains("is-active")) return;
      chips.forEach((item) => {
        item.classList.toggle("is-active", item === chip);
        item.setAttribute("aria-pressed", String(item === chip));
      });
      onChange(chip.dataset.range);
    });
  });
}

bindFilterChips(els.statsFilters, (range) => updatePhoneStats(range));
bindFilterChips(els.pageStatsFilters, (range) => {
  updatePageStats(range, Number(els.intensitySlider.value));
});

els.intensitySlider.addEventListener("input", () => {
  const range = els.pageStatsFilters.querySelector(".chip.is-active")?.dataset.range || "week";
  updatePageStats(range, Number(els.intensitySlider.value));
});

document.querySelectorAll(".toggle").forEach((toggle) => {
  toggle.addEventListener("click", () => {
    const pressed = toggle.getAttribute("aria-pressed") === "true";
    toggle.setAttribute("aria-pressed", String(!pressed));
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
  });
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
chatBody.setAttribute("aria-label", "问答记录");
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
    pending = appendMessage("正在查询专注周期…", "bot");
    chatBody.scrollTop = chatBody.scrollHeight;
  }, 240);
  let reply;
  try {
    tick();
    const { mode, minutes, total, remaining, round, totalRounds, sample, tasks, records } = timerState;
    const context = { mode, minutes, total, remaining, round, totalRounds, sample, tasks, records, confirmingSkip: !els.skipDialog.hidden };
    reply = await resolveCycle(getReply(question, previousReply, context));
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
    action.textContent = "预约试用";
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
    appendMessage("这次回答没能显示，请再试一次。", "bot");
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
  if (!data.name) return fieldError(fields.namedItem("name"), "请填写姓名。");
  const email = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const phone = /^\+?\d{7,15}$/;
  if (!email.test(data.contact) && !phone.test(data.contact.replace(/[ ()-]/g, ""))) {
    return fieldError(fields.namedItem("contact"), "请输入有效的邮箱或手机号。");
  }
  if (!data.scene) return fieldError(fields.namedItem("scene"), "请选择一个使用场景。");
  saveButton.disabled = true;
  try {
    const saved = JSON.parse(localStorage.getItem("focuspomReservations") || "[]");
    saved.push({ ...data, createdAt: new Date().toISOString() });
    localStorage.setItem("focuspomReservations", JSON.stringify(saved));
    reserveForm.dataset.saved = "true";
    reserveStatus.classList.add("is-success");
    reserveStatus.textContent = "试用意向已保存在此浏览器。";
    saveButton.textContent = "完成";
  } catch {
    reserveStatus.textContent = "浏览器暂时无法保存，请检查存储设置后重试。";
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
updatePhoneStats("week");
updatePageStats("week", Number(els.intensitySlider.value));
if (clockModes.includes(timerState.mode)) {
  startTimer(timerState.deadline);
  tick();
}
