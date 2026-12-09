#!/usr/bin/env bun

// Loads profiling artifacts into SQLite so a diagnosis reads query results instead of the raw file.
//
//   artifact.ts load <file> <db>
//       Appends one artifact to <db>: a V8 or Bun .cpuprofile, a Chrome trace (.json or .json.gz, as DevTools,
//       agent-browser trace or agent-browser profiler write it), or a V8 .heapsnapshot. The format comes from the
//       content, not the extension. Prints the profiles and row counts it added.
//   artifact.ts retainers <db> <heap-object-id> [--artifact <name>]
//       Prints the shortest chain of strong references from the heap snapshot's root to the object, avoiding the stack
//       and handle-scope roots when another chain exists.
//
// Tables, each keyed by the artifact's file name, or `<file>#<pid>:<id>` for a profile inside a trace:
//   profiles(profile, artifact, kind, samples, duration_ms)
//   nodes(profile, id, parent, function, url, line, col)     CPU call tree. line and col are 1-based.
//   samples(profile, node, ts_us, dur_us)                    one row per CPU sample, timed until the next sample
//   ancestry(profile, node, ancestor, depth)                 every ancestor of every node, depth 0 being the node
//   slices(artifact, pid, tid, name, cat, ts_us, dur_us)     a trace's complete events
//   threads(artifact, pid, tid, name)
//   heap_nodes(artifact, idx, type, name, id, self_size, edge_count)
//   heap_edges(artifact, from_idx, to_idx, type, name)
// Views: self_time and total_time per profile and function, and heap_classes per snapshot.

import { Database } from "bun:sqlite";
import { readFileSync } from "node:fs";
import { basename } from "node:path";

type CallFrame = { functionName?: string; url?: string; lineNumber?: number; columnNumber?: number };
type ProfileNode = { id: number; parent?: number; children?: number[]; callFrame: CallFrame };
type CpuProfile = { nodes: ProfileNode[]; samples: number[]; timeDeltas: number[]; startTime: number; endTime?: number };

const die = (message: string): never => {
  console.error(`artifact.ts: ${message}`);
  process.exit(1);
};

const SCHEMA = `
create table if not exists profiles(profile text primary key, artifact text, kind text, samples int, duration_ms real);
create table if not exists nodes(profile text, id int, parent int, function text, url text, line int, col int);
create table if not exists samples(profile text, node int, ts_us real, dur_us real);
create table if not exists ancestry(profile text, node int, ancestor int, depth int);
create table if not exists slices(artifact text, pid int, tid int, name text, cat text, ts_us real, dur_us real);
create table if not exists threads(artifact text, pid int, tid int, name text);
create table if not exists heap_nodes(artifact text, idx int, type text, name text, id int, self_size int, edge_count int);
create table if not exists heap_edges(artifact text, from_idx int, to_idx int, type text, name text);
create index if not exists nodes_key on nodes(profile, id);
create index if not exists samples_key on samples(profile, node);
create index if not exists ancestry_key on ancestry(profile, node);
create index if not exists heap_nodes_id on heap_nodes(artifact, id);
create view if not exists self_time as
  select profile, function, url, line, round(sum(dur_us) / 1000, 2) as self_ms,
    round(100 * sum(dur_us) / sum(sum(dur_us)) over (partition by profile), 1) as pct
  from samples join nodes using (profile) where nodes.id = samples.node
  group by profile, function, url, line order by profile, self_ms desc;
create view if not exists total_time as
  with frames as (
    select distinct a.profile, a.node, n.function, n.url, n.line
    from ancestry a join nodes n on n.profile = a.profile and n.id = a.ancestor
  ), totals as (select profile, sum(dur_us) as all_us from samples group by profile)
  select f.profile, f.function, f.url, f.line, round(sum(s.dur_us) / 1000, 2) as total_ms,
    round(100 * sum(s.dur_us) / t.all_us, 1) as pct
  from samples s join frames f on f.profile = s.profile and f.node = s.node join totals t on t.profile = s.profile
  group by f.profile, f.function, f.url, f.line order by f.profile, total_ms desc;
create view if not exists heap_classes as
  select artifact, type, name, count(*) as count, sum(self_size) as self_bytes
  from heap_nodes group by artifact, type, name order by artifact, self_bytes desc;
`;

