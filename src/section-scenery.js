import "./section-scenery.css";
import silkSource from "./silk.frag?raw";
import { createLightCurrent } from "./light-currents.js";

const field = document.querySelector(".silk-field");
const vertexSource = `#version 300 es
void main() {
  vec2 corner = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(corner * 2.0 - 1.0, 0.0, 1.0);
}`;

function createSilk(canvas) {
  const gl = canvas.getContext("webgl2", {
    alpha: false, antialias: false, depth: false, stencil: false, powerPreference: "low-power",
  });
  if (!gl) return null;
  const program = gl.createProgram();
  if (!program) return null;
  for (const [type, source] of [[gl.VERTEX_SHADER, vertexSource], [gl.FRAGMENT_SHADER, silkSource]]) {
    const shader = gl.createShader(type);
    if (!shader) {
      gl.deleteProgram(program);
      return null;
    }
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }
  gl.useProgram(program);
  const view = gl.getUniformLocation(program, "uView");
  const clock = gl.getUniformLocation(program, "uTime");
  const pointer = gl.getUniformLocation(program, "uPointer");
  return (time, x, y) => {
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(view, canvas.width, canvas.height);
    gl.uniform1f(clock, time * .76);
    gl.uniform2f(pointer, x, y);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}

// Share one surface across sections so the folds continue through scroll boundaries.
let canvas = document.createElement("canvas");
let draw = createSilk(canvas);
let frame = 0;
let lastPaint = 0;
let seconds = 0;
const pointer = { x: .5, y: .5, targetX: .5, targetY: .5 };

function resize() {
  const width = field.clientWidth;
  const height = field.clientHeight;
  const scale = Math.min(window.devicePixelRatio, 1.5, Math.sqrt(1350000 / (width * height)));
  if (!width || !height || !draw) return;
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  draw(seconds, pointer.x, pointer.y);
}

function tick(now) {
  const elapsed = now - lastPaint;
  if (elapsed >= 1000 / 30 - 1) {
    const dt = Math.min(elapsed, 100) / 1000;
    seconds += dt;
    const follow = 1 - Math.exp(-dt * 3);
    pointer.x += (pointer.targetX - pointer.x) * follow;
    pointer.y += (pointer.targetY - pointer.y) * follow;
    draw(seconds, pointer.x, pointer.y);
    lastPaint = now;
  }
  frame = requestAnimationFrame(tick);
}

function syncMotion() {
  const playing = !document.hidden && document.documentElement.dataset.motion === "playing";
  if (playing && draw && !frame) {
    lastPaint = performance.now();
    frame = requestAnimationFrame(tick);
  } else if ((!playing || !draw) && frame) {
    cancelAnimationFrame(frame);
    frame = 0;
  }
}

function useCanvasFallback() {
  canvas = document.createElement("canvas");
  draw = createLightCurrent(canvas);
  field.classList.add("soft-light");
  field.replaceChildren(canvas);
  resize();
  syncMotion();
}
if (draw) {
  field.append(canvas);
  canvas.addEventListener("webglcontextlost", useCanvasFallback, { once: true });
} else {
  useCanvasFallback();
}
window.addEventListener("pointermove", event => {
  pointer.targetX = event.clientX / window.innerWidth;
  pointer.targetY = 1 - event.clientY / window.innerHeight;
}, { passive: true });
new ResizeObserver(resize).observe(field);
document.addEventListener("visibilitychange", syncMotion);
new MutationObserver(syncMotion).observe(document.documentElement, { attributes: true, attributeFilter: ["data-motion"] });
resize();
syncMotion();
