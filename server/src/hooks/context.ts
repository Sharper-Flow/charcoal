import * as fs from "node:fs";
import path from "node:path";
import { defaultStateRoot, repositoryIdentity } from "../repository.js";
import { Store } from "../store.js";
import type { Proposal } from "../outputs.js";

function subjects(target: string, root: string) {
  return new Store(root).list(repositoryIdentity(target, root));
}

function canonical(file: string): string {
  let ancestor = path.resolve(file);
  while (!fs.existsSync(ancestor) && path.dirname(ancestor) !== ancestor) ancestor = path.dirname(ancestor);
  return path.resolve(fs.realpathSync.native(ancestor), path.relative(ancestor, path.resolve(file)));
}

export function openSubjectContext(target: string, root = defaultStateRoot()): string {
  const open = subjects(target, root).filter(subject => (subject.records.proposal as Proposal | undefined)?.status !== "written");
  if (!open.length) return "";
  return `Charcoal open subjects:\n${open.map(s => `- ${s.name} (${s.key}), phase: ${s.phase}, last updated: ${s.updatedAt}`).join("\n")}\nCall Charcoal subject with op: "resume" before continuing.`;
}

export function claudeDecision(raw: string, root = defaultStateRoot()): { deny: boolean; notice?: string } {
  try {
    const input = JSON.parse(raw) as { cwd?: string; tool_name?: string; tool_input?: { file_path?: string; notebook_path?: string } };
    if (!["Write", "Edit", "MultiEdit", "NotebookEdit"].includes(input.tool_name ?? "")) return { deny: false };
    const file = input.tool_input?.file_path ?? input.tool_input?.notebook_path;
    if (!input.cwd || !file) throw new Error("missing target path or cwd");
    const target = canonical(path.resolve(input.cwd, file));
    let dir = path.dirname(target);
    while (!fs.existsSync(dir) && path.dirname(dir) !== dir) dir = path.dirname(dir);
    const identity = repositoryIdentity(dir, root);
    const mapped = new Store(root).list(identity).some(subject => {
      const proposal = subject.records.proposal as Proposal | undefined;
      return proposal && proposal.status !== "written" &&
        proposal.files.some(item => canonical(path.resolve(proposal.worktree, item.path)) === target);
    });
    return mapped ? { deny: true, notice: "Use Charcoal's write operation for this mapped output." } : { deny: false };
  } catch {
    return { deny: false, notice: "Charcoal: could not check this tool call; allowing it." };
  }
}
