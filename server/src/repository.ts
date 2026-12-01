import { execFileSync } from "node:child_process";
import { existsSync, realpathSync, statSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";
import { Refusal } from "./errors.js";

export function stateRoot(platform: NodeJS.Platform, env: NodeJS.ProcessEnv, home: string): string {
  if (platform === "darwin") return path.posix.join(home, "Library", "Application Support", "charcoal");
  if (platform === "win32") {
    if (!env.LOCALAPPDATA) throw new Refusal("missing_localappdata", "LOCALAPPDATA is not set.");
    return path.win32.join(env.LOCALAPPDATA, "charcoal");
  }
  return path.posix.join(env.XDG_STATE_HOME && path.posix.isAbsolute(env.XDG_STATE_HOME)
    ? env.XDG_STATE_HOME : path.posix.join(home, ".local", "state"), "charcoal");
}

export function defaultStateRoot(): string {
  return stateRoot(process.platform, process.env, homedir());
}

export function repositoryIdentity(target: string, root?: string): string {
  if (process.env.GIT_DIR !== undefined) throw new Refusal("ambiguous_git_dir", "GIT_DIR is set in the server environment.");
  try {
    if (!statSync(target).isDirectory()) throw new Error("not directory");
  } catch {
    throw new Refusal("invalid_target", "Target is missing or is not a directory.");
  }
  const env = { ...process.env };
  delete env.GIT_DIR;
  delete env.GIT_WORK_TREE;
  delete env.GIT_COMMON_DIR;
  const git = (...args: string[]) => execFileSync("git", args, { cwd: target, env, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
  try {
    const common = git("rev-parse", "--path-format=absolute", "--git-common-dir");
    if (git("rev-parse", "--is-bare-repository") === "true") throw new Refusal("bare_repository", "Target belongs to a bare repository.");
    if (git("rev-parse", "--is-inside-git-dir") === "true") throw new Refusal("inside_git_dir", "Target is inside a Git directory.");
    if (root) {
      const top = realpathSync.native(git("rev-parse", "--show-toplevel"));
      let ancestor = path.resolve(root);
      while (!existsSync(ancestor) && path.dirname(ancestor) !== ancestor) ancestor = path.dirname(ancestor);
      const canonicalRoot = path.resolve(realpathSync.native(ancestor), path.relative(ancestor, path.resolve(root)));
      const relative = path.relative(top, canonicalRoot);
      if (!relative || (!relative.startsWith(`..${path.sep}`) && relative !== ".." && !path.isAbsolute(relative))) {
        throw new Refusal("state_inside_repository", "State root must be outside the target repository.");
      }
    }
    return realpathSync.native(common);
  } catch (error) {
    if (error instanceof Refusal) throw error;
    if ((error as NodeJS.ErrnoException).code === "ENOENT") throw new Refusal("git_missing", "Git is not available on PATH.");
    throw new Refusal("not_repository", "Target is not inside a Git repository.");
  }
}
