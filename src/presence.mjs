import { copy, english } from "./locale.mjs";

const storageKey = "focuspom.presence";
const lifetime = 90_000;
let latest;

export function recentWebCount() {
  if (latest && Date.now() - latest.updated < 45_000) return latest.count;
}

// Share a random code only while a timer is active, including across language changes.
export function focusToken(storage, now, random) {
  const saved = JSON.parse(storage.getItem(storageKey) || "null");
  const token = saved?.expires > now && saved.expires <= now + lifetime && /^[a-f0-9]{32}$/.test(saved.token)
    ? saved.token : random();
  storage.setItem(storageKey, JSON.stringify({ token, expires: now + lifetime }));
  return token;
}

export function isFocusing(state, now) {
  return state.mode === "running" && !state.sample && state.deadline > now;
}

export function watchPresence(state) {
  const link = document.getElementById("liveFocus");
  const label = document.getElementById("liveLabel");
  const offline = label.textContent;
  let pending;
  let polling;
  let cleanup;
  let inView = false;
  function browserToken() {
    if (navigator.globalPrivacyControl || navigator.doNotTrack === "1") return;
    try {
      const token = focusToken(localStorage, Date.now(), () => crypto.randomUUID().replaceAll("-", ""));
      clearTimeout(cleanup);
      cleanup = setTimeout(() => {
        try {
          const saved = JSON.parse(localStorage.getItem(storageKey));
          if (saved?.expires <= Date.now()) localStorage.removeItem(storageKey);
        } catch { /* Storage may be disabled. */ }
      }, lifetime + 100);
      return token;
    } catch { return undefined; } // Don't double count when cross-tab deduplication is unavailable.
  }
  async function refresh() {
    clearTimeout(polling);
    const running = isFocusing(state, Date.now());
    if (!running && (!inView || document.hidden)) return;
    pending?.abort();
    const controller = new AbortController();
    pending = controller;
    const timeout = setTimeout(() => controller.abort(), 6000);
    const token = running ? browserToken() : null;
    try {
      const response = await fetch("/.netlify/functions/focusing", {
        method: token ? "POST" : "GET",
        headers: token ? { "X-Focus-Token": token } : {},
        credentials: "omit", referrerPolicy: "no-referrer", signal: controller.signal,
      });
      if (!response.ok) throw new Error();
      const { count } = await response.json();
      if (!Number.isSafeInteger(count) || count < 0) throw new Error();
      if (pending !== controller) return;
      latest = { count, updated: Date.now() };
      link.dataset.live = String(count > 0);
      const value = count.toLocaleString(english ? "en" : "zh-CN");
      label.textContent = copy(`网页专注 · 近 1 分钟 ${value} 人`, `Web focus · ${value} ${count === 1 ? "user" : "users"} in the last minute`);
    } catch {
      if (pending !== controller) return;
      latest = undefined;
      delete link.dataset.live;
      label.textContent = offline;
    } finally {
      clearTimeout(timeout);
      if (pending === controller) polling = setTimeout(refresh, running ? 25_000 : 30_000);
    }
  }
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    if (!isFocusing(state, Date.now())) refresh();
  }).observe(link);
  document.addEventListener("visibilitychange", refresh);
  window.addEventListener("pagehide", () => {
    clearTimeout(polling);
    pending?.abort();
    pending = null;
  });
  if (isFocusing(state, Date.now())) refresh();
  return refresh;
}
