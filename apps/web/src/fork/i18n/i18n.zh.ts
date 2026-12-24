/**
 * Keys only this fork's Settings rows use: components/ForkSettingsRows.tsx.
 * Register and fixed terms follow ../i18n.zh.ts; a key another feature also uses goes there.
 */
import { FORK_I18N } from "./i18n.ts";
import { FORK_FEATURE_I18N } from "./featureI18n.ts";
import { GITHUB_I18N } from "../github/githubI18n.ts";
import { NOTES_I18N } from "../notes/notesI18n.ts";

export const FORK_ZH: Record<string, string> = {
  "Closed": "已关闭",
  ...FORK_FEATURE_I18N.zh,
  ...GITHUB_I18N.zh,
  ...NOTES_I18N.zh,
  ...FORK_I18N.zh,
  "Follow Omarchy": "跟随 Omarchy",
  "This device has not sent its Omarchy theme. Its theme-set hook (scripts/omarchy-theme-hook.sh) sends it whenever the theme changes.": "这台设备还没有发送它的 Omarchy 主题。它的 theme-set 钩子 (scripts/omarchy-theme-hook.sh) 会在每次换主题时发送。",
  "Draws this device in its Omarchy theme, {name}, and changes with it. Only on this device: your Appearance themes stay for the others.": "用这台设备的 Omarchy 主题 {name} 绘制界面，并随它变化。只在这台设备上：其他设备保留“外观”里的主题。",
};
