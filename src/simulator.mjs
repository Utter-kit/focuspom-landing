export const focusChoices = [5, 10];
export const breakSeconds = { shortBreak: 60, longBreak: 300 };
export const clockModes = ["running", "shortBreak", "longBreak"];
const storageKey = "focuspom.simulator.v1";

// The display rounds up to seconds. Keep the fraction so each pause or skip
// prompt doesn't add up to a second to a real session.
export function setRemaining(state, milliseconds) {
  state.remainingMs = Math.max(0, milliseconds);
  state.remaining = Math.ceil(state.remainingMs / 1000);
}

function restoreTasks(tasks) {
  const restored = [];
  const presets = new Map();
  for (const task of tasks) {
    if (!Number.isSafeInteger(task?.id) || typeof task.name !== "string" ||
        !Number.isInteger(task.total) || task.total < 1 || !Number.isInteger(task.done) || task.done < 0) continue;
    // Older versions could add a second copy by undoing a deletion after
    // selecting the same preset. Custom tasks can legitimately share a name.
    if (Number.isSafeInteger(task.preset)) {
      const existing = presets.get(task.preset);
      if (existing) {
        existing.done = Math.max(existing.done, task.done);
        existing.active ||= task.active;
        continue;
      }
      presets.set(task.preset, task);
    }
    restored.push(task);
  }
  const selected = restored.find(task => task.active) ?? restored[0];
  for (const task of restored) task.active = task === selected;
  return restored;
}

export function loadSimulator(defaultTasks) {
  const fresh = {
    minutes: 5, mode: "idle", round: 1, totalRounds: 4, total: 300, remaining: 300, remainingMs: 300000,
    deadline: 0, timerId: null, sample: false, tasks: structuredClone(defaultTasks), records: [],
  };
  try {
    const saved = JSON.parse(sessionStorage.getItem(storageKey));
    if (!saved) return fresh;
    if (Array.isArray(saved.tasks)) fresh.tasks = restoreTasks(saved.tasks);
    if (Array.isArray(saved.records)) {
      fresh.records = saved.records.filter(record =>
        Number.isFinite(record?.end) && record.end > 0 && Number.isFinite(record.minutes) && record.minutes > 0);
    }
    if (!focusChoices.includes(saved.minutes) ||
        ![...clockModes, "idle", "paused", "complete"].includes(saved.mode) ||
        !Number.isInteger(saved.round) || saved.round < 1 || saved.round > 4 ||
        ![60, 300, 600].includes(saved.total) || !Number.isInteger(saved.remaining) ||
        saved.remaining < 0 || saved.remaining > saved.total || !Number.isFinite(saved.deadline) ||
        (clockModes.includes(saved.mode) && saved.deadline <= 0)) return fresh;
    const restored = { ...fresh, ...saved, tasks: fresh.tasks, records: fresh.records, timerId: null, totalRounds: 4 };
    if (!Number.isFinite(saved.remainingMs) || Math.ceil(saved.remainingMs / 1000) !== saved.remaining) {
      restored.remainingMs = saved.remaining * 1000;
    }
    return restored;
  } catch { return fresh; }
}

export function saveSimulator(state, confirmingSkip = false) {
  const { timerId, ...snapshot } = state;
  if (confirmingSkip) {
    snapshot.mode = "paused";
    snapshot.deadline = 0;
  }
  try { sessionStorage.setItem(storageKey, JSON.stringify(snapshot)); } catch { /* The timer works in memory when storage is unavailable. */ }
}

export function periodStats(records, range, now = new Date()) {
  const year = now.getFullYear(), month = now.getMonth();
  if (range === "today" || range === "yesterday") {
    const date = now.getDate() - (range === "yesterday" ? 1 : 0);
    const from = new Date(year, month, date).getTime();
    const until = new Date(year, month, date + 1).getTime();
    const sessions = records.filter(record => record.end >= from && record.end < until && record.end <= now.getTime());
    return { rounds: sessions.length, minutes: sessions.reduce((sum, record) => sum + record.minutes, 0) };
  }
  const monday = new Date(year, month, now.getDate() - (now.getDay() + 6) % 7);
  const start = range === "week" ? monday : new Date(year, range === "year" ? 0 : month, 1);
  const length = range === "week" ? 7 : range === "year" ? 12 : new Date(year, month + 1, 0).getDate();
  const bars = Array(length).fill(0);
  let minutes = 0, rounds = 0;
  for (const record of records) {
    if (record.end < start.getTime() || record.end > now.getTime()) continue;
    const day = new Date(record.end);
    const bin = range === "week" ? (day.getDay() + 6) % 7 : range === "year" ? day.getMonth() : day.getDate() - 1;
    bars[bin]++;
    rounds++;
    minutes += record.minutes;
  }
  return { bars, minutes, rounds };
}
