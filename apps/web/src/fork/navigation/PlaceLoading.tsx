import { Skeleton } from "../../components/Skeleton.tsx";
import { useT } from "../../lib/i18n.ts";
import { skeletonRows } from "../../lib/skeleton.ts";

const ROWS = 6;

/** A place's list before its first read: rows with a title and the line under it, where the real ones will be, under a
    section's head when the list has them. */
export function PlaceRowsLoading({ label, headed = false }: { label: string; headed?: boolean }) {
  return <div role="status">
    <span className="visually-hidden">{label}</span>
    {headed && <div className="fork-place-head-loading" aria-hidden="true"><Skeleton width="short" /></div>}
    <ul className="fork-github-list" aria-hidden="true">{skeletonRows(ROWS).map((width, index) => <li key={index} className="fork-github-row">
      <div className="fork-place-row-loading">
        <span className="fork-github-row-title"><Skeleton width={width} /></span>
        <span className="fork-github-row-sub"><Skeleton width="short" /></span>
      </div>
    </li>)}</ul>
  </div>;
}

/** Text before it is read: a note, a pull request's description. */
export function PlaceTextLoading({ label, className }: { label: string; className?: string }) {
  return <div role="status" className={className}>
    <span className="visually-hidden">{label}</span>
    <div className="fork-place-text-loading" aria-hidden="true">{skeletonRows(ROWS).map((width, index) => <Skeleton key={index} width={width} />)}</div>
  </div>;
}

/** A first read that failed: why, and another try. */
export function PlaceReadFailed({ words, onRetry }: { words: string; onRetry(this: void): void }) {
  const t = useT();
  return <div className="fork-place-failed" role="alert">
    <p>{words}</p>
    <button type="button" className="btn" onClick={onRetry}>{t("Try again")}</button>
  </div>;
}
