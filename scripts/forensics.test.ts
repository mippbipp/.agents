import { afterEach, expect, test } from "bun:test";
import { Database } from "bun:sqlite";
import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const SCRIPTS = resolve(import.meta.dir, "../skills/mippmap/forensics/scripts");
const LIVE = resolve(import.meta.dir, "../skills/mippmap/stacks/typescript-best-practices/scripts/live.ts");
const dirs: string[] = [];
const children: { kill: () => void }[] = [];

afterEach(() => {
  for (const child of children.splice(0)) child.kill();
  for (const dir of dirs.splice(0)) rmSync(dir, { force: true, recursive: true });
});

function work() {
  const dir = mkdtempSync(join(tmpdir(), "forensics-test-"));
  dirs.push(dir);
  return dir;
}

function run(cwd: string, ...args: string[]) {
  const result = Bun.spawnSync(args, { cwd });
  return { code: result.exitCode, err: result.stderr.toString(), out: result.stdout.toString() };
}

// A program with one hot function, one cold one, and 300 `Leaky` objects held by a module-level Map.
const PROGRAM = `
class Leaky { constructor() { this.buf = "x".repeat(100) } }
const sessions = new Map();
function hot() { let s = 0; for (let i = 0; i < 3e6; i++) s += Math.sqrt(i); return s }
function cold() { let s = 0; for (let i = 0; i < 1e5; i++) s += i; return s }
globalThis.sessions = sessions;
`;

test("load reads a Node .cpuprofile, and self_time puts the hot function first", () => {
  const dir = work();
  writeFileSync(join(dir, "app.cjs"), `${PROGRAM}for (let i = 0; i < 30; i++) { hot(); cold() }\n`);
  expect(run(dir, "node", "--cpu-prof", "--cpu-prof-name=app.cpuprofile", "app.cjs").code).toBe(0);
  const loaded = run(dir, "bun", join(SCRIPTS, "artifact.ts"), "load", "app.cpuprofile", "f.db");
  expect(loaded.code).toBe(0);
  expect(loaded.out).toContain("profile app.cpuprofile: cpuprofile");

  const db = new Database(join(dir, "f.db"), { readonly: true });
  const top = db.query("select function, line from self_time where function not like '(%' limit 1").get() as any;
  expect(top).toEqual({ function: "hot", line: 4 });
  const total = db.query("select pct from total_time where function = '(root)'").get() as any;
  expect(total.pct).toBe(100);
});

test("load reads the profile inside a gzipped Chrome trace, and refuses to load the same file twice", () => {
  const dir = work();
  const frame = (id: number, functionName: string, parent?: number) => ({ callFrame: { functionName, url: "app.js", lineNumber: id, columnNumber: 0 }, id, parent });
  const trace = {
    traceEvents: [
      { name: "thread_name", ph: "M", pid: 1, tid: 2, args: { name: "CrRendererMain" } },
      { name: "Profile", ph: "P", pid: 1, tid: 2, id: "0x1", args: { data: { startTime: 0 } } },
      { name: "ProfileChunk", ph: "P", pid: 1, tid: 2, id: "0x1", args: { data: { cpuProfile: { nodes: [frame(1, "(root)"), frame(2, "render", 1)], samples: [2, 2, 2] }, timeDeltas: [0, 1000, 1000] } } },
      { name: "ProfileChunk", ph: "P", pid: 1, tid: 2, id: "0x1", args: { data: { cpuProfile: { nodes: [frame(3, "paint", 2)], samples: [3] }, timeDeltas: [1000] } } },
      { name: "Layout", ph: "X", pid: 1, tid: 2, ts: 10, dur: 4000 },
    ],
  };
  writeFileSync(join(dir, "trace.json.gz"), Bun.gzipSync(new TextEncoder().encode(JSON.stringify(trace))));
  expect(run(dir, "bun", join(SCRIPTS, "artifact.ts"), "load", "trace.json.gz", "f.db").code).toBe(0);

  const db = new Database(join(dir, "f.db"), { readonly: true });
  expect(db.query("select samples from profiles").get()).toEqual({ samples: 4 });
  expect(db.query("select function, pct from total_time where function = 'render'").get()).toEqual({ function: "render", pct: 100 });
  expect(db.query("select slices.name as name, dur_us from slices join threads using (artifact, pid, tid) where threads.name = 'CrRendererMain'").get()).toEqual({ name: "Layout", dur_us: 4000 });
  db.close();

  const again = run(dir, "bun", join(SCRIPTS, "artifact.ts"), "load", "trace.json.gz", "f.db");
  expect(again.code).toBe(1);
  expect(again.err).toContain("already holds trace.json.gz");
});

