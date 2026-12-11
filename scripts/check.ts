#!/usr/bin/env bun

// Checks skills/ against the rules the README and UPSTREAM.md state, and exits 1 on any problem.
// `--sizes` also prints bytes per mippmap skill, and `--dupes` prints sentences repeated across mippmap files.

import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { basename, dirname, join, relative, resolve } from "node:path";

const ROOT = resolve(process.env.AGENTS_ROOT ?? join(import.meta.dir, ".."));
const SKILLS = join(ROOT, "skills");
const MIPPMAP = join(SKILLS, "mippmap");
const MODELS = join(MIPPMAP, "models.md");
const UPSTREAM = join(ROOT, "UPSTREAM.md");

const problems: string[] = [];
const rel = (path: string) => relative(ROOT, path);
const fail = (path: string, line: number, message: string) => problems.push(`${rel(path)}:${line} ${message}`);

function walk(dir: string, keep: (path: string) => boolean): string[] {
  return readdirSync(dir, { withFileTypes: true })
    .filter((entry) => !entry.name.startsWith(".") && entry.name !== "node_modules")
    .flatMap((entry) => {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) return walk(path, keep);
      return keep(path) ? [path] : [];
    })
    .sort();
}

const skillFiles = walk(SKILLS, (path) => basename(path) === "SKILL.md");
const skillIds = new Set(skillFiles.map((path) => basename(dirname(path))));
const inMippmap = (path: string) => path.startsWith(`${MIPPMAP}/`);
const markdown = walk(SKILLS, (path) => path.endsWith(".md"));
const mippmapMarkdown = markdown.filter(inMippmap);

// Lines outside fenced code blocks, so templates and examples inside fences are not checked.
function prose(text: string): Array<[number, string]> {
  let fenced = false;
  return text.split("\n").flatMap((line, index): Array<[number, string]> => {
    if (/^\s*(```|~~~)/.test(line)) {
      fenced = !fenced;
      return [];
    }
    return fenced ? [] : [[index + 1, line]];
  });
}

function frontmatter(text: string): Map<string, string> | undefined {
  const match = /^---\n([\s\S]*?)\n---\n/.exec(text);
  if (match === null) return undefined;
  const fields = new Map<string, string>();
  for (const line of match[1].split("\n")) {
    const field = /^([\w-]+):\s*(.*)$/.exec(line);
    if (field !== null) fields.set(field[1], field[2].replace(/^"(.*)"$/, "$1").trim());
  }
  return fields;
}

function slug(heading: string): string {
  return heading
    .toLowerCase()
    .replace(/[`*_]/g, "")
    .replace(/[^\p{L}\p{N} -]/gu, "")
    .replace(/ /g, "-");
}

function anchors(path: string): Set<string> {
  return new Set(
    prose(readFileSync(path, "utf8")).flatMap(([, line]) => {
      const heading = /^#{1,6}\s+(.*)$/.exec(line);
      return heading === null ? [] : [slug(heading[1])];
    })
  );
}

// 1. Frontmatter: an id that matches the folder, a description, and mippmap's hidden flag.
for (const path of skillFiles) {
  const fields = frontmatter(readFileSync(path, "utf8"));
  const id = basename(dirname(path));
  if (fields === undefined) {
    fail(path, 1, "has no frontmatter block");
    continue;
  }
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id)) fail(path, 1, `folder name ${id} is not a lowercase kebab-case skill id`);
  if (fields.get("name") !== id) fail(path, 2, `name is "${fields.get("name") ?? ""}", but the folder is ${id}`);
  if ((fields.get("description") ?? "") === "") fail(path, 1, "has no description");
  if (inMippmap(path) && fields.get("disable-model-invocation") !== "true") {
    fail(path, 1, "is a mippmap skill without disable-model-invocation: true");
  }
}

// 2. Relative links and anchors resolve.
for (const path of markdown) {
  for (const [line, text] of prose(readFileSync(path, "utf8"))) {
    for (const [, href] of text.matchAll(/\]\(<?([^)\s>]+)>?(?:\s+"[^"]*")?\)/g)) {
      if (/^[a-z]+:/i.test(href)) continue;
      const [target, anchor] = href.split("#");
      const file = target === "" ? path : resolve(dirname(path), target);
      if (!existsSync(file)) {
        fail(path, line, `links to ${href}, which does not exist`);
      } else if (anchor !== undefined && statSync(file).isFile() && !anchors(file).has(anchor)) {
        fail(path, line, `links to ${href}, but ${rel(file)} has no heading with that anchor`);
      }
    }
  }
}

// 3. Every skill a skill file names exists. "A **model-invoked** skill" describes a kind of skill, so an article skips the
// match. The arrow form is mipp-mode's trigger list, so it is checked in mippmap only.
const SKILL_REFERENCE = /(?<!\b[Aa]n? )(?:\*\*([a-z][a-z0-9-]*)\*\*(?: principle)? skill|`([a-z][a-z0-9-]*)` skill\b)/g;
const TRIGGER_REFERENCE = /→ `([a-z][a-z0-9-]*)`/g;
for (const path of markdown) {
  for (const [line, text] of prose(readFileSync(path, "utf8"))) {
    const references = [...text.matchAll(SKILL_REFERENCE)].map((match) => match[1] ?? match[2]);
    if (inMippmap(path)) references.push(...[...text.matchAll(TRIGGER_REFERENCE)].map((match) => match[1]));
    for (const id of references) {
      if (!skillIds.has(id)) fail(path, line, `names the ${id} skill, which skills/ does not have`);
    }
  }
}

