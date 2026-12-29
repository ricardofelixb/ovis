# Fork boundaries

This fork is `ricardofelixb/ovis`. Its upstream moved from `devswha/ovis` to `ovis-sh/ovis` and is now merged through `da70a155452192e69df9478f7b59744fd7c5cd34`. The starting-file inventory and older verification entries below describe earlier syncs and use paths from those revisions.

## Upstream sync to da70a1554

| Conflict | Resolution |
| --- | --- |
| `apps/host/routes/machine-api.ts` | Drop the unused bulk update route and its type. Keep the types for device-scoped Open and read receipts, alongside the fork's theme and background event hooks. |
| `apps/host/services/machines/machines.ts` | Drop the bulk update queue and keep the `hcTwin` hook that hides duplicate PC entries. Single-PC updates and cancellation stay. |

`da70a1554` retires the unused bulk update API. No fork feature is replaced. The new screens' chat link icons and footnotes are separate from the fork's in-app pull request links in the old screens. Upstream did not change the lockfile.

The browser retry quarantine omits `tab-agent-mark-demo-regression` because the fork's browser lane does not schedule it. This changes no test or test registration.

## Upstream sync to abe07831b

| Conflict | Resolution |
| --- | --- |
| `apps/host/core/server-core.ts`, `apps/host/core/status.ts` | Keep the named options and shared fork alert policy. Expose upstream's context, plan and browser handoff status. |
| `apps/web/src/components/MachineSidebar.tsx` | Keep Places in the fork footer and close the phone drawer when opening the new screens. |
| `apps/web/src/components/Markdown.tsx` | Keep fork chat PR links and word fade with the moved external-link helper. |
| `apps/web/src/lib/api.ts` | Keep the newest-page delta reader and upstream's waiting-clock updates. |
| `apps/web/src/lib/settings.ts`, `apps/web/src/lib/settings.test.ts`, `apps/web/src/lib/themes.ts` | Use shared theme types, theme parsing and language lookup. Keep Omarchy tokens and fork settings and Enter migration. |
| `apps/web/src/lib/settingsCounting.ts`, `next/protocol/preferences.ts`, `packages/protocol/preferences.ts` | Add upstream's `pressLastMyself` alongside the fork keys and keep fork device settings out of telemetry. |
| `apps/web/src/lib/useAlertSignals.ts`, `apps/web/src/lib/useNotifications.ts`, `next/bridge/lib/notifications.ts` | Keep helper alert filtering and local Android companion notices. Bridge-side fallback lives in `next/bridge/lib/fork/notifications.ts`; the old web client's permission hook remains in `apps/web/src/fork/notifications.ts`. |
| `apps/web/src/lib/useMachineRoster.ts` | Use moved deep-link helpers and retain the full roster behind the Hidden filter. |
| `next/client/screens/list-menu.tsx`, `next/server/index.ts`, `next/server/list.ts` | Use the upstream menus and PC/browser fields. Carry `paneMuted` beside effective `quiet` so a helper's saved mute stays independently editable. |
| `scripts/ci-server-reach.sh`, `scripts/ci-server-reach.test.ts`, `scripts/release-gates-workflow.test.ts` | Recognize moved bridge code and the Next Collie workflow. Keep the fork's shared settings and workflow coverage. |

`457a97363` opens the new screens by default on PCs. The old screens remain available, including their fork Places and chat settings. `8f1c38619` removes Tailcat and its unused `answersAlone` host option, not the fork's Android companion fallback. `6ecdd9f76` adds in-app workspace pull requests in Next, independent of the fork's cross-account inbox. No fork feature was replaced. Bun regenerated the lockfile from upstream's copy with the fork's Notes dependencies.

The fork's fixed keyboard viewport creates a stacking context. Keep `AppDialogs` beside, not inside, that shell in `apps/web/src/App.tsx` so Settings can stack above a portaled file preview. `scripts/file-viewer-regression.ts` checks pointer and keyboard behavior in both layers.

## Upstream sync to 6081d20e7

| Conflict | Resolution |
| --- | --- |
| `apps/host/core/status.ts` | Keep the fork's named `StatusHubOptions` and helper mute policy. Add upstream's `answersAlone` callback to `apps/host/core/status-hub-options.ts` and pass it to push. |
| `next/protocol/v1.ts` | Keep upstream's schema split from `7e999cb55`. Move the fork's optional `paneMuted` field to `next/protocol/v1-first.ts`, where both the client and server now read it. |
| `next/server/index.ts` | Keep the fork's `muteFields` hook alongside upstream's workspace pull request preference. |
| `next/server/list.ts` | Keep `paneMuted` in the pane projection and take upstream's `asksPulls` callback. |

Upstream's notification answers and workspace pull request preference do not replace the fork's `Mute sub-agents` or cross-account inbox. The Next preferences filter also mirrors `muteSubAgents` from `packages/protocol/fork/alerts.ts` to keep the mute across shared settings. The host's exact-key type check enforces the match without adding a dependency outside Next. The lockfile did not change upstream and the fork's Notes entries still install with Bun 1.5.0 in frozen mode.

## Upstream sync to 5d19fcc66

| Conflict | Resolution |
| --- | --- |
| `apps/host/core/server-core.ts` | Keep the `alertsMuted` hook and expose upstream's pane starters and runtime-loss timestamp. Clear starter state when the runtime changes. |
| `apps/host/core/status.ts` | Return both the fork's alert policy and upstream's runtime-loss timestamp. |
| `apps/host/index.ts` | Keep upstream's runtime identity and per-pane mute writer. Read effective mute through the fork's policy so Mute sub-agents still applies to Next and push. |
| `apps/host/services/machines/machines.ts` | Keep the fork's `hcTwin` hook alongside upstream's fast reconnect attempts. |

Upstream's per-pane mute menu writes the same pane preferences the fork policy already reads. It does not replace Mute sub-agents, which covers every helper of a pane without changing its saved mute. The Next menu reads the optional `paneMuted` value only when the saved mute differs from effective `quiet`. `next/server/fork/pane-mute.ts` supplies these fields for local and bridged panes. `apps/host/fork/services/next-mute.test.ts` covers both paths. No fork feature was replaced. Upstream did not change the lockfile.

## Upstream sync to f2cb5e167

| Conflict | Resolution |
| --- | --- |
| `apps/host/core/status.ts` | Count a page of the new screens as in use, as upstream does. Keep `StatusHubOptions`, the sub-agent mute and the inbox hook. |
| `apps/host/index.ts`, `apps/host/routes/dispatch.ts` | Keep the fork's sockets and `ForkServices` with upstream's new `/v1` host, which is now always there. |
| `apps/web/src/App.tsx`, `apps/web/src/lib/useAppActions.ts` | Keep Computer and the guarded selection of new panes. Pass upstream's `closeSettings`. |
| `apps/web/src/components/MachineSidebar.tsx` | Put upstream's "Open the new screens" row at the start of the fork's `SidebarFooter`. |

Two fixes follow the merge. The new screens' key bar (`next/client/terminal/bar.tsx`) names the fork's Super key. The new screens ask the host which panes are muted, so `alertsMuted` in `apps/host/core/status.ts` now answers them and the push alerts alike, with `Mute sub-agents` (`apps/host/fork/services/next-mute.test.ts`).

`OVIS_NEW_FIRST` stays off by default, as upstream has it. No fork feature was replaced. Upstream did not change the lockfile.

## Upstream sync to a9f37f769

| Conflict | Resolution |
| --- | --- |
| `apps/host/core/status.ts` | Feed waiting questions into upstream's push alert handler. Keep `StatusHubOptions`, the sub-agent mute and the inbox hook. |
| `apps/web/src/App.tsx` | Read raw status for incoming events while keeping hidden agents in the full roster used by alerts. |
| `apps/web/src/AppPaneSlots.tsx` | Keep OpenCode and zoe drag handling. Pass the agent's actual status into Chat, separate from the waiting mark. |
| `apps/web/src/lib/useAlertSignals.ts` | Route waiting-question alerts through the existing sub-agent mute. Keep upstream's separate worker-finish policy. |

No fork feature was replaced. Upstream did not change the lockfile.

## Upstream sync to f6a71e452

| Conflict | Resolution |
| --- | --- |
| `apps/host/core/status.ts` | Restore local mutes by socket and runtime lifetime as upstream does. Keep the fork's sub-agent muting and the inbox widget's push hook. |
| `apps/host/runtime/capabilities.ts` | Use upstream's prompt-screen rules, including reads just after Claude Code rests on Herdr. Keep the fork's runtime labels. |
| `apps/host/services/machines/remote-bundle.ts`, `apps/host/services/machines/remote-bundle.test.ts` | Use upstream's helper download errors and retry coverage. Keep source builds, revision validation and the release-version alias. |
| `apps/web/src/lib/notifications.ts` | Use upstream's dismissal of resolved phone alerts where the push plugin supports it. Keep alerts and permission handling for the companion without the push plugin. |

`953e38db7` replaces the fork's `DETECTED_PROMPT_CARDS` dispatch table with `READ_ON_HERDR`. The fork's `Mute sub-agents` switch still applies to all alerts from child panes, independently of upstream's per-pane mutes and worker-finish alerts. Upstream did not change the lockfile.

## Upstream sync to eb258d4f9

| Conflict | Resolution |
| --- | --- |
| `apps/host/legacy-herdr.conventions.test.ts` | Use the path filter from `4210fbf22` and its escape cases. It replaces the fork's scan shortcut and duplicate Unicode escape checks. |

No fork runtime behavior or settings are replaced. Upstream did not change the lockfile. The notification browser check reads `data-pane` in `scripts/notification-view-regression.ts` because the fork's tooltip layer clears sidebar row titles on hover.

## Upstream sync to 95dbb4c1b

| Conflict | Resolution |
| --- | --- |
| `apps/host/core/input-receipt.test.ts`, `apps/host/core/status.ts`, `apps/host/index.ts` | Combine receipt coverage. Keep the status options and inbox widget lifecycle in upstream's push, worker and Collie wiring. |
| `apps/host/routes/dispatch.ts`, `apps/host/routes/machine-api.ts`, `apps/host/routes/machine-routes.ts`, `apps/host/services/machines/machine-events.ts`, `apps/host/services/machines/machine-routing.ts` | Preserve fork routes, device-bound opens and Omarchy themes, read SSE and lightweight background events. Carry the PC destinations into upstream's route table. |
| `apps/host/routes/native-task-routes.ts` | Use upstream's shared worker process read and wait rules, with the fork's per-agent prompt and trust dispatch. |
| `apps/host/runtime/capabilities.ts`, `apps/host/services/machines/bridge-fallback.test.ts`, `apps/host/services/machines/machine-profile-api.contract.test.ts`, `apps/host/services/machines/machine-setup.ts`, `apps/host/services/machines/machines.test.ts`, `apps/host/services/machines/machines.ts` | Keep fork runtime labels, bridge fixtures and the revisioned Windows installer with upstream's machine opening, compatibility and error handling. |
| `apps/host/services/notify/push-payload.ts`, `apps/host/services/notify/push.ts`, `apps/web/src/lib/notifications.ts`, `apps/web/src/lib/useAlertSignals.ts` | Use upstream's finish classification, retries and foreground alert rules. Keep destination workspace IDs, the quiet inbox widget and the Android companion fallback. |
| `apps/web/src/App.tsx`, `apps/web/src/AppDialogs.tsx`, `apps/web/src/AppHeader.tsx`, `apps/web/src/AppPaneSlots.tsx` | Keep Places, Computer, hidden panes, the assistant PC choices and phone New workspace, alongside setup, Collie and document tabs. |
| `apps/web/src/components/AgentSidebar.tsx`, `apps/web/src/components/MachineSidebar.tsx`, `apps/web/src/components/Sidebar.tsx`, `apps/web/src/components/TabStrip.tsx`, `apps/web/src/lib/useMachineRoster.ts`, `apps/web/src/lib/useSelection.ts` | Preserve office faces, hidden panes, tab folds and selected-pane holds. Keep Collies fixed ahead of pinned tabs and apply upstream's missing-PC reporting. |
| `apps/web/src/components/ChatView.tsx`, `apps/web/src/components/Composer.tsx`, `apps/web/src/components/Markdown.tsx` | Keep animated replies, Pi voice, draft offsets and inline file and PR links while adopting delegated-task visibility, upload send and Collie worktree links. |
| `apps/web/src/components/FilePanelResizer.tsx`, `apps/web/src/lib/paletteSettings.ts`, `apps/web/src/lib/panelWidth.ts`, `apps/web/src/lib/settings-sanitize.ts`, `apps/web/src/lib/settings.ts`, `apps/web/src/lib/usePanelResize.ts`, `apps/web/src/lib/useSidebarLayout.ts`, `apps/web/src/styles.css` | Use upstream's document tabs, width handling and settings. Preserve other fork preferences and scoped styles. |

- `040899751` added upstream's per-device `Task for another agent finished` chip, which only quiets finishes of workers started through Ovis `tasks.start`/`tasks.assign` and still alerts on questions, errors, restarts, parent idle and hc-spawned sub-agents. **Do not retire `Mute sub-agents` (`muteSubAgents`) during future upstream syncs**: it is intentionally kept alongside `040899751` so every alert from any `parent_pane_id` sub-agent stays muted across all devices (`packages/protocol/fork/alerts.ts`, `apps/host/fork/services/alert-panes.ts`, `apps/host/core/status.ts`, `apps/web/src/lib/useAlertSignals.ts`, `apps/web/src/fork/settings/SettingsRows.tsx`).
- `0a44e8c9f` replaces the docked Files browser and its separate width with documents beside each pane. The old fork setting, width helper and their tests are retired. Places and the pull request inbox remain.

## Upstream sync to abcc41b2f

| Conflict | Resolution |
| --- | --- |
| `.claude/skills/verify-status-collector/pins.json` | Regenerate the pins for upstream's status collection across subscription gaps while retaining the fork's destination workspace on pane moves. |

No fork feature is replaced.

## Upstream sync to 3d8d9f089

| Conflict | Resolution |
| --- | --- |
| `apps/host/routes/native-task-routes.ts` | Keep the fork's per-agent dispatch tables and use upstream's worker clock, busy status and wait transitions. |
| `scripts/light-runner-workflow.test.ts` | Keep the fork's manual full-run caller in upstream's exact caller list. Upstream's `86b203666` now verifies the route input in its exact list of `hosted_only` reads, replacing the duplicate assertion. |
| `bun.lock` | Regenerate from upstream's lock with Bun 1.5.0 and keep the fork's Notes dependencies. |

No fork feature is replaced. The fork's manual full workflow still uses GitHub-hosted runners.

## Upstream sync to 9edb5c5ef

| Conflict | Resolution |
| --- | --- |
| `apps/host/routes/dispatch.ts`, `apps/host/routes/request-admission.ts`, `apps/host/services/access/auth.ts` | Retire FAP routes and socket admission. Keep fork routes, Pi voice and Computer access checks. |
| `apps/host/services/machines/machines-setup.ts`, `apps/host/services/machines/machines.ts`, `apps/host/services/machines/own-update.ts`, `apps/host/services/machines/prepare-run.ts` | Use the shared manager without losing hc twin detection or the source-derived bundle version. |
| `apps/web/src/App.tsx`, `apps/web/src/AppHeader.tsx`, `apps/web/src/lib/useAppActions.ts` | Remove FAP controls and keep Places, Computer, and guarded pane selection. Hide Files and Changes while Computer is open. |
| `apps/web/src/components/AgentSidebar.tsx` | Keep helper folds with upstream's status rules. |
| `apps/web/src/components/ChatView.tsx` | Join upstream's loading, retry and delegation changes with the fork's live footer timing dependency. |
| `apps/web/src/components/ChatWork.tsx`, `apps/web/src/components/chatClasses.ts` | Use one work card and keep Pi edit diffs and the content-width collapsed button. |
| `apps/web/src/components/CommandPalette.appLayout.test.tsx` | Keep pane mark coverage and verify that a quiet idle badge still names the state for screen readers. |
| `apps/web/src/components/Markdown.tsx` | Use upstream's click-position diagram zoom and keep word fades. |
| `apps/web/src/components/SettingsDialog.tsx` | Keep the Fork page in upstream's shared dialog. |
| `packages/protocol/protocol.ts` | Retire the FAP and background-start exports, keep fork pane fields and the extracted account move contract. |
| `scripts/conventions.test.ts` | Use the SHA-based size ratchet and retain the original role list for older fork records. |
| `bun.lock` | Regenerate from upstream's lock with Bun 1.5.0 and the fork's Notes dependencies. |

`29ddd05ae` and `d0c2848c7` replace the FAP surface and transport with native delegation; Computer and Pi voice are separate. `1e5715cb6` makes idle palette badges quiet without removing their accessible names; pane marks stay.

## Upstream sync to 62e125c66

| Conflict | Resolution |
| --- | --- |
| `.claude/skills/verify-status-collector/pins.json`, `apps/host/core/status-collector.ts`, `apps/host/herdr-host/collector.ts` | Regenerate the pins for upstream's session-scoped event collector. Keep the destination workspace on pane moves for fork notifications. |
| `apps/host/account/account-dispatch.contract.test.ts`, `apps/host/account/one-press.contract.test.ts` | Use upstream's current admission and pairing cases. Keep the mocked local runtime for linked-phone health during an account service outage. |
| `apps/host/agents/shell-agents.test.ts` | Keep upstream's scoped fixture cleanup and put the test PATH in the login profile so the system profile cannot replace it. |
| `apps/host/core/status.ts`, `apps/host/index.ts` | Keep inbox, helper alerts, Pi voice, browser snapshot and fork service hooks in upstream's service wiring and lifetime cleanup. |
| `apps/host/routes/machine-api.ts`, `apps/host/routes/machine-api.test.ts` | Keep device-scoped Open, read receipts, Omarchy themes and background throttling on upstream's roster and event stream. Retire the old host-stored pairing cases. |
| `apps/host/routes/machine-routes.ts`, `apps/host/routes/request-admission.ts` | Keep fork machine event subscriptions and Pi voice admission on upstream's routing. Remove the private desktop tunnel admission path. |
| `apps/host/routes/static.ts`, `apps/host/routes/static.test.ts` | Keep the same-tailnet HTTPS Screen frame allowance alongside upstream's CSP. |
| `apps/host/services/machines/machine-events.ts`, `apps/host/services/machines/machine-routing.ts`, `apps/host/services/machines/machines.ts`, `packages/protocol/machines.ts` | Keep the device theme, read and Open feeds, hidden stream pacing, and hc twin detection with upstream's roster and pairing types. |
| `apps/web/src/App.tsx`, `apps/web/src/AppHeader.tsx`, `apps/web/src/AppPaneSlots.tsx`, `apps/web/src/components/MachineSidebar.tsx` | Keep Places, Computer, the hidden-pane lens and phone workspace controls with upstream's layout, title bar and roster selectors. Do not bring back the removed rail or Pixel Office. |
| `apps/web/src/components/AgentSidebar.tsx`, `apps/web/src/components/TabStrip.tsx` | Keep helper grouping, fold and voice indicators alongside upstream's row primitives and active tab selection. |
| `apps/web/src/components/ChatMinimap.tsx`, `apps/web/src/components/ChatTurn.tsx`, `apps/web/src/components/ChatView.tsx`, `apps/web/src/components/ChatWork.tsx`, `apps/web/src/components/Markdown.tsx` | Use upstream's preview, command and progress folds, recap and markdown frames. Keep fork word animation, edit diffs and chat anchoring. |
| `apps/web/src/components/Composer.tsx`, `apps/web/src/lib/compose.test.ts`, `apps/web/src/components/PaneTerminal.tsx` | Keep fork keyboard and composer options, background task details, and terminal read and drag hooks with upstream's CJK and terminal updates. |
| `apps/web/src/lib/rosterStore.ts`, `apps/web/src/lib/useMachineRoster.ts` | Keep the isolated hidden-pane selection and full alert roster while using upstream's scoped subscriptions and client-direct roster. |
| `apps/web/src/lib/settings-model.ts`, `apps/web/src/lib/settings.ts`, `apps/web/src/lib/settings.test.ts` | Keep fork setting keys and tests alongside upstream's fold option and narrower settings reads. |
| `apps/web/src/lib/workspaceOrder.state.property.test.ts` | Accept the deletion of redundant ordering coverage in `c8fd3ea61`. The fork change was whitespace only. |
| `packages/hc/core-model.ts` | Keep the fork hidden and background terminal projection while incorporating upstream's session status changes. |
| `bun.lock` | Regenerate from upstream's lock with Bun 1.5.0 and the fork's dependencies. |

`55903451c` now has the browser connect directly to paired PCs, replacing the host-stored relay and private desktop tunnel paths, their filters and old pairing cases. Upstream's migration route remains. `e85a58d88` supplies the shared chat preview and panel styling in place of the old per-component styling. The separate fork settings and device feeds remain. `9ccf5a44d` moves the shared remember helper used by the fork conversation delta.

## Upstream sync to 3fa0f6482

| Conflict | Resolution |
| --- | --- |
| `.claude/skills/verify-status-collector/pins.json` | Regenerate for the shared lifecycle and focus parser, retaining the fork destination workspace on pane moves. |
| `apps/host/agents/codex/codex-processes.ts`, `apps/host/agents/codex/codex-resume-argv.ts` | Use upstream's relocated local startup recognizer and its argument parsing. |
| `apps/host/agents/pi/pi.ts` | Use upstream's fresh process binding and native busy-send path; retain Pi voice socket discovery and fork transcript records. |
| `apps/host/herdr-core/core-wire-answers.ts` | Keep synthetic hidden workspace handling alongside upstream's new Codex startup module. |
| `apps/host/herdr-core/machine-bridge.ts` | Use upstream's version floor and logout warning; retain SSH target and host, including on unsupported peers. |
| `apps/host/routes/dispatch.ts` | Keep the fork route group alongside upstream's usage and service routes. |
| `apps/host/runtime/capabilities.ts` | Use upstream's minimum versions and capabilities, and retain the typed fork runtime label for PC cards. |
| `apps/host/services/machines/machine-routing.ts` | Keep Pi voice, pull request checkout and the streaming read timeout alongside upstream's workspace GitHub routes. |
| `apps/host/services/machines/machines-setup.ts`, `apps/host/services/machines/windows-native.test.ts` | Keep the revisioned fork bundle and Windows manifest coverage; use upstream's direct Restart Manager query in place of the retired presence scan. |
| `apps/web/src/App.tsx` | Use upstream's FAP surface and drawer motion alongside Computer, office, Places, hidden panes and the phone New workspace action. Keep the fork's guarded selection of newly created panes. |
| `apps/web/src/components/ChatView.tsx` | Use upstream's scoped settings, including the fork's word animation, and keep the fork's footer and viewport anchoring. |
| `apps/web/src/lib/edgeSwipe.test.ts`, `apps/web/src/lib/edgeSwipe.ts` | Use upstream's drawer settle behavior and regression suite. Remove the unused old stroke guard. |
| `apps/web/src/lib/settings.test.ts` | Keep the fork's migration test alongside upstream's table-driven cases. |
| `apps/web/src/lib/useSidebarLayout.ts` | Use upstream's drawer helpers and retain the separate Files browser width. |
| `apps/web/src/lib/viewport.ts` | Restore iOS standalone height on resume with upstream's guard; retain fork keyboard focus, overlay and Android composer slide. |
| `bun.lock` | Start from upstream's lock, then regenerate with Bun 1.5.0 for the fork's Notes dependencies. |
| `packages/hc/snapshot.test.ts` | Keep hidden and work-only pane coverage alongside upstream's effective agent status and platform cases. |
| `packages/protocol/protocol.ts` | Export upstream's native task and FAP types alongside the fork's pane fields and account-move types. |

`0e6cc1f06` replaces the local Codex folder-trust backport from PR #7082. `2acd39e98` replaces the drawer, sheet and lightbox motion from PR #7016 and its follow-up. It commits the drawer state on touch end and fixes fixed-position sheet popovers. The separate Android keyboard slide is retained.

All five quick checks passed. The scoped unit runs and browser smoke tests passed after the fixes below. The three legacy-herdr contract files need an isolated herdr 0.9.3, which was unavailable locally. The FAP import boundary timed out during the parallel run and passed all three tests alone.

