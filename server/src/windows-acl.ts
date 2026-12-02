import { execFileSync } from "node:child_process";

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

export function windowsAclProtected(directory: string): boolean {
  const script = "$ErrorActionPreference = 'Stop'; (Get-Acl -LiteralPath ([Console]::In.ReadToEnd())).AreAccessRulesProtected";
  const result = execFileSync("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command", script], {
    encoding: "utf8", input: directory, stdio: ["pipe", "pipe", "pipe"],
  }).trim();
  if (result !== "True" && result !== "False") throw new Error("Cannot determine whether the state directory ACL is protected.");
  return result === "True";
}

export function resolveWindowsSids(names: string[]): string[] {
  const script = String.raw`
    $ErrorActionPreference = 'Stop'
    $names = ConvertFrom-Json ([Console]::In.ReadToEnd())
    $sids = @($names | ForEach-Object {
      if ($_ -match '^\*?S-1-(\d+-)*\d+$') { $_.TrimStart('*') } else {
        ([System.Security.Principal.NTAccount]::new($_)).Translate([System.Security.Principal.SecurityIdentifier]).Value
      }
    })
    ConvertTo-Json -InputObject $sids -Compress
  `;
  return JSON.parse(execFileSync("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command", script], {
    encoding: "utf8",
    input: JSON.stringify(names),
    stdio: ["pipe", "pipe", "pipe"],
  })) as string[];
}

export function currentWindowsSid(): string {
  const output = execFileSync("whoami", ["/user", "/fo", "csv", "/nh"], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  const sid = output.match(/S-1-(?:\d+-)*\d+/i)?.[0];
  if (!sid) throw new Error("Unable to resolve the current user SID.");
  return sid;
}
