import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { expect, it } from "vitest";
import { defaultStateRoot } from "../src/repository.js";
import { Store } from "../src/store.js";
import { parseIcacls, resolveWindowsSids, windowsAclProtected } from "../src/windows-acl.js";

it.skipIf(process.platform !== "win32")("protects the Windows state root for the current user only", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "charcoal-acl-test-"));
  const previous = process.env.LOCALAPPDATA;
  try {
    // Ensure the parent has an inheritable entry that the state root must remove.
    execFileSync("icacls", [tmp, "/grant", "*S-1-1-0:(OI)(CI)R"], { stdio: "pipe" });
    process.env.LOCALAPPDATA = tmp;
    const root = defaultStateRoot();
    new Store(root).list("identity");

    const user = execFileSync("whoami", ["/user", "/fo", "csv", "/nh"], { encoding: "utf8" });
    const sid = user.match(/S-1-(?:\d+-)*\d+/i)?.[0];
    expect(sid).toBeTruthy();

    const output = execFileSync("icacls", [root], { encoding: "utf8" });
    const entries = parseIcacls(output, root);
    expect(windowsAclProtected(root)).toBe(true);
    expect(entries.length).toBeGreaterThan(0);
    expect(entries.map((entry) => entry.permissions)).not.toContainEqual(expect.stringContaining("(I)"));

    expect([...new Set(resolveWindowsSids(entries.map((entry) => entry.principal)))]).toEqual([sid]);
  } finally {
    if (previous === undefined) delete process.env.LOCALAPPDATA;
    else process.env.LOCALAPPDATA = previous;
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
