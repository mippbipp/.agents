import { afterEach, expect, test } from "bun:test";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const SCRIPT = resolve(import.meta.dir, "../skills/mippmap/scripts/worktree.sh");
const dirs: string[] = [];

afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { force: true, recursive: true });
});

function sh(cwd: string, ...args: string[]) {
  const result = Bun.spawnSync(args, { cwd, env: { ...process.env, GIT_CONFIG_GLOBAL: "/dev/null" } });
  return { code: result.exitCode, err: result.stderr.toString(), out: result.stdout.toString() };
}

// A repository with a committed file, an ignored node_modules, an uncommitted edit and an untracked file.
function repo() {
  const parent = mkdtempSync(join(tmpdir(), "worktree-test-"));
  dirs.push(parent);
  const dir = join(parent, "repo");
  mkdirSync(join(dir, "pkg", "node_modules", "dep"), { recursive: true });
  writeFileSync(join(dir, ".gitignore"), "node_modules/\n");
  writeFileSync(join(dir, "pkg", "a.txt"), "one\n");
  writeFileSync(join(dir, "pkg", "node_modules", "dep", "index.js"), "module.exports = 1\n");
  for (const args of [
    ["git", "init", "-q", "-b", "main"],
    ["git", "add", "."],
    ["git", "-c", "user.name=t", "-c", "user.email=t@t", "-c", "commit.gpgsign=false", "commit", "-qm", "init"],
  ]) {
    expect(sh(dir, ...args).code).toBe(0);
  }
  writeFileSync(join(dir, "pkg", "a.txt"), "one\nuncommitted\n");
  writeFileSync(join(dir, "pkg", "untracked.txt"), "new\n");
  return dir;
}

test("create --carry copies uncommitted files and node_modules, and patch shows only the worktree's own edits", () => {
  const dir = repo();
  const made = sh(dir, "bash", SCRIPT, "create", "child", "--carry");
  expect(made.code).toBe(0);
  const path = made.out.trim();
  expect(path).toBe(`${dir}.worktrees/child`);
  expect(readFileSync(join(path, "pkg", "a.txt"), "utf8")).toBe("one\nuncommitted\n");
  expect(readFileSync(join(path, "pkg", "untracked.txt"), "utf8")).toBe("new\n");
  expect(existsSync(join(path, "pkg", "node_modules", "dep", "index.js"))).toBe(true);
  expect(sh(dir, "bash", SCRIPT, "patch", path).out).toBe("");

  writeFileSync(join(path, "pkg", "a.txt"), "one\nuncommitted\nchild\n");
  writeFileSync(join(path, "pkg", "child.txt"), "from child\n");
  writeFileSync(join(path, "pkg", "node_modules", "dep", "cache"), "ignored\n");
  const patch = sh(dir, "bash", SCRIPT, "patch", path).out;
  expect(patch).toContain("+child");
  expect(patch).toContain("pkg/child.txt");
  expect(patch).not.toContain("+uncommitted");
  expect(patch).not.toContain("untracked.txt");
  expect(patch).not.toContain("node_modules");

  const applied = Bun.spawnSync(["git", "apply"], { cwd: dir, stdin: new TextEncoder().encode(patch) });
  expect(applied.exitCode).toBe(0);
  expect(readFileSync(join(dir, "pkg", "a.txt"), "utf8")).toBe("one\nuncommitted\nchild\n");
  expect(readFileSync(join(dir, "pkg", "child.txt"), "utf8")).toBe("from child\n");
});

test("remove refuses a worktree with changes until --force, then deletes it and the empty parent", () => {
  const dir = repo();
  const path = sh(dir, "bash", SCRIPT, "create", "child").out.trim();
  writeFileSync(join(path, "pkg", "a.txt"), "changed\n");
  const refused = sh(dir, "bash", SCRIPT, "remove", path);
  expect(refused.code).toBe(1);
  expect(refused.err).toContain("has changes");
  expect(existsSync(path)).toBe(true);
  expect(sh(dir, "bash", SCRIPT, "remove", path, "--force").code).toBe(0);
  expect(existsSync(path)).toBe(false);
  expect(existsSync(`${dir}.worktrees`)).toBe(false);
  expect(sh(dir, "git", "worktree", "list").out.trim().split("\n")).toHaveLength(1);
});