| Check that failed | Baseline | Fix |
| --- | --- | --- |
| Branding icon cache convention | Pre-existing fork failure. Upstream passed. | `958fbab26` updated the fork header's icon version. |
| Phone GitHub inbox page placement | Pre-existing fork failure. Upstream has no fork inbox. | `307683bc9` waits for the first lazy pull page render. |
| Codex app-server Unix socket fixtures | Also fails on upstream with the same long scratch directory. | `2c4f50b21` shortened the fixture prefix, and all 452 tests passed. |
| Phone drawer footer and title | Pre-existing fork failure. Upstream's browser regression passed. | `22e7de6eb` uses the phone tap and checks both footer layouts. |

The merge report's apparent losses in `App.tsx` and `Sidebar.tsx` are the same hooks on the new FAP close helper and scoped office setting. `useSidebarLayout.ts` matches the fork parent because the upstream drawer hooks had already landed there. The remaining flagged imports, motion lines, tests and inventory entries belong to the superseded copies above.

## Upstream sync to 407de707e

| Conflict | Resolution |
| --- | --- |
| `apps/host/routes/request-admission.ts` | Keep pane-view admission alongside upstream command jobs, workers and artifacts. |
| `apps/host/services/machines/machine-routing.ts` | Keep Pi voice and pull request checkout beside the new command routes in the remote PC proxy. |
| `apps/web/src/App.tsx` | Keep Screen selection, and gate workspace pull requests with the shared switch. Pass narrow terminal props and stable fork views. |
| `apps/web/src/AppPaneSlots.tsx` | Keep Computer and Places alongside upstream's terminal-only settings props. |
| `apps/web/src/components/MachineSidebar.tsx` | Keep Computer, folded branches and office hooks with upstream's scoped settings read. |
| `apps/web/src/components/SettingsDialog.tsx` | Keep Fork settings alongside upstream's GitHub page. |
| `apps/web/src/lib/paletteSettings.ts` | Route GitHub and Fork to separate settings pages. |
| `apps/web/src/lib/settings.legacy-fixture.ts` | Exclude both the fork settings and the new shared switch from the legacy fixture type. |
| `apps/web/src/lib/settings.ts` | Keep Omarchy theme and fork device settings with upstream's narrow settings and language contexts. |

Upstream's `4b40e769e` added the shared Settings → GitHub → Show pull requests switch (`showPullRequests`, on by default), which controls upstream's workspace PR badges, header Pull requests overview, and Files dialog tab. **Do not retire the fork's `Pull requests` (`pullRequests`) switch during future upstream syncs**: it is intentionally kept as a device-local switch under Settings → Fork → Places (off by default on fresh devices, migrated on for existing fork installs) so the fork's cross-account PR inbox, sidebar footer button, and in-app chat PR links stay independent of upstream's switch (`apps/web/src/fork/settings/settings.ts`, `apps/web/src/fork/settings/SettingsRows.tsx`, `apps/web/src/fork/navigation/Places.tsx`, `apps/web/src/fork/github/GithubInbox.tsx`, `apps/web/src/components/Markdown.tsx`).

## Upstream sync to e632b0d89

| Conflict | Resolution |
| --- | --- |
| `apps/host/routes/dispatch.ts`, `apps/host/routes/request-admission.ts` | Keep the fork route group and pane-view admission alongside upstream native tasks, SDK commands and shared usage. |
| `apps/host/routes/machine-api.test.ts`, `apps/host/routes/machine-routes.ts` | Keep the Omarchy fixture and fork event feed while adding upstream account error tests and browser caller context. |
| `apps/host/routes/static.ts` | Keep Computer's tailnet frame policy alongside the configured relay and audio directives for upstream browser account PCs. |
| `apps/host/services/machines/machine-routing.ts` | Keep the Pi voice and pull request checkout paths alongside upstream commands, browser panels and shared usage. |
| `apps/web/src/App.tsx`, `apps/web/src/components/MachineSidebar.tsx` | Keep Computer, Pi pets and the sidebar footer alongside upstream browser account access and status. |
| `apps/web/src/components/Markdown.tsx` | Draw upstream's terminal-grid, Mermaid and SVG diagrams. Keep pull request links and give each diagram and its code fallback one shared word-fade slot. |
| `apps/web/src/components/PaneTerminal.tsx` | Pass upstream's original-width ref alongside the fork's terminal drag handling. |
| `apps/web/src/lib/settings-sanitize.ts`, `apps/web/src/lib/settings.legacy-fixture.ts`, `apps/web/src/lib/settings.test.ts`, `apps/web/src/lib/settings.ts` | Keep fork settings, device fallbacks and migration tests alongside terminal display and usage source settings. |
| `apps/web/src/lib/useMachineRoster.ts` | Use upstream's watch-row position and failed-open fallback. Apply the fork's hidden lens after the optimistic roster, and keep the full roster for selection and pets. |
| `apps/web/src/main.tsx` | Keep the fork tooltip layer alongside upstream browser PC transport and account callback handling. |

Upstream's roster change in `e632b0d89` replaces the old upstream de-duplication, not the fork's hidden-agent filter. No fork feature is superseded by this sync. The regenerated lockfile still includes the fork's Notes dependencies.

### Sync verification and self-audit

- All five quick checks, 114 scoped test files and ten browser scripts passed. `cde360ef5` fixes the merge-only typecheck failure by supplying the new usage source in the context ring fixture. `8e1140649` fixes the rail browser script's ambiguous locator, which also failed before this sync and does not exist on upstream. Both layout paths and their assertions remain covered.
- Private scratch paths kept Unix sockets short. The machine and relay contracts used isolated herdr and the PTY host, and the browser runs had an isolated network. The presentation receipt test passed with CI's own test timeout after exceeding bare Bun's five seconds. The runner test passed alone without the short wrapper deadline. The browser account terminal passed with a private interface, and the sign-in guidance test passed with a disposable evidence directory.
- Checked all 16 resolutions against both parents and checked the fork's downstream calls and settings. The merge report's dropped lines are the relocated word-fade hook, the extended usage fixture and the updated upstream revision in this inventory. No whole-file resolution, debug logging or scratch file was added. The whitespace check against upstream is clean; against the fork parent it shows three existing upstream EOF blank lines.

## Upstream sync to a98ae462b

| Conflict | Resolution |
| --- | --- |
| `apps/host/core/status.ts` | Keep the fork status hook and upstream's request timing. |
| `apps/host/index.ts`, `apps/host/routes/dispatch.ts`, `apps/host/routes/request-admission.ts` | Keep fork services, authenticated routes and the pane-view socket alongside upstream browser snapshots and admission. |
| `apps/host/routes/machine-api.ts`, `apps/host/routes/machine-routes.ts`, `apps/host/services/machines/machine-events.ts`, `apps/host/services/machines/machine-events.contract.test.ts` | Carry hidden-page throttling, Omarchy and read requests alongside browser-panel events and capability negotiation. |
| `apps/host/services/machines/machine-routing.ts` | Keep Pi voice and pull request checkout in the remote PC proxy allowlist with upstream's new routes. |
| `apps/web/src/components/AgentSidebar.tsx`, `apps/web/src/components/ChatView.tsx`, `apps/web/src/components/CommandPalette.tsx` | Keep helper groups, chat footer and timestamp handling, and fork agent faces with upstream activity and browser actions. |
| `apps/web/src/components/TabStrip.tsx`, `apps/web/src/lib/useTabReorder.ts` | Use upstream pins, close confirmation and drag handling. Explicitly pinned jobs stay visible, and their descendants still fold. Moving in a folded row crosses the visible neighbor without moving a hidden job. |
| `apps/web/src/lib/i18n.ja.ts`, `apps/web/src/lib/i18n.ko.ts`, `apps/web/src/lib/i18n.zh.ts`, `apps/web/src/lib/settings.legacy-fixture.ts`, `apps/web/src/lib/settings.ts` | Keep the fork settings and dictionaries with upstream browser placement and tab pins. |
| `apps/web/src/lib/useMachineRoster.ts` | Combine browser-panel roster updates with fork device events. |
| `apps/web/src/lib/webPanel.ts`, `apps/web/src/lib/webPanel.test.ts` | Use upstream's panel placement and localhost handling without the fork's SSH link rewrite. |

### Upstream replacement

`091d81f81`, `3a3255521` and `8b14abd3f` put localhost pages in browser panels and carry the remote PC context. They replace the fork's SSH-host link rewrite from `dc2a5e9f1`. The fork's Computer view and pull request link handling are separate and stay.

## Upstream sync to 59e5c17db

| Conflict | Resolution |
| --- | --- |
| `apps/host/agents/pi/pi.ts` | Keep the minimal voice bridge inputs and pass through upstream's Pi process hints. |
| `apps/host/core/status.ts` | Keep inbox widget and helper alert hooks with upstream's Agy timer cleanup. |
| `apps/host/herdr-core/core-wire-answers.ts` | Exclude every fork synthetic workspace from upstream's worktree lookup. |
| `apps/host/services/files/project-favicon.ts` | Keep root-first icon priority and call `apps/host/fork/services/workspace-favicon.ts` for declared workspaces. Manifest reads and icon lookups use verified handles under the checkout root. |
| `apps/web/src/App.tsx`, `apps/web/src/AppHeader.tsx`, `apps/web/src/AppPaneSlots.tsx` | Keep Places, Computer, hidden selection, office faces and phone controls on upstream's layout and memoized handlers. The header uses upstream's lens controls and keeps the More preference. |
| `apps/web/src/components/AgentSidebar.tsx`, `apps/web/src/components/MachineSidebar.tsx`, `apps/web/src/components/Sidebar.tsx`, `apps/web/src/components/Sidebar.css` | Keep helper groups, names, hidden rows, office layout, Computer and Places with upstream's indexes and row styles. Pull request checkout shares the new worktree handoff. |
| `apps/web/src/components/ChatTimeline.tsx`, `apps/web/src/components/SentWaiting.tsx` | Keep the footer shrink signal and the reserved waiting row with the new chat layout. |
| `apps/web/src/components/ChatTurn.tsx`, `apps/web/src/components/ChatView.css`, `apps/web/src/components/Markdown.tsx` | Keep word fades, read aloud and pull request links. Use upstream's task list indent and Markdown utilities. |
| `apps/web/src/components/ChatWork.tsx` | Keep the fork parser for Pi edit arguments and use upstream's diff card, colors and other edit formats. |
| `apps/web/src/components/CommandPalette.tsx`, `apps/web/src/components/ConversationSearch.tsx`, `apps/web/src/components/PaneCanvas.tsx`, `apps/web/src/components/TabStrip.tsx` | Carry office faces, row and tab hiding, grouped counts and phone faces onto upstream's styles and optimistic roster. |
| `apps/web/src/components/Composer.tsx`, `apps/web/src/components/Composer.css`, `apps/web/src/components/ComposerControls.tsx` | Keep Pi voice, tooltip focus and draft offset handling alongside upstream's clipboard handling and button styles. |
| `apps/web/src/components/FilePanelResizer.tsx`, `apps/web/src/lib/filePanelWidth.ts`, `apps/web/src/lib/useSidebarLayout.ts` | Use upstream's resize hook and width storage. `apps/web/src/fork/panels/filesBrowserPanel.ts` holds the distinct browser bounds and adjacent panel allowance. |
| `apps/web/src/components/KeyBar.tsx`, `apps/web/src/components/KeyBarNewKey.tsx`, `apps/web/src/components/KeyBarPalette.tsx` | Keep Super available with Computer and combine it with the upstream key styling and hold handling. |
| `apps/web/src/components/PaneTerminal.tsx`, `apps/web/src/components/RowMenu.tsx` | Keep terminal drag passthrough, quiet receipts, current folder for input and the optional menu switch. |
| `apps/web/src/lib/api.ts`, `apps/web/src/lib/useAppActions.ts`, `apps/web/src/lib/useMachineRoster.ts`, `apps/web/src/lib/useSelection.ts` | Preserve delta reconstruction, fork menu actions, hidden roster filtering and selection. Keep upstream's session reads, previous and next agent, and optimistic worktree roster. |
| `apps/web/src/styles.css` | Keep the Claude and office tokens. Shared tooltip and minimap card styling lives in `apps/web/src/fork/component-overrides.css` after upstream removed the global rule. |
| `bun.lock`, `scripts/ci-browser-timings.json` | Regenerate the upstream lockfile with Bun and retain Notes dependencies. Keep upstream's latest shard timings except for the two existing fork exclusions. |

### Upstream replacements

- `0cbfab34c` supplies task list indentation, so the fork's extra CSS is gone after the styling migration.
- `9653218f0` supplies the styled header lens controls. The duplicate fork component is gone, but the More setting still controls their placement.
- `fb4350dd3` supplies shared resize and storage behavior. The fork keeps only the width rules for a separate browser panel.
- `30f3680c8` supplies textarea line ending normalization. The duplicate function is gone; draft offset conversion and undo handling stay.
- `c0c6d09a2` replaces unconditional fresh conversation bodies with ETag revalidation and a fresh object on a 304. The fork still requests a delta when the page changed.

### Self-audit

- Reviewed all 38 conflicts and the merge report's dropped-line candidates. The two whole-side flags were the upstream task-list stylesheet and deletion of the old panel helper. The manifest scan moved into the fork, and the pull request dialog shares the worktree handoff. The browser width checks still cover storage, bounds and keyboard input. The Pi pill checks target elements instead of class strings, and image labels use the same pane context as the live chat.
- Also red on upstream: the favicon open budget and the pending input lint ratchet. `c238b8e33` checks absent root entries without reopening the checkout each time. `1e35faaa8` removes the four lint violations without changing what the spies assert or which receiver they call.
- New on the merge: `fcb1b0fe3` removes a redundant read after opening a terminal. `039aaf823` and `df59966dd` update the Pi pill and image-label fixtures. `2898cf417` restores Places and the office rail above utility styles. `c89b324ce` uses Jump to latest before tapping the file viewer test's media link when the button covers it. The same file viewer test passed unchanged upstream.
- Passed the five quick checks, 170 scoped test files and 16 browser scripts. Host contracts and live browser tests used isolated herdr and the PTY host. A private mount gave the test sockets and Chromium a short path without using shared scratch space. Pending input timeouts passed in isolation without changing time limits or assertions.
- Checked the fork diff for whitespace errors, stray files and debug code. The merge keeps the settings and tests for hidden agents, Places, Office, Pi voice, read aloud and the existing panel widths.

## Upstream sync to 414c3b6e5

| Conflict | Resolution |
| --- | --- |
| `apps/host/core/connections.test.ts` | Test gauge coalescing alongside the device Open event. |
| `apps/host/herdr-core/core-wire-answers.ts` | Keep named synthetic workspaces alongside upstream's remote-pane filtering. |
| `apps/web/src/App.tsx`, `apps/web/src/AppPaneSlots.tsx`, `apps/web/src/lib/useSelection.ts` | Keep Places, Computer and hidden selection. Use upstream's keyboard handoff, notice slot and lone-pane actions in More. |
| `apps/web/src/components/AgentSidebar.css`, `apps/web/src/components/AgentSidebar.tsx`, `apps/web/src/components/Sidebar.tsx` | Carry helpers, office faces, speech state and tree lines onto the utility classes and synced row titles. Hidden agents still share the row body. |
| `apps/web/src/components/ChatMinimap.css`, `apps/web/src/components/ChatMinimap.tsx` | Drop the old stylesheet and keep the preview's shared floating-card style. |
| `apps/web/src/components/CommandPalette.tsx`, `apps/web/src/components/ConversationSearch.tsx`, `apps/web/src/components/Droplet.tsx` | Retain fork agent faces with upstream's layout. |
| `apps/web/src/components/FilePanelResizer.tsx` | Keep panel-specific width rules with the upstream drag preview. |
| `apps/web/src/components/MachineSidebar.tsx` | Carry Computer, Places, folded branch hints and the full office onto the new styles and auto-label search. |
| `apps/web/src/components/RowMenu.tsx` | Keep the optional terminal switch in the Base UI menu and sheet. Drop the unused menu footer. |
| `apps/web/src/components/SettingsDialog.tsx` | Use upstream's focus handling with the Fork page, settings search and assistant settings. |
| `apps/web/src/components/TabStrip.tsx` | Keep group counts, hidden job handling and sheet avatars with styled tabs. |
| `bun.lock`, `scripts/ci-browser-timings.json` | Regenerate the upstream lockfile with Bun. Keep new shard timings without the two browser scripts excluded by the fork. |

`8fc9780fe` replaces the fork's desktop-only lone-pane header rule with upstream's More menu on both phone and desktop. `414c3b6e5` replaces the old minimap layout styles. The fork's shared card appearance and global tooltips stay.

### Self-audit

- Reviewed all 20 conflict resolutions and the dropped-line candidates in the merge report. Helper title sizing moved to row utilities, hidden rows use the upstream title and layout helpers, and the office dock retains its transparent rows. Removed the unused menu footer. Bun resolved `prosemirror-view` to `1.44.4` when regenerating the lockfile.
- New on the merge: `359af3f83` completes the native IME fixture, `37be4ccaf` restores the fork pull request dialog build after upstream removed its stylesheet, and `c3635f4eb` keeps the palette test checking the same mark and badge after the portal move. `2c9a32fa4` fixes the new dialog regression fixture's types.
- The fork grouped-tabs browser check caught the missing fork styles. `0c370955b` loads the individual sheets at the client entry point so Vite's layer pass does not nest their imports. `32ac5ac47` sends the phone pointer release to the held tab after the Base UI sheet hides it from role queries. The browser check still asserts the visible count order and phone selection; no check was removed or weakened. The short Chromium scratch path stayed inside this run's temporary directory.
- All five quick checks passed, as did 779 scoped tests, 54 browser-runner tests and the nine scoped browser scripts after the grouped-tabs rerun.
- `git diff --check 414c3b6e5 HEAD` found no added whitespace errors. Compared with the fork parent, Git shows one blank line at EOF already in upstream's prompt test. No debug code or scratch files were added to the branch.

## Upstream sync to 4f18b019a

| Conflict | Resolution |
| --- | --- |
| `apps/host/core/input.ts` | Keep fallback Escape settling after the input ledger records acceptance. |
| `apps/host/core/status.ts` | Add owning-runtime sessions to the status hub and retain the fork options and inbox hooks. |
| `apps/host/routes/dispatch.ts` | Move fork voice admission to `request-admission.ts`, keep Screen behind admission and keep fork dispatch registration. |
| `apps/host/routes/machine-api.ts`, `apps/host/routes/machine-api.test.ts` | Keep device Open, Omarchy and background updates and their tests with upstream's machine permissions. Pass device extras from `machine-routes.ts` to the event feed and terminal socket. Keep Pi voice and worktree PR paths in `apps/host/services/machines/machine-routing.ts` and private PR reads in `apps/host/services/access/permission-manager.ts`. |
| `apps/host/routes/pane-routes.ts` | Keep conversation deltas alongside actions on the pane's owning runtime. |
| `apps/host/routes/workspace-routes.ts` | Use upstream workspace ownership and split conflicts while retaining fork PR hooks. |
| `apps/web/src/App.tsx` | Keep Screen, hidden selection and Pi pets alongside address-based roster and activity subscriptions. |
| `apps/web/src/AppHeader.tsx` | Keep fork faces and Screen crumbs alongside upstream's selected pane summary. |
| `apps/web/src/components/AgentSidebar.tsx` | Keep helpers, office faces and speaker state in upstream's memoized rows. |
| `apps/web/src/components/ChatView.tsx` | Keep fork motion and footer handoff. Use upstream's indication of the last OpenCode session the pane reported. |
| `apps/web/src/components/MachineSidebar.tsx` | Keep Computer, Hidden and Places slots alongside upstream's separate collapsed rail. |
| `apps/web/src/components/Sidebar.tsx`, `apps/web/src/components/TabStrip.tsx` | Keep the fork agent tree, grouped tabs and marks while subscribing by pane address. |
| `apps/web/src/lib/api.ts` | Reuse SDK requests and errors, retain fork byte accounting and waiting-clock samples. |
| `apps/web/src/lib/machineContext.tsx` | Keep the device event fields alongside SDK-backed subscriptions. |
| `apps/web/src/lib/useAppActions.ts` | Wait for the pane to appear after upstream's tab creation and missing-folder fallback. |
| `apps/web/src/lib/useMachineRoster.ts` | Keep the full roster for selection and pets and project hidden panes out of normal views, including live reads through `apps/web/src/lib/rosterStore.ts`. |

`527b5b99f` replaces the duplicate browser HTTP wrapper and `0f0fdf8f8` replaces the fork's OpenCode last-session notice. No other fork feature was retired. Bun regenerated the root lockfile starting from upstream's copy.

## Upstream sync to 488766023

Upstream adds SSH forwarding between PCs, limits who can type into a relayed pane, and adds live sessions and saved history to the SDK. The host now cleans up after a listener fails to start.

| Conflict | Resolution |
| --- | --- |
| `apps/host/core/input-receipt.test.ts` | Keep the detached Escape-settle tests alongside the upstream mirror capability tests. |
| `apps/host/index.ts` | Keep the fork WebSocket handler on all three host listeners and stop fork speech in the shared teardown from `b75035cf3`. |
| `apps/host/relay/session.ts` | Retire pane typing leases on suspension without treating Pi voice as a pane socket. |
| `apps/host/services/machines/bridge.ts` | Keep the fork bundle revision with the upstream SSH registry checks. |
| `apps/host/services/machines/windows-native.test.ts` | Keep the fork bundle revision in the Windows fixtures alongside upstream's registry tests. |

No fork feature was retired.

## Upstream sync to 79465e1da

Agent Link adds read-only sharing, a thread view and SDK commands. Desktop installs can use the shared herdr-core session. Desktop terminals gain a GPU renderer and a switch back to DOM rendering. Remote PC setup can use an SSH channel bound to the bridge key.

`8bff8dea5` replaces the fork's duplicate release comparison helpers with upstream's machine helpers. `5936a4c4e` replaces the fork's demo response helpers with upstream's `apps/web/site/demo/respond.ts`. Neither removal retires a fork feature.

