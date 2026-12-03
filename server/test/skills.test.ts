import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";

const root = fileURLToPath(new URL("../..", import.meta.url));
const skills = ["coal", "sear"] as const;
const shared = ["Clarify", "Agent-interface decisions", "Specify and design", "Concerns and challenge", "Confirm and write"];
// Windows checkouts may convert line endings; compare text, not line terminators.
const read = (name: string) => fs.readFileSync(path.join(root, "skills", name, "SKILL.md"), "utf8").replace(/\r\n/g, "\n");

it.each(skills)("names the %s skill after its directory", name => {
  expect(read(name).match(/^---\r?\nname: ([^\r\n]+)\r?\n/)?.[1]).toBe(name);
});

it.each(shared)("keeps the shared section %s identical", heading => {
  const sections = skills.map(name => {
    const parts = read(name).split(/^## /m).slice(1);
    const matches = parts.filter(part => part.split("\n", 1)[0] === heading);
    expect(matches, `${name}: expected one ${heading} section`).toHaveLength(1);
    return matches[0];
  });
  expect(sections[0], `shared section differs: ${heading}`).toBe(sections[1]);
});
