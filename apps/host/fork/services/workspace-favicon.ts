import { sep } from "node:path";

import type { FileInfo } from "../../../../packages/protocol/protocol.ts";
import { openVerifiedUnderRoot, type FileSafetyPolicy } from "../../services/files/fs-safety.ts";

const MAX_WORKSPACES = 200;
const MAX_MANIFEST_BYTES = 1024 * 1024;

function field(value: unknown, key: string): unknown {
  return typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>)[key] : undefined;
}

function declared(root: string, file: string, policy: FileSafetyPolicy, parse: (text: string) => unknown, pick: (parsed: unknown) => unknown): string[] {
  try {
    const opened = openVerifiedUnderRoot(root, [file], "file", policy);
    if (opened === null) return [];
    try {
      if (opened.stat.size > MAX_MANIFEST_BYTES) return [];
      const bytes = Buffer.alloc(opened.stat.size);
      let offset = 0;
      while (offset < bytes.length) {
        const read = opened.handle.read(bytes, offset, bytes.length - offset, offset);
        if (read === 0) return [];
        offset += read;
      }
      const list = pick(parse(bytes.toString("utf8")));
      return Array.isArray(list) ? list.filter((entry): entry is string => typeof entry === "string") : [];
    } finally {
      opened.handle.close();
    }
  } catch {
    return [];
  }
}

/** Try the declared workspaces in order, keeping every icon read under the original verified root. */
export async function findWorkspaceFavicon(root: string, policy: FileSafetyPolicy, candidates: readonly string[], check: (candidate: string) => FileInfo | null): Promise<{ candidate: string; icon: FileInfo } | null> {
  const patterns = [
    ...declared(root, "package.json", policy, JSON.parse, (manifest) => field(field(manifest, "workspaces"), "packages") ?? field(manifest, "workspaces")),
    ...declared(root, "pnpm-workspace.yaml", policy, Bun.YAML.parse, (manifest) => field(manifest, "packages")),
  ].map((pattern) => pattern.trim().replace(/^(?:\.\/)+/, "").replace(/\/+$/, ""));
  const excluded = patterns.filter((pattern) => pattern.startsWith("!")).map((pattern) => new Bun.Glob(pattern.slice(1).replace(/^(?:\.\/)+/, "")));
  const seen = new Set<string>();
  for (const pattern of patterns) {
    if (pattern === "" || pattern.startsWith("!") || pattern.startsWith("/") || pattern.split("/").includes("..")) continue;
    let matches: string[];
    try { matches = (await Array.fromAsync(new Bun.Glob(pattern).scan({ cwd: root, onlyFiles: false }))).sort(); } catch { continue; }
    for (const match of matches) {
      const parts = match.split(sep);
      if (parts.includes("node_modules") || excluded.some((glob) => glob.match(match))) continue;
      let opened;
      try { opened = openVerifiedUnderRoot(root, parts, "directory", policy); } catch { continue; }
      if (opened === null) continue;
      opened.handle.close();
      if (seen.has(opened.path)) continue;
      seen.add(opened.path);
      for (const name of candidates) {
        const candidate = `${parts.join("/")}/${name}`;
        const icon = check(candidate);
        if (icon !== null) return { candidate, icon };
      }
      if (seen.size === MAX_WORKSPACES) return null;
    }
  }
  return null;
}