| Conflict | Resolution |
| --- | --- |
| `apps/cli/plugin.test.ts` | Keep default-session socket tests alongside upstream's launch and link tests. |
| `apps/cli/plugin.ts` | Keep the default-session hook on the split CLI entry. |
| `apps/host/compiled-server.contract.test.ts` | Check the fork's compiled bridge revision with upstream's compiled-server contract. |
| `apps/host/core/input-receipt.test.ts` | Keep Escape-settle coverage alongside ledger receipts and cursor-key delivery. |
| `apps/host/core/input.ts` | Record the fork's fallback Escape settle time after the upstream ledger accepts input. |
| `apps/host/core/status.ts` | Keep helper muting, pane-move workspace IDs and inbox digests with upstream's status lifetime. |
| `apps/host/herdr-core/core-wire.ts` | Use upstream's split wire dispatcher and skip synthetic workspaces in apps/host/herdr-core/core-wire-answers.ts. |
| `apps/host/index.ts` | Wire fork routes, voice and screen sockets into the reorganized host. |
| `apps/host/relay/session.ts` | Use upstream's disposal and resume cleanup and keep Pi voice handling distinct from pane sockets. |
| `apps/host/routes/dispatch.ts` | Keep fork routing and the existing role and origin checks alongside passive sessions and Agent Link. |
| `apps/host/routes/machine-api.ts` | Keep device Open, theme SSE and background roster signals alongside upstream machine actions. |
| `apps/host/routes/pane-routes.ts` | Keep the fork conversation delta with the split pane readers and upstream route changes. |
| `apps/host/routes/server-options.ts` | Keep fork configuration alongside upstream's host options. |
| `apps/host/services/machines/machine-events.ts` | Keep theme and background roster events with upstream's machine feed. |
| `apps/host/services/machines/machines.test.ts` | Keep fork setup and runtime coverage with upstream's protected bridge tests. |
| `apps/host/services/machines/machines.ts` | Keep local runtime labels and hc twin suppression; move revision verification into apps/host/services/machines/machines-setup.ts. |
| `apps/host/services/notify/push.ts` | Keep quiet sends, helper muting and moved workspace alerts, with types in apps/host/services/notify/push-payload.ts. |
| `apps/web/package.json` | Add the upstream SDK workspace and keep the Notes editor dependencies. |
| `apps/web/site/demo/transport.ts` | Add the hidden fixture to upstream's split demo entry, with insertion and PR routing in apps/web/site/demo/paneRoutes.ts and apps/web/site/demo/pcRoutes.ts. |
| `apps/web/src/App.tsx` | Keep the fork app hooks and mount upstream Agent Link surfaces. |
| `apps/web/src/AppHeader.tsx` | Keep the fork header lens and add upstream's Agent Link action. |
| `apps/web/src/components/AgentSidebar.tsx` | Keep fork background filters, grouping and sidebar hooks alongside upstream's sidebar actions. |
| `apps/web/src/components/ChatView.scrollInput.test.tsx` | Keep fork sent-bubble coverage and upstream's frame-by-frame scroll tests. |
| `apps/web/src/components/ChatView.tsx` | Keep fork footer handoff and motion alongside upstream's clamp and scroll changes. |
| `apps/web/src/components/MachineSidebar.tsx` | Keep fork sidebar controls and upstream's machine list changes. |
| `apps/web/src/components/PaneTerminal.tsx` | Keep fork terminal and pane view hooks alongside upstream's renderer changes. |
| `apps/web/src/components/RepoDiff.tsx` | Keep fork PR actions and upstream's diff selection and rendering. |
| `apps/web/src/lib/i18n.ja.ts` | Keep fork Japanese keys with the upstream additions. |
| `apps/web/src/lib/i18n.ko.ts` | Keep fork Korean keys with the upstream additions. |
| `apps/web/src/lib/i18n.zh.ts` | Keep fork Chinese keys with the upstream additions. |
| `apps/web/src/lib/notifications.ts` | Keep fork notifications using upstream's strict optional types. |
| `apps/web/src/lib/settings.legacy-fixture.ts` | Keep the fork legacy settings examples with upstream's fixture revisions. |
| `apps/web/src/lib/settings.ts` | Keep the fork preferences and migrations alongside upstream's settings readers. |
| `apps/web/src/lib/useTabReorder.ts` | Keep folded-tab boundaries and fork strip geometry with upstream's types. |
| `bun.lock` | Regenerate from upstream with Bun; retain Notes resolutions. |
| `packages/protocol/machines.ts` | Keep fork roster and theme fields alongside upstream PC and bridge types. |
| `packages/protocol/protocol.ts` | Keep fork wire fields, including the running tool flag in packages/protocol/conversation.ts, on top of upstream's type split. |
| `scripts/build-remote-bundle.ts` | Stamp the fork revision alongside upstream's release number and protected-channel capability. |
| `scripts/ci-browser-timings.json` | Adopt timings for the upstream assignments and retain the fork's established manual header entries. |
| `scripts/ci-browser.test.ts` | Keep existing manual header entries and upstream coverage for script assignment. |
| `scripts/conventions.test.ts` | Check fork demo routes alongside the moved upstream route modules. |
| `scripts/ratchets/long-files.json` | Use upstream's empty long-file exception list after its splits. |
| `scripts/release-guards.ts` | Keep the shared fingerprint and fork manifest URL alongside upstream's release checks. |

### Verification

- Reviewed all 43 conflicts and the merge report's dropped-line candidates. The core dispatcher matches upstream because the synthetic workspace checks moved to the answer module. The long-file record matches upstream because the split files no longer need exceptions. Other candidates were moved imports, strict optional types, lint fixes, lockfile resolutions, and the two duplicate helpers noted above.
- Generated type and theme freshness, typecheck, lint and build passed. The first typecheck fixture failures were fixed in `38ca9efcc`. The first lint report was new to the merge. `6aa5a7320` fixed the fork diagnostics and `eae069387` recorded the measured ceiling. The build retry passed after the browser build released the Vite lock.
- The bridge tests passed after `3b5e9d07d` made current fixtures use the fork's source revision and kept numeric release examples. The compiled server and relay tests passed with isolated herdr and the PTY host, after attempts without those fixtures failed. No code change was needed for those fixture failures.
- The collector pin and conventions passed against the incoming upstream revision, whose wait counts already include its file moves. Targeted host and web tests and six fork browser scripts passed. Chromium needed a shorter path to the same temporary directory.
- GitHub Actions is disabled for the fork. The PR reported no checks and the Fork CI dispatch returned HTTP 422. GitHub settings were left unchanged.

## Upstream sync to 79dcf9bfa

- Upstream moves the legacy herdr socket and the in-process subscription behind the runtime selector in `79dcf9bfa`. The status collector pins cover both paths and still record the fork's pane-move workspace ID. `apps/host/core/fork-status-collector.test.ts` covers the handoff.
- Upstream splits the relay shell in `ef3ad290d` without changing the fork's relay routes or detached conversation watches.
- Bun regenerated `bun.lock` from upstream after its dependency updates in `44affb232`, keeping the Notes editor dependencies in `apps/web/package.json`. Upstream's install stamp checks the merged lockfile and patches.
- No fork feature was retired.

## Upstream sync to 4a0958946

- `apps/host/core/status.ts` uses upstream's collector split from `703a4e2c5` and still starts and stops inbox digests and mutes helper alerts. `apps/host/core/status-collector.ts` forwards the moved pane's workspace ID so push alerts use its new workspace and helper relationships. `apps/host/core/fork-status-collector.test.ts` checks the handoff.
- The runtime type split from `992d19ea2` keeps the fork's protocol exports alongside the shared runtime types.
- `apps/web/src/lib/ws.ts` keeps detached conversation watches after `c6372b071` by checking the capability on the connection state.
- Bun regenerated the upstream lockfile with no change. No fork feature was retired.

## Upstream sync to 3572635a7

- `apps/web/site/demo/transport.ts` uses upstream's chat turn hold from `1593633c2` and keeps the fork's demo routes, hidden fixtures and shared response helpers.
- `apps/web/src/lib/i18n.test.ts` checks the extracted terminal modules and uses upstream's workspace paths for protocol labels.
- `apps/web/src/lib/useTerminalMount.ts` and `apps/web/src/lib/useTerminalMount.hook.test.ts` follow upstream's mount split from `39fb198e5`. `apps/web/src/lib/terminalMouseSelection.ts` reads the fork's `readsDragsRef` for OpenCode and zoe, without changing Codex's setting. The shared fixture supplies the ref, and `apps/web/src/lib/fork-terminal-drags.test.ts` covers both programs.
- The unused fork copy of the chat failure row is gone. The chat and terminal fallback both use upstream's `ChatFallback.tsx` from `a5feebd31`.
- Upstream did not change the lockfile.

## Upstream sync to d75515e73

- `apps/host/core/status.ts` uses upstream's raw snapshot reader and keeps the fork's helper alert muting, inbox digests and pane-move workspace ID.
- `apps/web/package.json` adds upstream's account workspace without dropping the Notes editor dependencies. Bun regenerated the upstream lockfile.
- `scripts/conventions.test.ts` uses upstream's convention self-tests and checks fork HTTP demo routes alongside upstream's routes. The WebSocket scan still reads only the upstream demo transport.
- The inbox widget registers with the status hub's runtime lifetime, dropping retired local rows and reads without clearing remote rows or widget placements.
- Pixel Office, pull request details and Computer load on demand to stay within upstream's startup JavaScript budget. The Agents sidebar imports the fork's `OfficeSlot.tsx` rather than the office itself.
- No fork feature was retired. The host mailbox still reports the disabled-service error before attempting a fetch.

## Upstream sync to a1b64fb69

- `e79185fd7` and `a886485c1` moved the web and native apps. Fork web modules, site fixtures and regression imports now live under or point to `apps/web/`. The Android assistant, inbox widget and call drawables move with the app to `apps/mobile/android/`. Notes editor dependencies belong to the web workspace; Bun regenerated the upstream lockfile.
- The extracted `apps/web/src/AppHeader.tsx`, `AppPaneSlots.tsx`, `AppDialogs.tsx` and `lib/useAppActions.ts` retain the fork's Computer view, Places, hidden pane handling, office avatars, assistant selection and wait for newly listed terminals. The relocated chat and composer retain the fork's reply fade, footer anchoring and Pi voice entry while using upstream's touch scrolling and composer controls.
- Upstream's caught-up collector start from `13dbe4212` keeps the fork's pane-move parsing, alert filter and widget digests. The route dispatcher injected by `a1b64fb69` still forwards fork routes and Pi voice; an ordinary relay socket can go away while a voice socket keeps its own state. The machine setup and update modules preserve runtime labels, hc twin suppression and fork bundle revision handling.
- The demo retains fork pane and PR fixtures. Settings extraction still joins fork defaults, sanitization and storage to the upstream model. Server CI reach still covers the fork modules imported by server tests. No fork feature was deliberately retired in this sync.

## Upstream sync to a36ec6315

Upstream moves the host and CLI into `apps/`, and splits the wire, crypto, mux, Wasm and hc code into `packages/`. The old installed entry paths still forward. Fork host code moves to `apps/host/fork/`, and the internal re-exports for those modules are gone. `0488e39e0` replaces the fork's collector wait in `ea73bdcef`; the fork's held Escape settle-time fix stays. The upstream Bun lockfile was regenerated with Bun and passed a frozen install.

| Paths | Resolution |
| --- | --- |
| `.claude/skills/verify-attach-join/load.ts` | Load the shared watch budget from the protocol workspace. |
| `.claude/skills/verify-status-collector/pins.json` | Re-record the collector pins from the moved code, including the fork pane-move payload. |
| `app/android/ovis-push/src/main/res/values/strings.xml` | Keep the channel and fallback strings. Gradle still supplies the configurable relay without a duplicate resource. |
| `apps/cli/plugin.test.ts` | Keep named-session coverage with the moved launcher. |
| `apps/host/compiled-server.contract.test.ts` | Use the moved compiled entry and verify its source bridge identity. |
| `apps/host/core/connections.test.ts` | Keep the device-scoped Open tests with the moved connection code. |
| `apps/host/core/status.ts` | Keep helper-alert muting and inbox digests alongside upstream collector ordering. |
| `apps/host/core/terminals.ts` | Use the relocated detached-watch limit. |
| `apps/host/herdr-core/adapter.ts` | Keep the synthetic hidden workspace with the moved hc client. |
| `apps/host/panes/pending-input.contract.test.ts` | Use upstream baseline synchronization from `0488e39e0` without a second fork copy. |
| `apps/host/relay/session.ts` | Keep Pi voice through the virtual relay socket. |
| `apps/host/relay/virtual-socket.ts` | Keep support for fork socket data with the moved relay. |
| `apps/host/routes/dispatch.ts` | Keep fork routes, socket upgrades, device-scoped Open and theme streams with the moved dispatcher. |
| `apps/host/routes/machine-api.test.ts` | Keep the per-device theme and background roster cases. |
| `apps/host/routes/machine-api.ts` | Keep Open, Omarchy themes and hidden-page heartbeats with upstream machine routes. |
| `apps/host/routes/pane-routes.ts` | Keep the newest-page conversation delta and moved pane handlers. |
| `apps/host/routes/workspace-routes.ts` | Keep pull request listing and fetch for worktrees. |
| `apps/host/services/access/auth.ts` | Keep the Pi voice access check and moved runtime auth. |
| `apps/host/services/files/project-favicon.ts` | Keep workspace favicon lookup with moved file helpers. |
| `apps/host/services/machines/machine-events.contract.test.ts` | Keep device theme and roster coverage with the moved server. |
| `apps/host/services/machines/machine-events.ts` | Keep device Open, theme and background event wiring. |
| `apps/host/services/machines/machine-profile-api.contract.test.ts` | Scan relocated fork routes and keep the upstream herdr and leak assertions. |
| `apps/host/services/machines/machines.test.ts` | Keep moved source-bundle and runtime regression coverage. |
| `apps/host/services/machines/machines.ts` | Keep fork source identity, hc twin suppression and local runtime labels. |
| `apps/host/services/machines/remote-bundle.test.ts` | Keep separate manifest release and source-revision checks. |
| `apps/host/services/machines/remote-bundle.ts` | Keep the fork manifest URL, on-demand builds and source-revision checks. |
| `apps/host/services/notify/push.ts` | Keep fork alert filtering with moved delivery code. |
| `docs/remote-pcs.md` | Follow upstream workspace paths and keep the fork bundle host. |
| `packages/hc/core-model.ts` | Keep background terminal classification with moved hc model. |
| `packages/hc/snapshot.test.ts` | Keep fixture coverage for the synthetic hidden workspace. |
| `packages/hc/snapshot.ts` | Keep fork pane fields, hidden terminals and background terminal detection. |
| `scripts/build-remote-bundle.ts` | Build from the new workspaces and stamp the fork source revision. |
| `scripts/ci-server-reach.sh` | Keep the fork settings and translation paths in server CI reach. |
| `scripts/plugin.ts` | Keep the compatibility launcher, and move default-session hook handling to `apps/cli/plugin.ts`. |
| `scripts/release-guards.test.ts` | Check the new source roots, including the moved integrations. |
| `scripts/release-guards.ts` | Keep the shared source fingerprint inputs and adopt upstream telemetry fingerprinting. |
| `scripts/server-artifact.ts` | Compile the moved entry and stamp the fork bundle revision. |
| `scripts/source-scan.ts` | Keep Git-aware filtering while taking upstream glob and root handling. |
| `server/conventions.test.ts` | Use the moved check and carry its private voice socket exception to `apps/host/conventions.test.ts`. |
| `server/index.ts` | Keep the compatibility entry and wire fork routes, sockets and service shutdown in `apps/host/index.ts`. |
| `site/demo/transport.ts` | Keep hidden panes and pull request fixtures on the moved protocol. |
| `src/App.tsx` | Keep the existing fork hook for tab-name learning and upstream access documentation. |
| `src/components/ChatView.scrollInput.test.tsx` | Keep the sent-bubble cases and upstream released-thumb regression. |
| `src/components/MachineSidebar.tsx` | Keep the fork sidebar controls, without the now-unused upstream Settings icon import. |
| `src/components/Sidebar.tsx` | Keep the fork worktree-open hook with moved protocol types. |
| `src/lib/agentRoster.ts` | Keep fork row nesting with moved protocol helpers. |
| `src/lib/api.ts` | Keep the conversation delta and fork endpoints with moved wire types. |
| `src/lib/compose.test.ts` | Keep send, stop and voice action coverage; keep upstream terminal-only command removal from `d2b38ed10`. |
| `src/lib/notifications.ts` | Keep fork notification hooks with moved policy types. |
| `src/lib/settings.test.ts` | Keep Enter mode regression coverage alongside upstream settings tests. |
| `src/lib/settings.ts` | Keep fork settings and Omarchy detection with moved settings types. |
| `packages/protocol/conversation-watch.ts`, `packages/protocol/fork/alerts.ts`, `packages/protocol/fork/core-terminals.ts`, `packages/protocol/fork/inbox-widget.ts`, `packages/protocol/fork/notes.ts`, `packages/protocol/fork/pane.ts`, `packages/protocol/github.ts`, `packages/protocol/omarchy-theme.ts`, `packages/protocol/pi-voice.ts`, `packages/protocol/speech.ts` | Move each fork wire module unchanged out of `shared/`. |
| `apps/host/routes/machine-own-update.test.ts`, `apps/host/routes/machine-update.test.ts`, `apps/host/services/machines/bridge.ts`, `apps/host/services/machines/install-lock.test.ts`, `apps/host/services/machines/machine-account-add.test.ts`, `apps/host/services/machines/machine-core-choice.test.ts`, `apps/host/services/machines/machine-herdr-choice.test.ts`, `apps/host/services/machines/machine-independent-reconnect.test.ts`, `apps/host/services/machines/pc-install.test.ts`, `apps/host/services/machines/remote-host.ts`, `apps/host/services/machines/windows-native.test.ts` | Use relocated bridge helpers and the fork source revision in bridge, install and update paths and fixtures. |

## Upstream sync to 3c3588551

`server/conventions.test.ts` keeps the exception for the fork's private Pi live voice socket and drops the exception for the retired tool broker socket. `29e191bad` removes leftover FAP and ACP code without replacing any fork feature. The Bun lockfile did not change upstream and still includes the fork's Notes dependencies.

## Upstream sync to 080b2f833

| Conflicts | Resolution |
| --- | --- |
| `.claude/skills/verify-status-collector/README.md` | Keep the fork's pane-move coverage note and upstream's instructions for diagnosing a break. Leave old run results out. |
| `AGENTS.md`, `DESIGN.md`, `docs/guide.md`, `docs/native-app.md` | Use upstream's shorter docs. Keep the deployment notes, phone tabs and drawer behavior, and hc deduplication and hidden terminals. Move the Android window and microphone notes here. |
| `bun.lock`, `scripts/build-remote-bundle.ts`, `scripts/source-scan.ts` | Regenerate from upstream's lock with the Notes dependencies. Keep source bundle identity and ignored-file filtering alongside upstream's slimmer bundling and empty-glob guard. |
| `scripts/built-in-browser-demo-regression.ts`, `scripts/film/capture.ts`, `scripts/omp-question-compat.ts` | Follow upstream's removals. The fork edits were regression or capture steps for a browser group or a lens menu, not features of these scripts. |
| `server/core/input-receipt.test.ts`, `server/core/status.ts` | Keep the Escape settle regression, the moved pane's workspace on alerts and the inbox widget shutdown. Remove ACP, browser tokens and sidebar-turn state. |
| `server/dispatch.ts`, `server/index.ts`, `server/machine-api.ts` | Keep fork services, Pane Views, Omarchy themes, device-scoped Open, hidden-page event throttling, Pi voice and worktree PRs. Use upstream's roster encoding and account-status proxy admission. Remove routes for ACP, the built-in browser and Memory. |
| `server/herdr-core/adapter.ts`, `server/herdr-core/snapshot.ts`, `server/herdr-core/snapshot.test.ts`, `shared/protocol.ts` | Keep fork pane labels and roles, the synthetic hidden workspace and the detached watch budget. Drop ACP child holds and built-in browser messages. |
| `src/App.tsx`, `src/components/AgentSidebar.tsx`, `src/components/MachineSidebar.tsx`, `src/components/SidebarSplit.tsx` | Keep Computer, the footer and Hidden agents slots, office faces, helper folds, the full-height office and the fork's divider minimum. Drop ACP row state and the built-in Browser group. |
| `src/components/Markdown.tsx`, `src/lib/useTerminalMount.ts` | Keep PR link routing, word fades, external SSH-host links through the fork's pane-link opener, and terminal drag pass-through. Drop upstream's removed native forwarding helper. |
| `src/components/SettingsDialog.tsx`, `src/lib/i18n.ja.ts`, `src/lib/i18n.ko.ts`, `src/lib/i18n.zh.ts`, `src/lib/paletteSettings.ts`, `src/lib/settings.legacy-fixture.ts` | Keep Fork settings, translations, search entries, the assistant roster and legacy fork fixture coverage. Drop options and labels for upstream's retired pages. |

`4b8212f4c` and `83f9ab076` retire the built-in browser, its native loopback forwarding and related fixtures. The fork's separate SSH-host link opener and Computer view stay. `34220e9e3` retires FAP and ACP, including the fork's former access to ACP row state. `f694ba611` removes Memory; it is separate from the fork's Notes. `8034d001a` retires the old film and OMP compatibility scripts; `077b0eb55` removes the standalone native app guide. No independent fork feature was replaced.

Android windows remain separate tasks. Each remembers its own PC, and changing one leaves the others alone. A live call belongs to the window that started it. `LiveCallService` holds the microphone with a foreground notification while the app is hidden or the screen is locked. Reloading, destroying the activity or swiping away the app stops it. Android 12 and later uses the loudspeaker when no headset is connected. The main manifest declares `FOREGROUND_SERVICE` and `FOREGROUND_SERVICE_MICROPHONE` for calls; Google Play requires the microphone service declaration.

## Upstream sync to 9ac8407b4

| Conflicts | Resolution |
| --- | --- |
| `server/account/account-dispatch.contract.test.ts`, `server/dispatch.ts`, `server/index.ts` | Use upstream's paired-device rights and tests. Keep fork services, Pane Views, Computer, Pi voice and device-scoped event wiring. |
| `server/account/mailbox.ts` | Preserve the disabled-service error before fetch and use upstream's retry handling for HTTP responses. |
| `server/core/connections.test.ts`, `server/machine-api.ts` | Keep the device-scoped Open and Omarchy hooks and tests beside upstream's shared machine-event document and PC links. |
| `server/machines.ts` | Keep runtime capabilities and source bundle identity alongside Tailscale approval and SSH retry states. |
| `src/App.tsx`, `src/components/MachineSidebar.tsx` | Use upstream's PC roster, connection states, retry controls and tab-close guard. Keep Computer, Pixel Office, footer slots, hidden-pane bars and the phone's New workspace button. |
| `src/components/PaneTerminal.tsx`, `src/lib/useSelection.ts`, `src/lib/useMachineRoster.ts` | Keep quiet receipts, terminal drags and hidden-agent selection. Use upstream's Agy wait state and strip account-only PCs on sign-out before applying the hidden lens. |
| `src/lib/compose.ts` | Keep the fork's voice action; use upstream's model fitting. |

`2d6e38af5` replaces the fork's mark-only model fallback from `3e98f60e4`: the composer keeps the name and yields other controls first. The account-only restrictions and new-PC wait came from upstream; `efd635ec6`, `25276beec` and `91e728da5` replace them. Upstream did not change its lockfile; Bun regenerated it with the fork's editor dependencies and verified the result with a frozen install.

## Upstream sync to fe84904ce

| Conflicts | Resolution |
| --- | --- |
| `.claude/skills/verify-status-collector/README.md` | Keep the fork's pane-move note and upstream's first-start coverage limit. Rerun all five explorer schedules and all five mutations on the merged collector. |
| `.claude/skills/verify-status-collector/pins.json` | Keep the fork's pane-move parser pin and regenerate the collector pin for the combined code. |

`fe84904ce` closes the startup gap without replacing the fork's move payload for friend alerts.
`2953bef6d` adds pending-input timeout diagnostics. No fork feature or lockfile changed.

## Upstream sync to c0df041be

| Conflicts | Resolution |
| --- | --- |
| `server/core/connections.test.ts`, `server/machine-events.contract.test.ts` | Keep device-scoped open and Omarchy theme tests alongside upstream's roster notice and fallback tests. |
| `server/dispatch.ts`, `server/index.ts` | Keep pane view routing and fork services beside upstream's peer usage sync. |
| `server/machine-events.ts` | Filter refused pairing rows before the fork's hidden-page throttle; preserve forced refresh on sidebar token changes. |
| `server/machines.ts` | Keep the fork's source bundle identity and use upstream's window PC grace period. |
| `src/App.tsx`, `src/components/MachineSidebar.tsx` | Use upstream's page-wide PC list, state words, retry and polling indicator. Keep Computer, office and footer hooks and the phone drawer's New workspace action. |
| `src/components/AgentSidebar.tsx` | Keep helper folds, fork faces and speech marks with upstream's sorting and batch close. Name sort reads the visible titles after the fork's fold rule. The full-height office keeps its headerless layout. |
| `src/components/Composer.tsx` | Keep the context ring and voice controls beside upstream's usage reset text. |
| `src/components/PaneTerminal.tsx`, `src/lib/useTerminalMount.ts` | Pass the fork's OpenCode and zoe drags through alongside upstream's native clipboard and touch selection. |
| `src/components/Sidebar.tsx` | Keep the fork's tree folds and use upstream's worktree inventory for both the workspace tree and the fork's folded-PC branch hints. |
| `src/lib/settings.ts`, `src/lib/settings.legacy-fixture.ts` | Keep fork device-setting fallback and add upstream's agent sort setting. |
| `src/lib/useMachineRoster.ts` | Retain the hidden-agent lens after page PC naming and merging. Use upstream's roster feed and ordering, deferring the fork's hidden-tab refetch until the page is shown. |

