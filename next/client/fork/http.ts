import { createHostHttp } from "@ovis/sdk/host-http";
import { fetch } from "../way.ts";

export const http = createHostHttp({ fetch });
export const { getJson, sendJson } = http;
