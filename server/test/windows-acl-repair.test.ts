import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { expect, it, vi } from "vitest";
import { Store } from "../src/store.js";

const acl = vi.hoisted(() => ({ extra: true, denyRemoval: false }));
vi.mock("node:child_process", () => ({
  execFileSync: (file: string, args: string[]) => {
    if (file.toLowerCase().endsWith("whoami.exe")) return '"CONTOSO\\Jane Doe","S-1-5-21-42"\r\n';
    if (args.includes("/remove")) {
      if (!args.includes("*S-1-1-0")) throw new Error("Raw SIDs require a star.");
      if (acl.denyRemoval) throw new Error("Removal denied.");
      acl.extra = false;
      return "";
    }
    if (args.includes("/grant:r")) return "";
    return `${args[0]} CONTOSO\\Jane Doe:(OI)(CI)(F)\r\n${acl.extra ? "  S-1-1-0:(R)\r\n" : ""}`;
  },
}));

it("repairs an existing root with an explicit extra principal before accessing state", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "charcoal-acl-repair-"));
  const originalPlatform = Object.getOwnPropertyDescriptor(process, "platform")!;
  const originalRoot = process.env.SystemRoot;
  try {
    acl.extra = true;
    acl.denyRemoval = false;
    Object.defineProperty(process, "platform", { value: "win32" });
    process.env.SystemRoot = "C:\\Windows";
    const root = path.join(tmp, "state");
    fs.mkdirSync(root);
    expect(new Store(root).list("identity")).toEqual([]);
  } finally {
    Object.defineProperty(process, "platform", originalPlatform);
    if (originalRoot === undefined) delete process.env.SystemRoot;
    else process.env.SystemRoot = originalRoot;
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

it("reports remaining entries when removing an extra principal fails", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "charcoal-acl-refused-"));
  const originalPlatform = Object.getOwnPropertyDescriptor(process, "platform")!;
  const originalRoot = process.env.SystemRoot;
  try {
    acl.extra = true;
    acl.denyRemoval = true;
    Object.defineProperty(process, "platform", { value: "win32" });
    process.env.SystemRoot = "C:\\Windows";
    expect(() => new Store(path.join(tmp, "state")).list("identity")).toThrow(
      expect.objectContaining({
        reason: "state_acl_failed",
        details: { entries: [
          { principal: "CONTOSO\\Jane Doe", permissions: "(OI)(CI)(F)" },
          { principal: "S-1-1-0", permissions: "(R)" },
        ] },
      }),
    );
  } finally {
    Object.defineProperty(process, "platform", originalPlatform);
    if (originalRoot === undefined) delete process.env.SystemRoot;
    else process.env.SystemRoot = originalRoot;
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