`e079d9db9` replaces the fork's stale roster recovery with upstream's ledger, which replays intervening status updates on the first usable read. `379f39621` replaces the fork's local PC state labels with upstream's shared vocabulary. `6be4d8f7d` removes the count from each PC header; the fork's Agents switch count is separate and stays. `78b3ca94d` brings live Pi, OmP and OmO chat through upstream's extensions; the fork's former Pi live token path was already removed. Pi voice and the conversation page's transcript deltas stay. Upstream did not change the lockfile; Bun verified it with a frozen install.

The restored TUI loads fork settings and translations through shared client modules. `scripts/ci-server-reach.sh` keeps server-side jobs on changes to those files; `scripts/ci-server-reach.test.ts` checks the import graph and covers the fork paths.

## Upstream sync to 21eb170d6

`server/core/status.ts` keeps the Android inbox widget scheduler shutdown next to upstream's card follow-up cleanup from `1f083b5c0`. No fork feature was replaced. Upstream did not change its lockfile.

## Upstream sync to e773296ae

| Conflicts | Resolution |
| --- | --- |
| `DESIGN.md` | Take upstream's header layout description and retain the phone tab placement instructions. |
| `scripts/plugin.ts`, `scripts/plugin.test.ts` | Use the fork's default-session routing for named hooks in both launch and upstream's bound-socket checks. Keep configured sockets authoritative. Test that a repeat start from a named hook recognizes the default server. |
| `server/core/status.ts` | Stop inbox updates alongside upstream's timer cleanup. |
| `server/dispatch.ts` | Keep Omarchy themes alongside upstream's serialized input settlement. |
| `server/machine-api.ts` | Keep Omarchy events and the hidden-page heartbeat interval. Send upstream's named heartbeat event instead of the previous SSE comment. |
| `src/App.tsx` | Keep the desktop title contract, Computer guard and optional View in More setting. Mount the lens in upstream's foldable header and use upstream's badge ownership guard. |
| `src/components/ChatView.tsx` | Show upstream's last-seen OpenCode notice. |
| `src/components/PaneTerminal.tsx`, `src/lib/useTerminalMount.ts` | Pass upstream's native scroll synchronizer alongside the fork's drag pass-through. |
| `src/components/SettingsAppearancePage.tsx`, `src/components/SettingsDialog.tsx` | Keep Follow Omarchy and the fork page inside upstream's settings search groups. |
| `src/components/Sidebar.tsx` | Keep helper folds and fork faces with upstream's shell rows and labels. |
| `src/lib/settings.ts`, `src/lib/settings.test.ts`, `src/lib/settings.legacy-fixture.ts` | Keep fork storage, Enter behavior and telemetry exclusions with upstream's cross-tab key bar revisions. |
| `src/main.tsx` | Keep assistant boot and fork styles with upstream's foldable layout setup. |

No fork feature was replaced. The heartbeat wire format now follows upstream, while the fork still slows it for hidden pages. Upstream did not change its lockfile. A frozen offline install validated the retained lockfile with the fork's Notes dependencies.

## Upstream sync to ea317fd6c

| Conflicts | Resolution |
| --- | --- |
| `DESIGN.md` | Keep upstream's shorter design guide and retain the phone tab setting, transparent header, New workspace drawer action and optional square corners. |
| `docs/remote-pcs.md`, `scripts/release-guards.ts`, `server/remote-bundle.ts`, `server/remote-bundle.test.ts` | Keep fork release URLs and source bundle identity. Adopt upstream's bounded HTTP reads and tests. |
| `scripts/background-agent-detail-demo-run.ts`, `scripts/sidebar-agent-tree-demo-regression.ts`, `scripts/sidebar-split-access-demo-regression.ts`, `scripts/workspace-touch-reorder-demo-regression.ts`, `scripts/ci-browser-timings.json` | Follow upstream's script retirement and timing table. The fork's edits to those scripts were fixture updates; the fork's separate regressions stay registered. |
| `server/account/account-dispatch.contract.test.ts`, `server/account/pc-binding.ts` | Retain the Pi voice argument check. Use upstream's stale-lock identity check and its race regression. |
| `server/core/status.ts`, `server/machine-events.ts` | Keep inbox attribution and the moved pane's workspace alongside upstream's question and move handling. Refresh the fork roster when its visible panes change. |
| `server/push.ts`, `src/lib/notifications.ts` | Adopt localized alert text. Keep native delivery and the widget topic. |
| `server/static.ts` | Keep the Computer view's outbound `frame-src` separate from upstream's opt-in inbound `frame-ancestors`. |
| `src/App.tsx`, `src/lib/useSelection.ts` | Keep Computer and fork navigation resets, the New workspace drawer button and held selection. Use upstream's pane timings, waiting count and icon badge. `src/fork/useForkApp.tsx` adds the waiting count without changing the Screen prefix or host and pane suffix desktop scripts read. |
| `src/components/AgentSidebar.tsx` | Reconcile reorder state against upstream's shown groups and keep fork folder folds. |
| `src/components/ChatTurn.tsx`, `src/components/ChatView.tsx`, `src/components/ChatWork.tsx`, `src/components/Markdown.tsx` | Adopt upstream's chat cards and Markdown controls. Keep streaming fades and Pi edit pairs in the upstream diff cards. |
| `src/components/KeyBar.tsx`, `src/components/PaneTerminal.tsx`, `src/lib/useTerminalMount.ts` | Adopt upstream's direct paste and input composition. Keep Super and the OpenCode and zoe drag pass-through. |

`a7e592eef` replaces the fork's `995912732` stale binding lock fix. Upstream's lock identity includes the recorded holder, inode and ctime. Its regression covers reuse of the same inode and ctime by a different holder. `af5ad518e` retires the four browser scripts above. `1cbeb35b1` retires account join timing state; the fork's WebSocket guard remains. Bun regenerated the upstream lockfile with the fork's Notes dependencies.

## Upstream sync to 7d1db2995

| Conflicts | Resolution |
| --- | --- |
| `DESIGN.md` | Describe the shared state mark and retain the closable-only tab button and optional phone tab-sheet arrow. |
| `src/components/Droplet.tsx` | Draw the shared state mark beside the fork's office face. |
| `src/components/Sidebar.tsx` | Use the shared state mark and keep fork avatar, pane-status and pull request hooks. |

`7d1db2995` replaces the old upstream tab spinner and desktop toast dots. It does not replace any fork feature. The tab strip keeps its grouped-tab hooks; agent state and agent identity are separate marks.

## Upstream sync to d3924b310

| Conflicts | Resolution |
| --- | --- |
| `docs/native-app.md` | Use the short overview from `fd4fca8f2` and keep Android's independent windows, PC selection and foreground microphone details. |
| `server/account/pc-binding.ts` | Keep the file descriptor pinned during stale-lock recovery while taking upstream's simplified account binding code. |
| `server/core/status.ts` | Use upstream's shared broadcast helper alongside the fork's inbox widget status hooks. |
| `server/dispatch.ts`, `server/index.ts` | Use upstream's account admission. Keep local-only Omarchy themes and fork service registration. |
| `server/static.ts` | Keep same-tailnet screen framing inside upstream's bounded CSP cache. |
| `src/App.tsx` | Keep office connection errors and the unfiltered assistant roster alongside upstream's lazy screens. Remove retired device approvals. |
| `src/components/Markdown.tsx` | Keep streamed word fade and PR link routing; read link choices from upstream's stable settings ref. |
| `src/components/SettingsDialog.tsx` | Register the fork page in the shared `src/lib/settingsPages.ts` list and keep the fork page's search, deep links and assistant settings. |
| `src/lib/settings.ts` | Keep Follow Omarchy in the context alongside upstream's settings ref, cached custom theme key and grapheme-safe quick replies. |
| `server/dispatch.test.ts`, `server/machine-herdr-switch-retry.test.ts`, `src/components/ChatTimeline.test.tsx`, `src/components/MachineSidebar.loading.test.tsx`, `src/components/ShellPcs.test.tsx` | Follow `d3924b310` in dropping these suites; fork changes were fixture or import updates only. |
| `server/hc-machines.test.ts`, `server/project-favicon.test.ts`, `src/lib/filePanelWidth.test.ts`, `src/pwa-notification.test.ts` | Follow upstream's pruning and keep fork assertions in `server/fork-hc-machines.test.ts`, `server/fork-project-favicon.test.ts`, `src/lib/fork-filePanelWidth.test.ts`, and `src/fork-pwa-notification.test.ts`. |

No fork feature was replaced. `3bbb02696`, `e1c621e9d` and `385cb3fa3` replace the old upstream account controls and admission flow, not the fork's separate integrations. Bun regenerated the root lockfile from upstream's copy with the fork's Notes dependencies.

Upstream's mailbox tried to use an invalid URL when the account service was off. The follow-up returns its configuration error before fetching. The sign-in contract still checks both refusals and now checks that turning the service off sends no requests.

## Upstream sync to 869f4a97c

In `server/machine-api.test.ts`, keep the fork's hidden-page event stream and per-device Omarchy theme tests. Take upstream's removal of the signed-block acceptance test: account blocks and freezes no longer keep devices out. The tests for forwarding account records and refusing them when the account release is off still run. The removed TypeScript inbox and key helpers have no callers in the fork.

`src/fork/github/GithubInbox.css` keeps the `--fs-row-sub` token for the GitHub and Notes lists. Outside the wide sidebar, subtitles use 15px at comfortable density and 14px at compact density, both scaled by `--ui-scale`. The wide sidebar still uses `--fs-sm`.

## Upstream sync to b10128055

| Conflicts | Resolution |
| --- | --- |
| `DESIGN.md` | Describe upstream's browser-style tab controls alongside the phone tab preference, transparent header and the controls mounted by `src/fork/HeaderLens.tsx`. |
| `docs/native-app.md` | Keep the microphone foreground service and document which manifests supply the other Android permissions. |
| `bun.lock` | Regenerate from upstream's lockfile with Bun, retaining the TipTap dependencies for Notes. |
| `src/components/PaneTerminal.tsx`, `src/lib/useTerminalMount.ts` | Pass upstream's `secretNowRef` for masked prompts and keep the fork's `readsDragsRef` hook for agents that handle terminal drags themselves. |

No fork feature was replaced in this sync. The desktop-only account sign-in card does not change the fork's native alerts or live voice.

## Upstream sync to f470079d1

| Conflicts | Resolution |
| --- | --- |
| `scripts/inbox-mode-demo-regression.ts`, `src/components/InboxList.test.tsx`, `src/components/InboxList.tsx`, `src/components/InboxRail.tsx`, `src/lib/agentInbox.ts` | Follow `f470079d1`: remove Agent Inbox and its tests, including the fork's inbox-only back, row menus, avatars and settings. The Android widget is separate and stays. |
| `scripts/drawer-modal-regression.ts`, `src/App.tsx`, `src/components/MachineSidebar.tsx` | Keep the phone drawer's New workspace button, touch folder folds, Computer, office and fork footer. Mount the fork's remaining places in the workspace sidebar. |
| `src/components/CommandPalette.tsx` | Keep fork faces in pane results and remove Agent Inbox commands. |
| `src/components/PaneTerminal.tsx`, `src/lib/useTerminalMount.ts` | Mount and refit directly as upstream does without the inbox overlay. Keep terminal drag handling and fork preferences. |
| `src/lib/settings.ts`, `src/lib/settings.test.ts`, `src/lib/settings.legacy-fixture.ts` | Drop the retired phone inbox choice. Keep the fork's terminal choices and legacy fixture. |

`src/fork/navigation/Places.tsx` puts Pull requests and Notes beside Settings in the desktop sidebar footer and phone workspace drawer via `MachineSidebar`'s `footerAfterSettings` slot. Settings → Fork → Places → Pull requests (`pullRequests`) and Settings → Fork → Places → Notes (`notes`) control the buttons independently of upstream's Settings → GitHub → Show pull requests (`showPullRequests`). On wide screens, the detail opens beside the list and the Back arrow returns to workspaces. On phones, Back returns to the workspace list before closing the drawer.

`src/fork/hidden/HiddenAgents.tsx` adds a collapsed `+N hidden` row with open and Unhide controls via `MachineSidebar`'s `agentsEnd` and `AgentSidebar`'s `listEnd` slots. The ordinary roster and tabs stay filtered. `src/fork/sidebar/` owns the retained helper fold code. The fork-only browser checks exercise these paths with demo data.

The older inbox entries below are history. Agent Inbox and its hooks, phone setting, avatar variant, row menu and filter are no longer shipped.

## Upstream sync to 2be89a024

| Conflicts | Resolution |
| --- | --- |
| `changelog.d/chat-image-labels.md`, `src/components/ChatTurn.test.ts`, `src/components/ChatTurn.tsx`, `src/components/ChatWork.tsx`, `src/components/Composer.tsx`, `src/components/Markdown.tsx`, `src/components/SentWaiting.tsx`, `src/lib/uploadedImages.test.ts`, `src/lib/uploadedImages.ts` | Use upstream's image labels, preview cache and tests. Keep reply speech, streaming word fade and send motion, including the pending row's height. |
| `scripts/ci-browser-timings.json`, `scripts/ci-browser.test.ts` | Take the new timing order and drop upstream's retired checks. Keep the fork's manual tab mark check out of the timed lane. |
| `server/collector.ts`, `server/core/status.ts` | Keep the workspace of a moved pane, alongside terminal keeper loss events. |
| `server/dispatch.ts`, `server/index.ts`, `server/machine-api.ts`, `server/machine-events.ts`, `server/machines.ts` | Keep device-scoped theme and open events, Pi voice, pane views, PR routes and source bundle identity. Keep window-scoped PC admission and redaction separate from the fork's background event filter, which also passes terminal loss. |
| `shared/preferences.ts`, `src/components/SettingsDialog.tsx`, `src/lib/settings.legacy-fixture.ts`, `src/lib/settings.ts` | Keep fork settings and their migrations beside the browser and terminal restore settings. Use upstream's Hide the Agents list setting as it is. |
| `site/demo/transport.ts` | Keep fork demo routes with upstream's route table and fictional PC data. |
| `src/App.tsx`, `src/lib/useMachineRoster.ts` | Keep the fork's hidden pane roster, Computer view, office and assistant, alongside upstream PC rows and browser controls. |
| `src/components/AgentSidebar.tsx`, `src/components/MachineSidebar.tsx`, `src/components/Sidebar.tsx` | Keep Computer, footer, helper folds and office faces with upstream's list switch, PC reorder and workspace agent menus. The shared agent menu now hooks up Hide and Speak replies for both lists. |
| `src/lib/notifications.ts`, `src/lib/useAlertSignals.ts` | Keep native notices and helper mutes. Use upstream window names and the PC-wide terminal loss alert, with the app icon for pane-less alerts. |

