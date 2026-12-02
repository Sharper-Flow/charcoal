import { execFileSync } from "node:child_process";
import path from "node:path";

export function windowsExecutable(name: "whoami.exe" | "icacls.exe"): string {
  const root = process.env.SystemRoot;
  if (!root || !path.win32.isAbsolute(root)) throw new Error("SystemRoot must be an absolute path.");
  return path.win32.join(root, "System32", name);
}

export function parseIcacls(output: string, directory: string): { principal: string; permissions: string }[] {
  return output.split(/\r?\n/).map((line) => {
    const withoutPath = line.toLowerCase().startsWith(directory.toLowerCase()) ? line.slice(directory.length) : line;
    const text = withoutPath.trim();
    const entry = text.match(/^(.+?):((?:\([^)]+\))+)$/);
    if (!entry && text.includes(":(")) throw new Error("Cannot parse a state directory ACL entry.");
    return entry;
  }).filter((entry): entry is RegExpMatchArray => entry !== null)
    .map((entry) => ({ principal: entry[1], permissions: entry[2] }));
}

export function parseWhoami(output: string): { name: string; sid: string } {
  const sid = output.match(/"(S-1-(?:\d+-)*\d+)"\s*$/i)?.[1];
  const name = output.match(/^\s*"((?:[^"]|"")*)"\s*,/)?.[1]?.replace(/""/g, '"');
  if (!sid || !name) throw new Error("Unable to resolve the current user identity.");
  return { name, sid };
}

export function currentWindowsUser(): { name: string; sid: string } {
  return parseWhoami(execFileSync(windowsExecutable("whoami.exe"), ["/user", "/fo", "csv", "/nh"], {
    encoding: "utf8", stdio: ["ignore", "pipe", "pipe"],
  }));
}
