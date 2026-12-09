#!/usr/bin/env bun

// Counts how often each skill under skills/ was used in OpenCode sessions, from OpenCode's database, opened read-only.
// A use is a `skill` tool call, an @mention in a user message, or a read of any file in the skill's folder.
// Usage: bun scripts/usage.ts [--days N] [--db PATH]

import { Database } from "bun:sqlite";
import { readdirSync } from "node:fs";
import { homedir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";

const ROOT = resolve(import.meta.dir, "..");
const flag = (name: string) => {
  const index = process.argv.indexOf(name);
  return index === -1 ? undefined : process.argv[index + 1];
};
const days = Number(flag("--days") ?? "30");
const path = flag("--db") ?? join(process.env.XDG_DATA_HOME ?? join(homedir(), ".local", "share"), "opencode", "opencode.db");
const since = Date.now() - days * 86_400_000;

function skillFolders(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    if (!entry.isDirectory() || entry.name.startsWith(".")) return [];
    const child = join(dir, entry.name);
    const nested = skillFolders(child);
    return readdirSync(child).includes("SKILL.md") ? [child, ...nested] : nested;
  });
}
const folders = skillFolders(join(ROOT, "skills"));
const ids = new Set(folders.map((folder) => basename(folder)));
const idOfPath = (file: string) => {
  const match = /\/skills\/(?:[^/]+\/)*?([a-z0-9-]+)\/(?:SKILL\.md|[^/]+\.md|references\/.*)$/.exec(file);
  if (match === null) return undefined;
  let dir = dirname(file);
  while (dir.includes("/skills/")) {
    if (ids.has(basename(dir))) return basename(dir);
    dir = dirname(dir);
  }
  return undefined;
};

const db = new Database(path, { readonly: true });
const counts = new Map<string, { tool: number; mention: number; read: number; sessions: Set<string> }>();
const bump = (id: string, kind: "tool" | "mention" | "read", session: string) => {
  const row = counts.get(id) ?? { mention: 0, read: 0, sessions: new Set<string>(), tool: 0 };
  row[kind] += 1;
  row.sessions.add(session);
  counts.set(id, row);
};

const TOOL_COLUMNS = `json_extract(c, '$.name') as name, json_extract(c, '$.state.input.id') as id,
  coalesce(json_extract(c, '$.state.input.path'), json_extract(c, '$.state.input.filePath')) as file`;
const tools = db.query<{ session: string; name: string; id: string | null; file: string | null }, [number, number]>(`
  select session, ${TOOL_COLUMNS} from (
    select m.session_id as session, c.value as c
    from session_message m, json_each(m.data, '$.content') c
    where m.type = 'assistant' and m.time_created >= ? and json_extract(c.value, '$.type') = 'tool'
    union all
    select p.session_id as session, p.data as c from session_part p where p.type = 'tool' and p.time_created >= ?
  ) where json_extract(c, '$.name') in ('skill', 'read')`);
for (const row of tools.all(since, since)) {
  if (row.name === "skill" && row.id !== null) bump(row.id, "tool", row.session);
  if (row.name === "read" && row.file !== null) {
    const id = idOfPath(row.file);
    if (id !== undefined) bump(id, "read", row.session);
  }
}
const mentions = db.query<{ session: string; id: string }, [number]>(`
  select m.session_id as session, json_extract(s.value, '$.id') as id
  from session_message m, json_each(m.data, '$.skills') s
  where m.type = 'user' and m.time_created >= ?`);
for (const row of mentions.all(since)) bump(row.id, "mention", row.session);

const sessions = db.query<{ n: number }, [number]>("select count(*) as n from session_v2 where time_created >= ?").get(since)?.n ?? 0;
console.log(`Last ${days} days, ${sessions} sessions. A session counts once per skill however many times it used it.\n`);
console.log("sessions  tool  @mention  reads  skill");
const ours = [...ids].sort();
const rows = ours.map((id): [string, (typeof counts extends Map<string, infer V> ? V : never) | undefined] => [id, counts.get(id)]);
rows.sort((a, b) => (b[1]?.sessions.size ?? 0) - (a[1]?.sessions.size ?? 0));
for (const [id, row] of rows) {
  if (row === undefined) continue;
  console.log(`${String(row.sessions.size).padStart(8)}  ${String(row.tool).padStart(4)}  ${String(row.mention).padStart(8)}  ${String(row.read).padStart(5)}  ${id}`);
}
const unused = rows.filter(([, row]) => row === undefined).map(([id]) => id);
console.log(`\nNever used in this window (${unused.length}): ${unused.join(", ")}`);
const foreign = [...counts.keys()].filter((id) => !ids.has(id)).sort();
if (foreign.length > 0) console.log(`Used but not in skills/ (other sources or old names): ${foreign.join(", ")}`);