function insertProfile(db: Database, profile: string, artifact: string, kind: string, cpu: CpuProfile) {
  const parents = new Map<number, number | null>();
  for (const node of cpu.nodes) {
    if (!parents.has(node.id)) parents.set(node.id, node.parent ?? null);
    for (const child of node.children ?? []) parents.set(child, node.id);
  }
  const insertNode = db.prepare("insert into nodes values (?, ?, ?, ?, ?, ?, ?)");
  for (const node of cpu.nodes) {
    const frame = node.callFrame;
    const line = frame.lineNumber === undefined || frame.lineNumber < 0 ? null : frame.lineNumber + 1;
    const col = frame.columnNumber === undefined || frame.columnNumber < 0 ? null : frame.columnNumber + 1;
    insertNode.run(profile, node.id, parents.get(node.id) ?? null, frame.functionName || "(anonymous)", frame.url ?? "", line, col);
  }
  const insertAncestor = db.prepare("insert into ancestry values (?, ?, ?, ?)");
  for (const node of cpu.nodes) {
    let depth = 0;
    for (let at: number | null | undefined = node.id; at != null; at = parents.get(at)) insertAncestor.run(profile, node.id, at, depth++);
  }
  const times: number[] = [];
  let ts = cpu.startTime;
  for (const delta of cpu.timeDeltas) times.push((ts += delta));
  const insertSample = db.prepare("insert into samples values (?, ?, ?, ?)");
  for (let i = 0; i < cpu.samples.length; i++) {
    const next = i + 1 < times.length ? times[i + 1] : (cpu.endTime ?? times[i] + (cpu.timeDeltas[i] ?? 0));
    insertSample.run(profile, cpu.samples[i], times[i], Math.max(0, next - times[i]));
  }
  const duration = times.length > 0 ? (times[times.length - 1] - times[0]) / 1000 : 0;
  db.prepare("insert into profiles values (?, ?, ?, ?, ?)").run(profile, artifact, kind, cpu.samples.length, duration);
}

// A trace holds each sampled profile as one Profile event plus ProfileChunk events that each add nodes and samples.
function insertTrace(db: Database, artifact: string, events: any[]) {
  const profiles = new Map<string, CpuProfile>();
  const key = (event: any) => `${event.pid}:${event.id}`;
  for (const event of events) {
    if (event.name === "Profile") {
      profiles.set(key(event), { nodes: [], samples: [], timeDeltas: [], startTime: event.args?.data?.startTime ?? event.ts });
    } else if (event.name === "ProfileChunk") {
      const profile = profiles.get(key(event));
      const data = event.args?.data;
      if (profile === undefined || data === undefined) continue;
      profile.nodes.push(...(data.cpuProfile?.nodes ?? []));
      profile.samples.push(...(data.cpuProfile?.samples ?? []));
      profile.timeDeltas.push(...(data.timeDeltas ?? []));
    } else if (event.ph === "X") {
      db.prepare("insert into slices values (?, ?, ?, ?, ?, ?, ?)").run(artifact, event.pid, event.tid, event.name, event.cat ?? "", event.ts, event.dur ?? 0);
    } else if (event.ph === "M" && event.name === "thread_name") {
      db.prepare("insert into threads values (?, ?, ?, ?)").run(artifact, event.pid, event.tid, event.args?.name ?? "");
    }
  }
  for (const [id, profile] of profiles) insertProfile(db, `${artifact}#${id}`, artifact, "trace", profile);
}

function insertHeap(db: Database, artifact: string, heap: any) {
  const meta = heap.snapshot.meta;
  const nodeFields: string[] = meta.node_fields;
  const edgeFields: string[] = meta.edge_fields;
  const nodeTypes: string[] = meta.node_types[0];
  const edgeTypes: string[] = meta.edge_types[0];
  const strings: string[] = heap.strings;
  const [type, name, id, size, edges] = ["type", "name", "id", "self_size", "edge_count"].map((field) => nodeFields.indexOf(field));
  const [edgeType, edgeName, edgeTo] = ["type", "name_or_index", "to_node"].map((field) => edgeFields.indexOf(field));
  const insertNode = db.prepare("insert into heap_nodes values (?, ?, ?, ?, ?, ?, ?)");
  const insertEdge = db.prepare("insert into heap_edges values (?, ?, ?, ?, ?)");
  let edge = 0;
  for (let at = 0; at < heap.nodes.length; at += nodeFields.length) {
    const idx = at / nodeFields.length;
    const count = heap.nodes[at + edges];
    insertNode.run(artifact, idx, nodeTypes[heap.nodes[at + type]], strings[heap.nodes[at + name]], heap.nodes[at + id], heap.nodes[at + size], count);
    for (let n = 0; n < count; n++, edge += edgeFields.length) {
      const kind = edgeTypes[heap.edges[edge + edgeType]];
      const label = kind === "element" || kind === "hidden" ? String(heap.edges[edge + edgeName]) : strings[heap.edges[edge + edgeName]];
      insertEdge.run(artifact, idx, heap.edges[edge + edgeTo] / nodeFields.length, kind, label);
    }
  }
}

