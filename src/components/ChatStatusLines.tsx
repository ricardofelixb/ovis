import { useT } from "../lib/i18n.ts";
import { useVisibleAnimation } from "../lib/visibleAnimation.ts";
import { offersRetry, type UserFailure } from "../lib/userError.ts";
import { ElapsedBadge } from "./ChatWork.tsx";
import { WorkingMark } from "./WorkingSpark.tsx";

export function ChatActivityLine({ className, reserved, label, elapsed = false, startedAt = null }: { className: string; reserved: boolean; label: string; elapsed?: boolean; startedAt?: string | null }) {
  const visibleRef = useVisibleAnimation(!reserved);
  return <p ref={visibleRef} className={`${className} chat-activity-line`} role="status" aria-hidden={reserved || undefined}>
    <WorkingMark prefix="chat-activity" />
    <span className="chat-activity-dot" aria-hidden="true" />
    <span className="chat-activity-text">{label}</span>
    {elapsed && !reserved && <ElapsedBadge startTs={startedAt} />}
  </p>;
}

export function FailureLine({ action, failure, onRetry }: { action: string; failure: UserFailure; onRetry: () => void }) {
  const t = useT();
  const slow = failure.kind === "slow";
  const line = slow ? t("The PC isn't responding") : failure.cause === null ? action : `${action} · ${failure.cause}`;
  return <div className="chat-inline-error chat-failure" role="alert">
    <span className="chat-failure-line">{line}</span>
    {offersRetry(failure) && <button type="button" className="btn chat-failure-retry" onClick={onRetry}>{t("Try again")}</button>}
    {(failure.advice !== null || failure.detail !== null) && <details className="chat-failure-details">
      <summary>{t("Details")}</summary>
      {failure.advice !== null && <p>{failure.advice}</p>}
      {failure.detail !== null && <code>{failure.detail}</code>}
    </details>}
  </div>;
}
