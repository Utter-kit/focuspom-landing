// The light sits above the dark section tints. The silk shader uses the same
// coordinates to bend the fabric beneath the pointer and the newest wave.
export function createPointerLight() {
  const layer = document.createElement("div");
  layer.className = "pointer-light";
  layer.setAttribute("aria-hidden", "true");
  const cursor = document.createElement("div");
  cursor.className = "pointer-orbit";
  layer.append(cursor);
  document.body.append(layer);

  const lens = new Float32Array(3);
  const wave = new Float32Array(4);
  const duration = 1150;
  const ripples = [];
  let targetX = 0, targetY = 0;
  let hovering = false;
  let touch = null;
  let lastFrame = 0;
  const enabled = () => !document.hidden && document.documentElement.dataset.motion === "playing";
  const editable = event => event.target.closest?.("dialog, input:not([type=radio]), textarea, select, [contenteditable=true]");

  function hideCursor() {
    hovering = false;
    cursor.classList.remove("is-visible");
  }

  function follow(event) {
    if (event.pointerType === "touch" || !event.isPrimary || !enabled() || editable(event)) {
      hideCursor();
      return;
    }
    targetX = Math.fround(event.clientX);
    targetY = Math.fround(event.clientY);
    if (!hovering) {
      lens[0] = targetX;
      lens[1] = targetY;
      cursor.style.transform = `translate3d(${targetX}px,${targetY}px,0)`;
      hovering = true;
      cursor.classList.add("is-visible");
    }
  }

  function ripple({ clientX: x, clientY: y }) {
    // Bound both memory and compositing work during rapid repeated clicks.
    if (ripples.length === 3) ripples.shift().node.remove();
    const node = document.createElement("div");
    node.className = "pointer-ripple";
    node.style.left = x + "px";
    node.style.top = y + "px";
    layer.append(node);
    ripples.push({ node, x, y, start: performance.now() });
  }

  const passive = { capture: true, passive: true };
  window.addEventListener("pointermove", follow, passive);
  window.addEventListener("pointerdown", event => {
    if (!enabled() || event.button !== 0 || !event.isPrimary || editable(event)) return;
    follow(event);
    if (event.pointerType === "touch") {
      touch = { id: event.pointerId, x: event.clientX, y: event.clientY };
    } else {
      ripple(event);
    }
  }, passive);
  // Wait for a tap so scrolling, dragging the screen gallery and zooming stay quiet.
  window.addEventListener("pointerup", event => {
    if (event.pointerId !== touch?.id) return;
    if (enabled() && Math.hypot(event.clientX - touch.x, event.clientY - touch.y) < 10) ripple(event);
    touch = null;
  }, passive);
  window.addEventListener("pointercancel", () => { touch = null; hideCursor(); }, passive);
  document.documentElement.addEventListener("pointerleave", hideCursor);
  window.addEventListener("keydown", hideCursor);

  function clear() {
    hideCursor();
    touch = null;
    lens.fill(0);
    wave.fill(0);
    for (const item of ripples) item.node.remove();
    ripples.length = 0;
  }
  window.addEventListener("blur", clear);
  window.addEventListener("resize", clear);

  function update(now) {
    const dt = Math.max(0, now - lastFrame);
    lastFrame = now;
    if (hovering && (lens[0] !== targetX || lens[1] !== targetY)) {
      const amount = 1 - Math.exp(-dt / 42);
      lens[0] = Math.abs(targetX - lens[0]) < .1 ? targetX : lens[0] + (targetX - lens[0]) * amount;
      lens[1] = Math.abs(targetY - lens[1]) < .1 ? targetY : lens[1] + (targetY - lens[1]) * amount;
      cursor.style.transform = `translate3d(${lens[0]}px,${lens[1]}px,0)`;
    }
    lens[2] += (Number(hovering) - lens[2]) * (1 - Math.exp(-dt / 130));
    if (lens[2] < .001 && !hovering) lens[2] = 0;

    while (ripples.length && now - ripples[0].start >= duration) ripples.shift().node.remove();
    wave[3] = 0;
    for (const { node, x, y, start } of ripples) {
      const t = Math.max(0, (now - start) / duration);
      const radius = 12 + 180 * (1 - (1 - t) ** 2);
      const strength = (1 - t) ** 1.6;
      node.style.transform = `scale(${radius / 192})`;
      node.style.opacity = strength;
      wave[0] = x;
      wave[1] = y;
      wave[2] = radius;
      wave[3] = strength;
    }
  }

  return { update, clear, lens, wave };
}
