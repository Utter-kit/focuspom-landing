// Each row describes one distinct configuration the native app accepts.
import { mkdir, writeFile } from "node:fs/promises";
import { cycleDirectory, cycleRow, settings } from "../src/focus-cycles.mjs";

const out = new URL("../public" + cycleDirectory, import.meta.url);
await mkdir(out, { recursive: true });
let count = 0;
for (let focus = settings.focus.min; focus <= settings.focus.max; focus++) {
  const rows = [];
  for (let short = settings.short.min; short <= settings.short.max; short++) {
    for (let long = settings.long.min; long <= settings.long.max; long++) {
      for (let interval = settings.interval.min; interval <= settings.interval.max; interval++) {
        rows.push(cycleRow({ focus, short, long, interval }));
      }
    }
  }
  count += rows.length;
  await writeFile(new URL(focus + ".json", out), JSON.stringify(rows));
}
console.log("Generated " + count + " FocusTime cycle configurations.");