`f4da96f94` (devswha/ovis#5216) replaces the fork's image labels and immediate sent previews from `30fd31e57`, `31df3e19e` and `916698ed4`, and the fork's changelog fragment `changelog.d/composer-image-labels.md`. Upstream wins where it behaves differently too: only an uploaded image becomes an `[Image #N]` chip, and a path typed by hand stays as typed, on every device. The fork carries no image label setting, migration or hook. `src/fork/chat/fork-imageLabels.test.tsx` checks that a device with saved fork settings, a saved receipt or a remembered pane gets upstream's labels. `src/components/SentWaiting.tsx` keeps `origin/main`'s three-line hook for the pending row's height, covered by `src/fork/chat/fork-sentWaiting.test.tsx`. `239b661fb` (devswha/ovis#5237) replaces the fork's automatic hiding of the Agents list while Fold helpers and Agents under workspaces are both on. Upstream wins: Hide the Agents list is off until chosen, on every device, and the fork carries no fallback, live update or Reset for it. `src/fork/sidebar/fork-MachineSidebar.test.tsx` checks that a device with both fork settings on keeps the list until the setting is chosen. The root lockfile came from upstream and passes a frozen Bun install.

The machine profile's route walk scans all server files, including the fork, and the fork's shared route declarations. It checks every response for leaks, asserts exact responses for routes that answer locally, and keeps the upstream herdr assertion for all other routes. `server/fork/fork-machine-profile-api.test.ts` also runs the local cases without a herdr listener.

## Upstream sync to 92bc6cd5a

| Conflicts | Resolution |
| --- | --- |
| `THIRD_PARTY_NOTICES.md` | Keep the fork's voice orb attribution. Upstream removed the Orca-derived file and its notice in `92bc6cd5a`. |
| `integrations/pi-ask.test.ts`, `server/agent-tools/drivers/pi-model.test.ts`, `server/agent-tools/drivers/pi-model.ts`, `server/agent-tools/drivers/terminal-model.ts` | Upstream's `79a31edc4` replaces the fork's plain Pi picker, including Pi's terminal redraw. It also checks for process replacement across requests and confirms changes that answer late or leave no choices. Keep upstream's Claude model error from `dcf89da16`. |
| `server/core/status.ts` | Keep the moved pane's workspace for alerts. Move the built-in browser token with the pane and use upstream's shared task resolver. |
| `server/dispatch.ts`, `server/machine-api.ts` | Register upstream's GJC tasks and side questions alongside Follow Omarchy and the fork's Pi voice and pull request proxy routes. |
| `server/herdr-core/adapter.ts`, `server/herdr-core/machine-bridge.ts`, `server/herdr-core/snapshot.ts`, `shared/protocol.ts` | Keep hidden-workspace filtering, PC target and host, and fork pane labels alongside the core's status timestamps, PC logout warnings, browser launch environment and draft handling. |
| `site/demo/transport.ts` | Keep the fork's pull request responses alongside the side question demo. |
| `src/App.tsx`, `src/components/AgentSidebar.tsx`, `src/components/InboxList.tsx` | Keep hidden panes out of the normal lists and carry fork tree and fold metadata alongside logout warnings and core status times. |
| `src/components/KeyBar.tsx`, `src/components/KeyBarEditor.tsx`, `src/lib/settings.ts` | Use upstream's movable Input line, Paste and Attach controls from `73c1c51eb`. Keep Super, saved chords and fork device migrations. New devices start on Lean. Legacy fork devices with no saved bar keep the old keys and gain the controls where their custom bar previously drew them. |
| `src/lib/i18n.test.ts` | Check dictionary ownership for both the fork's inbox row menu and upstream's side questions. |

Upstream's root lockfile is unchanged from the merge base. Bun validated the retained Notes resolutions offline against the merged manifest. An offline regeneration starting from upstream's lockfile could not resolve the uncached TipTap manifests.

## Quick checks

- `bun run generate:types --check`
- `bun run generate:themes --check`
- `bun run typecheck`
- `bun run lint`
- `bun run build`

## Upstream sync to 8a0aa6072

- `8de1f5d75` and `7f7414a8c` replace the phone waiting-copy shim and keep the chat working until the answer arrives.
- `e041797f7`, `d2dfa97b7` and `8a0aa6072` own accepted-send follow, waiting-copy replacement and the tall-send browser tests.
- `ff9eb182f` replaced the old Animated replies switch with answer and block fades in this sync. Upstream follow replaces the fork's send animation path.
- `c107865fb` replaces theme-card clipping overrides and their duplicate browser script. The no-snap and arrow updates stay.
- `14b3bc1f9` replaces the mute fixture's status handling. The fork still tolerates animations canceled by the page before a capture.
- `2b9547bbe` discards old terminal drafts with no safety stamp. Existing stamped drafts still block the office's voice send until the person confirms.

## Upstream sync to 857ecf526

| Conflicts | Resolution |
| --- | --- |
| `DESIGN.md` | Kept the phone-tab preference and documented upstream's route, waiting count and menu locations. |
| `app/android/app/src/main/java/sh/ovis/app/MainActivity.java` | Open account rings while retaining the window's PC, its scoped links, and the fork's call and assistant hooks. |
| `public/sw.js`, `src/lib/notifications.ts` | Keep native permission support. Use the monochrome icon as the fallback and notify upstream listeners when native permission is granted. |
| `scripts/ci-browser-timings.json`, `server/account/review-ssh-p8.test.ts` | Retire the signed-list timings and fixture. Omit the timing for the tab-mark script the fork already keeps off the browser lane. Keep the source bundle identity in the surviving `apps/host/services/machines/machine-account-add.test.ts` fixture. |
| `apps/host/core/status.ts` | Move sidebar turn hints and the pane's workspace metadata together. Stop both the turn hints and the widget scheduler. |
| `apps/host/routes/dispatch.ts`, `apps/host/index.ts` | Register upstream task agents and retained fork services, including Follow Omarchy. Use the upstream Pi approval setting. |
| `apps/host/routes/machine-api.ts`, `apps/host/services/machines/machines.ts` | Keep Pi voice and worktree PR proxy routes beside upstream's agent routes. Keep source-bundle identity and upstream PC identifiers. |
| `apps/host/agents/common/transcript-records.ts` | Clear completed tools' running flag and keep upstream background-task titles and run IDs. |
| `packages/protocol/preferences.ts`, `packages/protocol/protocol.ts` | Keep both sets of shared setting fields and pane metadata, including fork roles and upstream sidebar work hints. |
| `src/App.tsx` | Keep the fork drawer, inbox places, hidden selection and Computer view alongside the PC switch and carrier status. |
| `src/components/AgentSidebar.tsx`, `src/components/MachineSidebar.tsx` | Keep the office, helper folds and Computer button with upstream's resting-row focus and PC menus. |
| `src/components/Sidebar.tsx`, `src/components/TabStrip.tsx` | Keep checkout actions, job tabs and hidden-pane actions alongside upstream fold controls and rename cleanup. Deduplicate actions only for the selected pane's own single-pane tab. |
| `src/components/ChatTurn.tsx`, `src/components/ChatView.tsx`, `src/components/ChatWork.tsx` | Keep live replies, sent motion and Pi edit diffs alongside touch metadata, background wait and Antigravity details. |
| `src/components/Composer.tsx`, `src/components/PaneTerminal.tsx` | Use upstream's model pill and context ring. Keep Pi voice and custom terminal drags with upstream interrupt support. |
| `src/components/KeyBar.tsx`, `src/components/KeyBarSettings.tsx`, `src/lib/keyBar.ts` | Preserve Super and saved modifier chords. The settings wrapper follows upstream, with the Computer view option carried into `KeyBarNewKey.tsx` and `KeyBarPalette.tsx`. `KeyBarEditor.tsx` recognizes Super for reordering. |
| `src/components/SettingsDialog.tsx`, `src/lib/paletteSettings.ts` | Keep the Fork page, search aliases and assistant settings in upstream's grouped Settings. |
| `src/lib/settings.ts`, `src/lib/settings.test.ts`, `src/lib/settings.legacy-fixture.ts` | Preserve existing fork migrations, including Return, alongside upstream's dedicated key bar records and old-client fixtures. |
| `src/lib/i18n.test.ts` | Keep dictionary ownership checks for both sets of components. Restore Closed for fork PRs and share the empty agent label with the office. |
| `vite.config.ts` | Use upstream's tagged build version. |

Upstream replacements:

- `2984ca8a2` makes Pi shell approvals configurable. The hardcoded bypass is gone. Upstream defaults to asking.
- `10f6e58fa` supplies the context ring and its tap behavior. A plain Pi pane switches its model through upstream's switch and the web UI's pi extension, so the fork's Pi model picker is gone. The personal ovis-model extension still records the windows the ring reads and streams live replies.
- `074c692c4` replaces the expanded key row with layouts and panels. `5a93dbaf7` and `8e367fa8b` replace the old key bar editor.
- `532fbcae4` and `2de31c871` retire signed-list pairing and its fixtures. `67a0ccd68` moves the new-PC notice into Settings.
- `8b933593f` moves text folding and find behavior into a shared helper. The fork's tool detail still uses it.
- `6c70790bc` removes the composer path strip. `420680e32` shows the waiting count once, and `4e4fc6639` places PC routes and controls on the sidebar row.
- `a3dbaed3d` replaces the stock icon used as the notification fallback.

Upstream did not change the lockfile from the previous merge base. The fork's existing Notes lock entries remain.

The second review compared all 34 conflict paths against both parents. The retired SSH fixture and the key bar wrapper are the two paths that match upstream. The active SSH fixture and the new key bar editor carry their remaining fork behavior. The review also restored Context circle, which fork commit `6477a3218` had retired before this merge. The setting now lives on this device under Settings → Fork → Chat. It defaults to visible and reads saved values from both fork storage and older settings records. Composer hides the ring when the setting is off and measures the status row again when it changes.

Local verification passed generated type and theme freshness checks, TypeScript, the production build, 695 client tests and 1,295 server and shared tests. Chromium covered both fresh and migrated preferences, the fork feature flows, grouped tabs, tab alignment, the rail, Pixel Office and the new key bar editor. The phone speech test had to reveal the action row by tapping the reply first, as upstream's touch UI now requires. The offline install could only populate part of the package tree, so local verification used a complete installed copy. Whitespace checks against upstream passed. The eight whitespace diagnostics in the comparison with the fork's original head also appeared on upstream alone.

### Second review verification

The offline Bun cache was incomplete. The merged checkout now has dependencies from an installed copy with the same lockfile, with the merged Legend List patch applied. Cargo built the Rust PTY host offline. Workflow syntax, generated files, TypeScript and the build passed. Eight browser scripts passed, including Pixel Office, the header ring, the key bar and the fork preference and feature flows. The new Context circle regression failed before the restoration and passed after it. The Super regression passed after its fixture supplied the test window's resize observer.

| Failed check | Result |
| --- | --- |
| `scripts/conventions.test.ts` | Speech tests now wait for a request or a playback state. The rerun passed with the unit runner's timeout. TypeScript needed the resolver type inferred from Bun's API. |
| `scripts/ci-browser-parallel.test.ts` | Removed the stray tab-mark timing. The rerun passed. |
| `scripts/ci-browser.test.ts` | Registered Pixel Office in the browser lane. The rerun passed. |
| `src/pwa-notification.test.ts` | Expected the monochrome fallback from `a3dbaed3d`. The rerun passed. |
| `src/components/RowMenu.test.tsx` | The keyboard handler now checks whether the event came from an actual footer. All menu tests passed on rerun. |
| `apps/host/account/pc-binding.test.ts` | The stale-lock race passed on rerun and on plain upstream. |
| `apps/host/agents/common/shell-agent.test.ts`, `apps/host/services/access/lan-https.test.ts` | Both failures repeated on the merge and on plain upstream `857ecf526`. The bash login lost the fixture PATH and LAN HTTPS returned 403 where the test expected 401. The branch stays local under the stop rule. |

The first full fast run finished all 1,452 unit files while the review fixes were in progress, so its report recorded a source change. The failed files were rerun against the resulting checkout. The upstream failures still block a push and remote checks.

The follow-up fast run reproduced the PC binding lock race when a deleted lock's inode and timestamp were reused. `apps/host/account/pc-binding.ts` holds the observed lock open while checking its owner and reclaiming it. The existing regression still requires the replacement lock to survive. This fix is an upstream candidate.

## Grouped sub-agent tabs

Upstream candidate (A), behind **Fold sub-agents** (off by default). It groups tabs only: the Agents list folds
helpers under upstream's own Fold helpers under their agent.
`src/fork/tabs/groupAgentTabs.ts` hides a job agent's tab (an hc pane whose `parent_pane_id` is in
another tab of the same workspace, descendants included) from the strip and counts it on its visible
parent, without changing real tabs or order; missing parents and cycles remain ordinary tabs. The
parent tab shows a small "+N" after its name, the workspace tree's `ForkFoldCount`
(`src/fork/sidebar/HelpersFace.tsx`, the same `workspace-fold-count` styling), N being its hidden job
agents, running or not. Right click or touch hold on that tab opens its usual menu (rename, close,
move and the rest stay) with one more section, built by `forkJobItems` in `src/fork/tabs/jobMenu.tsx`:
one item per pane of the hidden tabs (groupAgentTabs' `folded`), each selecting its own pane: a job
agent with a Bot icon in its state colour (`RoleIcon`), its pane name and its hc role, and any other
pane sharing its tab as a plain terminal, so none is out of reach. While a hidden child is open, its
parent's touch menu keeps that pane's own actions, as the open tab's menu has them. The desktop row, the phone header row, the desktop More
overflow and the phone tabs sheet all list them under their parent. While a hidden child is the
selected pane, its parent tab shows selected and the sheet offers to move that parent. The
header/pane title keeps naming the child.
This replaced the Bot chips on the parent tab (`TabChips.tsx`, `tabGroupLayout.ts`, `tab-chips.css`,
RowMenu's `trailing` slot and useTabReorder's `dropBoundary`, all removed): one marker and the menu
the tab already has, as the workspace tree folds helpers. Fork-only role metadata lives
in `packages/protocol/fork/pane.ts` and `packages/protocol/fork/core-terminals.ts`: only hc labels `role=implement`,
`review` or `explore` become optional `agent_role`; herdr and old bridges omit it.
Upstream hooks: `packages/hc/snapshot.ts` adds `forkPaneFields` to the existing fork import
and one spread in `paneOf`; `packages/protocol/protocol.ts` adds one type import and one intersection.

Hook footprint (insertions/deletions measured with `git diff --shortstat <merge-base> <ref> -- <file>`).
Before is `dbb59cd8` vs `70c68e28`; after is this branch vs `211b76579`:

| Upstream file | Before | After | Hooks added here |
| --- | --- | --- | --- |
| `src/components/TabStrip.tsx` | +55/-26 | +59/-27 | 3 imports; grouping call, open-parent mapping (including sheet moves), "+N" mount, no pane position for an open hidden child, job items in the tab menu, More and sheet |
| `src/components/RowMenu.tsx` | +19/-8 | +10/-3 | none left from this feature (the `trailing` slot is gone) |
| `src/lib/useTabReorder.ts` | +12/-6 | +8/-6 | optional adjacent-boundary callback, so a parent moves past its hidden children in one step |
| `packages/protocol/protocol.ts` | +15/-1 | +17/-2 | type import + intersection |
| `packages/hc/snapshot.ts` | +3/-1 | +14/-3 | existing fork import extended + pane spread; totals include hidden-workspace projection |
| `scripts/ci-browser.sh` | +5/-2 | +7/-2 | fork regression registrations shared by serial/parallel browser lanes |

Regression coverage: `src/fork/tabs/groupAgentTabs.test.ts`, `src/fork/tabs/jobMenu.test.tsx`,
`apps/host/fork/fork-pane-role.test.ts` and the opt-in cases in `src/fork/tabs/fork-TabStrip.test.tsx`
(hidden child, "+N", job items in the tab menu and sheet, selection through them, and moves
for the visible parent, including from the sheet while its child is selected).
`scripts/fork-grouped-tabs-demo-regression.ts` uses synthetic demo-only parents and hc roles to check
desktop/phone "+N", the right-click and touch-hold menus, the phone sheet, the More overflow, a
child's selection and title, and the setting disabled. No real session or user state is used.

## Inbox clarity

Reusable upstream candidate. `src/fork/inbox/inboxRows.ts` applies the sidebar's existing family ordering after inbox filters/search,
before held ordering: a waiting helper brings its conductor with it, siblings keep their input order, and a
filtered-out conductor leaves a normal row. `forkInboxNesting` then decorates only families contiguous
in the drawn order: held helpers cannot connect to a parent below them or across an unrelated row.
IDs are machine-scoped. Fork CSS draws an indent and connector; pictures keep their normal full color. This follows the existing Ovis sidebar rather than
introducing a competing agent-group interaction.

`src/fork/inbox/InboxBack.tsx` replaces inbox branding with an accessible, fork-translated Back arrow on
wide windows only. Both App's header slot and the inbox's actual desktop rail use the existing exit
action. The classic shell never mounts an arrow; a phone's inbox home mounts neither arrow nor brand.
When Hide logo is off both slots keep their upstream contents. Fork CSS alone hides the classic
sidebar brand (no App hook), removing its flex gap while keeping New workspace and Collapse sidebar.
The footer's Open agent inbox entry and the menu remain reachable.

Hooks added/changed by this task (upstream files only):
- `src/components/InboxList.tsx`: one import, one `forkInboxRows(...)`
  wrapper before the hold, one `forkInboxNesting` call after it, one carried nesting flag and one
  row-class suffix. Fork diff **+2/-1 → +8/-6** (first review **+7/-5**).
- `src/App.tsx`: one import plus one `ForkInboxBack` mount in the existing inbox-only branch. The sidebar's foot is upstream's own, extracted from `MachineSidebar.tsx` into `src/components/SidebarFooter.tsx` (a move, a candidate upstream PR; its row sizes move from `.sidebar-shell` to a shared rule in `Sidebar.css`).
  Fork diff **+43/-62 → +45/-63**.
- Settings → Fork (`src/fork/settings/SettingsRows.tsx` `ForkPage`, `src/fork/settings/page.ts`): every fork switch on one page, grouped Places, Chat, Agents and Look, before About. Upstream hooks: `FORK_PAGE` in `SETTINGS_PAGES` in `src/lib/settingsPages.ts`, `case "fork"` in `pageNote` and the page switch, the label in `SettingsDialog.tsx`, and the page id plus palette entry in `src/lib/paletteSettings.ts`. The groups are stacked on one scrolling page with no tabs, and Follow Omarchy is in Look.
- `scripts/fork-places-demo-regression.ts` checks the sidebar footer and phone drawer, search, wide detail panes and Back to workspaces.
- When Notes or Pull requests replaces the workspace list, `src/fork/github/GithubInbox.css` hides the workspace header controls and tabs. It gives that space to the place unless the row carries window controls or the sidebar's reopen button. Back and the place's own controls remain.
- `src/components/Markdown.tsx`: one `openPullLink` call in the link click handler (`src/fork/github/pullLinks.ts`): a
  plain click on a github.com pull request link opens its page in the Pull requests view (`GithubInbox.tsx`).
- `src/components/InboxRail.tsx`: one import plus a one-line `ForkInboxBack` mount at the top
  of the rail. Upstream's rail has no exit there now (its monitor button sits in the lower group), so with Hide logo on the
  fork's Back arrow is drawn there. Upstream hides App's header in
  inbox mode, so this additional mount is needed for the requested desktop exit to actually appear.
- `src/lib/agentRoster.ts`: export the already-generic `nestRows` helper (one changed line, no
  behavior change), avoiding a duplicate algorithm in the fork. Fork diff **0 → +1/-1**.
- `apps/host/fork/routes/routes.ts` (fork-owned): supplies cached snapshots, or a local snapshot when the
  machine manager is disabled. No extra upstream route hook.

Scoped nesting checks: `TMPDIR="$HOME/.cache/ovis-tmp/inbox-agent-clarity" bun test
src/fork/inbox/inboxRows.test.ts src/lib/agentRoster.test.ts src/components/InboxList.test.tsx` exited 0
(71 tests), after the test-only commit exited 1 with the fork function still absent.

Final scoped verification: `TMPDIR="$HOME/.cache/ovis-tmp/inbox-agent-clarity" bun test
src/fork
src/components/InboxList.test.tsx src/components/InboxMode.test.tsx src/components/InboxRail.test.tsx
src/lib/agentRoster.test.ts src/conventions.test.ts apps/host/conventions.test.ts` exited 0 (166 tests,
18 files). Back-button RED exited 1 before implementation; its first GREEN attempt exposed an
incomplete browser stub in the new test. Adding the SettingsProvider's DOM/event boundary fixed it
(33 tests passed, including InboxMode and InboxRail). Scoped TypeScript over the changed TS/TSX roots
exited 0, after generating the vendor declarations as `scripts/typecheck.ts` does. An initial scoped
config without that vendor reference checked upstream vendor sources under app strictness; the same
16 vendor errors reproduced on base `ae7bb1e2`. That diagnostic setup was corrected, not vendor code.

The three inbox browser regressions (`inbox-mode-demo-regression.ts`, `inbox-mode-panes-demo-regression.ts`,
`inbox-mode-rail-demo-regression.ts`) each exited 0 in `herdr-ci-runner:local` as user `runner`, with no
host network or credentials. A separate demo-only capture exited 0 at 1440px and 390px with nesting
on: the desktop arrow leaves the inbox, classic has no arrow/logo or empty brand gap, the
footer entry is visible, and phone home has no arrow/logo. Evidence remains under
`$HOME/.cache/ovis-tmp/inbox-agent-clarity/screenshots/fork/`. All browser TMPDIRs were under the runner's home cache.
Whole-project typecheck, `bun run check fast` and `bun run build` were skipped per implementer scope;
the browser regressions built their own disposable demo bundles. No push, PR, deployment or merge.

Self-audit: no auth/API shape changes, secrets, dependencies, generated-source edits or tint; retained
old cache format and protect unknown project documents. Ordering reuses upstream's cycle-safe helper.
Minimal upstream hooks and disabled-state fallback verified. No Bigpowers state/plan files created.

Review finding 2 reproduced in a focused InboxList: an orphan helper and another row moved when
their conductor appeared. Nesting now precedes `heldOrder`, so the new conductor appends while the
reader holds a place, and the family nests once focus leaves. The fork component regression exited
1 before implementation; `TMPDIR="$HOME/.cache/ovis-tmp/inbox-agent-clarity-review" bun test
src/fork/inbox/fork-InboxList.test.tsx src/fork/inbox/inboxRows.test.ts src/lib/agentRoster.test.ts
src/components/InboxList.test.tsx src/conventions.test.ts` exited 0 (86 tests).

Review verification: the combined touched/fork, push and conventions suites passed (254 tests,
21 files); scoped TypeScript passed after correcting the new alert test's optional-value assertion
typing. All three inbox browser regressions passed again in the CI image as `runner`, with no network
or host credentials. Logs, exact commands/exits and screenshots are under
`$HOME/.cache/ovis-tmp/inbox-agent-clarity-review/`. Self-audit passed correctness, security, performance,
types, coverage and hook scope: no new dependency, generated source, wire contract, polling or RPC.
Whole-project checks/build remain skipped; browser runs built only disposable demo bundles. No push,
PR, deployment or merge. The Bigpowers churn/RED-isolation scripts are absent and were not recreated.

Second review, held decoration: both focused-list orders reproduced the incorrect connector
(exit 1). The fixture initially assumed snapshot order controlled activity ties; the existing inbox
actually uses workspace order, so the regression now sets explicit activity ranks. The new pure
`forkInboxNesting` test also went RED before its implementation. It walks the drawn ancestor path
without sorting, breaking it at unrelated rows; `forkInboxRows` reuses it for unheld families. The
only new upstream hook is the one-line decoration call before rendering.

Final second-review verification: 257 tests across 21 touched/fork/conventions files, scoped strict
TypeScript, the three inbox browser regressions in the CI image and whitespace checks all exited 0.
Exact commands/exits and audit checklist are under
`$HOME/.cache/ovis-tmp/inbox-agent-clarity-review2/verification.md`; browser logs/screenshots are beside
it. The combined run included the earlier server push regressions. Full-suite typecheck,
`bun run check fast` and production `bun run build` remain skipped per scoped-check instructions;
browser regressions build only disposable demo bundles. Self-audit covered correctness, security,
performance, types, coverage and fork hook scope: no new dependency, payload, setting or poller.
No push, PR, deployment, merge, generated-source edit or Bigpowers state/spec artifact.

## Helper folds in the workspace tree

Kind: user preference over upstream behaviour (pile B), triggered by Fold helpers under their agent
(`foldHelpers`) together with Agents under workspaces (`sidebarAgentTree`). Both stay off by default.
The fork used to hide the Agents list while both were on. Upstream's Hide the Agents list (`239b661fb`,
off by default) replaced that: the list stays until that setting is chosen. When hidden, the list and
divider make room for the PCs section; the filter, footer and inbox entry stay.

With both on:
- Each workspace's agents list a helper right under its agent (a helper's helper under that helper), by
  `parent_pane_id`; a helper whose agent is in another workspace stays a normal row. The agent's picture is
  the fold caret (`ForkHelpersFace`) and its title gets the hidden helpers' "+N" (`ForkFoldCount`). A blocked
  helper and the selected pane stay in sight while folded; a sidebar filter folds nothing. Which agents are
  open is shared with the Agents list (`HELPERS_OPEN_KEY`, `useForkOpenHelpers`, a store read
  from storage on each draw, so turning the tree on shows what the Agents list opened meanwhile).
- An agent row drops its tab name after the title (the row's hover title keeps it); the agent's live name stays.

The Agents list itself is upstream's: its rows keep their tab names, and with Fold helpers under their agent on, a
Helpers line under each agent folds its helpers. The fork's restyle of that list (fold on the agent's picture, "+N", helpers without a
picture, no tab names) is gone.

Code: `src/fork/sidebar/treeRows.ts` (`forkTreeOn`, `forkTreeRows`, `forkTreeTab`, pure),
`src/fork/sidebar/useForkTree.tsx` (the hook the tree calls), `forkFamiliesFolded` in
`src/fork/sidebar/familyRows.ts` (nesting and folds, on `nestRows` and `treeLines` of `src/lib/agentRoster.ts`), CSS in
`src/fork/component-overrides.css` (Sidebar.css section). Tests: `src/fork/sidebar/fork-treeRows.test.ts`,
`fork-Sidebar.test.tsx`, `fork-MachineSidebar.test.tsx`.

Hooks in upstream files:
- `src/components/Sidebar.tsx`: one import, one `useForkTree(...)` call, `renderAgentRow` takes `ForkTreeAgent`,
  `forkTree.tab(tabName)` in `place`, `{...entry.forkTree}` on the row's `<li>`, `forkTree.face(...)` and
  `forkTree.count(...)` in the row, and `forkTree.rows(workers)` before the map.
- `src/components/AgentSidebar.tsx`: no fold hook. It draws its lines with the `treeLines` shared from
  `src/lib/agentRoster.ts`; Hidden agents use its exported `AgentRowBody` and `listEnd` slot.

Upstream candidate: folding the workspace tree's helpers like the Agents list could suit upstream as part of
Fold helpers under their agent; dropping the tab name is Ricardo's own layout.

## Phone drawer icons

Kind: Ricardo's own presentation (pile B), no setting: applies on every touch device.

- A workspace with linked worktrees under it keeps its own face (its project icon, or the open or closed folder
  that already says whether it is folded) on touch, and tapping it still folds them. Upstream shows the fold's
  folder there instead whenever the screen has no hover. With a pointer the folder still replaces the face on
  hover, and under a keyboard's focus everywhere. CSS only: `src/fork/component-overrides.css` (Sidebar.css section).

Checks: `scripts/drawer-modal-regression.ts` (the face on touch and its fold).

## Three piles

- **A: reusable changes.** Upstream PR candidates; submitted changes link to their PR. Optional presentation features should arrive upstream disabled; protocol correctness fixes should retain their focused tests rather than acquire a switch.
- **B: preferences.** Ricardo's choice of layout, density and interaction, not a new upstream default. Each extracted preference has an existing or new Settings control.
- **C: installation-specific integration.** Omarchy's theme hook and the fork's distribution/deployment wiring. Keep these outside the default experience. Xiaomi's adb address and the VPS service belong only in `scripts/deploy-vps.ts`, not browser defaults.

A file can contain more than one pile. The inventory below lists every upstream-owned file modified or deleted at the starting commit, including scripts, native code and documentation outside `src/`, `server/` and `shared/`.

### Upstream PR candidates (pile A)