function load(file: string, dbPath: string) {
  let bytes: Uint8Array = readFileSync(file);
  if (bytes[0] === 0x1f && bytes[1] === 0x8b) bytes = Bun.gunzipSync(bytes);
  const json = JSON.parse(new TextDecoder().decode(bytes));
  const artifact = basename(file);
  const db = new Database(dbPath, { create: true });
  db.exec(SCHEMA);
  if (db.query("select 1 from profiles where artifact = ? union select 1 from heap_nodes where artifact = ? limit 1").get(artifact, artifact)) {
    die(`${dbPath} already holds ${artifact}. Rename the file or use a new database`);
  }
  db.transaction(() => {
    if (json.snapshot?.meta?.node_fields) insertHeap(db, artifact, json);
    else if (Array.isArray(json.nodes) && Array.isArray(json.samples)) insertProfile(db, artifact, artifact, "cpuprofile", json);
    else if (Array.isArray(json.traceEvents) || Array.isArray(json)) insertTrace(db, artifact, json.traceEvents ?? json);
    else die(`${file} is not a .cpuprofile, a Chrome trace or a .heapsnapshot`);
  })();
  for (const row of db.query("select profile, kind, samples, round(duration_ms) as ms from profiles where artifact = ?").all(artifact) as any[]) {
    console.log(`profile ${row.profile}: ${row.kind}, ${row.samples} samples over ${row.ms} ms`);
  }
  for (const table of ["slices", "threads", "heap_nodes", "heap_edges"]) {
    const { n } = db.query(`select count(*) as n from ${table} where artifact = ?`).get(artifact) as { n: number };
    if (n > 0) console.log(`${table}: ${n} rows`);
  }
}

function retainers(dbPath: string, objectId: number, artifact?: string) {
  const db = new Database(dbPath, { readonly: true });
  const matches = db.query("select artifact, idx from heap_nodes where id = ? and (? is null or artifact = ?)").all(objectId, artifact ?? null, artifact ?? null) as { artifact: string; idx: number }[];
  if (matches.length === 0) die(`no heap object @${objectId} in ${dbPath}`);
  if (matches.length > 1) die(`@${objectId} is in ${matches.map((m) => m.artifact).join(", ")}. Pick one with --artifact`);
  const [{ artifact: snapshot, idx: target }] = matches;
  const label = new Map<number, string>();
  for (const row of db.query("select idx, type, name, id, self_size from heap_nodes where artifact = ?").all(snapshot) as any[]) {
    label.set(row.idx, `${row.type} ${row.name.slice(0, 80)} @${row.id} (${row.self_size} B)`);
  }
  const out = new Map<number, { to: number; edge: string }[]>();
  for (const row of db.query("select from_idx, to_idx, type, name from heap_edges where artifact = ? and type != 'weak'").all(snapshot) as any[]) {
    if (!out.has(row.from_idx)) out.set(row.from_idx, []);
    out.get(row.from_idx)!.push({ to: row.to_idx, edge: `${row.type} ${row.name}` });
  }
  // A stack or handle-scope root holds an object only while code runs, so try a path without one first.
  const transient = new Set(
    (db.query("select idx from heap_nodes where artifact = ? and type = 'synthetic' and (name like '(Stack roots%' or name like '(Handle scope%')").all(snapshot) as { idx: number }[]).map((row) => row.idx),
  );
  const search = (skip: Set<number>) => {
    const via = new Map<number, { from: number; edge: string }>([[0, { from: -1, edge: "" }]]);
    for (let queue = [0], at = 0; at < queue.length && !via.has(target); at++) {
      for (const next of out.get(queue[at]) ?? []) {
        if (via.has(next.to) || skip.has(next.to)) continue;
        via.set(next.to, { from: queue[at], edge: next.edge });
        queue.push(next.to);
      }
    }
    return via;
  };
  let via = search(transient);
  if (!via.has(target)) via = search(new Set());
  if (!via.has(target)) {
    die(`the snapshot holds no strong path from the root to @${objectId}. Either the next GC frees it, or the runtime left the edge out, as Bun's snapshots do for Map entries`);
  }
  const chain: string[] = [];
  for (let at = target; at !== 0; at = via.get(at)!.from) chain.unshift(`  --[${via.get(at)!.edge}]--> ${label.get(at)}`);
  console.log([label.get(0), ...chain].join("\n"));
}

const [command, ...args] = process.argv.slice(2);
if (command === "load" && args.length === 2) load(args[0], args[1]);
else if (command === "retainers" && args.length >= 2) retainers(args[0], Number(args[1]), args[2] === "--artifact" ? args[3] : undefined);
else die("usage: artifact.ts load <file> <db> | retainers <db> <heap-object-id> [--artifact <name>]");
