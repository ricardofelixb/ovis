import { useContext } from "react";

import { useT } from "../../lib/i18n.ts";
import { useSettings } from "../../lib/settings.ts";
import { BellOff, GitPullRequest, ListTree, Monitor, Notebook, Palette, PanelTopClose, Square, SquareTerminal, TextCursor, type LucideIcon } from "lucide-react";
import { Segmented, SettingsGroup, SettingsQuery, SettingsRow, Toggle } from "../../components/SettingsControls.tsx";
import { REPLY_ANIMATIONS, type ForkSettings } from "./settings.ts";
import { forkPageNote } from "./page.ts";

/** Settings → Fork: the rows only this fork has, by what they change, kept apart from SettingsDialog.tsx. */
export function ForkPage() {
  const { settings, update } = useSettings();
  const t = useT();
  const toggle = (key: ForkSwitch, label: string, icon: LucideIcon, description: string) => <SettingsRow icon={icon} label={label} description={description} reset={[key]}>
    <Toggle label={label} checked={settings[key]} onChange={(checked) => update({ [key]: checked })} />
  </SettingsRow>;
  const searching = useContext(SettingsQuery).length > 0;
  return <>
    {!searching && <p className="settings-hint">{forkPageNote(t)}</p>}
    <SettingsGroup title={t("Places|fork")} section="fork-places">
      {/* KEEP ON UPSTREAM SYNC: distinct from upstream's Settings → GitHub → Show pull requests (`showPullRequests`, which controls workspace badges, header overview, and Files tab); this controls the fork's cross-account Pull requests place and chat PR links. */}
      {toggle("pullRequests", t("Pull requests"), GitPullRequest, t("Your pull requests and the ones waiting for your review, from every GitHub account gh is signed in to on this PC."))}
      {toggle("notes", t("Notes"), Notebook, t("Markdown notes in ~/Notes on this PC, for you and your agents."))}
    </SettingsGroup>
    <SettingsGroup title={t("Chat")} section="fork-chat">
      <SettingsRow icon={TextCursor} label={t("Reply animation")} description={t("Fade new replies in together or word by word.")} wide reset={["replyAnimation"]}>
        <Segmented label={t("Reply animation")} value={settings.replyAnimation} onChange={(replyAnimation) => update({ replyAnimation })}
          options={REPLY_ANIMATIONS.map((mode) => ({ value: mode, label: t(mode === "paragraph" ? "Fade" : "Word by word") }))} />
      </SettingsRow>
    </SettingsGroup>
    <SettingsGroup title={t("Agents")} section="fork-agents">
      {toggle("foldSubAgents", t("Fold sub-agents"), ListTree, t("Sub-agent tabs fold under the agent that started them."))}
      {/* KEEP ON UPSTREAM SYNC: distinct from upstream's "Task for another agent finished" (which only quiets finishes of Ovis tasks.start/assign workers per device); this silences all alerts from any hc parent_pane_id sub-agent on every device. */}
      {toggle("muteSubAgents", t("Mute sub-agents"), BellOff, t("Sub-agents send no alerts; the agent that started them still does. On every device."))}
    </SettingsGroup>
    <SettingsGroup title={t("Look|fork")} section="fork-look">
      {toggle("squareCorners", t("Square corners"), Square, t("Buttons, cards and panels with square corners."))}
      {toggle("moreViewToggle", t("View toggle in More"), SquareTerminal, t("Chat and terminal switch from the More menu, not from a button in the header."))}
      {toggle("hideBrand", t("Hide logo"), PanelTopClose, t("Hide the Ovis logo in the sidebar."))}
      {toggle("computerView", t("Computer view"), Monitor, t("A PC's desktop in Ovis, opened from its screen button in the sidebar."))}
      <OmarchyRow />
    </SettingsGroup>
  </>;
}

type ForkSwitch = { [K in keyof ForkSettings]: ForkSettings[K] extends boolean ? K : never }[keyof ForkSettings];

/**
 * Settings → Fork → Look → Follow Omarchy: offered on a device whose theme-set hook sent its Omarchy
 * theme (lib/omarchyTheme.ts), and kept while it is on, so it can be turned off again.
 */
export function OmarchyRow() {
  const { settings, omarchyTheme, update } = useSettings();
  const t = useT();
  if (omarchyTheme === null && !settings.followOmarchy) return null;
  // as `omarchy theme current` names it: "catppuccin-latte" is Catppuccin Latte
  const name = omarchyTheme?.name.replace(/(^|-)([a-z])/g, (_, dash: string, letter: string) => `${dash}${letter.toUpperCase()}`).replace(/-/g, " ") ?? "";
  const description = omarchyTheme === null
    ? t("This device has not sent its Omarchy theme. Its theme-set hook (scripts/omarchy-theme-hook.sh) sends it whenever the theme changes.")
    : t("Draws this device in its Omarchy theme, {name}, and changes with it. Only on this device: your Appearance themes stay for the others.", { name });
  return (
    <SettingsRow icon={Palette} label={t("Follow Omarchy")} description={description} reset={["followOmarchy"]}>
      <Toggle label={t("Follow Omarchy")} checked={settings.followOmarchy} onChange={(followOmarchy) => update({ followOmarchy })} />
    </SettingsRow>
  );
}
