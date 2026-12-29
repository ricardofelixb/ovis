/**
 * Follow Omarchy: the page drawn in the Omarchy theme of the device it runs on. That device's theme-set hook sends its
 * colors.toml to the server (scripts/omarchy-theme-hook.sh), which tells it to this browser on the PC event stream; a
 * browser on any other device is told none and keeps the chosen theme. Drawn as a theme somebody brought (own-theme.css).
 */
import { omarchyTheme, type OmarchyTheme } from "../../../packages/protocol/omarchy-theme.ts";
import { brought, paint, subscribeSettings } from "../settings.ts";
import { deviceChoices } from "./device-choices.ts";

const rgb = (color: string): number[] => [1, 3, 5].map((at) => parseInt(color.slice(at, at + 2), 16));
const hex = (channels: number[]): string => `#${channels.map((value) => Math.round(value).toString(16).padStart(2, "0")).join("")}`;
/** `from` moved `amount` of the way to `to` */
const mix = (from: string, to: string, amount: number): string => {
  const target = rgb(to);
  return hex(rgb(from).map((value, at) => value + (target[at]! - value) * amount));
};
const tint = (color: string, alpha: number): string => `rgba(${rgb(color).join(", ")}, ${alpha})`;
const luminance = (color: string): number => {
  const [r, g, b] = rgb(color).map((value) => {
    const channel = value / 255;
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
};
const contrast = (a: string, b: string): number => {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light! + 0.05) / (dark! + 0.05);
};

/** What own-theme.css takes, and the terminal's colors. */
export function drawnOmarchyTheme(theme: OmarchyTheme): { tokens: Record<string, string>; terminal: Record<string, string> } {
  const c = theme.colors;
  const panel = c.background;
  const legible = (...colors: string[]): string | undefined => colors.find((color) => contrast(color, panel) >= 3);
  const tokens: Record<string, string> = {
    "--bg": c.dark_background,
    "--bg-panel": panel,
    "--bg-elevated": mix(panel, c.foreground, 0.06),
    "--bg-hover": mix(panel, c.foreground, 0.1),
    "--bg-input": mix(panel, c.dark_background, 0.5),
    "--border": mix(panel, c.foreground, 0.14),
    "--border-strong": mix(panel, c.foreground, 0.24),
    "--bubble-border": mix(panel, c.foreground, 0.14),
    "--text": c.foreground,
    "--text-dim": mix(c.foreground, panel, 0.35),
    "--text-strong": c.bright_foreground === c.foreground ? mix(c.foreground, theme.mode === "dark" ? "#ffffff" : "#000000", 0.3) : c.bright_foreground,
    "--line-number": mix(c.foreground, panel, 0.55),
    "--accent": c.accent,
    "--accent-tint": tint(c.accent, 0.13),
    "--primary": c.accent,
    "--primary-hover": mix(c.accent, theme.mode === "dark" ? "#ffffff" : "#000000", 0.15),
    "--primary-text": contrast(c.accent, panel) >= contrast(c.accent, c.foreground) ? panel : c.foreground,
    "--primary-tint": tint(c.accent, 0.16),
    "--status-idle": mix(c.foreground, panel, 0.35),
    "--term-bg": panel,
    "--term-fg": c.foreground,
    "--term-cursor": c.bright_foreground,
    "--term-selection": c.selection,
    "--syntax-function": c.blue,
    "--syntax-keyword": c.magenta,
    "--syntax-string": c.green,
    "--syntax-number": c.yellow,
    "--syntax-type": c.cyan,
    "--syntax-variable": c.foreground,
    "--syntax-meta": c.muted,
  };
  const statuses = { working: legible(c.blue, c.cyan, c.bright_blue), blocked: legible(c.red, c.bright_red), done: legible(c.green, c.bright_green) };
  for (const [state, color] of Object.entries(statuses)) {
    if (color === undefined) continue;
    tokens[`--status-${state}`] = color;
    tokens[`--status-${state}-tint`] = tint(color, 0.14);
  }
  if (statuses.blocked !== undefined) tokens["--danger-tint"] = tint(statuses.blocked, 0.12);
  const notice = legible(c.yellow, c.bright_yellow);
  if (notice !== undefined) tokens["--notice"] = notice;
  tokens["--notice"] ??= c.foreground;
  for (const state of ["working", "blocked", "done"]) {
    tokens[`--status-${state}`] ??= tokens["--text-dim"]!;
    tokens[`--status-${state}-tint`] ??= tint(c.foreground, 0.14);
  }
  // as Omarchy's own alacritty.toml.tpl maps them, so a terminal here matches the desktop's
  const terminal: Record<string, string> = {
    background: panel, foreground: c.foreground, cursor: c.bright_foreground, selectionBackground: c.selection,
    black: panel, red: c.red, green: c.green, yellow: c.yellow, blue: c.blue, magenta: c.magenta, cyan: c.cyan, white: c.foreground,
    brightBlack: c.muted, brightRed: c.bright_red, brightGreen: c.bright_green, brightYellow: c.bright_yellow,
    brightBlue: c.bright_blue, brightMagenta: c.bright_magenta, brightCyan: c.bright_cyan, brightWhite: c.bright_foreground,
  };
  return { tokens: { ...tokens, "--scrim": "#00000099", "--shadow-card": "0 4px 16px #00000040", "--shadow-drawer": "0 0 40px #00000066" }, terminal };
}

const KEPT = "ovis:omarchy-theme", PALETTE = "own-omarchy";

function kept(): OmarchyTheme | null {
  try {
    const { colors, mode, name } = JSON.parse(localStorage.getItem(KEPT) ?? "null") as Record<string, unknown>;
    return omarchyTheme({ ...(colors as object), mode }, name);
  } catch { return null; }
}

function draw(theme: OmarchyTheme, { picture }: typeof import("../own-theme.ts")): void {
  const { tokens, terminal } = drawnOmarchyTheme(theme), { dataset, style } = document.documentElement;
  for (const [name, value] of Object.entries(tokens)) style.setProperty(`--own-${name.slice(2)}`, value);
  style.setProperty("--own-ring", picture("--ring", tokens["--notice"]!));
  style.setProperty("--own-breath", picture("--breath", tokens["--status-working"]!));
  brought.terminal = terminal;
  Object.assign(dataset, { theme: theme.mode, palette: PALETTE });
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", getComputedStyle(document.documentElement).getPropertyValue("--chrome").trim());
}

export function followOmarchy(): void {
  let current = kept(), events: EventSource | null = null, own: typeof import("../own-theme.ts") | null = null;
  const on = (): boolean => deviceChoices().followOmarchy;
  const redraw = (): void => { if (on() && current && own) draw(current, own); };
  const told = ({ data }: MessageEvent<string>): void => {
    const event = JSON.parse(data) as { type?: string; theme?: OmarchyTheme | null };
    if (event.type !== "omarchy-theme") return;
    current = event.theme ?? null;
    if (current) { localStorage.setItem(KEPT, JSON.stringify(current)); redraw(); }
    else { localStorage.removeItem(KEPT); void paint(); }
  };
  const follow = (): void => {
    if (on() === (events !== null)) return;
    if (on()) { events = new EventSource("/api/machines/events?compact_agents=1"); events.addEventListener("message", told); void import("../own-theme.ts").then((module) => { own = module; redraw(); }); }
    else { events!.close(); events = null; void paint(); }
  };
  // the chosen theme is painted late at times: ours goes over it again
  new MutationObserver(() => { if (document.documentElement.dataset["palette"] !== PALETTE) redraw(); })
    .observe(document.documentElement, { attributeFilter: ["data-palette", "data-theme"] });
  subscribeSettings(follow);
  follow();
}
