import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { decisionKinds, findingById, findingSummaryMaxCharacters, findings, findingsFor } from "../src/findings.js";
import type { Finding } from "../src/findings.js";

const root = fileURLToPath(new URL("../..", import.meta.url));

// Retain each published version's digest; add a new pin when the version changes.
const versionDigests: Record<string, Record<number, string>> = {
  "minimal-task-shaped-surface": { 1: "38c27f22a66b9038b544901081b155eed08cc2e263a157526958447db4f25850" },
  "deferred-definitions-and-hosts": { 1: "15de62520a8041c6b7b859417f4e85effab52fcf5f23e1ab05e31b5bb4c0d0bf" },
  "context-cost-estimate-versus-measurement": { 1: "464df9cb73d78091b05111385af84eb085ea848a1f575fab42278896921a3fcf" },
};

// Hash a JSON array of LF-normalized section, summary, and limits, in that order.
function digest(section: string, summary: string, limits: string): string {
  return createHash("sha256").update(JSON.stringify([section.replace(/\r\n/g, "\n"), summary, limits])).digest("hex");
}

function sectionAt(markdown: string, anchor: string): string {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const counts = new Map<string, number>();
  let start = -1;
  let level = 0;
  let fence = "";
  for (let i = 0; i < lines.length; i++) {
    const marker = /^ {0,3}(`{3,}|~{3,})/.exec(lines[i])?.[1];
    if (marker && !fence) fence = marker;
    else if (marker && marker[0] === fence[0] && marker.length >= fence.length) fence = "";
    if (marker || fence) continue;
    const heading = /^ {0,3}(#{1,6})[ \t]+(.+?)(?:[ \t]+#+)?[ \t]*$/.exec(lines[i]);
    if (!heading) continue;
    if (start >= 0 && heading[1].length <= level) return `${lines.slice(start, i).join("\n")}\n`;
    const slug = heading[2].toLowerCase().replace(/[^\p{L}\p{N}_\- ]/gu, "").replace(/ /g, "-");
    const count = counts.get(slug) ?? 0;
    counts.set(slug, count + 1);
    if ((count ? `${slug}-${count}` : slug) === anchor) {
      start = i;
      level = heading[1].length;
    }
  }
  if (start < 0) throw new Error(`Missing research heading anchor "${anchor}"`);
  return lines.slice(start).join("\n");
}

function validate(finding: Finding, markdown: string, pins: Record<string, Record<number, string>>): string[] {
  const errors: string[] = [];
  if (finding.summary.length > findingSummaryMaxCharacters) errors.push(`${finding.id}: summary exceeds ${findingSummaryMaxCharacters} characters`);
  const section = sectionAt(markdown, finding.anchor);
  if (digest(section, finding.summary, finding.limits) !== finding.sourceDigest) {
    errors.push(`${finding.id}: research or finding changed; bump version and update sourceDigest (computed ${digest(section, finding.summary, finding.limits)})`);
  }
  if (pins[finding.id]?.[finding.version] !== finding.sourceDigest) {
    errors.push(`${finding.id}: version digest differs or is unpinned; bump version and pin its sourceDigest`);
  }
  return errors;
}

describe("finding index", () => {
  it("holds a small, unique, immutable index", () => {
    expect(findings.length).toBeGreaterThanOrEqual(2);
    expect(findings.length).toBeLessThanOrEqual(4);
    expect(new Set(findings.map(finding => finding.id)).size).toBe(findings.length);
    expect(Object.isFrozen(findings)).toBe(true);
  });

  it.each(findings.map(finding => [finding.id, finding] as const))("%s matches its cited research", (_id, finding) => {
    expect(Object.isFrozen(finding)).toBe(true);
    expect(finding.id).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    expect(Number.isInteger(finding.version) && finding.version > 0).toBe(true);
    expect(finding.sourceDigest).toMatch(/^[a-f0-9]{64}$/);
    const markdown = fs.readFileSync(path.join(root, finding.source), "utf8");
    expect(validate(finding, markdown, versionDigests)).toEqual([]);
  });

  it("finds entries by decision kind and id", () => {
    expect(findingsFor(decisionKinds[0])).toEqual(findings);
    for (const finding of findings) expect(findingById(finding.id)).toBe(finding);
    expect(findingById("missing")).toBeUndefined();
  });
});

describe("research change guard", () => {
  const markdown = "# Title\n\n## Cited section\nOriginal.\n### Child\nDetail.\n## Next\nOther.\n";
  const section = "## Cited section\nOriginal.\n### Child\nDetail.\n";
  const example: Finding = {
    id: "example", decisionKind: "agent-interface", version: 1,
    source: "example.md", anchor: "cited-section", summary: "Claim.", limits: "Limit.",
    sourceDigest: digest(section, "Claim.", "Limit."),
  };
  const pins = { example: { 1: example.sourceDigest } };

  it("extracts the complete section and normalizes CRLF", () => {
    expect(sectionAt(markdown.replace(/\n/g, "\r\n"), example.anchor)).toBe(section);
    expect(validate(example, markdown, pins)).toEqual([]);
  });

  it("ignores heading-like lines in code fences", () => {
    const fenced = "## Cited section ##\n```sh\n# comment\n## Not a heading\n```\nAfter.\n## Next\n";
    expect(sectionAt(fenced, example.anchor)).toBe("## Cited section ##\n```sh\n# comment\n## Not a heading\n```\nAfter.\n");
  });

  it("rejects an edited section until its digest is updated", () => {
    const edited = markdown.replace("Original.", "Edited.");
    expect(validate(example, edited, pins)).toEqual([expect.stringContaining("bump version and update sourceDigest")]);
    const newDigest = digest(sectionAt(edited, example.anchor), example.summary, example.limits);
    expect(validate({ ...example, sourceDigest: newDigest }, edited, pins)).toEqual([expect.stringContaining("bump version")]);
    const updated = { ...example, version: 2, sourceDigest: newDigest };
    expect(validate(updated, edited, { example: { ...pins.example, 2: newDigest } })).toEqual([]);
  });

  it("reports a removed heading", () => {
    expect(() => validate(example, markdown.replace("## Cited section", "## Renamed"), pins)).toThrow('Missing research heading anchor "cited-section"');
  });

  it("rejects a summary over the cap", () => {
    const summary = "x".repeat(findingSummaryMaxCharacters + 1);
    const oversized = { ...example, summary, sourceDigest: digest(section, summary, example.limits) };
    expect(validate(oversized, markdown, { example: { 1: oversized.sourceDigest } })).toEqual([expect.stringContaining("summary exceeds")]);
  });
});