| Candidate | Fork implementation | Existing contract / opt-in |
| --- | --- | --- |
| Computer view | `src/fork/computer/ComputerView.tsx`, `src/fork/computer/computerSettings.ts`, `apps/host/fork/routes/screen.ts` | Settings: Computer view. The PC's screen-relay viewer is framed as it is, edge to edge (its own toolbar has full screen and keyboard); Ovis adds no controls and no settings of its own. Bridge configuration remains `OVIS_SCREEN_*`; a browser toggle is not an authorization boundary. |
| GitHub | `src/fork/github/GithubInbox.tsx`, `src/fork/github/GithubPull.tsx`, `src/fork/github/GithubConversation.tsx`, `src/fork/github/GithubMarkdown.tsx`, `src/fork/github/githubMarkdown.ts`, `src/fork/github/githubMarkdownHtml.ts`, `src/fork/github/GithubFiles.tsx`, `src/fork/github/GithubActions.tsx`, `src/fork/github/GithubClone.tsx`, `src/fork/github/github.ts`, `src/fork/github/githubDemo.ts`, `apps/host/fork/routes/github.ts`, `apps/host/fork/routes/github-clone.ts`, `apps/host/fork/services/pull-requests.ts`, `packages/protocol/github.ts` | Upstream candidate. Settings → Fork → Places → Pull requests (device-local `pullRequests` key, off by default; migrated on for existing fork installs; **do not retire on upstream sync** — independent of upstream's shared `showPullRequests` switch). Adds a Pull requests button beside Settings in the sidebar footer or phone workspace drawer. It opens a GitHub inbox with Review requested and Yours across every `gh` account signed in on the PC, and a repository filter (`ovis:fork-github-repo`). A pull request opens as a page drawn from GitHub's API in Ovis's design: beside the list on wide screens (a placeholder until one is picked), full screen on a phone with Back. Tabs (upstream `Segmented`): Overview, Conversation, Checks, Files; fork CSS reserves space for the control's touch targets and focus rings while scrolling horizontally, without vertical scrolling or clipped borders. The Files tab opens a file's diff under it in upstream `RepoDiff`, with review threads under their lines. Actions, as the account that listed the PR and hidden on read-only devices: comment, approve, request changes, and merge (confirm press, method remembered, pinned to the shown head commit). Checkout opens or creates a local worktree; a repository on no workspace gets Clone and checkout, into a folder the user confirms (suggested beside the owner's other checkouts, else the last parent, else `~/Projects`), never over something else. Fork PRs offer only Open on GitHub: branch names alone cannot verify fork provenance. A chat's PR link opens its page at once from a placeholder: the server finds an account that can read it when none is named, and Checkout waits until the page and the list say whether it is a fork and which workspace has it. The server keeps `gh`'s accounts and tokens for two minutes (so an account just added to `gh` can take that long to show), and a page just read has its patches read ahead. The last list stays on the device (`ovis:fork-list:github`, per PC on the hosted app, forgotten on sign-out, which also closes the section; `src/fork/navigation/placeList.ts`), so a reload draws it at once and reads it again; its workspace ids are dropped, and Checkout waits for the new read. A page is read when a pointer rests on its row, and says what the row knows until then. First reads show upstream `Skeleton` rows and a failed one offers Try again (`src/fork/navigation/PlaceLoading.tsx`, shared with Notes). Upstream hooks: `forgetPlaceLists` in the sign-out of `src/App.tsx` and in `dropKnownPcs` (`src/lib/account/knownPcs.ts`), the guarded `/api/worktree/pull-request-fetch` route for inbox checkout and an optional `notes` prop in `src/components/RepoDiff.tsx` (content under a diff line, through the diff package's line annotations); outdated threads stay after the file's diff. |
| Notes | `src/fork/notes/NotesInbox.tsx`, `src/fork/notes/NoteEditor.tsx`, `src/fork/notes/notes.ts`, `src/fork/notes/notesDemo.ts`, `src/fork/notes/Notes.css`, `src/fork/navigation/Places.tsx`, `src/fork/navigation/place.ts`, `apps/host/fork/routes/notes.ts`, `packages/protocol/fork/notes.ts` | Personal. Settings: Notes (stored `notes` key, off by default; on where fork settings were already stored). The Notes button in the sidebar footer or phone workspace drawer opens Markdown files in the server's `~/Notes` (`OVIS_NOTES_DIR`), newest first, searched by title, folder and text; a subfolder shows as a prefix. A note opens beside the list on wide screens and full screen on a phone with Back, in a TipTap editor that formats as it is typed and saves Markdown 0.8s after the last key and when the note is left; rename in its title, delete behind a confirm, all hidden on read-only devices. Dependencies: `@tiptap/*` 3.34, loaded only when a note opens. The last list stays on the device as Pull requests' does (`ovis:fork-list:notes`): names, folders and dates, never the notes' text. `src/App.tsx` uses the same list and detail slots for Notes and Pull requests. |
| Hidden agents | `src/fork/hidden/hiddenAgents.ts`, `packages/protocol/fork/pane.ts`, `packages/protocol/fork/core-terminals.ts` | Personal. No setting. Two `ovis.view` labels on hc terminals: `work` (the personal assistants and runner job agents) is background and unchanged: dropped from the snapshot and its events, in no list, count or alert, not even the Hidden filter. `hidden` reaches the browser in every snapshot marked `ovis_hidden`, in a workspace of its own (`ovis-hidden`), and alerts like any agent (push, sounds, exits). The browser reads the roster through one lens (`useHiddenLens`, hooked in `useRosterState`), so the sidebar, counts, badges and tab strip never list it; only the agent inbox's filter menu has a last item after a hairline, Hidden (`INBOX_FILTERS`), which lists hidden agents alone and opens one like any agent. Alerts read the full roster (`machinesRef` in `src/App.tsx`), and the selected pane, however it was picked (the filter, a push notification, a link, a saved selection on a fresh page), stays in the roster the thread view reads while it is selected (`holdSelected` in `selectTarget`, `useHiddenSelection` in `src/App.tsx`); the tab strip is not drawn for a hidden pane (`classicStripInHeader` and the pane slot in `src/App.tsx`), whose split half keeps its bar with the chat/terminal and close controls. A stored `hidden` filter falls back to All in a build without it and shows `No hidden agents` when none are left. The demo (`site/demo/transport.ts`) adds one hidden agent only with `demo_hidden=1`; `scripts/fork-hidden-demo-regression.ts` checks that it opens from the Hidden filter but is absent from the ordinary roster and lists. Upstream hooks: `useRosterState` in `src/lib/useMachineRoster.ts`, `selectTarget` in `src/lib/useSelection.ts`, `allMachines` in `src/App.tsx` and `src/components/InboxList.tsx`, one more `INBOX_FILTERS` entry, the snapshot's hidden group in `packages/hc/snapshot.ts` and its workspace skips in `apps/host/herdr-core/adapter.ts` and event filter in `packages/hc/core-model.ts`. |
| Hide from menus, inbox row menu | `src/fork/hidden/hideItem.ts`, `src/fork/inbox/RowHold.tsx`, `apps/host/fork/routes/pane-view.ts`, `FORK_PANE_VIEW_PATH` in `packages/protocol/fork/pane.ts` | Personal (follows Hidden agents). No setting. `POST /api/fork/pane/view` sets `ovis.view=hidden` on one pane's hc terminal or takes it off (`machine_id` + `pane_id`, handed to another PC with its bridge token as the pane routes are); refused to read-only callers and on a runtime without terminal labels (herdr: `capabilities().seen`), and never touches another `ovis.view` such as `work`. `forkHideItem` is one Hide agent / Unhide agent item, offered only for an agent on a herdr-core PC and disabled on a watching device, in the shared agent row menu (`src/components/agentOwnMenu.ts`) for the Agents list and the workspace sidebar's agent and helper rows, the pane menu (`src/components/PaneCanvas.tsx`, also listed under the header's More), and the tab menu (`src/components/TabStrip.tsx`; a tab of one pane only, its tap menu too, which drops the selected pane's own item from a split tab's (`isForkHideItem`): an agent in a split tab is hidden from its own pane menu, the Agents list or the inbox, where the pane is plain). Hiding the selected pane lets go of it (`releaseHeld`), and the selection's absence check reads the PC's session through the same lens (`shownSession` in `src/lib/useSelection.ts`), so it moves on as from a closed pane with the next snapshot. Agent inbox rows get a menu: a touch hold (450ms, 8px slop, as TabStrip's) or a right click opens Hide or Unhide (Unhide in the Hidden filter) and Close pane behind the pane close confirm, honoring view-only, offline PCs and locked panes. A held row opens nothing and reads nothing ahead: a finger's `PanePressContext` read waits for its lift. Upstream hooks: `useForkRowHold` spread on the row button and its `menu` in `src/components/InboxList.tsx`, one `forkHideItem` call each in `src/components/agentOwnMenu.ts`, `src/components/PaneCanvas.tsx` and `src/components/TabStrip.tsx`, plus one `isForkHideItem` condition in TabStrip's `pickerItems`, one `shownSession` call in `src/lib/useSelection.ts`, the route in `apps/host/fork/routes/routes.ts`, and `fork/inbox/RowHold.tsx` in the terminal part of `src/lib/i18n.test.ts` (it reuses the pane close confirm's words). |
| Reply animation | `src/fork/chat/wordFade.ts`, `src/fork/chat/chat.css`, `src/fork/settings/SettingsRows.tsx` | Settings → Fork → Chat. Fade keeps the upstream default. Word by word uses the original fork timing for new assistant text, even when the reply arrives whole. It leaves sent bubbles unchanged. Reduced Motion disables both. `ChatView.tsx` passes the choice to `ChatTurn.tsx`; `Markdown.tsx` supplies the drawing hooks without changing how the stream is parsed or followed. Fade delays follow reading order through nested formatting, and pieces with no space between them (`(`, a chip, `)`) share one delay. A word is known by its place in its block of its text part (`fadePart` in `ChatTurn.tsx`, `FadeBlock` in `Markdown.tsx`), so a stream that draws it again in another element does not fade it again. Chips, formulas and visualizations take a turn as words do; bullets, quotes, alerts and tables show as their first word starts. Thinking and work rows neither fade nor take a turn. Candidate for upstream in main Chat settings. |
| Fold sub-agents | `src/fork/tabs/groupAgentTabs.ts`, `src/fork/tabs/jobMenu.tsx`, `src/fork/sidebar/HelpersFace.tsx` (`ForkFoldCount`) | Settings: Fold sub-agents. Job agents' tabs fold under their parent's tab in the tab strip. It leaves the sidebar alone: upstream's Fold helpers setting folds the Agents list and, with Agents under workspaces, the workspace tree. Fork-only. |
| Hide logo | `src/fork/inbox/InboxBack.tsx`, `src/fork/component-overrides.css` | Settings: Hide logo. The Ovis logo leaves the sidebar and the inbox header (a back arrow takes its place in the inbox). Fork-only. |
| Chat footer and reader anchoring | `src/components/ChatView.tsx`, `src/components/ChatTimeline.tsx`, `src/components/ChatView.scrollInput.test.tsx` | Bug fix, no setting. Add other footer shrink events and Working head changes to upstream's waiting-copy stamp. A reader who opened a row stays there while the list settles. The clamp test keeps a real wheel gesture distinct from layout. |
| Theme picker touch scrolling | `src/fork/styles.css`, `src/components/SettingsAppearancePage.tsx` | Touch scrolling does not snap, and the arrows update only when an end changes. Upstream tests swipes from card previews and names. |
| Drawer swipe over shadow DOM | `apps/web/src/lib/edgeSwipe.ts`, `apps/web/src/lib/edgeSwipe.test.ts` | Generic upstream bug fix, no setting. The drawer swipe reads the touch's composed path, so a diff scrolled sideways inside its shadow root scrolls back instead of opening the drawer. |
| Smaller conversation page reads | `apps/host/fork/panes/fork-conversation-page-delta.ts`, `apps/host/fork/panes/fork-conversation-page-delta.test.ts`; `apps/host/routes/pane-routes.ts`, `src/lib/api.ts` | Bug fix, no setting. A client that names the ETag of a page it holds can get just the changed suffix on HTTP reads. The upstream live socket stream delivers partial replies before those reads. Both stay. |
| Generic runtime fixes | Receipt whitespace, hidden-page throttling, favicon discovery, terminal/IME fixes | These fix transport or data interpretation, not personal layout. Their coupled upstream integrations and tests are retained; see limits below. |
| Copilot partial-log truncation within one timestamp tick | `apps/host/agents/copilot/copilot-store.ts`; existing regression in `apps/host/agents/copilot/copilot.test.ts` | Compare truncations against both complete-line and observed sizes. Coarse file timestamps can stay unchanged when a partial line is appended and removed. Generic upstream bug fix, no setting or test exclusion. |
| This PC's runtime in the machines list | `apps/host/services/machines/machines.ts` `list()`; regression in `apps/host/services/machines/machines.test.ts` | Generic upstream bug fix, no setting. `GET /api/machines` named the runtime of every connected remote PC but none for this PC, whose entry never went through that loop, so a check on `Machine.runtime` (here `forkHideItem`'s herdr-core test) never passed for this PC's agents. `list()` now names the runtime this server serves (`capabilities().runtime`) on this PC's entry while it is connected, absent otherwise, as for a remote PC; the PC menu's Runtime note now shows for this PC too. Hook: one import and one line in `apps/host/services/machines/machines.ts`, the field's comment in `packages/protocol/machines.ts`. |
| Portable native improvements | Android notification permissions and multi-window handling | Native-app contribution candidates. They are not Xiaomi-only changes. Native files were not rewritten by this refactor. |

### Preferences (pile B)

New devices use upstream behavior. Migrated devices retain the previous fork behavior.

| Preference | New device | Migrated fork device | Control |
| --- | --- | --- | --- |
| Angular boxes | Rounded | Square | Square corners |
| Lens control | Header buttons | Toggle in More | View toggle in More |
| Extra views/actions | Absent | Computer and GitHub inbox available | Their individual feature switches |
| Terminal key bar | Upstream layout without Super | Existing saved layout, or the old fork layout including Super | The editor offers Super with Computer view. `src/fork/computer/fork-key-bar.test.tsx` checks custom chord creation and storage. |

### Installation-specific code (pile C)

- `src/fork/settings/omarchyTheme.ts`, the Omarchy row in `src/fork/settings/SettingsRows.tsx`, and `apps/host/fork/services/omarchy-themes.ts` implement Follow Omarchy. It is off by default and offered when this device has sent a theme. The hook stays in `scripts/omarchy-theme-hook.sh`. No theme colors were edited.
- `apps/mobile/android/ovis-push/build.gradle` reads `OVIS_PUSH_RELAY` at build time. For fork APKs set `OVIS_PUSH_RELAY=https://ovis-push-relay.ricardofelixb.workers.dev`; the code default is unchanged.
- `scripts/deploy-vps.ts` and `scripts/deploy-helpers.ts` retain the VPS/Xiaomi deployment workflow. The VPS installs dependencies from the frozen lockfile before building or restarting, even with `--no-build`.
- Upstream `568baa232` removed SSH PC bridges. Address and relay PCs use upstream's connection and update flows, so the fork no longer ships SSH source bundle identity, automatic SSH rollout, or SSH reconnect patches. The VPS deploy still verifies the new bundle and restarts the phone app. The Computer view and Touch Bar host lookup use the HTTPS hostname for address PCs; relay PCs do not expose a host.
- Upstream `aeb02fe38` removed composer dictation. The fork does not restore the upstream dictation or speech settings.
- The upstream terminal moved to `packages/terminal/` in `8c9136933` and follow-up commits. The fork key bar, IME and drag behavior continue to use those shared helpers.

### Dropped fork features

The Android home-screen inbox widget (`apps/mobile/android/ovis-widget/`, `POST /api/fork/inbox-widget`, its quiet inbox-digest pushes and their hooks) was deleted. A placed widget goes away with the next APK. A server that used it keeps its `<stateDir>/inbox-widget.json`, unread.

Rail mode and the Navigation choice under Settings → Fork → Places are gone. Stored `navigation` and `inboxFooter` keys are ignored on load and dropped on the next save. Upstream's `SidebarRail` still appears when the sidebar is collapsed.

Upstream's workspace pull request overview and start-from-URL flow (`f537018ba`), sidebar badges and list (`5bde05064`, `917f0427b`), and focused worktree dialog (`fa42ca367`) replace the fork's workspace-menu PR dialog. The duplicate workspace list and its read endpoint are gone; inbox checkout still uses its branch fetch. The cross-account inbox, link handling and checkout still belong to the fork and keep their own device-local `pullRequests` switch under Settings → Fork → Places, separate from upstream's shared `showPullRequests` switch (`4b40e769e`).

Branch in the header, Collapse offline PCs, Taller prompt cards, Compact tab menus, Sidebar pane actions, Context circle and Open work while the agent runs were deleted, with no setting left behind: those screens behave as upstream's do (upstream's Collapse work alone folds running work). The tailnet presence pipeline (`server/tailnet.ts`, `tailnet_offline`) went with Collapse offline PCs: the fork no longer polls Tailscale presence. Upstream's own `apps/host/services/access/tailscale.ts` (the `/api/access` reads) is untouched. A migrated device's stored values for those keys are ignored and dropped on the next save. The validation appendix below is a record of the earlier refactor and still names them.

