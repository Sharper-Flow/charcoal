import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { expect, it } from "vitest";
import { defaultStateRoot } from "../src/repository.js";
import { Store } from "../src/store.js";
import { grantsOnlyUser, otherPrincipals, parseIcacls, parseWhoami, windowsExecutable } from "../src/windows-acl.js";

it("reads SID trustees and rights from a saved UTF-16LE security descriptor", () => {
  const saved = Buffer.from("C:\\Utilisateurs\\Élodie\\state\r\nD:PAI(A;OICI;FA;;;S-1-5-21-42)(A;ID;FR;;;S-1-1-0)\r\n", "utf16le");
  const acl = parseIcacls(saved);
  expect(acl.entries).toEqual([
    { principal: "S-1-5-21-42", permissions: "FA", flags: "OICI", type: "A" },
    { principal: "S-1-1-0", permissions: "FR", flags: "ID", type: "A" },
  ]);
});

it("resolves fixed SDDL aliases to SIDs and retains unresolvable aliases", () => {
  const acl = parseIcacls(Buffer.from("state\r\nD:P(A;OICI;FA;;;SY)(A;;FR;;;BA)(A;;FR;;;BU)(A;;FR;;;WD)(A;;FR;;;AU)(A;;FR;;;CO)(A;;FR;;;OW)(A;;FR;;;PU)(A;;FR;;;IU)(A;;FR;;;NS)(A;;FR;;;LS)(A;;FR;;;AN)(A;;FR;;;BG)(A;;FR;;;HO)(A;;FR;;;DA)(A;;FR;;;LA)\r\n", "utf16le"));
  expect(acl.entries.map(entry => entry.principal)).toEqual([
    "S-1-5-18", "S-1-5-32-544", "S-1-5-32-545", "S-1-1-0", "S-1-5-11",
    "S-1-3-0", "S-1-3-4", "S-1-5-32-547", "S-1-5-4", "S-1-5-20",
    "S-1-5-19", "S-1-5-7", "S-1-5-32-546", "S-1-5-32-584", "DA", "LA",
  ]);
});

it.each([
  ["LA", "S-1-5-21-10-20-30-500", "S-1-5-21-10-20-30-500"],
  ["LA", "S-1-5-21-10-20-30-1001", "S-1-5-21-10-20-30-500"],
  ["LG", "S-1-5-21-10-20-30-501", "S-1-5-21-10-20-30-501"],
  ["LG", "S-1-5-21-10-20-30-1001", "S-1-5-21-10-20-30-501"],
  ["LA", "S-1-5-18", "LA"],
  ["LG", "S-1-5-18", "LG"],
])("resolves %s against user SID %s", (alias, user, expected) => {
  const saved = Buffer.from(`state\r\nD:P(A;OICI;FA;;;${alias})\r\n`, "utf16le");
  expect(parseIcacls(saved, user).entries[0].principal).toBe(expected);
});

it("parses the final SID field rather than a SID-shaped account name", () => {
  expect(parseWhoami('"DOMAIN\\S-1-5-32","S-1-5-21-101-202-303-1001"\r\n'))
    .toEqual("S-1-5-21-101-202-303-1001");
});

it("classifies SID entries and refuses inherited and denied rights", () => {
  const user = "S-1-5-21-42";
  const parse = (sddl: string) => parseIcacls(Buffer.from(`state\r\n${sddl}\r\n`, "utf16le"));
  const acl = parse("D:P(A;OICI;FA;;;S-1-5-21-42)(A;ID;FA;;;BA)(D;;FR;;;SY)(A;;FR;;;WD)");
  expect(otherPrincipals(acl.entries, user)).toEqual(["S-1-5-32-544", "S-1-5-18", "S-1-1-0"]);
  expect(grantsOnlyUser(acl, user)).toBe(false);
  expect(grantsOnlyUser(parse("D:P(A;OICI;FA;;;S-1-5-21-42)"), user)).toBe(true);
  expect(grantsOnlyUser(parse("D:P(A;OICIID;FA;;;S-1-5-21-42)"), user)).toBe(false);
  expect(grantsOnlyUser(parse("D:P(A;OICI;FA;;;S-1-5-21-42)(D;;FR;;;S-1-5-21-42)"), user)).toBe(false);
  expect(grantsOnlyUser(parse("D:AI(A;OICI;FA;;;S-1-5-21-42)"), user)).toBe(false);
  expect(grantsOnlyUser(parse("D:P(A;OICIIO;FA;;;S-1-5-21-42)"), user)).toBe(false);
  expect(grantsOnlyUser(parse("D:P(A;OICI;FA;;;S-1-5-21-42)S:(ML;;NW;;;ME)"), user)).toBe(true);
});

it.skipIf(process.platform !== "win32")("protects the Windows state root for the current user only", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "charcoal-acl-test-"));
  const previous = process.env.LOCALAPPDATA;
  try {
    // Ensure the parent has an inheritable entry that the state root must remove.
    const icacls = windowsExecutable("icacls.exe");
    execFileSync(icacls, [tmp, "/grant", "*S-1-1-0:(OI)(CI)R"], { stdio: "pipe" });
    process.env.LOCALAPPDATA = tmp;
    const root = defaultStateRoot();
    fs.mkdirSync(root);
    execFileSync(icacls, [root, "/grant:r", "*S-1-1-0:(R)"], { stdio: "pipe" });
    new Store(root).list("identity");

    const user = execFileSync(windowsExecutable("whoami.exe"), ["/user", "/fo", "csv", "/nh"], { encoding: "utf8" });
    const identity = parseWhoami(user);

    const saved = path.join(tmp, "acl.txt");
    execFileSync(icacls, [root, "/save", saved], { stdio: "pipe" });
    const raw = fs.readFileSync(saved);
    const text = raw.toString("utf16le");
    const acl = parseIcacls(raw, identity);
    expect(text).toMatch(/D:P/);
    expect(text).not.toMatch(/\([^;]+;[^;]*ID/);
    expect(acl.entries.length).toBeGreaterThan(0);
    expect(acl.entries.map(entry => entry.flags)).not.toContainEqual(expect.stringContaining("ID"));
    expect(acl.entries.every(entry => entry.principal === identity)).toBe(true);
    expect(grantsOnlyUser(acl, identity)).toBe(true);
  } finally {
    if (previous === undefined) delete process.env.LOCALAPPDATA;
    else process.env.LOCALAPPDATA = previous;
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

it.skipIf(process.platform !== "win32")("refuses state access when SystemRoot is missing or relative", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "charcoal-acl-refusal-"));
  const previous = process.env.SystemRoot;
  try {
    for (const root of [undefined, "relative"]) {
      if (root === undefined) delete process.env.SystemRoot;
      else process.env.SystemRoot = root;
      expect(() => new Store(path.join(tmp, "state")).list("identity"))
        .toThrow(expect.objectContaining({ reason: "state_acl_failed" }));
      expect(fs.existsSync(path.join(tmp, "state", "repos"))).toBe(false);
    }
  } finally {
    if (previous === undefined) delete process.env.SystemRoot;
    else process.env.SystemRoot = previous;
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
