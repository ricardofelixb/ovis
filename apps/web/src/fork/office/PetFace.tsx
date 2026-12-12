import type { AgentStatus } from "../../../../../packages/protocol/protocol.ts";
import { AgentMark } from "../../components/AgentMark.tsx";
import { agentGroup } from "../../lib/agentRoster.ts";
import { useSettings } from "../../lib/settings.ts";
import type { KnownStatus } from "../../lib/status.ts";
import { moodOf, Pet } from "./Pet.tsx";
import { useOfficeSpecies } from "./piPets.tsx";
import "./office.css";

/** With Pixel office chosen, an agent's harness pet stands for it everywhere. */
export const useOfficeFaces = (): boolean => useSettings().settings.agentsView === "office";

/**
 * A running agent's pet as at its desk, laptop or mug included, in the mood its desk shows (Office.tsx), as Pixel HQ's rows
 * draw duckMood: across the mark's slot, so a row, a tab or the droplet keeps its geometry (office.css).
 * Its species names the harness; it moves as at its desk in every mood, resting too, each
 * loop held still off screen (loop.ts), and an offline row dims it.
 */
type PetFaceProps = { agent: string; status?: KnownStatus | AgentStatus | undefined; paneId?: string | null; machineId?: string | undefined };
export function PetFace({ agent, status, paneId, machineId }: PetFaceProps) {
  const species = useOfficeSpecies(agent, paneId, machineId);
  return <span className="agent-pet">
    <Pet species={species} mood={moodOf(agentGroup(status))} />
  </span>;
}

/** What stands for a running agent: its pet in the office mode, else its harness mark. */
export function AgentFace({ size, ...face }: PetFaceProps & { size: number }) {
  return useOfficeFaces() ? <PetFace {...face} /> : <AgentMark agent={face.agent} size={size} />;
}