test("remove refuses while a process sits in the worktree, even with --force, and succeeds once it exits", async () => {
  const dir = repo();
  const path = sh(dir, "bash", SCRIPT, "create", "child").out.trim();
  mkdirSync(join(path, "pkg", "deep"), { recursive: true });
  const proc = Bun.spawn(["sleep", "30"], { cwd: join(path, "pkg", "deep") });
  try {
    const refused = sh(dir, "bash", SCRIPT, "remove", path, "--force");
    expect(refused.code).toBe(1);
    expect(refused.err).toContain(String(proc.pid));
    expect(refused.err).toContain("sleep 30");
    expect(existsSync(path)).toBe(true);
  } finally {
    proc.kill();
    await proc.exited;
  }
  expect(sh(dir, "bash", SCRIPT, "remove", path, "--force").code).toBe(0);
  expect(existsSync(path)).toBe(false);
});

test("remove refuses files in .scratch/ or backups/ even with --force, until --discard-scratch", () => {
  const dir = repo();
  for (const folder of [".scratch", "backups"]) {
    const path = sh(dir, "bash", SCRIPT, "create", `keep-${folder.replace(".", "")}`).out.trim();
    mkdirSync(join(path, folder, "run"), { recursive: true });
    const file = join(path, folder, "run", "out.zip");
    writeFileSync(file, "data\n");
    const refused = sh(dir, "bash", SCRIPT, "remove", path, "--force");
    expect(refused.code).toBe(1);
    expect(refused.err).toContain(file);
    expect(refused.err).toContain("cp -r");
    expect(refused.err).toContain("--discard-scratch");
    expect(existsSync(file)).toBe(true);
    expect(sh(dir, "bash", SCRIPT, "remove", path, "--discard-scratch", "--force").code).toBe(0);
    expect(existsSync(path)).toBe(false);
  }
});

test("remove refuses the main checkout", () => {
  const dir = repo();
  const refused = sh(dir, "bash", SCRIPT, "remove", dir, "--force");
  expect(refused.code).toBe(1);
  expect(refused.err).toContain("is not under");
  expect(existsSync(join(dir, "pkg", "a.txt"))).toBe(true);
});

test("create --carry refuses a base other than HEAD", () => {
  const dir = repo();
  expect(sh(dir, "git", "-c", "user.name=t", "-c", "user.email=t@t", "-c", "commit.gpgsign=false", "commit", "-qam", "two").code).toBe(0);
  const refused = sh(dir, "bash", SCRIPT, "create", "child", "--carry", "--base", "HEAD~1");
  expect(refused.code).toBe(1);
  expect(refused.err).toContain("--carry needs --base");
});

test("create --branch makes a branch the worktree has checked out", () => {
  const dir = repo();
  const path = sh(dir, "bash", SCRIPT, "create", "ticket", "--branch", "ticket-1").out.trim();
  expect(sh(path, "git", "branch", "--show-current").out.trim()).toBe("ticket-1");
});

test("remove refuses a worktree it did not make while it has uncommitted work", () => {
  const dir = repo();
  const path = `${dir}.worktrees/by-hand`;
  expect(sh(dir, "git", "worktree", "add", "-q", "--detach", path).code).toBe(0);
  writeFileSync(join(path, "pkg", "a.txt"), "changed by hand\n");
  const refused = sh(dir, "bash", SCRIPT, "remove", path);
  expect(refused.code).toBe(1);
  expect(refused.err).toContain("has changes");
  expect(readFileSync(join(path, "pkg", "a.txt"), "utf8")).toBe("changed by hand\n");
});

test("list shows each worktree's changes, branch and merge state, and flags a missing one", () => {
  const dir = repo();
  const clean = sh(dir, "bash", SCRIPT, "create", "clean", "--branch", "merged-branch").out.trim();
  const dirty = sh(dir, "bash", SCRIPT, "create", "dirty", "--branch", "new-work").out.trim();
  const commit = ["git", "-c", "user.name=t", "-c", "user.email=t@t", "-c", "commit.gpgsign=false", "commit", "-qam", "w"];
  writeFileSync(join(dirty, "pkg", "a.txt"), "one\nwork\n");
  expect(sh(dirty, ...commit).code).toBe(0);
  writeFileSync(join(dirty, "pkg", "b.txt"), "more\n");
  const gone = sh(dir, "bash", SCRIPT, "create", "gone").out.trim();
  rmSync(gone, { force: true, recursive: true });

  const rows = sh(dir, "bash", SCRIPT, "list").out.trim().split("\n").map((line) => line.split("\t"));
  expect(rows[0]).toEqual(["path", "days", "changed", "branch", "merged"]);
  expect(rows.find((row) => row[0] === clean)).toEqual([clean, "0", "0", "merged-branch", "yes"]);
  expect(rows.find((row) => row[0] === dirty)).toEqual([dirty, "0", "2", "new-work", "no"]);
  expect(rows.find((row) => row[0] === gone)?.[4]).toBe("missing, run git worktree prune");
  expect(rows.some((row) => row[0] === dir)).toBe(false);
});
