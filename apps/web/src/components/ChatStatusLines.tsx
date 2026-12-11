import { useVisibleAnimation } from "../lib/visibleAnimation.ts";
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