test("retainers follows a leaked object back to the global that holds it", () => {
  const dir = work();
  writeFileSync(join(dir, "app.cjs"), `${PROGRAM}for (let i = 0; i < 300; i++) sessions.set(i, new Leaky());\nrequire("v8").writeHeapSnapshot("app.heapsnapshot");\n`);
  expect(run(dir, "node", "app.cjs").code).toBe(0);
  expect(run(dir, "bun", join(SCRIPTS, "artifact.ts"), "load", "app.heapsnapshot", "f.db").code).toBe(0);

  const db = new Database(join(dir, "f.db"), { readonly: true });
  expect(db.query("select count from heap_classes where type = 'object' and name = 'Leaky'").get()).toEqual({ count: 300 });
  const { id } = db.query("select id from heap_nodes where type = 'object' and name = 'Leaky' limit 1").get() as any;
  const chain = run(dir, "bun", join(SCRIPTS, "artifact.ts"), "retainers", "f.db", String(id));
  expect(chain.code).toBe(0);
  expect(chain.out).toContain("--[property sessions]--> object Map");
  expect(chain.out.trim().split("\n").at(-1)).toContain(`object Leaky @${id}`);
});

test("retainers follows only strong references", () => {
  const dir = work();
  // Root 0 holds node 1 through a weak edge and node 2 through a property.
  const snapshot = {
    snapshot: { meta: { node_fields: ["type", "name", "id", "self_size", "edge_count"], node_types: [["synthetic", "object"]], edge_fields: ["type", "name_or_index", "to_node"], edge_types: [["property", "weak"]] } },
    nodes: [0, 0, 1, 0, 2, 1, 1, 3, 16, 0, 1, 2, 5, 16, 0],
    edges: [1, 3, 5, 0, 3, 10],
    strings: ["(root)", "WeakOnly", "Held", "held"],
  };
  writeFileSync(join(dir, "weak.heapsnapshot"), JSON.stringify(snapshot));
  expect(run(dir, "bun", join(SCRIPTS, "artifact.ts"), "load", "weak.heapsnapshot", "f.db").code).toBe(0);
  expect(run(dir, "bun", join(SCRIPTS, "artifact.ts"), "retainers", "f.db", "5").out).toContain("--[property held]--> object Held @5");
  const weak = run(dir, "bun", join(SCRIPTS, "artifact.ts"), "retainers", "f.db", "3");
  expect(weak.code).toBe(1);
  expect(weak.err).toContain("no strong path");
});

test("live.ts attaches to a running Node process, captures from it, and closes the inspector it opened", async () => {
  const dir = work();
  writeFileSync(join(dir, "server.cjs"), `${PROGRAM}let n = 0;\nsetInterval(() => { sessions.set(n++, new Leaky()); hot() }, 5);\n`);
  const server = Bun.spawn(["node", "server.cjs"], { cwd: dir, stderr: "pipe" });
  children.push(server);
  await Bun.sleep(500);
  const live = (...args: string[]) => run(dir, "bun", LIVE, args[0], String(server.pid), ...args.slice(1));

  expect(Number(live("eval", "sessions.size").out)).toBeGreaterThan(0);
  expect(live("stack").out).toContain("server.cjs");
  expect(live("profile", "1", "live.cpuprofile").code).toBe(0);
  expect(live("heap", "live.heapsnapshot").code).toBe(0);
  expect(existsSync(join(dir, "live.heapsnapshot"))).toBe(true);
  expect(run(dir, "bun", join(SCRIPTS, "artifact.ts"), "load", "live.cpuprofile", "f.db").code).toBe(0);
  const db = new Database(join(dir, "f.db"), { readonly: true });
  expect(db.query("select 1 from self_time where url like '%server.cjs'").get()).toBeTruthy();

  await Bun.sleep(300);
  const listening = await fetch("http://127.0.0.1:9229/json/list").then(
    (response) => response.json() as Promise<{ webSocketDebuggerUrl: string }[]>,
    () => [],
  );
  expect(listening).toHaveLength(0);
});

test("live.ts refuses to signal a process that isn't Node, and leaves it running", async () => {
  const dir = work();
  const bun = Bun.spawn(["bun", "-e", "setInterval(() => {}, 1000)"], { cwd: dir });
  children.push(bun);
  await Bun.sleep(300);
  const result = run(dir, "bun", LIVE, "eval", String(bun.pid), "1");
  expect(result.code).toBe(1);
  expect(result.err).toContain("not node");
  expect(bun.killed || bun.exitCode !== null).toBe(false);
}, 15000);
