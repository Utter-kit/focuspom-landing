import { area, curveMonotoneX, line } from "d3-shape";
import { copy } from "./locale.mjs";

const captions = {
  week: copy("一 二 三 四 五 六 日", "Mon Tue Wed Thu Fri Sat Sun").split(" "),
  month: copy("第1周 第2周 第3周 第4周 第5周", "W1 W2 W3 W4 W5").split(" "),
  year: Array.from({ length: 12 }, (_, i) => String(i + 1)),
};

export function drawTrend(chart, range, values, ceiling) {
  const x = (_, i) => 360 * i / (values.length - 1);
  const y = count => 135 - count * 120 / ceiling;
  const contour = line().x(x).y(y).curve(curveMonotoneX);
  const fill = area().x(x).y0(135).y1(y).curve(curveMonotoneX);
  const names = captions[range];
  const describe = i => {
    const label = range === "year" ? copy(names[i] + " 月", "Month " + names[i]) :
      range === "week" ? copy("周", "") + names[i] : names[i];
    return label + " · " + values[i] + copy(" 轮", values[i] === 1 ? " session" : " sessions");
  };

  // Only numeric coordinates and fixed period labels enter the SVG.
  chart.innerHTML = `<svg viewBox="0 0 360 135" preserveAspectRatio="none" aria-hidden="true">
    <defs><linearGradient id="trend-fill" x2="0" y2="1">
      <stop stop-color="currentColor" stop-opacity=".36"/>
      <stop offset="1" stop-color="currentColor" stop-opacity="0"/>
    </linearGradient></defs>
    <path d="M0 15H360M0 55H360M0 95H360M0 135H360" stroke="#e0ecff22" stroke-dasharray="3 5"/>
    <path d="${fill(values)}" fill="url(#trend-fill)"/>
    <path d="${contour(values)}" stroke="currentColor" fill="none" stroke-width="2.6" vector-effect="non-scaling-stroke"/>
  </svg>
  <div class="trend-labels" aria-hidden="true">${names.map(name => "<span>" + name + "</span>").join("")}</div>
  <div class="trend-marker" aria-hidden="true"><span></span></div>`;
  chart.setAttribute("role", "slider");
  chart.tabIndex = 0;
  chart.setAttribute("aria-valuemin", "1");
  chart.setAttribute("aria-valuemax", String(values.length));
  const marker = chart.querySelector(".trend-marker");
  let index;
  function show(next) {
    index = Math.max(0, Math.min(next, values.length - 1));
    marker.style.left = x(null, index) / 3.6 + "%";
    marker.style.top = y(values[index]) / 1.35 + "%";
    marker.style.setProperty("--offset", -x(null, index) / 3.6 + "%");
    marker.firstElementChild.textContent = describe(index);
    chart.setAttribute("aria-valuenow", String(index + 1));
    chart.setAttribute("aria-valuetext", describe(index));
  }
  function pick(event) {
    const rect = chart.getBoundingClientRect();
    show(Math.round((event.clientX - rect.left) * (values.length - 1) / rect.width));
  }
  chart.onpointermove = pick;
  chart.onpointerdown = pick;
  chart.onkeydown = event => {
    const next = { ArrowLeft: index - 1, ArrowRight: index + 1, ArrowUp: index + 1, ArrowDown: index - 1, Home: 0, End: values.length - 1 }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    show(next);
  };
  show(values.indexOf(Math.max(...values)));
}
