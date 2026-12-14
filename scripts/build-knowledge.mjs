import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";

const root = new URL("../", import.meta.url);
// Public clones use the checked-in search index. Only local editors need the Word source.
if (existsSync(new URL("FocusPom-PRD.docx", root))) {
  execFileSync("python3", ["scripts/import-prd.py"], { cwd: root, stdio: "inherit" });
} else if (!existsSync(new URL("src/prd-index.json", root))) {
  throw new Error("Missing src/prd-index.json. Restore it from Git or regenerate it from the local PRD.");
}

await import("./build-focus-cycles.mjs");
