import { defaultStateRoot, repositoryIdentity } from "../repository.js";
import { Store } from "../store.js";
import type { Proposal } from "../outputs.js";

function subjects(target: string, root: string) {
  return new Store(root).list(repositoryIdentity(target, root));
}

export function openSubjectContext(target: string, root = defaultStateRoot()): string {
  const open = subjects(target, root).filter(subject => (subject.records.proposal as Proposal | undefined)?.status !== "written");
  if (!open.length) return "";
  return `Charcoal open subjects:\n${open.map(s => `- ${s.name} (${s.key}), phase: ${s.phase}, last updated: ${s.updatedAt}`).join("\n")}\nCall Charcoal subject with op: "resume" before continuing.`;
}
