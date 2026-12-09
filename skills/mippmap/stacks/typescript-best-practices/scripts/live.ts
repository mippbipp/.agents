#!/usr/bin/env bun

// Attaches to a running Node process through its inspector and captures from it, without restarting it.
//
//   live.ts eval <pid> <expression>                 prints the expression's value, evaluated in the process
//   live.ts profile <pid> <seconds> <out.cpuprofile>
//   live.ts heap <pid> <out.heapsnapshot>
//   live.ts stack <pid>                             pauses the process once, prints the JavaScript stack, resumes
//
// When the process has no inspector open, this sends it SIGUSR1 to open one, and closes it again afterward. It refuses
// any process whose executable isn't node, because SIGUSR1 kills one that doesn't handle it.
// Load the files it writes with ~/.agents/skills/mippmap/forensics/scripts/artifact.ts.

import { readlinkSync, writeFileSync } from "node:fs";
import { basename } from "node:path";

const die = (message: string): never => {
  console.error(`live.ts: ${message}`);
  process.exit(1);
};

type Session = { send: (method: string, params?: object) => Promise<any>; on: (event: string, handle: (params: any) => void) => void; close: () => void };

function connect(url: string): Promise<Session> {
  const ws = new WebSocket(url);
  const waiting = new Map<number, { resolve: (value: any) => void; reject: (error: Error) => void }>();
  const handlers = new Map<string, ((params: any) => void)[]>();
  let id = 0;
  ws.onmessage = (event) => {
    const message = JSON.parse(String(event.data));
    for (const handle of handlers.get(message.method) ?? []) handle(message.params);
    const wait = waiting.get(message.id);
    if (wait === undefined) return;
    waiting.delete(message.id);
    if (message.error) wait.reject(new Error(message.error.message));
    else wait.resolve(message.result);
  };
  return new Promise((resolve, reject) => {
    ws.onerror = () => reject(new Error(`can't connect to ${url}`));
    ws.onopen = () =>
      resolve({
        send: (method, params = {}) =>
          new Promise((done, fail) => {
            waiting.set(++id, { resolve: done, reject: fail });
            ws.send(JSON.stringify({ id, method, params }));
          }),
        on: (event, handle) => handlers.set(event, [...(handlers.get(event) ?? []), handle]),
        close: () => ws.close(),
      });
  });
}

// Node opens its inspector on 9229, or the next free port when another process holds it.
async function findInspector(pid: number): Promise<string | undefined> {
  for (let port = 9229; port < 9249; port++) {
    const targets = await fetch(`http://127.0.0.1:${port}/json/list`).then((r) => r.json() as Promise<any[]>, () => []);
    for (const target of targets) {
      const session = await connect(target.webSocketDebuggerUrl).catch(() => undefined);
      if (session === undefined) continue;
      const { result } = await session.send("Runtime.evaluate", { expression: "process.pid" }).catch(() => ({ result: {} }));
      session.close();
      if (result.value === pid) return target.webSocketDebuggerUrl;
    }
  }
}

async function attach(pid: number): Promise<{ session: Session; opened: boolean }> {
  let url = await findInspector(pid);
  const opened = url === undefined;
  if (opened) {
    // SIGUSR1 kills any process that doesn't handle it, Bun included, so only Node gets it.
    let exe = "";
    try {
      exe = basename(readlinkSync(`/proc/${pid}/exe`));
    } catch {
      die(`can't read /proc/${pid}/exe. Is ${pid} running, and owned by you?`);
    }
    if (!exe.startsWith("node")) die(`${pid} runs ${exe}, not node. Only Node opens an inspector on SIGUSR1, and the signal would kill ${exe}`);
    try {
      process.kill(pid, "SIGUSR1");
    } catch {
      die(`can't signal ${pid}. Is it running, and owned by you?`);
    }
    for (let tries = 0; url === undefined && tries < 20; tries++) {
      await Bun.sleep(250);
      url = await findInspector(pid);
    }
  }
  if (url === undefined) die(`${pid} opened no inspector after SIGUSR1. It may run with --disable-sigusr1, or another inspector holds ports 9229 to 9248`);
  return { session: await connect(url!), opened };
}

async function main() {
  const [command, pidArg, ...rest] = process.argv.slice(2);
  const pid = Number(pidArg);
  if (!command || !Number.isInteger(pid)) die("usage: live.ts eval|profile|heap|stack <pid> ...");
  const { session, opened } = await attach(pid);
  try {
    if (command === "eval") {
      const { result, exceptionDetails } = await session.send("Runtime.evaluate", { expression: rest.join(" "), returnByValue: true, awaitPromise: true });
      if (exceptionDetails) die(exceptionDetails.exception?.description ?? exceptionDetails.text);
      console.log(typeof result.value === "string" ? result.value : JSON.stringify(result.value ?? result.description, null, 2));
    } else if (command === "profile") {
      const [seconds, out] = rest;
      if (!out) die("usage: live.ts profile <pid> <seconds> <out.cpuprofile>");
      await session.send("Profiler.enable");
      await session.send("Profiler.start");
      await Bun.sleep(Number(seconds) * 1000);
      const { profile } = await session.send("Profiler.stop");
      writeFileSync(out, JSON.stringify(profile));
      console.log(`${out}: ${profile.samples.length} samples`);
    } else if (command === "heap") {
      const [out] = rest;
      if (!out) die("usage: live.ts heap <pid> <out.heapsnapshot>");
      const chunks: string[] = [];
      session.on("HeapProfiler.addHeapSnapshotChunk", ({ chunk }) => chunks.push(chunk));
      await session.send("HeapProfiler.enable");
      await session.send("HeapProfiler.takeHeapSnapshot", { reportProgress: false });
      writeFileSync(out, chunks.join(""));
      console.log(out);
    } else if (command === "stack") {
      const scripts = new Map<string, string>();
      session.on("Debugger.scriptParsed", ({ scriptId, url }) => scripts.set(scriptId, url));
      const paused = new Promise<any>((resolve) => session.on("Debugger.paused", resolve));
      await session.send("Debugger.enable");
      await session.send("Debugger.pause");
      const { callFrames } = await paused;
      for (const frame of callFrames) {
        const url = frame.url || scripts.get(frame.location.scriptId) || "(unknown)";
        console.log(`${frame.functionName || "(anonymous)"} ${url}:${frame.location.lineNumber + 1}:${frame.location.columnNumber + 1}`);
      }
      await session.send("Debugger.resume");
    } else {
      die(`unknown command ${command}`);
    }
  } finally {
    // inspector.close() from inside a CDP call never answers, so it runs after this call returns.
    if (opened) await session.send("Runtime.evaluate", { expression: "setImmediate(() => process.getBuiltinModule('inspector').close())" }).catch(() => {});
    session.close();
  }
}

await main();
