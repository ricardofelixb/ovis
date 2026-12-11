export const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json; charset=utf-8", ...headers } });
export const noStore = (body: unknown, status = 200) => json(body, status, { "cache-control": "no-store" });
export const noContent = () => new Response(null, { status: 204 });
export const error = (code: string, message: string, status: number) => json({ error: { code, message } }, status);
export const readOnly = () => error("read_only", "this device can only watch", 403);
