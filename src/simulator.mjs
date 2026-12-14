export const focusChoices = [5, 10];
export const breakSeconds = { shortBreak: 60, longBreak: 300 };
export const clockModes = ["running", "shortBreak", "longBreak"];
const storageKey = "focuspom.simulator.v1";

export function loadSimulator(defaultTasks) {
  const fresh = {
    minutes: 5, mode: "idle", round: 1, totalRounds: 4, total: 300, remaining: 300,
    deadline: 0, timerId: null, sample: false, tasks: structuredClone(defaultTasks), records: [],
  };
  try {
    const saved = JSON.parse(sessionStorage.getItem(storageKey));
    if (!saved || !focusChoices.includes(saved.minutes) ||
        ![...clockModes, "idle", "paused", "complete"].includes(saved.mode) ||
        !Number.isInteger(saved.round) || saved.round < 1 || saved.round > 4 ||
        ![60, 300, 600].includes(saved.total) || !Number.isInteger(saved.remaining) ||
        saved.remaining < 0 || saved.remaining > saved.total || !Number.isFinite(saved.deadline) ||
        (clockModes.includes(saved.mode) && saved.deadline <= 0) ||
        !Array.isArray(saved.tasks) || !Array.isArray(saved.records)) return fresh;
    return { ...fresh, ...saved, timerId: null, totalRounds: 4 };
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
