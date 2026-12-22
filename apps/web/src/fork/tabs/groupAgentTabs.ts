import type { HerdrPane, HerdrTab } from "../../../../../packages/protocol/protocol.ts";
import { herdrTabBoundary, movedTabOrder } from "../../lib/tabOrder.ts";

type Tab = Pick<HerdrTab, "tab_id" | "workspace_id">;
type Pane = Pick<HerdrPane, "pane_id" | "tab_id" | "workspace_id" | "parent_pane_id">;

/**
 * Presentation only: a job agent's tab (a pane whose `parent_pane_id` is in another tab of the workspace) is hidden
 * from the strip and counted on its visible parent, whose menu lists its panes (`folded`). Tabs, IDs and order stay
 * authoritative.
 */
export function groupAgentTabs<T extends Tab, P extends Pane>(tabs: readonly T[], panes: readonly P[], enabled: boolean, renaming?: string, pinned?: ReadonlySet<string>) {
  const byId = new Map(tabs.map((tab) => [tab.tab_id, tab]));
  const byPane = new Map(panes.map((pane) => [pane.pane_id, pane]));
  const parents = new Map<string, string>();
  if (enabled) for (const pane of panes) {
    const child = byId.get(pane.tab_id);
    const parent = pane.parent_pane_id ? byPane.get(pane.parent_pane_id) : undefined;
    if (child && parent && byId.has(parent.tab_id) && parent.tab_id !== child.tab_id && child.tab_id !== renaming && !pinned?.has(child.tab_id)
      && pane.workspace_id === parent.workspace_id && child.workspace_id === parent.workspace_id
      && byId.get(parent.tab_id)?.workspace_id === child.workspace_id) parents.set(child.tab_id, parent.tab_id);
  }
  const parentOf = new Map<string, string>();
  for (const tab of tabs) {
    const seen = new Set([tab.tab_id]);
    let root = tab.tab_id;
    while (parents.has(root)) {
      root = parents.get(root)!;
      if (seen.has(root)) break;
      seen.add(root);
    }
    // Cycles (including their descendants) have no visible root; keep them ordinary.
    if (!parents.has(root) && root !== tab.tab_id) parentOf.set(tab.tab_id, root);
  }
  const children = new Map<string, T[]>();
  const append = (parent: string, into: T[]): void => {
    for (const tab of tabs) if (parents.get(tab.tab_id) === parent && parentOf.has(tab.tab_id)) {
      into.push(tab);
      append(tab.tab_id, into);
    }
  };
  const visible = tabs.filter((tab) => !parentOf.has(tab.tab_id));
  for (const tab of visible) {
    const own: T[] = [];
    append(tab.tab_id, own);
    if (own.length) children.set(tab.tab_id, own);
  }
  // every pane of the hidden tabs, the job agents and any other pane sharing their tab, so none is out of reach
  const folded = new Map([...children].map(([parent, own]) => [parent, own.flatMap((tab) => panes.filter((pane) => pane.tab_id === tab.tab_id))]));
  return { tabs: visible, children, folded, parentOf };
}

/** In a folded row, stop beside the visible neighbour crossed instead of passing its hidden jobs. */
export function groupedTabBoundary(order: readonly string[], drawn: readonly string[], lead: number, id: string, boundary: number, still = 0): number | null {
  const source = drawn.indexOf(id);
  if (order.length === drawn.length || source < lead) return herdrTabBoundary(order, drawn, lead, id, boundary, still);
  const moved = movedTabOrder(drawn, id, boundary);
  if (moved === null) return null;
  const target = moved.indexOf(id);
  if ((source < lead) !== (target < lead)) return null;
  const right = target > source;
  const neighbour = drawn[target]!;
  return order.indexOf(neighbour) + (right ? 1 : 0);
}
