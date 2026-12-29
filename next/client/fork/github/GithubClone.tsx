import { useEffect, useId, useState } from "react";

import type { GithubClonePlace, GithubPull } from "../../../../packages/protocol/github.ts";
import { ApiError } from "@ovis/sdk/host";
import { createWorkspacesRequests } from "@ovis/sdk/host-workspaces";
import { getJson, http, sendJson } from "../http.ts";
import { t } from "./words.ts";
import { BTN, BTN_PRIMARY } from "../../buttons.ts";
import { INPUT } from "../../settings-parts.tsx";
import { Window } from "../../window.tsx";

const workspaces = createWorkspacesRequests(http);

const { createWorkspace } = workspaces;

/** Kept per device: the folder the last clone went into, which the next one is suggested in. */
const PARENT_KEY = "ovis:fork-github-clone-parent";
const savedParent = (): string | null => { try { return localStorage.getItem(PARENT_KEY); } catch { return null; } };
const parentOf = (shown: string): string => shown.slice(0, Math.max(shown.lastIndexOf("/"), 1));

const placeOf = (repository: string, path: string | null): Promise<GithubClonePlace> => {
  const query = new URLSearchParams({ repo: repository, ...path === null ? { parent: savedParent() ?? "" } : { path } });
  return getJson<GithubClonePlace>(`/api/fork/github/clone?${query}`, { cache: "no-store" });
};

/**
 * Where a repository that is on no workspace yet is cloned: a folder in the home folder, suggested
 * from the last one used, checked as it is typed. A checkout of the repository already there is
 * opened as it is; something else there is never written over. Answers the workspace it opened.
 */
export function GithubCloneDialog({ pull, onOpened, onClose }: { pull: GithubPull; onOpened(this: void, workspaceId: string): void; onClose(this: void): void }) {
  const form = useId();
  const [text, setText] = useState<string | null>(null);
  const [place, setPlace] = useState<GithubClonePlace | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // the suggestion first, then the folder as typed, a moment after the last key
  useEffect(() => {
    let cancelled = false;
    const timer = window.setTimeout(() => {
      placeOf(pull.repository, text).then(
        (next) => { if (cancelled) return; setPlace(next); setProblem(null); if (text === null) setText(next.shown); },
        (reason: unknown) => { if (!cancelled) { setPlace(null); setProblem(reason instanceof ApiError ? reason.detail : t("Could not check that folder")); } },
      );
    }, text === null ? 0 : 250);
    return () => { cancelled = true; window.clearTimeout(timer); };
  }, [pull.repository, text]);

  const current = place !== null && place.shown === text?.trim();
  const go = async (): Promise<void> => {
    if (!current || place.state === "taken" || busy) return;
    setBusy(true); setProblem(null);
    try {
      const { path } = await (await sendJson("/api/fork/github/clone", "POST", { repo: pull.repository, account: pull.account ?? "", path: place.path })).json() as { path: string };
      try { localStorage.setItem(PARENT_KEY, parentOf(place.shown)); } catch { /* private mode */ }
      const { workspace_id } = await createWorkspace({ cwd: path, label: pull.repository.split("/")[1] ?? null });
      onOpened(workspace_id);
    } catch (reason) {
      setProblem(reason instanceof ApiError ? reason.detail : t("Could not clone the repository"));
      setBusy(false);
    }
  };

  const status = place === null || !current ? null
    : place.state === "same" ? t("{repo} is already here; it opens as it is.", { repo: pull.repository })
    : place.state === "taken" ? t("Something else is in this folder. Choose another.")
    : null;
  return (
    <Window title={t("Clone {repo}", { repo: pull.repository })} busy={busy} onClose={onClose} foot={<>
      <button type="button" className={BTN} disabled={busy} onClick={onClose}>{t("Cancel")}</button>
      <button type="submit" form={form} className={BTN_PRIMARY} disabled={busy || !current || place.state === "taken"}>
        {busy ? t("Cloning…") : place?.state === "same" && current ? t("Open and checkout") : t("Clone and checkout")}
      </button>
    </>}>
      <form id={form} className="flex min-h-0 flex-col gap-2 overflow-y-auto px-5 pt-1 pb-5" onSubmit={(event) => { event.preventDefault(); void go(); }}>
        <label className="flex flex-col gap-1">
          <span>{t("Folder")}</span>
          <input autoFocus className={INPUT} autoComplete="off" spellCheck={false} dir="ltr" disabled={busy} value={text ?? ""} placeholder="~/Projects"
            onChange={(event) => setText(event.target.value)} />
          <span className="text-dim">{pull.account ? t("Cloned as {account}", { account: pull.account }) : null}</span>
        </label>
        {status !== null && <p className={place?.state === "taken" ? "text-blocked" : "text-dim"} role="status">{status}</p>}
        {problem !== null && <p className="text-blocked" role="alert">{problem}</p>}
      </form>
    </Window>
  );
}
