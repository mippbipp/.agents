import { afterEach, expect, test } from "bun:test";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const ROOT = resolve(import.meta.dir, "..");
const CHECK = join(import.meta.dir, "check.ts");
const copies: string[] = [];

afterEach(() => {
  for (const dir of copies.splice(0)) rmSync(dir, { force: true, recursive: true });
});

function copy(): string {
  const dir = mkdtempSync(join(tmpdir(), "agents-check-"));
  copies.push(dir);
  for (const entry of ["skills", "UPSTREAM.md"]) cpSync(join(ROOT, entry), join(dir, entry), { recursive: true });
  return dir;
}

function edit(dir: string, file: string, from: string | RegExp, to: string) {
  const path = join(dir, file);
  const text = readFileSync(path, "utf8");
  const next = text.replace(from, to);
  expect(next).not.toBe(text);
  writeFileSync(path, next);
}

function run(dir: string) {
  const result = Bun.spawnSync(["bun", CHECK], { env: { ...process.env, AGENTS_ROOT: dir } });
  return { code: result.exitCode, out: result.stdout.toString() + result.stderr.toString() };
}

test("the real tree passes", () => {
  expect(run(copy())).toMatchObject({ code: 0 });
});

const violations: Array<[string, string, string | RegExp, string, string]> = [
  ["a name that differs from the folder", "skills/mippmap/arena/SKILL.md", "name: arena", "name: Arena", 'name is "Arena", but the folder is arena'],
  ["a missing description", "skills/mippmap/why/SKILL.md", /description: .*\n/, "", "has no description"],
  ["a mippmap skill the model can see", "skills/mippmap/pause/SKILL.md", "disable-model-invocation: true\n", "", "without disable-model-invocation: true"],
  ["a link to a missing file", "skills/mippmap/no-comments/SKILL.md", "[`rule.md`](rule.md)", "[`rule.md`](rules.md)", "links to rules.md, which does not exist"],
  ["a link to a missing anchor", "skills/mippmap/wayfinder/SKILL.md", "](#ticket-types)", "](#ticket-kinds)", "has no heading with that anchor"],
  ["a skill name with a typo", "skills/mippmap/mipp-mode/SKILL.md", "→ `triage`", "→ `triage-issues`", "names the triage-issues skill"],
  ["a global skill naming a skill with a typo", "skills/writing-for-agents/SKILL.md", "Load the **technical-writing** skill", "Load the **technical-writting** skill", "writing-for-agents/SKILL.md:10 names the technical-writting skill"],
  ["a models.md role that does not exist", "skills/mippmap/no-comments/SKILL.md", "`judgment and prose` model", "`judgement and prose` model", 'role "judgement and prose"'],
  ["a models.md model OpenCode does not list", "skills/mippmap/models.md", "implementer: kiro/claude-sonnet-5.5", "implementer: kiro/claude-sonnet-9", "kiro/claude-sonnet-9"],
  ["an UPSTREAM.md row for a deleted skill", "UPSTREAM.md", "| `why` |", "| `why-ever` |", "has a row for why-ever"],
  ["an em dash", "skills/mippmap/arena/SKILL.md", "Every candidate gets the same task, so", "Every candidate gets the same task \u2014 so", "has an em dash"],
  ["a curly quote", "skills/mippmap/arena/SKILL.md", "'arena this'", "\u2018arena this\u2019", "has a curly quote"],
];

for (const [name, file, from, to, message] of violations) {
  test(`fails on ${name}`, () => {
    const dir = copy();
    edit(dir, file, from, to);
    const result = run(dir);
    expect(result.code).toBe(1);
    expect(result.out).toContain(message);
  });
}

test("fails on a mippmap skill with no UPSTREAM.md row", () => {
  const dir = copy();
  edit(dir, "UPSTREAM.md", /\| `arena` \|.*\n/, "");
  const result = run(dir);
  expect(result.code).toBe(1);
  expect(result.out).toContain("has no row for the mippmap skill arena");
});

test("fails on a mippmap skill that spawns a general subagent with no worktree pointer", () => {
  const dir = copy();
  edit(dir, "skills/mippmap/no-comments/SKILL.md", /per `~\/\.agents\/skills\/mippmap\/worktrees\.md`/, "as before");
  const result = run(dir);
  expect(result.code).toBe(1);
  expect(result.out).toContain("no-comments/SKILL.md:13 spawns a subagent that can write");
});

test("ignores dashes inside a fenced example", () => {
  const dir = copy();
  edit(dir, "skills/mippmap/wayfinder/SKILL.md", "## Plan, don't do", "```\na \u2014 b\n```\n\n## Plan, don't do");
  expect(run(dir)).toMatchObject({ code: 0 });
});

test("fails on a skill that spins up a subagent without naming the agent or the worktree pointer", () => {
  const dir = copy();
  edit(dir, "skills/mippmap/wayfinder/SKILL.md", / Spawn each into its own worktree.*?findings there\./, "");
  edit(dir, "skills/mippmap/wayfinder/SKILL.md", " Then remove the worktrees.", "");
  const result = run(dir);
  expect(result.code).toBe(1);
  expect(result.out).toContain("wayfinder/SKILL.md:115 spawns a subagent that can write");
});
