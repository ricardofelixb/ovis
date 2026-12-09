import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { paneStorageId, type Machine } from "../../../shared/machines.ts";
import { DETACHED_CONVERSATION_WATCHES } from "../../../shared/conversation-watch.ts";
import { fetchPaneConversation } from "../../lib/api.ts";
import { useMachineId } from "../../lib/machineContext.tsx";
import { useMachineSessions } from "../../lib/machineSessionContext.tsx";
import { useSettings } from "../../lib/settings.ts";
import { speciesOf, type Species } from "./Pet.tsx";

const PROVIDER_PETS: ReadonlyMap<string, Species> = new Map([
  ["openai", "bot"], ["openai-codex", "bot"],
  ["anthropic", "crab"], ["claude-bridge", "crab"],
  ["google", "arch"], ["google-gemini-cli", "arch"], ["google-antigravity", "arch"], ["antigravity", "arch"],
]);
export const piProviderPet = (provider: string | null | undefined): Species | undefined => PROVIDER_PETS.get(provider ?? "");

const EMPTY: ReadonlyMap<string, Species> = new Map();
const PiPets = createContext(EMPTY);

type Target = [machineId: string, lifetime: string | undefined, panes: [paneId: string, session: string | undefined][]];
function petTargets(machines: readonly Machine[]): Target[] {
  return machines.filter((machine) => machine.state === "connected").sort((a, b) => a.id.localeCompare(b.id)).flatMap((machine) => {
    const panes = (machine.snapshot?.panes ?? []).filter((pane) => pane.agent === "pi").sort((a, b) => a.pane_id.localeCompare(b.pane_id));
    return panes.length === 0 ? [] : [[machine.id, machine.snapshot?.herdr_lifetime,
      panes.slice(0, DETACHED_CONVERSATION_WATCHES).map((pane) => [pane.pane_id, pane.agent_session?.value])]];
  });
}

/** One interest per Pi pane, on its PC's existing socket, shared by desks and all the avatar copies. */
export function PiPetModelsProvider({ machines, children }: { machines: readonly Machine[]; children: ReactNode }) {
  const { settings } = useSettings();
  const sessions = useMachineSessions();
  const targetsKey = JSON.stringify(settings.agentsView === "office" && settings.piPetsFollowModel ? petTargets(machines) : []);
  const [reading, setReading] = useState<{ key: string; pets: ReadonlyMap<string, Species> }>({ key: "[]", pets: EMPTY });
  useEffect(() => {
    const targets = JSON.parse(targetsKey) as Target[];
    setReading({ key: targetsKey, pets: EMPTY });
    if (sessions === null || targets.length === 0) return;
    const controller = new AbortController();
    const stops = targets.map(([machineId, , panes]) => {
      const session = sessions.get(machineId);
      const reads = new Map(panes.map(([id]) => [id, { inFlight: false, again: false, watched: false }]));
      let epoch = session.epoch;
      const refresh = async (id: string): Promise<void> => {
        const read = reads.get(id);
        if (!read || controller.signal.aborted) return;
        if (read.inFlight) { read.again = true; return; }
        read.inFlight = true;
        const at = session.epoch;
        try {
          const answer = await fetchPaneConversation(id, machineId, { prompts: 1, signal: controller.signal });
          if (controller.signal.aborted || at !== session.epoch) return;
          const species = answer.source === "pi-transcript" ? piProviderPet(answer.metadata?.provider) : undefined;
          const key = paneStorageId(machineId, id);
          setReading((old) => {
            if (old.key !== targetsKey || old.pets.get(key) === species) return old;
            const pets = new Map(old.pets);
            if (species === undefined) pets.delete(key); else pets.set(key, species);
            return { key: targetsKey, pets };
          });
        } catch { /* A failed read leaves the last verified pet until the next change. */ }
        finally {
          read.inFlight = false;
          if (read.again) { read.again = false; void refresh(id); }
        }
      };
      const connect = () => {
        const reconnected = epoch !== session.epoch;
        epoch = session.epoch;
        for (const [id, read] of reads) {
          if (reconnected) read.watched = false;
          if (!read.watched && session.socket.watchDetachedConversation(id, true)) {
            read.watched = true;
            void refresh(id);
          } else if (reconnected) void refresh(id);
        }
      };
      const off = session.on((message) => {
        if (message.type === "features" || message.type === "snapshot") connect();
        if (message.type === "conversation-changed") void refresh(message.pane_id);
      });
      // A PC without detached watches can still supply the initial model.
      connect();
      for (const [id, read] of reads) if (!read.watched) void refresh(id);
      session.connect();
      return () => {
        off();
        if (epoch === session.epoch) for (const [id, read] of reads) if (read.watched) session.socket.watchDetachedConversation(id, false);
      };
    });
    return () => { controller.abort(); stops.forEach((stop) => stop()); };
  }, [sessions, targetsKey]);
  return <PiPets.Provider value={reading.key === targetsKey ? reading.pets : EMPTY}>{children}</PiPets.Provider>;
}

export const usePiPets = () => useContext(PiPets);
export function officeSpecies(pets: ReadonlyMap<string, Species>, agent: string | null | undefined, machineId: string, paneId?: string | null): Species {
  return (agent === "pi" && paneId != null ? pets.get(paneStorageId(machineId, paneId)) : undefined) ?? speciesOf(agent);
}
export function useOfficeSpecies(agent: string, paneId?: string | null, machineId?: string): Species {
  const here = useMachineId();
  return officeSpecies(usePiPets(), agent, machineId ?? here, paneId);
}
