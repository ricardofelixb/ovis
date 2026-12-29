import type { PullRequestChecks, PullRequestEntry } from "../../../../packages/protocol/protocol.ts";
import { t } from "./words.ts";

export function pullRequestWords() {
  const checks: Record<PullRequestChecks, string | null> = { passing: t("Checks passing"), failing: t("Checks failing"), pending: t("Checks running"), none: null };
  const reviews: Record<PullRequestEntry["review"], string | null> = { approved: t("Approved"), changes_requested: t("Changes requested"), review_required: t("Review required"), none: null };
  return { checks, reviews };
}
