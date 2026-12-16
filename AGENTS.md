# Ovis

Browser UI for the herdr terminal multiplexer: a React 19 + libghostty client (`apps/web/src/`), a Bun
backend (`apps/host/`) that bridges herdr's unix-socket API, and the wire contract both import
(`packages/protocol/`). herdr owns every pty, scrollback and agent state; this app is only a bridge.

## Terminal first

Keep the agent's native launch, daemon, permissions and recovery behavior by default. Chat must
work with the running terminal. A change of backend requires explicit opt-in. Keep Chat discovery
off the terminal input and output paths. If the conversation is ambiguous, offer Terminal and
hold actions bound to an unverified target. Test new launches, resumes and runtime moves.
See [the launch decision](docs/decisions/0011-terminal-first.md) and [session controls](docs/native-sessions.md).

## Machines

- This PC is `home-server` on Tailscale. Its "herdr main" test app is
  `https://home-server.tail1e211e.ts.net:17421` (user unit `herdr-web-main.service`).
- Mac and iOS Simulator: `ssh eamac`.
- Windows: `ssh winvm`, one run at a time. `winvm reset`, `winvm start` and `winvm release` manage
  it, and CI's runner `ovis-winvm-runner` holds its lease while it runs.
- The MacBook Pro (`ssh macbook`, `ssh mymac`) and `home-window` are the owner's own machines and
  are not automated.

## This fork
- To put a change on Ricardo's own Ovis (the VPS, `https://vps.tailb4e5ae.ts.net:8443`, which
  `tailscale serve` fronts from 127.0.0.1:7317), run `bun scripts/deploy-vps.ts`. It builds, restarts
  the server, checks the new bundle from omarchy and restarts the Xiaomi app. Say it's deployed only
  once it exits 0; when it stops at the Xiaomi, ask Ricardo to swipe Ovis away and reopen it.
- There Ovis runs on herdr-core (hc), with no herdr: the checkout `/home/ricardo/Projects/forks/ovis`
  started by `bun scripts/plugin.ts start` from the systemd user unit `ovis.service`, the layout INSTALL.md
  describes for a PC with hc and no herdr, pointed at the checkout instead of `~/.local/share/ovis/app`.
  The unit hands plugin.ts `HERDR_PLUGIN_CONFIG_DIR=~/.config/ovis` and `HERDR_PLUGIN_STATE_DIR=~/.local/state/ovis`;
  its settings are `~/.config/ovis/env` (`OVIS_RUNTIME=herdr-core`, `OVIS_HC_BIN`, `OVIS_AUTO_UPDATE`,
  the app name, telemetry and screen bridge), next to the state. herdr is stopped there:
  `herdr.service` is disabled (its unit link was removed; the file stays in the orchestrator repo's
  `vps/systemd`), the herdr plugin `devswha.ovis` is disabled, and its settings in
  `~/.config/herdr/plugins/config/devswha.ovis` are kept. The terminals Ovis shows there are hc's.
  The deploy script no longer drives the plugin setup.
- It works from any machine: elsewhere it runs itself on the VPS over SSH (`OVIS_DEPLOY_SSH`, default
  `ricardo@vps`), after `git pull --ff-only origin main` there, so it deploys origin/main, not your
  checkout. Push or merge first; it warns when HEAD is not on origin/main. It stops, changing nothing,
  while the VPS checkout is on another branch (a PR under test there, as `feat/screen-window-title`
  was), whether run from elsewhere or on the VPS itself, where it does not pull: switch it back to main
  there first.
- `deploy-vps` restarts with `systemctl --user restart ovis.service` and sets `OVIS_AUTO_UPDATE=1` in
  `~/.config/ovis/env` (read on every start of the unit, a reboot's too). From then on the VPS's updater installs by
  itself each newer plain `vX.Y.Z` tag of its origin, such as the fork's calendar tags
  (`v2026.1101.1`, pushed by the orchestrator's weekly job; upstream's are `v0.x.y`). The Xiaomi app is
  not restarted by that: swipe Ovis away and reopen it. The phone's adb serial is its tailnet address,
  `100.101.250.35:5555` (`OVIS_DEPLOY_ADB_SERIAL`).
