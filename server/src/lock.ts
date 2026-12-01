import { randomUUID } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { setTimeout } from "node:timers/promises";
import { Refusal } from "./errors.js";

function hasCode(error: unknown, ...codes: string[]): boolean {
  return codes.includes((error as NodeJS.ErrnoException).code ?? "");
}

function processExists(pid: number): boolean {
  try { process.kill(pid, 0); return true; }
  catch (error) { return !hasCode(error, "ESRCH"); }
}

async function removeOwner(owner: string): Promise<void> {
  try { await fs.unlink(owner); }
  catch (error) { if (!hasCode(error, "ENOENT")) throw error; }
}

async function removeEmptyLock(lock: string): Promise<void> {
  try { await fs.rmdir(lock); }
  catch (error) {
    if (!hasCode(error, "ENOENT", "ENOTEMPTY", "EEXIST")) throw error;
  }
}

async function reap(lock: string, staleMs: number): Promise<void> {
  try {
    const [token] = await fs.readdir(lock);
    if (token !== undefined) {
      const match = /^([1-9]\d*)-[a-f0-9-]+$/.exec(token);
      if (!match) return;
      const owner = path.join(lock, token);
      const stat = await fs.stat(owner);
      if (Date.now() - stat.mtimeMs <= staleMs || processExists(Number(match[1]))) return;
      await removeOwner(owner);
    }
  } catch (error) {
    if (!hasCode(error, "ENOENT")) throw error;
  }
  try {
    await removeEmptyLock(lock);
  } catch (error) {
    if (process.platform !== "win32" || !hasCode(error, "EPERM")) throw error;
    try {
      if ((await fs.readdir(lock)).length > 0) return;
    } catch (listingError) {
      if (hasCode(listingError, "ENOENT")) return;
      throw listingError;
    }
    throw error;
  }
}

export async function withSubjectLock<T>(file: string, staleMs: number, action: () => Promise<T>): Promise<T> {
  const lock = `${file}.lock`;
  const staged = await fs.mkdtemp(`${lock}.`);
  const token = `${process.pid}-${randomUUID()}`;
  const deadline = performance.now() + staleMs + 5_000;
  let acquired = false;
  try {
    await fs.writeFile(path.join(staged, token), "", { mode: 0o600, flag: "wx" });
    for (;;) {
      try {
        // Publish a nonempty lock so a delayed reaper can only remove its old token, never the replacement.
        await fs.rename(staged, lock);
        acquired = true;
        break;
      } catch (error) {
        const contention = hasCode(error, "ENOTEMPTY", "EEXIST")
          || (process.platform === "win32" && hasCode(error, "EPERM", "EACCES", "EBUSY"));
        if (!contention) throw error;
      }
      await reap(lock, staleMs);
      if (performance.now() > deadline) throw new Refusal("locked", "Subject is locked by another operation.");
      await setTimeout(10);
    }
    return await action();
  } finally {
    if (acquired) {
      await removeOwner(path.join(lock, token));
      await removeEmptyLock(lock);
    } else {
      await fs.rm(staged, { recursive: true, force: true });
    }
  }
}
