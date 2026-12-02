import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { expect, it, vi } from "vitest";
import { Store } from "../src/store.js";

const acl = vi.hoisted(() => ({ extra: true, denyRemoval: false, trustee: "WD", removed: [] as string[] }));
vi.mock("node:child_process", () => ({
  execFileSync: (file: string, args: string[]) => {
    if (file.toLowerCase().endsWith("whoami.exe")) return '"CONTOSO\\Jane Doe","S-1-5-21-42"\r\n';
    if (args.includes("/remove")) {
      acl.removed = args.slice(args.indexOf("/remove") + 1);
      if (acl.denyRemoval) throw new Error("Removal denied.");
      acl.extra = false;
      return "";
    }
    if (args.includes("/grant:r")) return "";
    if (args.includes("/save")) {
      fs.writeFileSync(args[2], Buffer.from(`state\r\nD:P(A;OICI;FA;;;S-1-5-21-42)${acl.extra ? `(A;;FR;;;${acl.trustee})` : ""}\r\n`, "utf16le"));
      return "";
    }
    throw new Error("Unexpected command.");
  },
}));

it("repairs an existing root with an explicit extra principal before accessing state", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "charcoal-acl-repair-"));
  const originalPlatform = Object.getOwnPropertyDescriptor(process, "platform")!;
  const originalRoot = process.env.SystemRoot;
  try {
    acl.extra = true;
    acl.denyRemoval = false;
    acl.trustee = "WD";
    acl.removed = [];
    Object.defineProperty(process, "platform", { value: "win32" });
    process.env.SystemRoot = "C:\\Windows";
    const root = path.join(tmp, "state");
    fs.mkdirSync(root);
    expect(new Store(root).list("identity")).toEqual([]);
    expect(acl.removed).toEqual(["*S-1-1-0"]);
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
    acl.trustee = "WD";
    acl.removed = [];
    Object.defineProperty(process, "platform", { value: "win32" });
    process.env.SystemRoot = "C:\\Windows";
    expect(() => new Store(path.join(tmp, "state")).list("identity")).toThrow(
      expect.objectContaining({
        reason: "state_acl_failed",
        details: { entries: [
          { principal: "S-1-5-21-42", permissions: "FA", flags: "OICI", type: "A" },
          { principal: "S-1-1-0", permissions: "FR", flags: "", type: "A" },
        ] },
      }),
    );
    expect(acl.removed).toEqual(["*S-1-1-0"]);
  } finally {
    Object.defineProperty(process, "platform", originalPlatform);
    if (originalRoot === undefined) delete process.env.SystemRoot;
    else process.env.SystemRoot = originalRoot;
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

it("refuses and reports an unresolvable trustee alias", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "charcoal-acl-alias-"));
  const originalPlatform = Object.getOwnPropertyDescriptor(process, "platform")!;
  const originalRoot = process.env.SystemRoot;
  try {
    acl.extra = true;
    acl.denyRemoval = false;
    acl.trustee = "DA";
    acl.removed = [];
    Object.defineProperty(process, "platform", { value: "win32" });
    process.env.SystemRoot = "C:\\Windows";
    expect(() => new Store(path.join(tmp, "state")).list("identity")).toThrow(
      expect.objectContaining({ reason: "state_acl_failed", details: { entries: expect.arrayContaining([
        expect.objectContaining({ principal: "DA", permissions: "FR" }),
      ]) } }),
    );
    expect(fs.existsSync(path.join(tmp, "state", "repos"))).toBe(false);
    expect(acl.removed).toEqual([]);
  } finally {
    Object.defineProperty(process, "platform", originalPlatform);
    if (originalRoot === undefined) delete process.env.SystemRoot;
    else process.env.SystemRoot = originalRoot;
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
