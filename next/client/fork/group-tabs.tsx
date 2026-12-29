import { SquareTerminal } from "lucide-react";
import type { ReactNode } from "react";
import type { Pane, Tab } from "../../protocol/v1.ts";
import { type Choice, More } from "../more.tsx";
import type { PcView } from "../pc.ts";
import { linkTo } from "../pcs.ts";
import { t } from "../words.ts";
import { useDeviceChoices } from "./device-choices.ts";

interface Drawn { tab: Tab; ids: readonly string[]; on: boolean; pinned: boolean; panes: Pane[] }

/** The tab each job agent's tab goes under: the one holding its pane's parent. Cycles stay in sight. */
export function parentTabs(tabs: readonly Drawn[], renaming: string | null): Map<string, string> {
  const holds = new Map(tabs.flatMap(({ tab, ids }) => ids.map((id) => [id, tab.id] as const)));
  const parents = new Map<string, string>();
  for (const { tab, panes, pinned } of tabs) {
    const parent = panes.map((pane) => pane.parent && holds.get(pane.parent)).find((over) => over && over !== tab.id);
    if (parent && !pinned && renaming !== `tab:${tab.id}`) parents.set(tab.id, parent);
  }
  const roots = new Map<string, string>();
  for (const { tab } of tabs) {
    const seen = new Set([tab.id]);
    let root = tab.id;
    while (parents.has(root) && !seen.has(parents.get(root)!)) seen.add(root = parents.get(root)!);
    if (!parents.has(root) && root !== tab.id) roots.set(tab.id, root);
  }
  return roots;
}

/** Leaves the job agents' tabs out of the strip: the tab above them counts them and lists their panes. */
export function useFoldedTabs<T extends Drawn>(tabs: T[], renaming: string | null): (T & { folded: Pane[] })[] {
  const roots = useDeviceChoices().foldSubAgents ? parentTabs(tabs, renaming) : new Map<string, string>();
  return tabs.flatMap((one) => {
    if (roots.has(one.tab.id)) return [];
    const under = tabs.filter(({ tab }) => roots.get(tab.id) === one.tab.id);
    return [{ ...one, on: one.on || under.some(({ on }) => on), folded: under.flatMap(({ panes }) => panes) }];
  });
}

export function FoldCount({ pc, panes, shown }: { pc: PcView; panes: readonly Pane[]; shown: string }): ReactNode {
  const jobs = panes.filter((pane) => pane.parent !== undefined).length;
  if (panes.length === 0) return null;
  const choices = panes.map((pane): Choice => ({ id: pane.id, icon: SquareTerminal, label: pane.title, on: pane.id === shown, href: linkTo(pc, pane.id), replace: true }));
  return <span className="flex-none"><More label={t.moreTabs(panes.length)} choices={choices} trigger={<>+{jobs}</>} look="flex h-6.5 flex-none items-center rounded-sm px-1 text-xs text-dim tabular-nums hover:bg-hover hover:text-strong touch:h-11" /></span>;
}
