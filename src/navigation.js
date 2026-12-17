import { copy } from "./locale.mjs";

const header = document.querySelector(".site-header");
const menu = document.getElementById("site-menu");
const trigger = header.querySelector(".menu-toggle");
const languageButton = header.querySelector("[data-language]");
const languageOptions = document.getElementById("language-options");
const languageLinks = [...languageOptions.querySelectorAll("a")];
const languageLink = languageOptions.querySelector("a:not([aria-current])");
const otherPage = languageLink.pathname;
let languageDestination;
const links = [...header.querySelectorAll("#site-navigation a")];
const mobilePages = menu.querySelector(".menu-pages");
mobilePages.append(...links.map((link) => link.cloneNode(true)));

// Only one header disclosure can be open at a time.
const panels = new Map([[trigger, menu], [languageButton, languageOptions]]);
let expanded = null;
function showPanel(button, restoreFocus = false) {
  const previous = expanded;
  expanded = button;
  for (const [control, panel] of panels) {
    panel.hidden = control !== button;
    control.setAttribute("aria-expanded", String(!panel.hidden));
  }
  trigger.setAttribute("aria-label", menu.hidden ? copy("打开菜单", "Open menu") : copy("关闭菜单", "Close menu"));
  if (restoreFocus) previous?.focus({ preventScroll: true });
}

for (const button of panels.keys()) {
  button.addEventListener("click", () => showPanel(button === expanded ? null : button));
}
function dismissOutside(event) {
  if (expanded && !expanded.contains(event.target) && !panels.get(expanded).contains(event.target)) {
    showPanel(null);
  }
}
document.addEventListener("pointerdown", dismissOutside);
document.addEventListener("focusin", dismissOutside);
header.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && expanded) {
    event.preventDefault();
    showPanel(null, true);
  }
});
languageButton.closest(".language-picker").addEventListener("keydown", (event) => {
  const { key } = event;
  if (key !== "ArrowDown" && key !== "ArrowUp") return;
  event.preventDefault();
  showPanel(languageButton);
  const index = languageLinks.indexOf(event.target);
  const offset = key === "ArrowDown" ? 1 : -1;
  const next = index < 0 ? (offset === 1 ? 0 : -1) : (index + offset) % languageLinks.length;
  languageLinks.at(next).focus({ preventScroll: true });
});
languageOptions.addEventListener("click", (event) => {
  const option = event.target.closest("a");
  if (!option) return;
  if (option.hasAttribute("aria-current")) event.preventDefault();
  else {
    updateSection();
    if (!event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
      languageDestination = option.pathname + option.hash;
    }
  }
  showPanel(null, true);
});
menu.addEventListener("click", (event) => {
  const link = event.target.closest("a[href^='#']");
  if (link) {
    const heading = document.querySelector(link.hash)?.querySelector("h2");
    showPanel(null);
    if (heading) {
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
    }
  }
});
matchMedia("(max-width: 760px)").addEventListener("change", () => {
  if (expanded) showPanel(null, true);
});

const allLinks = header.querySelectorAll("[data-nav]");
const sections = links.map((link) => document.querySelector(link.hash));
const explorer = document.getElementById("states");
let current;
let frame = 0;
function updateSection() {
  frame = 0;
  header.classList.toggle("over-hero", scrollY < 16);
  const threshold = header.offsetHeight + innerHeight * .2;
  const faq = sections.at(-1);
  const distanceToEnd = document.documentElement.scrollHeight - Math.ceil(scrollY + innerHeight);
  // Expanding an answer increases the document height while the reader stays in the FAQ.
  const readingFAQ = distanceToEnd <= 0 ||
    (distanceToEnd < innerHeight * .35 && faq.getBoundingClientRect().top < innerHeight * .6);
  const active = readingFAQ ? faq : sections.findLast(section => section.getBoundingClientRect().top <= threshold);
  // Keep the section in view when switching languages, even after manual scrolling.
  let anchor = active?.id ?? (scrollY > 120 ? "phoneDemo" : location.hash === "#demo" ? "demo" : "");
  if (anchor === "features" && explorer.open) {
    const bounds = explorer.getBoundingClientRect();
    if (bounds.top <= threshold && bounds.bottom > threshold) anchor = explorer.id;
  }
  const destination = otherPage + (anchor ? "#" + anchor : "");
  if (languageLink.getAttribute("href") !== destination) languageLink.setAttribute("href", destination);
  if (active === current) return;
  current = active;
  allLinks.forEach((link) => {
    const selected = link.hash.slice(1) === active?.id;
    link.classList.toggle("is-active", selected);
    if (selected) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  });
}
function queueSectionUpdate() {
  if (!frame) frame = requestAnimationFrame(updateSection);
}
window.addEventListener("scroll", queueSectionUpdate, { passive: true });
window.addEventListener("resize", queueSectionUpdate);
document.addEventListener("toggle", queueSectionUpdate, true);
queueSectionUpdate();
// A cached document may still hold the timer state from before the language switch.
window.addEventListener("pageshow", event => {
  if (event.persisted) location.reload();
});

