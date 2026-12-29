import { ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";
import { TOOL } from "../parts.tsx";
import { HOME } from "../way.ts";
import { BTN } from "../buttons.ts";

export function PlaceTitle({ title, children }: { title: string; children?: ReactNode }) {
  return <header className="flex min-h-11 items-center gap-2 border-b border-line bg-chrome px-2 pt-safe"><a href={`${HOME}/`} className={`${TOOL} sm:hidden`} aria-label="Back"><ArrowLeft size={18} /></a><h2 className="min-w-0 flex-1 truncate font-semibold">{title}</h2>{children}</header>;
}

export function PlaceReadFailed({ words, onRetry }: { words: string; onRetry: () => void }) {
  return <div className="flex flex-wrap items-center gap-3 p-3" role="alert">{words}<button type="button" className={BTN} onClick={onRetry}>Retry</button></div>;
}

export function PlaceLoading({ label, className }: { label: string; className?: string }) {
  return <p role="status" className={`p-3 text-dim ${className ?? ""}`}>{label}</p>;
}
