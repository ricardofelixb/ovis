import { afterEach, expect, it } from "bun:test";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { selectUnitFiles, unitShard } from "./fork-unit-shard.ts";

const roots: string[] = [];
afterEach(() => { for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true }); });
function fixture(files: Record<string, string>): string {
  const root = mkdtempSync(join(tmpdir(), "fork-unit-"));
  roots.push(root);
  for (const [name, content] of Object.entries(files)) {
    const path = join(root, name);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, content);
  }
  return root;
}

it("uses upstream's unit file boundary, including Copilot, with no hidden exclusions", () => {
  const unit = ["apps/web/src/a.test.tsx", "server/a.test.ts", "scripts/a.test.ts", "apps/host/agents/copilot/a.test.ts", "apps/host/integrations/a.test.ts", "apps/telemetry/a.test.ts", "apps/push-relay/a.test.ts", "apps/relay/a.test.ts", "apps/cli/a.test.ts", "next/src/a.test.tsx", "packages/protocol/a.test.ts"];
  const integration = ["apps/host/a.contract.test.ts", "apps/host/services/updates/updater.test.ts", "apps/host/herdr/a.test.ts", "apps/host/pty/a.test.ts"];
  const root = fixture(Object.fromEntries([...unit, ...integration, "apps/tui/stale.test.ts", "shared/stale.test.ts", "other/a.test.ts", "apps/web/src/not-a-test.ts", "src/stale.test.tsx"].map((name) => [name, ""])));
  expect(selectUnitFiles(root)).toEqual(unit.sort());
});

it("fetches every release fixture used by upstream's unit tests", () => {
  const refs = (workflow: string) => readFileSync(resolve(import.meta.dir, "../.github/workflows", workflow), "utf8")
    .match(/refs\/tags\/(v\d+\.\d+\.\d+):refs\/tags\/\1\b/g) ?? [];
  const upstream = refs("ci.yml");
  expect(upstream.length).toBeGreaterThan(0);
  const fork = new Set(refs("fork-ci.yml"));
  expect([...new Set(upstream)].filter((ref) => !fork.has(ref))).toEqual([]);
});

it("splits the sorted list deterministically and covers every file exactly once", () => {
  const files = Array.from({ length: 19 }, (_, index) => `src/${index}.test.ts`);
  const shards = [1, 2, 3, 4].map((index) => unitShard(files, `${index}/4`));
  expect(shards.map((shard) => shard.length)).toEqual([5, 5, 5, 4]);
  expect(shards.flat().sort()).toEqual([...files].sort());
  expect(new Set(shards.flat()).size).toBe(files.length);
  expect(unitShard([...files].reverse(), "2/4")).toEqual(shards[1]!);
});

it.each(["0/4", "5/4", "1/0", "1.5/4", "bad", "1/Infinity"])("rejects invalid shard %s", (shard) => {
  expect(() => unitShard(["src/a.test.ts"], shard)).toThrow("shard");
});

it("runs each file in isolation and propagates a failed file", () => {
  const root = fixture({
    "apps/web/src/pass.test.ts": 'import {expect,it} from "bun:test"; it("unit mode",()=>expect(process.env.HERDR_TEST_MODE).toBe("unit"));',
    "apps/web/src/fail.test.ts": 'import {expect,it} from "bun:test"; it("failure is not hidden",()=>expect(1).toBe(2));',
    "apps/web/src/empty.test.ts": "process.exit(0);"
  });
  const result = Bun.spawnSync([process.execPath, resolve(import.meta.dir, "fork-unit-shard.ts"), "--shard", "1/1"], {
    cwd: root, env: { ...process.env, UNIT_TEST_WORKERS: "2" }, stdout: "pipe", stderr: "pipe",
  });
  expect(result.exitCode).toBe(1);
  expect(result.stdout.toString()).toContain("FAILED apps/web/src/fail.test.ts");
  expect(result.stdout.toString()).toContain("FAILED apps/web/src/empty.test.ts");
  expect(result.stdout.toString()).not.toContain("FAILED apps/web/src/pass.test.ts");
});