function openLinkedDetails() {
  const target = document.getElementById(location.hash.slice(1));
  if (!(target instanceof HTMLDetailsElement)) return;
  for (let detail = target; detail; detail = detail.parentElement?.closest("details")) detail.open = true;
}
window.addEventListener("hashchange", openLinkedDetails);
// Following the same fragment again doesn't fire hashchange.
document.getElementById("liveFocus").addEventListener("click", event => {
  if (location.hash === event.currentTarget.hash && !event.metaKey && !event.ctrlKey && !event.shiftKey) {
    openLinkedDetails();
  }
});

// Keep the document the same height on reload. A collapsed panel above the
// viewport would put different content under the browser's saved scroll offset.
const readingKey = "focuspom.reading.v1";
const folds = [...document.querySelectorAll("main details")];
const reveals = [...document.querySelectorAll("main .reveal")];
const gallery = document.getElementById("screen-gallery");
window.addEventListener("pagehide", () => {
  try {
    sessionStorage.setItem(readingKey, JSON.stringify({
      path: location.pathname,
      languageDestination,
      top: window.scrollY,
      left: gallery.scrollLeft,
      expanded: folds.map(fold => fold.open),
      revealed: reveals.map(block => block.classList.contains("is-visible")),
    }));
  } catch { /* Native scroll restoration still works without storage. */ }
});

export function restoreReadingPosition() {
  const navigation = performance.getEntriesByType?.("navigation")?.[0]?.type;
  let saved;
  try {
    saved = JSON.parse(sessionStorage.getItem(readingKey));
  } catch { return openLinkedDetails(); }
  if (!Array.isArray(saved?.expanded)) return openLinkedDetails();
  const reloading = navigation === "reload" && saved.path === location.pathname;
  // The explicit language link also works when navigation timing is unavailable.
  const switching = saved.path !== location.pathname && saved.languageDestination === location.pathname + location.hash;
  if (!reloading && !switching) return openLinkedDetails();
  folds.forEach((fold, i) => { fold.open = saved.expanded[i] === true; });
  if (Number.isFinite(saved.left)) gallery.scrollTo({ left: saved.left, behavior: "instant" });
  // Translated text can change section heights. Follow the section link instead
  // of reusing the other language's absolute scroll offset.
  if (switching || !Number.isFinite(saved.top)) return;

  // Already-read sections should be visible at their final position on the first frame.
  reveals.forEach((block, i) => {
    if (saved.revealed?.[i] === true) block.classList.add("is-visible", "is-restored");
  });
  // Finish only the initial text entrances. Later clicks still animate normally.
  for (const text of document.querySelectorAll(".is-restored .scene-content, .is-restored details[open] p")) {
    text.getAnimations().forEach(animation => animation.finish());
  }
  function alignViewport() {
    if (window.scrollY !== saved.top) window.scrollTo({ top: saved.top, behavior: "instant" });
  }
  alignViewport();
  // Some browsers apply an old URL fragment after the initial layout.
  window.addEventListener("pageshow", () => requestAnimationFrame(alignViewport), { once: true });
}

function readPreference(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}
function savePreference(key, value) {
  try { localStorage.setItem(key, value); } catch { /* Keep this visit's selection when storage is unavailable. */ }
}
const root = document.documentElement;
const motionToggle = menu.querySelector("[data-motion-toggle]");
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
let motionPreference = readPreference("focuspomMotion");
function syncMotion() {
  const playing = motionPreference === "always-play" || (motionPreference !== "paused" && !reduceMotion.matches);
  root.dataset.motion = playing ? "playing" : "paused";
  motionToggle.setAttribute("aria-checked", String(playing));
}
motionToggle.addEventListener("click", () => {
  if (root.dataset.motion === "playing") motionPreference = "paused";
  else motionPreference = reduceMotion.matches ? "always-play" : "playing";
  savePreference("focuspomMotion", motionPreference);
  syncMotion();
});
reduceMotion.addEventListener("change", syncMotion);
syncMotion();

const themeToggle = menu.querySelector("[data-theme-toggle]");
const systemDark = matchMedia("(prefers-color-scheme: dark)");
const savedTheme = readPreference("focuspomTheme");
if (savedTheme === "light" || savedTheme === "dark") root.dataset.theme = savedTheme;
function syncTheme() {
  const dark = root.dataset.theme ? root.dataset.theme === "dark" : systemDark.matches;
  root.dataset.colorScheme = dark ? "dark" : "light";
  themeToggle.setAttribute("aria-checked", String(dark));
}
themeToggle.addEventListener("click", () => {
  root.dataset.theme = themeToggle.getAttribute("aria-checked") === "true" ? "light" : "dark";
  savePreference("focuspomTheme", root.dataset.theme);
  syncTheme();
});
systemDark.addEventListener("change", syncTheme);
syncTheme();
