import { go } from "../../go.ts";
import { HOME } from "../../way.ts";
import { deviceChoices } from "../device-choices.ts";

const PULL_LINK = /^https:\/\/github\.com\/([\w.-]+\/[\w.-]+)\/pull\/(\d+)\/?(?:[?#]|$)/i;

export const pullPath = (repository: string, number: number): string => `${HOME}/github/${repository}/${number}`;

/** With Pull requests on, a plain press on a link to one opens its page here. A link marked `data-github-external` keeps to GitHub. */
export function openPullLinksHere(): void {
  document.addEventListener("click", (event) => {
    const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("a[href]") : null;
    const named = link === null || link.dataset.githubExternal !== undefined ? null : PULL_LINK.exec(link.href);
    if (!named || !deviceChoices().pullRequests || event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    event.stopPropagation();
    go(pullPath(named[1]!, Number(named[2])));
  }, true);
}
