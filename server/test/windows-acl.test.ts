import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { expect, it } from "vitest";
import { defaultStateRoot } from "../src/repository.js";
import { Store } from "../src/store.js";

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
    const entries = output.split(/\r?\n/).map((line) => {
      const withoutPath = line.toLowerCase().startsWith(root.toLowerCase()) ? line.slice(root.length) : line;
      return withoutPath.trim().match(/^(.+?):((?:\([^)]+\))+)$/);
    }).filter((entry): entry is RegExpMatchArray => entry !== null);
    expect(entries.length).toBeGreaterThan(0);
    expect(entries.map((entry) => entry[2])).not.toContainEqual(expect.stringContaining("(I)"));

    const names = entries.map((entry) => entry[1]);
    const script = String.raw`
      $names = ConvertFrom-Json ([Console]::In.ReadToEnd())
      $sids = @($names | ForEach-Object {
        if ($_ -match '^\*?S-1-(\d+-)*\d+$') { $_.TrimStart('*') } else {
          ([System.Security.Principal.NTAccount]::new($_)).Translate([System.Security.Principal.SecurityIdentifier]).Value
        }
      })
      ConvertTo-Json -InputObject $sids -Compress
    `;
    const translated = execFileSync("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command", script], {
      encoding: "utf8",
      input: JSON.stringify(names),
    });
    expect([...new Set(JSON.parse(translated) as string[])]).toEqual([sid]);
  } finally {
    if (previous === undefined) delete process.env.LOCALAPPDATA;
    else process.env.LOCALAPPDATA = previous;
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
