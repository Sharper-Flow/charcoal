import { execFileSync } from "node:child_process";
import path from "node:path";

type AclEntry = { principal: string; permissions: string };
type WindowsUser = { name: string; sid: string };

export function windowsExecutable(name: "whoami.exe" | "icacls.exe"): string {
  const root = process.env.SystemRoot;
  if (!root || !path.win32.isAbsolute(root)) throw new Error("SystemRoot must be an absolute path.");
  return path.win32.join(root, "System32", name);
}

export function parseIcacls(output: string, directory: string): AclEntry[] {
  return output.split(/\r?\n/).map((line) => {
    const withoutPath = line.toLowerCase().startsWith(directory.toLowerCase()) ? line.slice(directory.length) : line;
    const text = withoutPath.trim();
    const entry = text.match(/^(.+?):((?:\([^)]+\))+)$/);
    if (!entry && text.includes(":(")) throw new Error("Cannot parse a state directory ACL entry.");
    return entry;
  }).filter((entry): entry is RegExpMatchArray => entry !== null)
    .map((entry) => ({ principal: entry[1], permissions: entry[2] }));
}

export function otherPrincipals(entries: AclEntry[], user: WindowsUser): string[] {
  const allowed = new Set([user.name.toUpperCase(), user.sid.toUpperCase(), `*${user.sid.toUpperCase()}`]);
  return [...new Set(entries.filter((entry) => !allowed.has(entry.principal.toUpperCase())).map((entry) => entry.principal))];
}

export function grantsOnlyUser(entries: AclEntry[], user: WindowsUser): boolean {
  return entries.length > 0 && otherPrincipals(entries, user).length === 0 &&
    entries.every((entry) => !entry.permissions.includes("(I)") && !entry.permissions.includes("(DENY)")) &&
    entries.some((entry) => ["(F)", "(OI)", "(CI)"].every((flag) => entry.permissions.includes(flag)));
}

export function parseWhoami(output: string): WindowsUser {
  const sid = output.match(/"(S-1-(?:\d+-)*\d+)"\s*$/i)?.[1];
  const name = output.match(/^\s*"((?:[^"]|"")*)"\s*,/)?.[1]?.replace(/""/g, '"');
  if (!sid || !name) throw new Error("Unable to resolve the current user identity.");
  return { name, sid };
}

export function currentWindowsUser(): WindowsUser {
  return parseWhoami(execFileSync(windowsExecutable("whoami.exe"), ["/user", "/fo", "csv", "/nh"], {
    encoding: "utf8", stdio: ["ignore", "pipe", "pipe"],
  }));
}
