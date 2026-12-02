import { readFileSync } from "node:fs";
import { openSubjectContext } from "./context.js";

try {
  const input = JSON.parse(readFileSync(0, "utf8")) as { cwd?: string };
  if (!input.cwd) throw new Error("missing cwd");
  const context = openSubjectContext(input.cwd);
  if (context) console.log(context);
} catch {
  console.error("Charcoal: could not restore session context; continuing.");
}
