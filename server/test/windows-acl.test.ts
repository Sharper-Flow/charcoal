import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { expect, it } from "vitest";
import { defaultStateRoot } from "../src/repository.js";
import { Store } from "../src/store.js";
import { grantsOnlyUser, otherPrincipals, parseIcacls, parseWhoami, windowsExecutable } from "../src/windows-acl.js";

it("parses the final SID field rather than a SID-shaped account name", () => {
  expect(parseWhoami('"DOMAIN\\S-1-5-32","S-1-5-21-101-202-303-1001"\r\n'))
    .toEqual({ name: "DOMAIN\\S-1-5-32", sid: "S-1-5-21-101-202-303-1001" });
});

it("classifies localized ACL entries and refuses inherited and denied rights", () => {
  const root = "C:\\state";
  const user = { name: "CONTOSO\\Jane Doe", sid: "S-1-5-21-42" };
  const entries = parseIcacls([
    `${root} CONTOSO\\Jane Doe:(OI)(CI)(F)`,
    "  VORDEFINIERT\\Administratoren:(I)(F)",
    "  NT-AUTORITÄT\\SYSTEM:(DENY)(R)",
    "  S-1-1-0:(R)",
  ].join("\r\n"), root);
  expect(otherPrincipals(entries, user)).toEqual(["VORDEFINIERT\\Administratoren", "NT-AUTORITÄT\\SYSTEM", "S-1-1-0"]);
  expect(grantsOnlyUser(entries, user)).toBe(false);
  expect(grantsOnlyUser([entries[0]], user)).toBe(true);
  expect(grantsOnlyUser([{ ...entries[0], permissions: "(I)(OI)(CI)(F)" }], user)).toBe(false);
  expect(grantsOnlyUser([entries[0], { ...entries[0], permissions: "(DENY)(R)" }], user)).toBe(false);
  expect(grantsOnlyUser([{ principal: "*S-1-5-21-42", permissions: "(OI)(CI)(F)" }], user)).toBe(true);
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

    const output = execFileSync(icacls, [root], { encoding: "utf8" });
    const entries = parseIcacls(output, root);
    expect(output).not.toContain("(I)");
    expect(entries.length).toBeGreaterThan(0);
    expect(entries.map((entry) => entry.permissions)).not.toContainEqual(expect.stringContaining("(I)"));

    const allowed = [identity.name, identity.sid, `*${identity.sid}`].map((value) => value.toUpperCase());
    expect(entries.every((entry) => allowed.includes(entry.principal.toUpperCase()))).toBe(true);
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
