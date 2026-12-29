import { createHostClient } from "@ovis/sdk/host";
import { fetch } from "../way.ts";

export const { http: { getJson, sendJson }, workspaces } = createHostClient({ fetch });
