import { readFileSync } from "node:fs";
import { claudeDecision } from "./context.js";

try {
  const result = claudeDecision(readFileSync(0, "utf8"));
  if (result.deny) {
    console.log(JSON.stringify({ hookSpecificOutput: { hookEventName: "PreToolUse", permissionDecision: "deny", permissionDecisionReason: result.notice } }));
  } else if (result.notice) {
    console.error(result.notice);
  }
} catch {
  console.error("Charcoal: could not check this tool call; allowing it.");
}
