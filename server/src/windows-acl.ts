import { execFileSync } from "node:child_process";
import path from "node:path";

export type AclEntry = { principal: string; permissions: string; flags: string; type: string };
export type SavedAcl = { protected: boolean; entries: AclEntry[] };

// https://learn.microsoft.com/en-us/windows/win32/secauthz/sid-strings
// This table lists only machine-independent aliases. LA and LG are resolved
// below; all other aliases stay unresolved and must fail closed.
const aliases: Record<string, string> = {
  AA: "S-1-5-32-579", AC: "S-1-15-2-1", AN: "S-1-5-7", AO: "S-1-5-32-548",
  AU: "S-1-5-11", BA: "S-1-5-32-544", BG: "S-1-5-32-546", BO: "S-1-5-32-551",
  BU: "S-1-5-32-545", CD: "S-1-5-32-574", CG: "S-1-3-1", CO: "S-1-3-0",
  CY: "S-1-5-32-569", ED: "S-1-5-9", ER: "S-1-5-32-573", ES: "S-1-5-32-576",
  HA: "S-1-5-32-578", HI: "S-1-16-12288", HO: "S-1-5-32-584", IS: "S-1-5-32-568",
  IU: "S-1-5-4", LS: "S-1-5-19", LU: "S-1-5-32-559", LW: "S-1-16-4096",
  ME: "S-1-16-8192", MP: "S-1-16-8448", MU: "S-1-5-32-558",
  NO: "S-1-5-32-556", NS: "S-1-5-20", NU: "S-1-5-2", OW: "S-1-3-4",
  PO: "S-1-5-32-550", PS: "S-1-5-10", PU: "S-1-5-32-547", RA: "S-1-5-32-575",
  RC: "S-1-5-12", RD: "S-1-5-32-555", RE: "S-1-5-32-552", RS: "S-1-5-32-553",
  RU: "S-1-5-32-554", SH: "S-1-5-32-585", SI: "S-1-16-16384", SO: "S-1-5-32-549",
  SS: "S-1-18-2", SU: "S-1-5-6", SY: "S-1-5-18", UD: "S-1-5-84-0-0-0-0-0",
  WD: "S-1-1-0", WR: "S-1-5-33",
};

export function windowsExecutable(name: "whoami.exe" | "icacls.exe"): string {
  const root = process.env.SystemRoot;
  if (!root || !path.win32.isAbsolute(root)) throw new Error("SystemRoot must be an absolute path.");
  return path.win32.join(root, "System32", name);
}

export function parseIcacls(bytes: Buffer, userSid?: string): SavedAcl {
  if (bytes.length % 2 !== 0) throw new Error("Invalid UTF-16LE ACL file.");
  const lines = bytes.toString("utf16le").replace(/^\uFEFF/, "").split(/\r?\n/);
  const descriptors = lines.filter(line => line.startsWith("D:"));
  if (descriptors.length !== 1) throw new Error("Cannot locate a unique state directory DACL.");
  const dacl = descriptors[0].split(/S:/, 1)[0].slice(2);
  const header = dacl.match(/^([A-Z]*)(.*)$/);
  if (!header || !/^(?:P|AI|AR)*$/.test(header[1])) throw new Error("Invalid DACL flags.");
  let remaining = header[2];
  const entries: AclEntry[] = [];
  while (remaining) {
    const ace = remaining.match(/^\(([^()]*)\)/);
    if (!ace) throw new Error("Cannot parse a state directory ACL entry.");
    const fields = ace[1].split(";");
    if (fields.length !== 6 || !fields[5] || !fields[2] || fields[3] || fields[4]) throw new Error("Unsupported state directory ACL entry.");
    const principal = fields[5].toUpperCase();
    // LA and LG are the machine's RID-500 and RID-501 accounts, resolved here
    // against the user's domain. For another domain user, removing the
    // resolved SID leaves the ACE in place and verification refuses. The
    // domain's own RID-500 user accepts the machine's LA ACE as its own.
    const prefix = userSid?.toUpperCase().match(/^(S-1-5-21-\d+-\d+-\d+)-\d+$/)?.[1];
    const localSid = prefix && (principal === "LA" || principal === "LG")
      ? `${prefix}-${principal === "LA" ? "500" : "501"}` : undefined;
    entries.push({ type: fields[0], flags: fields[1], permissions: fields[2], principal: aliases[principal] ?? localSid ?? principal });
    remaining = remaining.slice(ace[0].length);
  }
  return { protected: header[1].includes("P"), entries };
}

export function otherPrincipals(entries: AclEntry[], sid: string): string[] {
  return [...new Set(entries.filter(entry => entry.principal !== sid.toUpperCase()).map(entry => entry.principal))];
}

export function grantsOnlyUser(acl: SavedAcl, sid: string): boolean {
  return acl.protected && acl.entries.length > 0 && otherPrincipals(acl.entries, sid).length === 0 &&
    acl.entries.every(entry => entry.type === "A" && ["OICI", "CIOI"].includes(entry.flags) &&
      entry.permissions === "FA");
}

export function parseWhoami(output: string): string {
  const sid = output.match(/"(S-1-(?:\d+-)*\d+)"\s*$/i)?.[1];
  if (!sid) throw new Error("Unable to resolve the current user SID.");
  return sid.toUpperCase();
}

export function currentWindowsUser(): string {
  return parseWhoami(execFileSync(windowsExecutable("whoami.exe"), ["/user", "/fo", "csv", "/nh"], {
    encoding: "utf8", stdio: ["ignore", "pipe", "pipe"],
  }));
}