// 4. Every models.md role a skill names exists, and every model in it is one OpenCode lists.
const roles = new Map(
  readFileSync(MODELS, "utf8")
    .split("\n")
    .flatMap((line, index): Array<[string, [number, string]]> => {
      const role = /^([a-z][a-z -]*[a-z]):\s*(.+)$/.exec(line);
      return role === null ? [] : [[role[1], [index + 1, role[2]]]];
    })
);
for (const path of mippmapMarkdown) {
  for (const [line, text] of prose(readFileSync(path, "utf8"))) {
    for (const [, role] of text.matchAll(/`([a-z][a-z -]*[a-z])` (?:line|model)\b/g)) {
      if (!roles.has(role)) fail(path, line, `names the models.md role "${role}", which models.md does not define`);
    }
  }
}
const listed = Bun.spawnSync(["opencode", "models"], { stderr: "ignore" });
if (listed.exitCode === 0) {
  const available = new Set(listed.stdout.toString().split("\n").map((line) => line.trim()));
  for (const [role, [line, value]] of roles) {
    for (const entry of value.split(",").map((model) => model.trim())) {
      if (entry === "auto" || entry === "inherit-parent") continue;
      const model = entry.split("#")[0];
      if (!available.has(model)) fail(MODELS, line, `role "${role}" uses ${model}, which \`opencode models\` does not list`);
    }
  }
} else {
  console.warn("warning: `opencode models` failed, so the models.md model ids were not checked");
}

// 5. UPSTREAM.md has one row per mippmap skill, and no row for a skill that is gone.
const rows = new Map(
  readFileSync(UPSTREAM, "utf8")
    .split("\n")
    .flatMap((line, index): Array<[string, number]> => {
      const row = /^\| `([a-z0-9-]+)`/.exec(line);
      return row === null ? [] : [[row[1], index + 1]];
    })
);
for (const path of skillFiles.filter(inMippmap)) {
  const id = basename(dirname(path));
  if (!rows.has(id)) fail(UPSTREAM, 1, `has no row for the mippmap skill ${id}`);
}
for (const [id, line] of rows) {
  if (!skillIds.has(id)) fail(UPSTREAM, line, `has a row for ${id}, which skills/ does not have`);
}

// 6. The mechanical unslop rules, for mippmap's own prose: no em or en dashes, and straight quotes.
const BANNED: Array<[RegExp, string]> = [
  [/\u2014/, "an em dash"],
  [/\u2013/, "an en dash"],
  [/[\u2018\u2019\u201C\u201D]/, "a curly quote"],
];
for (const path of mippmapMarkdown) {
  for (const [line, text] of prose(readFileSync(path, "utf8"))) {
    for (const [pattern, name] of BANNED) {
      if (pattern.test(text)) fail(path, line, `has ${name}; use a period, a comma or a straight quote (unslop rules 13 and 19)`);
    }
  }
}

// 7. A mippmap skill that spawns a subagent other than a read-only `explore` one points at worktrees.md, which says how
// to isolate it. A spawn line counts when it names `general` or names no agent at all, since `general` is the default.
const WORKTREES = "worktrees.md";
const SPAWN = /\b(spawn|spin up|fan)\b[^.]*\bsubagents?\b|agent `general`|`general` subagent/i;
for (const path of skillFiles.filter(inMippmap)) {
  const text = readFileSync(path, "utf8");
  const spawn = prose(text).find(([, line]) => SPAWN.test(line) && !/agent `explore`/.test(line));
  if (spawn !== undefined && !text.includes(WORKTREES)) {
    fail(path, spawn[0], `spawns a subagent that can write but never points at ~/.agents/skills/mippmap/${WORKTREES}, so nothing isolates it`);
  }
}

if (process.argv.includes("--sizes")) {
  const sizes = skillFiles
    .filter(inMippmap)
    .map((path): [string, number] => {
      const folder = dirname(path);
      const bytes = walk(folder, (file) => file.endsWith(".md")).reduce((sum, file) => sum + statSync(file).size, 0);
      return [rel(folder), bytes];
    })
    .sort((a, b) => b[1] - a[1]);
  for (const [folder, bytes] of sizes) console.log(`${String(bytes).padStart(7)}  ${folder}`);
  console.log(`${String(sizes.reduce((sum, [, bytes]) => sum + bytes, 0)).padStart(7)}  total markdown bytes in mippmap skills`);
}

if (process.argv.includes("--dupes")) {
  const seen = new Map<string, Set<string>>();
  for (const path of mippmapMarkdown) {
    for (const [, line] of prose(readFileSync(path, "utf8"))) {
      for (const sentence of line.split(/(?<=[.!?])\s+/)) {
        const key = sentence.replace(/^[-*\d.\s>]+/, "").trim();
        if (key.length < 60) continue;
        seen.set(key, (seen.get(key) ?? new Set()).add(rel(path)));
      }
    }
  }
  for (const [sentence, files] of seen) {
    if (files.size > 1) console.log(`${[...files].join(", ")}\n  ${sentence}`);
  }
}

if (problems.length > 0) {
  console.error(problems.join("\n"));
  console.error(`\n${problems.length} problem(s) across ${skillFiles.length} skills.`);
  process.exit(1);
}
console.log(`0 problems across ${skillFiles.length} skills.`);
