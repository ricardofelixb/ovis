import { lazy, useEffect, useState, type ComponentProps } from "react";
import { LazySurface } from "../../components/LazySurface.tsx";
import { useSettings } from "../../lib/settings.ts";

const Office = lazy(() => import("./Office.tsx").then(({ ForkAgentsOffice }) => ({ default: ForkAgentsOffice })));

export function ForkAgentsOffice(props: ComponentProps<typeof Office>) {
  const on = useSettings().settings.agentsView === "office";
  const [visited, setVisited] = useState(on);
  useEffect(() => { if (on) setVisited(true); }, [on]);
  if (!on && !visited) return <>{props.children}</>;
  return <LazySurface mode="page"><Office {...props} /></LazySurface>;
}