Agent friends (a character picture per repository in place of an agent's mark, its Harness badge and Repository friends, the Friends choice of the Agents section, friend pictures in push and Android alerts and the home-screen widget, `/api/friends`) was deleted too: an agent shows upstream's harness mark. A stored `agentsView: "friends"` or `agentFriends` is ignored; the server's old `friends.json` and `project-friends.json` state files are left unread.

Pixel office (`apps/web/src/fork/office/`, its pets, full-height layout, Pi provider pets, talk mode, Speak everyone, `/api/fork/github/merged`, detached client conversation watches, and `scripts/pixel-office-demo-regression.ts`) was deleted too: every UI surface uses upstream's `AgentMark` directly. Stored `agentsView`, `officeThisWorkspace`, `officeFullHeight`, `piPetsFollowModel`, `speakEveryone` and `mutedAgents` keys are ignored on load and dropped on the next save.

Read aloud (the speaker button under a reply, its voice setting, Speak replies and its sidebar mark, `POST /api/speech` and the host's Pocket TTS engine) was deleted too. Ovis World owns spoken replies now and runs the voice model itself on the player's PC. Stored `speechVoice`, `readAloud` and `speakingAgents` keys are ignored on load and dropped on the next save. A server that used it keeps its `<stateDir>/pocket-tts` folder, which can be deleted by hand. Sync entries and validation records in this file still name read aloud as it was at the time.

Pi live voice (the call button in a Pi pane, the floating orb, its voice setting, `/ws/pi-voice`, `GET /api/pane/pi-voice`, the host hub and `packages/protocol/pi-voice.ts`) was deleted, and with it the Android side-button assistant (the Compose window over any app, the digital assistant services, the control glow and its `ControlReceiver`, the call service and Telecom call, and the microphone, overlay and call permissions; `apps/mobile/android/fork/assistant/`). Stored `piLiveVoice` and `liveVoice` keys are ignored on load and dropped on the next save. A phone keeps its installed assistant until the APK is updated. Sync entries and validation records in this file still name both as they were at the time.

## Settings and migration

`src/fork/settings/settings.ts` owns fork settings, sanitization, migration, scopes, storage and root data attributes. `src/fork/settings/SettingsRows.tsx` owns the translated controls, rendered through a small Settings-panel insertion. Upstream settings extend `ForkSettings` and spread the defaults/scope/sanitizer rather than duplicating each field.

The migration follows the existing legacy-settings approach. Only a main record containing a historical fork-only field (`contextCircle`, `speechVoice`, `liveVoice`, `followOmarchy` or `enterKey`) receives the old fork defaults. An upstream-only record, an absent record and an empty record do not. Retired fields in that list, such as `speechVoice` and `liveVoice`, still mark an old fork record and are dropped on the next save. Explicit values always win, including `false` and a customized key bar. Phone tabs get upstream's default there too; a stored choice stays. Existing dedicated storage keys take precedence over old values in the main record.

Fork choices also live in `ovis:fork-settings`. This protects them when an older upstream tab saves a main settings record that does not know these fields. Reads do not write storage. Reset and subsequent explicit changes persist in the fork key, so reloading cannot reapply an old default over a new choice. No server env default was added: device-local migration preserves each phone/desktop's choices without changing another install's behavior. A device with no surviving settings record cannot be identified as an old fork device; it correctly receives upstream defaults.

Translations added by fork features are collected in `src/fork/i18n/featureI18n.ts` and `src/fork/i18n/i18n*.ts`. Three locale entry points call `withForkI18n`; the upstream per-feature dictionaries and ownership tests remain unchanged. Shared labels move into the base dictionary at composition time, not by editing upstream translation files.

## Extraction boundaries

- `src/main.tsx` loads `src/fork/styles.css` after upstream styles. This imports fork chat/composer/component overrides. Presentation overrides use `data-fork-*="true"`; disabling a switch removes its styling immediately. Only two semantic radius variables are defined unconditionally, for fork-owned circular controls.
- Upstream component stylesheets were restored instead of keeping radius, speech and view-toggle rules inside them. The obsolete fork files-panel overrides were removed: upstream already owns the docked panel and resizer. Those overrides overrode `[hidden]` and double-counted the panel's width when loaded as a later stylesheet. The upstream implementation supplies the panel behavior instead.
- Fork-only public paths retain small compatibility re-exports where other fork code/tests already import them. Their implementations now live under `src/fork/` or `apps/host/fork/`. Host callers now import the implementation directly.
- `apps/host/fork/routes/services.ts` constructs optional services and composes their socket handlers. `apps/host/fork/routes/routes.ts` dispatches screens. An unmatched route returns `null`; a successful WebSocket upgrade can resolve to `undefined`. Confusing these would continue dispatch after an upgrade.
- The screen hook remains after upstream authentication and observe checks, with its own origin check. The other hook remains after the API drive/origin/observe guards. No authorization, takeover, focus or queued-input rule was loosened. Device-local UI settings do not grant or revoke server API capabilities.
- PR handling stays behind the existing workspace route matching and remote-PC proxy guard. Omarchy event streaming stays in the authenticated PC-event handler. Moving either to a global pre-guard router would change its security/remote-routing semantics.

### Deliberately retained upstream integration

A small import-and-call is possible for a self-contained component, not for every addition to an existing state machine. These remaining diffs are recorded rather than hidden behind new abstractions:

1. `src/fork/useForkApp.tsx` now owns retained Computer state/rendering, native alert initialization and the desktop-script title contract. `src/App.tsx` calls it once and retains mount points, explicit `screenMachineId === null` guards and selection/menu callbacks. Existing `src/fork/HeaderLens.tsx` owns the header lens controls; upstream owns phone/header tab placement through `useTabSheet`. Sidebar, pane and terminal selection/focus integrations remain with their upstream owners. No Coding/Work browser split existed at this checkpoint; only the server-side runner filter remains.
2. `src/components/Composer.tsx` draws upstream's model pill and switch for every agent, plain Pi included; its fork hook is the context circle switch. The ring, plan marker and usage meter use upstream markup. A shared App view extension point could reduce the remaining hooks.
3. `src/components/ChatView.tsx` and `src/components/ChatTimeline.tsx` retain live-row identity, read reconciliation, footer/scroll anchoring and transcript-layout fixes. Compact runs and reveal helpers are extracted. Moving the remaining timeline changes would require replacing the upstream reader/virtualizer, not a behavior-preserving module move. The upstream stopped-send effect and selection are restored verbatim, including their source-level test.
4. Machine connection/retry/update code, source-bundle handling, herdr-core adapters, Pi transcript/receipt parsing, native notifications and terminal lifecycle fixes retain their existing upstream integration and tests. These are portable correctness changes, not fork visual defaults. They need separate upstream correctness PRs; no new transport, cache, session ownership or RPC mechanism was invented here.
5. `packages/protocol/fork/core-terminals.ts` owns `ovis.view=work` (background: `backgroundTerminal`) and `ovis.view=hidden` (`hiddenTerminal`, marked `ovis_hidden`). `packages/hc/snapshot.ts` imports and calls `backgroundTerminal` in the live projection; `packages/hc/core-model.ts` imports and calls it in event filtering. There is no separate Coding/Work browser grouping. Pi session naming is dropped: snapshots use upstream terminal names/titles and never read Pi session metadata for tab names. The shared metadata reader remains for session history.
6. The native Android call/notification changes and packaging files are outside this browser/server move. Their device permissions and lifecycle require native checks. This work does not claim to have run Android, Windows or macOS validation.
7. Existing convention-test adaptations, cross-module settings migrations, shared preference/wire fields and fixture helpers remain where their upstream owners enforce them. Generated files, tracked `.rej` files and `src/lib/fixtures-input-rows/**` recordings are unchanged.

## Regression ownership

Upstream `scripts/*-regression.ts` and `scripts/*-qa.ts` previously adapted to fork-only controls were restored to the merge-base versions. Fork preference/migration coverage lives in `scripts/fork-preferences-regression.ts`. `scripts/fork-features-regression.ts` exercises the Computer viewer frame (full screen allowed, no Ovis controls), pull-request checkout/reopening, plus the fresh-install disabled paths. Both are registered with the browser runner. Pure migration, model-mark, compact-run and branch-storage regressions live under `src/fork/`.

The browser runner uses the CI image and a `git ls-files` tar, isolated test sessions and temporary state. Standalone upstream QA scripts absent from the serial lane are registered only inside the disposable verification snapshot, not added to normal CI. The SSH-profile QA needs its external SSH fixture and is explicitly excluded from the local parallel batch. See the validation appendix for exact scope and results.

## One-line hook extraction (PR #84 follow-up)

Historical counts from the PR #84 extraction; `+/-` means insertions/deletions. Before is commit `30d046a4`. See the upstream sync below for the current counts on changed hooks. Deleted upstream display lines still count: moving the Composer pill removes inline fork logic, but cannot make those upstream deletions disappear.

| Upstream file | Before +/− | After +/− | Fork hook |
| --- | --- | --- | --- |
| `apps/host/herdr-core/adapter.ts` | +30/−6 | +8/−3 | Import and predicate call for event hiding; existing subscription bookkeeping remains |
| `packages/hc/snapshot.ts` | +51/−12 | +3/−1 | Import and predicate call in live-terminal projection |
| `src/App.tsx` | +65/−57 | +43/−62 | One `useForkApp` import/call; Computer/voice mounts and selection/header guards; existing HeaderLens and AgentAvatar mounts remain |
| `src/components/Composer.tsx` | +101/−39 | +31/−63 | One `useForkComposer` import/call plus `renderPill` mount; model/effort fit dependencies; existing voice/send integration remains |
| `src/components/InboxList.tsx` | +5/−5 | +2/−1 | One import plus `<ForkInboxAvatar row={row} />`; original InboxAvatar restored |
| `src/lib/api.ts` | +30/−7 | +7/−17 | Fork API compatibility re-export, delta-reader import/call, exported shared JSON helpers and delta-size cache guard |
| `src/lib/notifications.ts` | +27/−12 | +9/−3 | Fork import, native permission hooks, one `forkAlert` call; upstream signatures restored |
| `src/lib/useNotifications.ts` | +12/−3 | +3/−2 | Native permission-source predicate only; upstream signature restored, auto-request owned by useForkApp |
| `src/lib/useAlertSignals.ts` | +4/−2 | +2/−0 | No extra arguments on upstream notification calls |
| `src/lib/notifications.test.ts` | +11/−3 | +3/−3 | Native alert characterization moved under src/fork; existing return-Promise assertions retained |
| `apps/host/agents/pi/pi.ts` | +82/−2 | +53/−1 | Removed Pi-name-only function/imports; other existing Pi integrations unchanged |
| `apps/host/herdr-core/adapter.test.ts` | +19/−1 | +0/−0 | Removed fork-only naming test; upstream file restored |
| `packages/hc/snapshot.test.ts` | +44/−1 | +21/−0 | Removed naming tests and their unused import; runner-hiding tests remain |
| `apps/host/agents/pi/pi.test.ts` | +17/−1 | +0/−0 | Removed fork-only name lookup test; upstream file restored |
| `src/components/AgentSidebar.test.tsx` | +32/−7 | +7/−7 | Removed the fork-only Pi session name test and its snapshot import. Since then the file is upstream's again, unchanged |
| `src/lib/i18n.test.ts` | +0/−0 | +1/−1 | Register the extracted pill as a composer dictionary owner; translations unchanged |

`src/fork/api.ts` owns incremental turn fetching/merging and PR checkout requests. It reuses upstream's authenticated JSON/error helpers: remote-machine routing, cancellation, conditional reads and cache accounting remain unchanged. `src/fork/notifications.ts` owns Android shell alerts and permission state. Browser and native alerts still honor permission and visibility.

Follow-up validation (local, no browser, push, deployment or merge):

```sh
TMPDIR="$HOME/.cache/ovis-tmp/fork-hooks" bun test src/fork apps/host/fork/core-terminals.test.ts apps/host/herdr-core/adapter.test.ts packages/hc/snapshot.test.ts apps/host/agents/pi/pi.test.ts src/conventions.test.ts apps/host/conventions.test.ts src/lib/notifications.test.ts src/lib/useNotifications.hook.test.ts src/lib/api.test.ts src/lib/api-request-id.test.ts src/lib/api-signin.test.ts src/lib/conversationFetch.test.ts src/lib/sentWaiting.test.ts src/lib/compose.test.ts src/components/Composer*.test.tsx src/components/InboxList.test.tsx src/components/InboxMode.test.tsx src/components/TabStrip.appLayout.test.tsx src/components/PaneCanvas.appLayout.test.tsx scripts/changelog-fold.test.ts
```

Exit 0: 675 tests across 32 files, including both upstream conventions suites and fork conventions. Core naming followed a red/green regression; browser extraction reused existing tests and added pill/default/observe and Android alert characterization tests. A first test fixture lacked a browser language; setting its language explicitly fixed the fixture, not production code. An earlier notification run exposed a SettingsProvider dependency in the upstream notification hook; moving initialization into useForkApp and restoring the signatures fixed it. No known-flaky allowance was used. Final self-audit also found and migrated InboxMode's two shared-avatar callers.

Self-audit: correctness (naming fallback, exact runner label, upstream disabled/observe pill), security (unchanged JSON/origin/auth/remote-routing helpers; no new endpoints/dependencies/secrets), performance (incremental merge/cache bounds and retained viewer preserved), clarity/conventions and diff whitespace reviewed. New tests exercise public notification/pill/avatar behavior. The generic Bigpowers audit output/state-file instructions were not used: this task forbids new planning/state artifacts. At this implementation checkpoint, no independent review had run; the subsequent review is recorded below.

At the implementation checkpoint, `bun run check fast`, `bun run build` and project-wide type checking were deliberately skipped under the implementer's scoped-check restriction. Browser/native/device checks were not run. Required browser regressions remain for the review gate; the maintainer deploys and tests before merging.

### Approved pre-push follow-up

Independent review by `openai-codex/gpt-6.1-terra`, one round: no concrete problems found; the reviewer reproduced all 675 scoped tests and `git diff --check`. No review-requested fixes remained.

The repository's mandatory pre-push `check fast` then caught an overly strict fork-hook `agentStatus` type, an unused naming-test import, a stale AgentSidebar Pi-name test and the extracted pill's missing i18n ownership entry. These were fixed without runtime behavior changes. They were found after the independent review, not in a second review round.

```sh
TMPDIR="$HOME/.cache/ovis-tmp/fork-hooks" bun test src/fork/chat/ComposerPill.test.tsx packages/hc/snapshot.test.ts src/components/AgentSidebar.test.tsx src/lib/i18n.test.ts
```

Exit 0: 135 tests across four files after those fixes. `git diff --check` also exited 0.

```sh
TMPDIR="$HOME/.cache/ovis-tmp/fork-hooks" CHECK_DIR="$HOME/.cache/ovis-tmp/fh-push" bun run check fast
```

Final exit 1: workflow syntax, generated types/themes, type checking and build all passed; unit tests reported **17,746 pass, 14 fail, 57 skip in 1,005 files**. All 14 failures were in untouched `apps/host/agents/omp/omp.test.ts`, including `ConversationUnavailable: no_session_path`. The first run stopped at the two type errors; the next exposed the stale test and dictionary ownership entry as well as these baseline failures. No full-fast pass is claimed.

Base evidence: in a disposable detached checkout at parent commit `30d046a4`, with the same locked dependencies:

```sh
TMPDIR="$HOME/.cache/ovis-tmp/fork-hooks" bun test apps/host/agents/omp/omp.test.ts src/components/AgentSidebar.test.tsx src/lib/i18n.test.ts
```

Exit 1: 145 pass, the **same 14 omp failures**, across three files. The sidebar and i18n tests passed on the base. No omp files were changed. Browser/native/device checks and deployment remain outstanding; the pre-push type/test fixes have not had a second independent review.

## Size measurement

The command requested in the task counts **all changed paths**, including added files. Use name-status to distinguish collision-bearing upstream files from fork-owned additions:

```sh
base=$(git merge-base HEAD upstream/main)
git diff --name-only "$base" HEAD -- src server shared | wc -l
git diff --name-status "$base" HEAD -- src server shared
```

At the starting commit: **176 modified upstream files, 82 added fork files and 2 deleted upstream files** (260 paths). After extraction: **123 modified upstream files, 131 added fork files, no deletions** (254 paths). After the review follow-up: **124 modified upstream files, 132 added fork files, no deletions** (256 paths). The extra upstream file is the sidebar integration test, which now asserts default and opt-in menus; the addition is the provider-independent fork cache test. The generic Copilot fix makes the final totals **125 modified upstream files and 132 added fork files**, with no deletions, or 257 paths. This removes 51 modified-file collision surfaces and restores both deleted upstream modules. The merge check is recorded with validation below. Restoring an upstream file removes a collision surface; adding a fork module does not create one.

## Complete starting-file inventory

The following inventory is a static record of this refactor, not a release manifest. `Restored` means byte-identical to the upstream merge-base file; `Retained` includes both small hooks and the coupled changes explained above. Test/script classifications follow the feature they exercise; restoring them is not removal of that feature.

| Pile | State | Starting upstream files |
| --- | --- | --- |
| A | Restored | `scripts/agent-entry-points-demo-regression.ts`<br>`scripts/agent-skill-menu-demo-regression.ts`<br>`scripts/agy-chat-browser-qa.ts`<br>`scripts/chat-fallback-browser-qa.ts`<br>`scripts/chat-gjc-streaming-browser-qa.ts` |
| A | Restored | `scripts/chat-greeting-demo-regression.ts`<br>`scripts/chat-history-browser-qa.ts`<br>`scripts/chat-local-send-follow-demo-regression.ts`<br>`scripts/chat-size-regression.ts`<br>`scripts/chat-tool-paths-demo-regression.ts` |
| A | Restored | `scripts/chat-virtual-browser-qa.ts`<br>`scripts/chat-working-line-demo-regression.ts`<br>`scripts/claude-image-browser-qa.ts`<br>`scripts/command-outcome-demo-regression.ts`<br>`scripts/composer-draft-demo-regression.ts` |
| A | Restored | `scripts/composer-fit-demo-regression.ts`<br>`scripts/copilot-chat-browser-qa.ts`<br>`scripts/copilot-image-browser-qa.ts`<br>`scripts/deep-link-demo-regression.ts`<br>`scripts/default-view-regression.ts` |
| A | Restored | `scripts/devin-chat-browser-regression.ts`<br>`scripts/droplet-demo-regression.ts`<br>`scripts/file-viewer-regression.ts`<br>`scripts/files-documents-demo-regression.ts`<br>`scripts/files-panel-demo-regression.ts` |
| A | Restored | `scripts/font-swap-demo-regression.ts`<br>`scripts/grok-chat-browser-qa.ts`<br>`scripts/grok-image-browser-qa.ts`<br>`scripts/health-flap-demo-regression.ts`<br>`scripts/herdr-profiles-ssh-qa.ts` |
| A | Restored | `scripts/hide-pc-demo-regression.ts`<br>`scripts/machines-browser-qa.ts`<br>`scripts/mobile-viewport-regression.ts`<br>`scripts/new-session-skills-browser-qa.ts`<br>`scripts/notification-view-regression.ts` |
| A | Restored | `scripts/omo-question-wheel-regression.ts`<br>`scripts/omp-codex-image-browser-qa.ts`<br>`scripts/pane-find-regression.ts`<br>`scripts/pane-lifetime-regression.ts`<br>`scripts/pane-paging-demo-regression.ts` |
| A | Restored | `scripts/pending-pane-switch-regression.ts`<br>`scripts/phone-back-demo-regression.ts`<br>`scripts/pi-image-browser-qa.ts`<br>`scripts/prompt-card-timing-demo-regression.ts`<br>`scripts/secret-input-regression.ts` |
| A | Restored | `scripts/sidebar-activity-demo-regression.ts`<br>`scripts/split-view-regression.ts`<br>`scripts/sticky-modifiers-regression.ts`<br>`scripts/tap-targets-demo-regression.ts`<br>`scripts/terminal-arrows-clicks-regression.ts` |
| A | Restored | `scripts/terminal-autoswitch-demo-regression.ts`<br>`scripts/terminal-ghostty-demo-regression.ts`<br>`scripts/terminal-input-regression.ts`<br>`scripts/terminal-ipad-ime-regression.ts`<br>`scripts/terminal-keyboard-suggestions-regression.ts` |
| A | Restored | `scripts/update-browser-qa.ts`<br>`scripts/workspace-rows-regression.ts`<br>`scripts/workspace-touch-reorder-demo-regression.ts`<br>`src/components/AgentMark.test.tsx`<br>`src/components/AgentMark.tsx` |
| A | Restored | `src/conventions.test.ts`<br>`src/lib/composerStrip.test.ts`<br>`src/lib/composerStrip.ts`<br>`src/lib/i18n.test.ts`<br>`src/lib/i18n/chat.ja.ts` |
| A | Restored | `src/lib/i18n/chat.ko.ts`<br>`src/lib/i18n/chat.zh.ts`<br>`src/lib/i18n/composer.ja.ts`<br>`src/lib/i18n/composer.ko.ts`<br>`src/lib/i18n/composer.zh.ts` |
| A | Restored | `src/lib/i18n/files.ja.ts`<br>`src/lib/i18n/files.ko.ts`<br>`src/lib/i18n/files.zh.ts`<br>`src/lib/i18n/machines.ja.ts`<br>`src/lib/i18n/machines.ko.ts` |
| A | Restored | `src/lib/i18n/machines.zh.ts`<br>`src/lib/i18n/settings.ja.ts`<br>`src/lib/i18n/settings.ko.ts`<br>`src/lib/i18n/settings.zh.ts`<br>`src/lib/i18n/sidebar.ja.ts` |
| A | Restored | `src/lib/i18n/sidebar.ko.ts`<br>`src/lib/i18n/sidebar.zh.ts`<br>`src/lib/i18n/terminal.ja.ts`<br>`src/lib/i18n/terminal.ko.ts`<br>`src/lib/i18n/terminal.zh.ts` |
| A | Restored | `src/lib/i18n/workspace.ja.ts`<br>`src/lib/i18n/workspace.ko.ts`<br>`src/lib/i18n/workspace.zh.ts`<br>`src/lib/keyBar.test.ts`<br>`src/lib/workBlocks.test.ts` |
| A | Restored | `src/lib/workBlocks.ts`<br>`src/components/ChatTurn.test.ts`<br>`scripts/composer-fit-harness.ts`<br>`scripts/skill-menu-cases/claude-terminal.ts` |
| A | Retained | `app/android/app/src/main/AndroidManifest.xml`<br>`app/android/app/src/main/java/sh/ovis/app/HerdrShellPlugin.java`<br>`app/android/app/src/main/java/sh/ovis/app/MainActivity.java`<br>`app/android/ovis-push/build.gradle`<br>`app/android/ovis-push/src/main/java/sh/ovis/push/OvisMessagingService.java` |
| A | Retained | `app/android/ovis-push/src/main/res/values/strings.xml`<br>`app/web/error.html`<br>`app/web/index.html`<br>`index.html`<br>`public/sw.js` |
| A | Retained | `scripts/background-agent-detail-demo-run.ts`<br>`scripts/ci-browser-timings.json`<br>`scripts/ci-browser.sh`<br>`scripts/ci-browser.test.ts` |
| A | Retained | `scripts/pane-mute-demo-run.ts`<br>`apps/cli/plugin.test.ts`<br>`apps/cli/plugin.ts` |
| A | Retained | `scripts/release-guards.ts`<br>`scripts/server-artifact.ts`<br>`scripts/source-scan.ts`<br>`apps/host/services/access/auth.ts` |
| A | Retained | `apps/host/services/machines/bridge.ts`<br>`apps/host/compiled-server.contract.test.ts`<br>`apps/host/conventions.test.ts`<br>`apps/host/panes/conversation-metadata.test.ts`<br>`apps/host/panes/conversation-metadata.ts` |
| A | Retained | `apps/host/panes/conversation-monitor.ts`<br>`apps/host/panes/conversation.ts`<br>`apps/host/core/connections.test.ts`<br>`apps/host/core/status.ts`<br>`apps/host/core/terminals.ts` |
| A | Retained | `apps/host/routes/dispatch.ts`<br>`server/hc-machines.test.ts`<br>`apps/host/herdr-core/adapter.test.ts`<br>`apps/host/herdr-core/adapter.ts`<br>`apps/host/herdr-core/machine-bridge.ts` |
| A | Retained | `packages/hc/snapshot.test.ts`<br>`packages/hc/snapshot.ts`<br>`apps/host/index.ts`<br>`apps/host/services/machines/install-lock.test.ts`<br>`apps/host/routes/machine-api.test.ts` |
| A | Retained | `apps/host/services/machines/machine-account-add.test.ts`<br>`apps/host/routes/machine-api.ts`<br>`apps/host/services/machines/machine-core-choice.test.ts`<br>`apps/host/services/machines/machine-events.contract.test.ts`<br>`apps/host/services/machines/machine-events.ts`<br>`apps/host/services/machines/machine-herdr-choice.test.ts` |
| A | Retained | `server/machine-herdr-switch-retry.test.ts`<br>`apps/host/services/machines/machine-independent-reconnect.test.ts`<br>`apps/host/routes/machine-own-update.test.ts`<br>`apps/host/routes/machine-update.test.ts`<br>`apps/host/services/machines/machines.test.ts` |
| A | Retained | `apps/host/services/machines/machines.ts`<br>`apps/host/routes/pane-routes.ts`<br>`apps/host/services/machines/pc-install.test.ts`<br>`apps/host/agents/pi/pi-delivery.test.ts`<br>`apps/host/agents/pi/pi-delivery.ts` |
| A | Retained | `apps/host/agents/pi/pi.test.ts`<br>`apps/host/agents/pi/pi.ts`<br>`server/project-favicon.test.ts`<br>`apps/host/services/files/project-favicon.ts`<br>`apps/host/services/notify/push.test.ts` |
| A | Retained | `apps/host/services/notify/push.ts`<br>`apps/host/services/machines/remote-host.ts`<br>`apps/host/routes/request-log.test.ts`<br>`apps/host/routes/static.test.ts`<br>`apps/host/routes/static.ts` |
| A | Retained | `apps/host/agents/claude/statusline-context.test.ts`<br>`apps/host/agents/common/transcript-records.ts`<br>`apps/host/services/machines/windows-native.test.ts`<br>`apps/host/routes/workspace-routes.ts`<br>`packages/protocol/machines.ts` |
| A | Retained | `packages/protocol/preferences.ts`<br>`packages/protocol/protocol.ts`<br>`packages/protocol/push.ts`<br>`packages/protocol/workspace-lifecycle.ts`<br>`site/demo/index.html` |
| A | Retained | `site/demo/transport.ts`<br>`src/components/Droplet.tsx`<br>`src/components/FilePanelResizer.tsx`<br>`src/components/KeyBar.tsx` |
| A | Retained | `src/components/KeyBarSettings.tsx`<br>`src/components/RowMenu.tsx`<br>`src/components/SentWaiting.tsx`<br>`src/components/SettingsDialog.tsx`<br>`src/components/Sidebar.appLayout.test.tsx` |
| A | Retained | `src/lib/api.ts`<br>`src/lib/compose.test.ts`<br>`src/lib/compose.ts`<br>`src/lib/droplet.ts`<br>`src/lib/filePanelWidth.test.ts` |
| A | Retained | `src/lib/filePanelWidth.ts`<br>`src/lib/keyBar.ts`<br>`src/lib/keys.ts`<br>`src/lib/machineContext.tsx`<br>`src/lib/nativeApp.ts` |
| A | Retained | `src/lib/notificationTarget.ts`<br>`src/lib/notifications.test.ts`<br>`src/lib/notifications.ts`<br>`src/lib/paneBranch.ts`<br>`src/lib/settings.legacy-fixture.ts` |
| A | Retained | `src/lib/themeBoot.test.ts`<br>`src/lib/themeBoot.ts`<br>`src/lib/themes.ts`<br>`src/lib/useAlertSignals.ts`<br>`src/lib/useMachineRoster.ts` |
| A | Retained | `src/lib/useNotifications.ts`<br>`src/lib/usePaneAttach.hook.test.ts`<br>`src/lib/useSelection.ts`<br>`src/lib/useSidebarLayout.ts`<br>`src/lib/useTabReorder.ts` |
| A | Retained | `src/lib/useTerminalMount.ts`<br>`src/lib/useTerminalRefits.hook.test.ts`<br>`src/lib/useTerminalRefits.ts`<br>`src/lib/useWorktreeBranches.ts`<br>`src/lib/webPanel.test.ts` |
| A | Retained | `src/lib/webPanel.ts`<br>`src/lib/worktreeBranches.test.ts`<br>`src/lib/worktreeBranches.ts`<br>`src/pwa-notification.test.ts`<br>`vite.config.ts` |
| A+B | Restored | `scripts/header-context-demo-regression.ts`<br>`scripts/header-lens-switch-regression.ts`<br>`scripts/inbox-mode-demo-regression.ts`<br>`scripts/key-bar-customization-demo-regression.ts`<br>`scripts/mobile-tabs-regression.ts` |
| A+B | Restored | `scripts/phone-glass-header-demo-regression.ts`<br>`scripts/settings-pages-demo-regression.ts`<br>`scripts/sidebar-declutter-demo-regression.ts`<br>`scripts/sidebar-filter-demo-regression.ts`<br>`scripts/sidebar-peek-demo-regression.ts` |
| A+B | Restored | `scripts/ui-regression.ts`<br>`src/components/AgentSidebar.css`<br>`src/components/AgentSidebar.test.ts`<br>`src/components/ChatView.css`<br>`src/components/ChatView.stoppedTurn.test.ts` |
| A+B | Restored | `src/components/Composer.css`<br>`src/components/PaneCanvas.css`<br>`src/components/TabStrip.css` |
| A+B | Retained | `src/components/AgentSidebar.test.tsx`<br>`src/components/AgentSidebar.tsx`<br>`src/components/ChatTimeline.test.tsx`<br>`src/components/ChatTimeline.tsx`<br>`src/components/ChatView.tsx` |
| A+B | Retained | `src/components/Composer.tsx`<br>`src/components/MachineSidebar.loading.test.tsx`<br>`src/components/MachineSidebar.test.ts`<br>`src/components/MachineSidebar.tsx`<br>`src/components/PaneCanvas.appLayout.test.tsx` |
| A+B | Retained | `src/components/PaneCanvas.tsx`<br>`src/components/PaneTerminal.tsx`<br>`src/components/TabStrip.appLayout.test.tsx`<br>`src/components/TabStrip.tsx`<br>`src/lib/sidebarAgents.test.ts` |
| A+B | Retained | `src/lib/sidebarAgents.ts` |
| A+B+C | Restored | `src/lib/settings.hook.test.ts`<br>`src/styles.css` |
| A+B+C | Retained | `src/App.tsx`<br>`src/components/Sidebar.tsx`<br>`src/lib/settings.test.ts`<br>`src/lib/settings.ts`<br>`src/lib/i18n.ja.ts`<br>`src/lib/i18n.ko.ts`<br>`src/lib/i18n.zh.ts` |
| A+C | Retained | `DESIGN.md`<br>`THIRD_PARTY_NOTICES.md`<br>`app/android/ovis-push/README.md`<br>`docs/guide.md`<br>`docs/herdr-core-layout.md` |
| A+C | Retained | `docs/fork.md`<br>`docs/remote-pcs.md` |
| B | Restored | `src/components/AccountApprovalPrompt.css`<br>`src/components/AgentSetupCard.css`<br>`src/components/AgentsSettings.css`<br>`src/components/Droplet.css`<br>`src/components/FilesDialog.css` |
| B | Restored | `src/components/Machines.css`<br>`src/components/PromptCard.css`<br>`src/components/RowMenu.css`<br>`src/components/SettingsControls.css`<br>`src/components/SetupGuide.css` |
| B | Restored | `src/components/Sidebar.css`<br>`src/components/UsageSettings.css`<br>`src/components/VoiceInput.css` |
| C | Retained | `.github/workflows/remote-bundles.yml`<br>`AGENTS.md`<br>`scripts/build-remote-bundle.ts`<br>`apps/host/services/machines/remote-bundle.test.ts`<br>`apps/host/services/machines/remote-bundle.ts` |

Total inventoried: **284 upstream-owned paths** (282 modified and 2 deleted at the starting commit). The 148 originally added paths are fork-owned and do not collide with an upstream path; their feature families are described above.

## CI

`fork-ci.yml` runs on PRs, pushes to main and manual dispatch, on `ubuntu-24.04`. New runs cancel older runs for the ref. Independent jobs check types/generated types/themes/build, run four deterministic unit-file shards, and build/run fork browser regressions plus changed regression/QA scripts whose bytes differ from upstream. Changes are measured against the PR base or push's previous commit. Each job has a 10-minute timeout; **`Fork CI`** is the final, always-run gate and fails unless every job succeeds. Dependencies, Node and hosted Chromium follow upstream's pinned setup/cache paths. The unit jobs fetch the pinned release fixtures from `ovis-sh/ovis`, and `scripts/fork-unit-shard.test.ts` checks them against upstream CI. There are no integration/native/release jobs.

Expected warm-cache wall times (not GitHub measurements): typecheck/build **1-2 minutes**, each unit shard **1-3 minutes**, normal fork-only browser **1-3 minutes**, final gate **under 15 seconds**. The target is **2-3 minutes total**, not a guarantee for large diffs or cold Chromium installs. After filtering restored upstream copies, this migration PR selects **4 scripts**: `file-viewer-regression.ts`, `fork-features-regression.ts`, `fork-preferences-regression.ts` and `inbox-mode-demo-regression.ts`. None needs the external Docker SSH fixture. Inbox previously took 294 seconds, so this PR's browser job is more likely **5-7 minutes**, still subject to the 10-minute cap. No Copilot exclusion is present.

The fork unit jobs opt into upstream's `setup-ci` Rust PTY host. The private sign-in tests need it even though the unit jobs do not start a herdr session. `scripts/fork-unit-shard.ts` shares upstream's unit file discovery and keeps each file in an isolated process/group. `--shard k/4 --list` prints a dry-run JSON list. `fork-browser.ts --list` previews selection. The job shallow-fetches upstream main by URL and compares changed scripts byte-for-byte with that fetched commit; scripts absent upstream and all `fork-*-regression.ts` scripts run. If fetching fails, it logs a warning and runs all changed scripts. Selected scripts missing from the serial list are registered only in the disposable CI checkout and the file is restored on success or failure. No upstream workflow was edited.

**Repository settings completed by the maintainer:** all upstream workflows are disabled, and main's sole required check is **`Fork CI`**, from the GitHub Actions app. `fork-full.yml` is manual-only and calls `./.github/workflows/ci.yml` via `workflow_call`; disabled workflows still run when called. The caller grants read access to pull requests for the upstream CI verdict. Both fork workflows declare read-only permissions and are registered in `scripts/release-gates-workflow.test.ts` as non-publishing. Full checks are optional, not part of the gate. This implementation did not change repository settings.

To undo the settings change, deliberately re-enable upstream workflows (including release/deploy workflows), then replace the fork gate with the project's three upstream required checks. These commands are documentation only; they were not run:

```sh
for file in .github/workflows/*.yml; do
  case "$file" in .github/workflows/fork-*) continue ;; esac
  gh workflow enable "${file##*/}" --repo ricardofelixb/ovis
done
gh api --method PATCH repos/ricardofelixb/ovis/branches/main/protection/required_status_checks --input - <<'JSON'
{"checks":[{"context":"Fast checks","app_id":15368},{"context":"Integration and browser","app_id":15368},{"context":"Native Windows install","app_id":15368}]}
JSON
```

## Upstream sync (`211b76579`)

The merge brings in 161 upstream commits since `70c68e28`. Upstream [#4865](https://github.com/devswha/ovis/pull/4865) now verifies a renamed agent process with its launch token, so the fork's launch-proof helper and duplicate regression are gone. The Notes dependencies are retained on top of upstream's lockfile.

- Settings use upstream's typed readers and split settings pages. `SettingsDialog.tsx` keeps the Fork page, `paletteSettings.ts` its palette entry, and `SettingsAppearancePage.tsx` now mounts Follow Omarchy. The preferences, local migration and translations remain fork-owned.
- `ChatView.tsx` passes the fork's word fade and send motion into upstream's split `ChatTurn.tsx` and `ChatWork.tsx`; read-aloud and compact work still render there.
- `InboxList.tsx` keeps the fold, places and row-menu hooks; `PaneCanvas.tsx`, `PaneTerminal.tsx` and the Agents list retain the pane menu and agent marks.
- Browser fixtures now use upstream's shared demo build. The demo transport keeps its synthetic Hidden workspace last even after creation, like the herdr-core projection, so it does not shift workspace reorder indices. React fixture tests use the upstream DOM fixture instead of `react-test-renderer`; the fork's tab behavior stays in its own test.

Net upstream-file footprint vs `211b76579`, including deletions and existing hooks in each file:

| File | Lines added/removed | Fork integration |
| --- | --- | --- |
| `src/App.tsx` | +84/-81 | Fork app, hidden selection, inbox and rail mounts, sidebar and drawer hooks; the full-height office's header slot (`ForkOfficeHeaderSlot`) in the logo's place |
| `src/components/InboxList.tsx` | +36/-16 | Fork inbox rows, places, pictures, hold/menu hooks |
| `src/components/InboxRail.tsx` | +5/-2 | Back and place mounts |
| `src/components/Sidebar.tsx` | +39/-22 | Workspace tree helper rows and agent marks |
| `src/components/AgentSidebar.tsx` | +11/-22 (vs `a9f37f769`) | Hidden agents' `AgentRowBody` export and `listEnd` slot, `treeLines` shared from `src/lib/agentRoster.ts` |
| `src/components/MachineSidebar.tsx` | +18/-19 | Workspace tree replaces redundant agent list; shared footer |
| `src/components/SettingsDialog.tsx` | +8/-2 | Fork page id, label, help text and page render |
| `src/components/SettingsAppearancePage.tsx` | +2/-0 | Omarchy row import and mount |
| `src/lib/settings.ts` | +63/-29 | Fork defaults/scope, reads, migration and Omarchy theme |
| `src/components/ChatView.tsx` | +54/-16 | Live turns, compact work and send presentation |
| `src/components/ChatTurn.tsx` | +14/-3 | Live words and read-aloud slots |
| `src/components/ChatWork.tsx` | +4/-8 | Compact work slot |
| `src/components/VoiceInput.tsx` | +1/-1 | `errorNote` exported for the office's talk mode |
| `src/components/Composer.tsx` | +31/-61 | Fork pill, model picker and voice integration |
| `src/components/PaneCanvas.tsx` | +6/-3 | Hide and avatar hooks |
| `src/components/PaneTerminal.tsx` | +29/-8 | Voice, links and input hooks |
| `apps/host/core/terminals.ts` | +8/-0 | Conversation-live delivery to interested attached clients |
| `apps/host/index.ts` | +13/-6 | Fork services |
| `apps/host/services/notify/push.ts` | +32/-10 | Muted helper and widget digest hooks |
| `apps/host/core/status.ts` | +13/-6 | Mute options and widget lifecycle |

## Local validation

No push, PR, merge, deployment or native-device check was performed. All browser builds ran in `herdr-ci-runner:local`, as its normal user, with only a disposable snapshot and verification-artifact mount. The live checkout and services were not used.

### Scoped commands

The host client command (exit 0, 424 tests across 22 files):

```sh
TMPDIR=$HOME/.cache/ovis-tmp/fork-sep bun test src/fork src/lib/settings.test.ts src/lib/settings.hook.test.ts src/lib/i18n.test.ts src/lib/workBlocks.test.ts src/lib/composerStrip.test.ts src/lib/keyBar.test.ts src/lib/sidebarAgents.test.ts src/conventions.test.ts src/components/AgentSidebar.test.ts src/components/AgentSidebar.test.tsx src/components/ChatTurn.test.ts src/components/ChatView.stoppedTurn.test.ts src/components/TabStrip.appLayout.test.tsx src/components/PaneCanvas.appLayout.test.tsx src/components/AgentMark.test.tsx
```

The isolated CI-image server command (exit 0, 84 tests across 9 files):

```sh
bun run check run bun test --timeout 15000 apps/host/fork/services/pi-voice.test.ts apps/host/fork/services/pi-voice.contract.test.ts apps/host/agents/common/start-screen.test.ts apps/host/agents/common/start-screen.contract.test.ts apps/host/fork/services/speech.test.ts apps/host/route-envelope.contract.test.ts apps/host/fork/services/pull-requests.test.ts apps/host/conventions.test.ts
```

The initial host attempt at the server command was refused by preflight (exit 1: `this needs herdr on PATH (or OVIS_HERDR_BIN)`); it ran no server tests. The same check wrapper was then used successfully in the image. No real herdr or hc session was substituted on the host.

At the initial separation checkpoint, `bun run check fast` and whole-project type checks were skipped under the implementer instructions. The explicitly authorized follow-up below records their later results. Native and full-suite checks were not run. The required browser preparation (`bun install --frozen-lockfile`, `bun run build`) ran successfully inside the image, not on the host.

### Fixture typecheck follow-up

The follow-up reproduced nine type errors with `TMPDIR=$HOME/.cache/ovis-tmp/fork-sep-type-fix bun run typecheck` (exit 1). Chat-presentation fixtures now include `ts: null`, menu fixtures include a Lucide `icon`, and the pinned legacy-settings type excludes newer fork fields without adding them to its runtime record. `speechVoice` remains because that field existed in the pinned version. No app behavior or setting default changed.

After these fixes:

- `TMPDIR=$HOME/.cache/ovis-tmp/fork-sep-type-fix bun run typecheck` exited 0.
- `TMPDIR=$HOME/.cache/ovis-tmp/fork-sep-type-fix bun test src/fork/chat/chatPresentation.test.ts src/fork/tabMenus.test.tsx src/lib/settings.test.ts src/lib/settings.hook.test.ts` exited 0, with 147 passing tests. `src/lib/settings.test.ts` is the only importer of the legacy fixture.
- One `bun run check fast` ran in `herdr-ci-runner:local`, using a `git ls-files` tar, `bun install --frozen-lockfile` and a committed disposable git snapshot, without using the live checkout. It exited 1 after passing workflow syntax, generated-file freshness, typecheck and build. Unit results were 17,434 pass, 11 fail, 57 skip across 985 files.
- The failures were three menu expectations in `src/components/Sidebar.appLayout.test.tsx`, which still expect the now-opt-in `pull-requests` item, and eight tests in `src/lib/useWorktreeBranches.hook.test.ts`, which throw `useSettings needs a SettingsProvider above it`. Each file was rerun alone in the image on both the corrected snapshot and the pre-fix commit `dbb90bb7`; all four commands exited 1 with the same 3/8 failure split. These pre-existing branch failures were reported, not changed in this fixture-only fix. No second full fast run was made.

Logs, the JSON report and the runnable `fast.sh` / `compare.sh` recipes are retained at `$HOME/.cache/ovis-verification/fork-sep-type-fix-e3cd58/`. The fast container used CPUs 0-3 because this Docker daemon exposes only CPUs 0-7; the initial request for CPUs 64-95 was rejected before a container or check started. Browser regressions were not rerun for these fixture-only edits.

### Review follow-up

All three subsequent findings were reproduced and addressed:

1. All eight original `src/lib/useWorktreeBranches.hook.test.ts` cases threw `useSettings needs a SettingsProvider above it`. The polling hook now takes an optional `persistBranches` argument instead of reading settings. Sidebar and CommandPalette pass the cache opt-in explicitly. The upstream polling tests remain unchanged, and `src/fork/worktreeBranches.hook.test.ts` verifies both cache settings without a provider.
2. Three sidebar menu tests still expected the opt-in action under default settings. Those cases now run with `pullRequests` both false and true, including locked agents, so close/delete assertions complete in both modes.
3. The preferences browser script checked only control presence. The new fork-features script actually plays/pauses/resumes/stops fixture speech, loads the desktop iframe and sends quality/keyboard updates, checks out and reopens a demo pull request without duplicating its worktree, and starts/mutes/unmutes/ends Pi voice. Fresh defaults expose none of these actions and make no feature service requests. Pi uses Chromium's fake microphone and a local protocol peer; this does not test OpenAI audio or contact a real PC.

Scoped checks:

- `TMPDIR=$HOME/.cache/ovis-tmp/fork-review-e3cd58 bun test src/lib/useWorktreeBranches.hook.test.ts src/fork/worktreeBranches.hook.test.ts src/components/Sidebar.appLayout.test.tsx src/components/CommandPalette.appLayout.test.tsx src/fork/branchStorage.test.ts src/conventions.test.ts` exited 0: **55 passed**.
- `TMPDIR=$HOME/.cache/ovis-tmp/fork-review-e3cd58 bun test scripts/ci-browser-parallel.test.ts` exited 0: **12 passed**.
- `TMPDIR=$HOME/.cache/ovis-tmp/fork-review-e3cd58 bun node_modules/typescript/bin/tsc --ignoreConfig --noEmit --strict --noUncheckedIndexedAccess --noUnusedLocals --skipLibCheck --module ESNext --moduleResolution Bundler --target ES2022 --resolveJsonModule --allowImportingTsExtensions --types bun scripts/fork-features-regression.ts` exited 0. The first invocation needed TypeScript's `--ignoreConfig` flag; the second exposed Bun's extra fetch type member, resolved with the same browser-fetch cast as the existing demo transport.
- `bash -n scripts/ci-browser.sh` and `git diff --check` exited 0.
- A `git ls-files` tar ran as the image's `runner` user in `herdr-ci-runner:local`, with `--entrypoint bash`, CPUs 0-3, a locked install, a disposable git snapshot and `bun run build`. `BROWSER_SCRIPTS=scripts/fork-features-regression.ts,scripts/fork-preferences-regression.ts,scripts/sidebar-branch-line-demo-regression.ts,scripts/sidebar-machine-layout-demo-regression.ts,scripts/palette-machines-demo-regression.ts BROWSER_WORKERS=4 BROWSER_RETRY=0 bun scripts/ci-browser-parallel.ts` exited 0: **5/5 passed**, with no retries. Preparation and all scripts exited 0. Only browser-only type annotations and this record changed after the snapshot.

Recipes, unit logs, browser summary and per-script logs are retained in `$HOME/.cache/ovis-verification/fork-review-e3cd58/`. The temporary root and container were removed after verification. Full fast, whole-project typecheck, integration/native checks and another merge dry run were not repeated for this scoped review follow-up. No live build, service, real session, push or deployment was used.

### Fork CI follow-up

- `TMPDIR=$HOME/.cache/ovis-tmp/fork-ci-e3cd58 bun test scripts/fork-unit-shard.test.ts scripts/fork-browser.test.ts scripts/ci-setup.test.ts scripts/light-runner-workflow.test.ts scripts/workflow-needs.test.ts scripts/ci-browser.test.ts scripts/ci-browser-parallel.test.ts` exited 0: **72 passed** after the upstream-copy filter was added. Initial test-only commits failed with missing-module/export errors; the unit runner also reproduced an incorrectly accepted empty test file before its output check was added.
- `TMPDIR=$HOME/.cache/ovis-tmp/fork-ci-e3cd58 bun node_modules/typescript/bin/tsc --ignoreConfig --noEmit --strict --noUncheckedIndexedAccess --noUnusedLocals --skipLibCheck --module ESNext --moduleResolution Bundler --target ES2022 --resolveJsonModule --allowImportingTsExtensions --types bun scripts/fork-unit-shard.ts scripts/fork-unit-shard.test.ts scripts/fork-browser.ts scripts/fork-browser.test.ts` exited 0.
- Actionlint 1.7.12, downloaded and SHA-256 verified, validated `.github/workflows/fork-ci.yml` and `.github/workflows/fork-full.yml`, exit 0. The release archive's SHA-256 was `8aca8db96f1b94770f1b0d72b6dddcb1ebb8123cb3712530b08cc387b349a3d8`.
- `TMPDIR=$HOME/.cache/ovis-tmp/fork-ci-e3cd58 bun scripts/fork-unit-shard.ts --shard k/4 --list` exited 0 for each `k` in 1, 2, 3, 4. Comparing the concatenated lists with `selectUnitFiles()` proved **988 files, 247 per shard, 988 unique**, with Copilot included. The actual four full shards were not run locally.
- The isolated CI image installed/built successfully, then `bun run check run -- bun scripts/fork-browser.ts` exited 0 with manual-dispatch selection: **2/2 passed in 22.7 seconds**, including cleanup. The separate earlier review batch passed 5/5. The initial PR selector returned 71 scripts. After the requested upstream-copy filter, the final dry run returned the four scripts listed in the CI section; that whole list was not rerun. The job uses `git fetch --depth=1 https://github.com/devswha/ovis.git main`. Host validation used a full `git fetch --no-tags https://github.com/devswha/ovis.git main` to avoid changing the worktrees' shared shallow boundary, then `FORK_BROWSER_EVENT=pull_request FORK_BROWSER_BASE=$(git rev-parse origin/main) FORK_BROWSER_UPSTREAM=$(git rev-parse FETCH_HEAD) bun scripts/fork-browser.ts --list`, exit 0. The fetched upstream commit was `b969ea870244eb83526c5c0644b69aa11c7959db`.
- The initial `HERDR_TEST_MODE=unit bun test apps/host/agents/copilot/copilot.test.ts` in the image exited 1, **132 pass / 1 fail**: `keeps a logged binding when only the log's timestamps change` at line 740. The same command on a fresh snapshot of pre-CI commit `081b5562` exited 1 with the same assertion and counts. Copilot was not excluded. The observed-size truncation fix below resolves this blocker.
- `git diff --exit-code 081b5562 -- .github/workflows ':(exclude).github/workflows/fork-*.yml'` and `git diff --check` exited 0: upstream workflow files are unchanged by this follow-up.

The container recipe's aggregate exit was 1 solely because of the explicitly checked Copilot failure; the browser/check-wrapper exit was 0. Logs, scripts and exact validation commands are retained in `$HOME/.cache/ovis-verification/fork-ci-e3cd58/`. No full fast/typecheck, integration/native suite, upstream workflow, repository setting or deployment was run/changed in this CI follow-up.

### Copilot truncation follow-up

The existing timestamp-refresh regression failed before the fix, **132 pass / 1 fail**. A partial append raises `observedSize` without advancing the complete-line checkpoint. Truncating back to that checkpoint inside one filesystem timestamp tick leaves mtime/ctime unchanged. The change detector now compares the file size against both checkpoint sizes, so the next scan creates a fresh generation. The test is unchanged and Copilot remains in Fork CI.

- `TMPDIR=$HOME/.cache/ovis-tmp/fork-copilot-fix bun test apps/host/agents/copilot/copilot.test.ts` exited 1 before the fix and 0 on each of three runs afterwards: **133 passed each**.
- `TMPDIR=$HOME/.cache/ovis-tmp/fork-copilot-fix bun scripts/fork-unit-shard.ts --shard k/4 --list` exited 0 for each `k` in 1, 2, 3, 4. The concatenated lists exactly match the unit file list: **988 unique files, 247 per shard, Copilot included exactly once in shard 4**.
- `TMPDIR=$HOME/.cache/ovis-tmp/fork-copilot-fix bun test scripts/fork-unit-shard.test.ts apps/host/conventions.test.ts` exited 0: **25 passed**.
- `TMPDIR=$HOME/.cache/ovis-tmp/fork-copilot-fix bun test src/lib/useWorktreeBranches.hook.test.ts src/components/Sidebar.appLayout.test.tsx` exited 0: **23 passed**, reconfirming the two earlier review fixes. The browser coverage results above remain unchanged.
- `git diff --check` exited 0. Self-audit checked the new invalidation path, security, performance and clarity. No new test, setting, dependency or generated file was needed.

Exact commands and logs are retained in `$HOME/.cache/ovis-verification/fork-copilot-fix/`. Full fast, full unit shards, browser builds, whole-project typecheck, integration/native suites and another merge dry run were not repeated for this two-file fix. The full Fork CI will run on the PR after review.

### Browser commands and results

All batches used the same container recipe:

```sh
mkdir -p "$HOME/.cache/ovis-tmp/fork-sep"
git ls-files -z | tar --null -T - -cf "$HOME/.cache/ovis-tmp/fork-sep/snapshot.tar"
docker run --entrypoint bash -v "$HOME/.cache/ovis-tmp/fork-sep:/input" herdr-ci-runner:local /input/<batch>.sh
```

Inside the container each batch unpacks the tar, installs from the lockfile, initializes a disposable git snapshot, builds, then runs:

```sh
BROWSER_SCRIPTS=<comma-separated scripts> BROWSER_WORKERS=4 BROWSER_RETRY=0 CHECK_DIR=/input/<batch>-results bun scripts/ci-browser-parallel.ts
```

The standalone QA scripts not present in upstream's serial list were registered only in the disposable snapshot. The initial keyboard batch hit that selector guard (exit 1: `Not in scripts/ci-browser.sh: scripts/keyboard-viewport-demo-regression.ts`), then was rerun with the same temporary registration. The SSH-profile QA was not run: it requires its external SSH fixture.

| Batch | Exact inner selector / command | Exit and result |
| --- | --- | --- |
| Restored upstream scripts and feature regressions | `BROWSER_SCRIPTS="$(grep -v herdr-profiles-ssh-qa /input/restored-scripts.txt \| paste -sd, -),scripts/fork-preferences-regression.ts,scripts/chat-size-regression.ts,scripts/composer-fit-demo-regression.ts,scripts/header-context-demo-regression.ts,scripts/chat-tool-paths-demo-regression.ts,scripts/chat-working-line-demo-regression.ts" BROWSER_WORKERS=4 BROWSER_RETRY=0 CHECK_DIR=/input/restored-results bun scripts/ci-browser-parallel.ts` | 1: 59/68 passed; failures were either fixed and rerun below or reproduced on the starting commit. |
| Default ordering, send-follow and key bar | `BROWSER_SCRIPTS=scripts/sidebar-filter-demo-regression.ts,scripts/chat-local-send-follow-demo-regression.ts,scripts/fork-preferences-regression.ts,scripts/key-bar-customization-demo-regression.ts BROWSER_WORKERS=4 BROWSER_RETRY=0 CHECK_DIR=/input/defaults-final-results bun scripts/ci-browser-parallel.ts` | 0: 4/4 passed. |
| Baseline comparison, current result | `BROWSER_SCRIPTS=scripts/agent-skill-menu-demo-regression.ts,scripts/inbox-mode-demo-regression.ts,scripts/machines-browser-qa.ts,scripts/pane-lifetime-regression.ts,scripts/sidebar-activity-demo-regression.ts,scripts/sidebar-peek-demo-regression.ts,scripts/ui-regression.ts,scripts/update-browser-qa.ts BROWSER_WORKERS=4 BROWSER_RETRY=0 CHECK_DIR=/input/current-final-results bun scripts/ci-browser-parallel.ts` | 1: sidebar activity passed; pane/menu, skill helper and keyboard-hook regressions were fixed afterwards. |
| Baseline comparison, `da5afc54` | Same eight-script selector with `CHECK_DIR=/input/base-final-results`, unpacking a tar of `da5afc54`, not the worktree | 1: 4/8 passed; the same four unrelated failures below. |
| Final pane/menu and restored helpers | `BROWSER_SCRIPTS=scripts/pane-lifetime-regression.ts,scripts/agent-skill-menu-demo-regression.ts,scripts/composer-fit-demo-regression.ts,scripts/fork-preferences-regression.ts BROWSER_WORKERS=4 BROWSER_RETRY=0 CHECK_DIR=/input/last-results bun scripts/ci-browser-parallel.ts` | 0: 4/4 passed. |
| Final keyboard/defaults | `BROWSER_SCRIPTS=scripts/inbox-mode-demo-regression.ts,scripts/phone-glass-header-demo-regression.ts,scripts/keyboard-viewport-demo-regression.ts,scripts/fork-preferences-regression.ts BROWSER_WORKERS=4 BROWSER_RETRY=0 CHECK_DIR=/input/keyboard-results bun scripts/ci-browser-parallel.ts` | 0: 4/4 passed (inbox 294.3s, phone header 18.6s, viewport 9.0s, fork preferences 15.8s). |

Red/green checks caught and fixed the default key bar, context strip, accepted-send following, sidebar tab-name ordering and live refresh, compact tab menus, a remaining fork-only skill-menu helper, and keyboard-aware cramped sizing. For the latter, a filtered copy of the original inbox test reproduced `{"short":52,"controls":[]}`; changing only the cramped hook to upstream's media-query hook passed. Replacing ChatView or ChatTimeline alone did not. The normal default now uses the upstream hook; migrated devices retain the old keyboard-aware hook. The fork regression checks both sides of a focused 900px-to-650px keyboard resize, not just the settings flag.

Four browser checks remain blocked independently of this refactor. The same eight-script command was run against `da5afc54`; no unrelated fixes or weakened assertions were added:

| Check | Starting commit and current failure |
| --- | --- |
| `scripts/machines-browser-qa.ts` | `TypeError: path must be a string or a file descriptor`, `ERR_INVALID_ARG_TYPE`, at the standalone fixture-path setup. |
| `scripts/update-browser-qa.ts` | `Updated process never became active`. |
| `scripts/ui-regression.ts` | `Start uses the folder Browse is showing`: `~/ci-tmp/.../made-here` versus `/home/runner/ci-tmp/.../made-here`. |
| `scripts/sidebar-peek-demo-regression.ts` | `hover: Timeout 30000ms exceeded` on `.agent-list .agent-item[data-pane="w1C:p1"] .agent-select`, which is not visible. |

Validation artifacts, the runnable container scripts, and `check-command-history.md` (the exact check/preparation commands and their tool exit codes, including red checks) are retained outside the temporary test root at `$HOME/.cache/ovis-verification/fork-sep-e3cd58/`. The temporary test root is removed after verification. The report is evidence of scoped checks, not a claim that the full suite is green.

### Merge dry run

`git merge --no-commit --no-ff upstream/main` exited **0**, with no conflicts, against upstream `0a91d1438b1979ac6bb9c5bd7705e60542ad47a1`. `git merge --abort` exited **0** and restored the job branch; nothing was merged or pushed. `git diff --check` exited **0**. Generated files, tracked `.rej` files and fixture recordings have no diff from `da5afc54`.

### Self-audit

- Correctness: checked upstream defaults, migration precedence, explicit false/reset values, hook ordering, route fallthrough and WebSocket upgrades. Restored-file inventory was checked byte-for-byte.
- Security: no new dependencies or credentials. Authentication, origin and observe guards retain their route order; device revocation still closes screen/voice sockets. UI preferences are not access controls. No automatic input, focus or takeover was introduced.
- Performance: fork listeners/polling are disabled with their features. No new transcript rebuild, PTY ownership or cache was added.
- Clarity/scope: small compatibility facades are intentional; moved large modules were not gratuitously rewritten. Pure helpers and optional controls have focused unit or browser coverage. No Bigpowers plan/state files were created. The skill's spec-output and project-wide-check requirements are superseded by this task's explicit instructions.
- CI follow-up: read-only token permissions, pinned actions, no persisted checkout credentials or new dependencies. Shards preserve per-file process isolation and failure exits. Browser selection tests cover PR/push bases, upstream byte comparisons, missing scripts, fetch fallback and restoration of temporary registration. Copilot remains visible; it was not removed to make the gate green.
- The tempting shortcut was to treat all failed browsers as baseline failures. The baseline comparison instead identified the new menu/helper/keyboard failures, which were fixed; only the four reproduced failures above remain blocked.
