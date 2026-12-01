#!/usr/bin/env bash
# e01s03's release check, in two modes that share nothing but this file:
#   upstream  replays upstream-commits.txt on the current upstream/main in a private clone and runs e01s01's tests there
#   smoke     drives a real pi through an isolated hc and Ovis server: GET, a model change, then an effort change
# Everything either mode starts lives under one private folder in ~/.cache/ovis-tmp and is removed on exit, whatever
# the outcome; a failed cleanup fails the check. It never touches the user's hc, herdr, pi profile or services.
set -euo pipefail

HERE=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
REPO=$(git -C "$HERE" rev-parse --show-toplevel)
MANIFEST="$HERE/upstream-commits.txt"
SCRATCH_PARENT="$HOME/.cache/ovis-tmp"
E01S01_TESTS=(integrations/pi-ask.test.ts scripts/install-pi-integration.test.ts scripts/server-artifact.test.ts server/pi.test.ts
  server/dialogs/pi-ask-user-route.test.ts server/agent-tools/drivers server/pane-model.test.ts src/components/ComposerModel.test.tsx
  server/conventions.test.ts src/conventions.test.ts scripts/conventions.test.ts)

ROOT=""
STEP="start"
CLEANUPS=()

log() { printf '[verify-release %s] %s\n' "$MODE" "$*" >&2; }
fail() { log "FAIL at $STEP: $*"; exit 1; }
step() { STEP=$1; log "== $1"; }
# the private paths are shown relative to the scratch root, never as the user's home
redact() { sed -e "s#${ROOT:-/nonexistent}#<scratch>#g" -e "s#$HOME#~#g"; }

cleanup() {
  local status=$? failed=0
  trap - EXIT INT TERM
  for (( at=${#CLEANUPS[@]}-1; at>=0; at-- )); do
    eval "${CLEANUPS[$at]}" || { log "cleanup failed: ${CLEANUPS[$at]}"; failed=1; }
  done
  if [[ -n "$ROOT" ]]; then
    rm -rf "$ROOT" || true
    [[ -e "$ROOT" ]] && { log "cleanup failed: the scratch folder is still there"; failed=1; }
  fi
  if (( status == 0 && failed == 0 )); then log "PASS"; exit 0; fi
  (( status == 0 )) && status=1
  log "FAILED (exit $status, last step: $STEP)"
  exit "$status"
}

scratch() {
  mkdir -p "$SCRATCH_PARENT"
  ROOT=$(mktemp -d "$SCRATCH_PARENT/$1.XXXXXX")
  chmod 700 "$ROOT"
  export TMPDIR="$ROOT/tmp"
  mkdir -m 700 "$TMPDIR"
}

# ---------------------------------------------------------------------------------------------- upstream

upstream() {
  step "read the manifest"
  mapfile -t commits < <(grep -Ev '^[[:space:]]*(#|$)' "$MANIFEST" | awk '{print $1}')
  (( ${#commits[@]} > 0 )) || fail "no commits in upstream-commits.txt"
  for commit in "${commits[@]}"; do
    [[ $commit =~ ^[0-9a-f]{40}$ ]] || fail "not a full commit id: $commit"
    git -C "$REPO" cat-file -e "$commit^{commit}" || fail "unknown commit $commit"
  done

  scratch e01up
  step "clone privately, with the local commits' objects"
  git clone --quiet --shared --no-checkout "$(git -C "$REPO" rev-parse --path-format=absolute --git-common-dir)" "$ROOT/repo"
  local url
  url=$(git -C "$REPO" remote get-url upstream)
  [[ $url == *"devswha/ovis"* ]] || fail "the upstream remote is not devswha/ovis"
  step "fetch upstream main (read only)"
  git -C "$ROOT/repo" fetch --quiet --no-tags "$url" main
  local base
  base=$(git -C "$ROOT/repo" rev-parse FETCH_HEAD)
  log "upstream base: $base $(git -C "$ROOT/repo" log -1 --format=%s "$base")"

  step "detached worktree of upstream/main"
  git -C "$ROOT/repo" worktree add --quiet --detach "$ROOT/wt" "$base"
  local wt="$ROOT/wt"
  step "cherry-pick the upstream-ready commits in order"
  local replayed=()
  # the private clone has no identity of its own: commit the replay as the fork's own committer
  local who=(-c "user.name=$(git -C "$REPO" config user.name)" -c "user.email=$(git -C "$REPO" config user.email)")
  for commit in "${commits[@]}"; do
    git -C "$wt" "${who[@]}" -c core.hooksPath=/dev/null cherry-pick --allow-empty-message "$commit" >/dev/null \
      || { git -C "$wt" status --short | redact >&2; fail "cherry-pick of $commit does not apply on $base"; }
    replayed+=("$(git -C "$wt" rev-parse HEAD)")
    log "picked $commit -> ${replayed[-1]}"
  done
  # only that set: the worktree is upstream/main plus exactly these commits, in this order
  local picked
  picked=$(git -C "$wt" rev-list --reverse "$base..HEAD" | tr '\n' ' ')
  [[ "$picked" == "${replayed[*]} " ]] || fail "the replay holds other commits than the manifest's"
  [[ -z "$(git -C "$wt" status --porcelain)" ]] || fail "the replay left changes in the worktree"
  [[ "$(git -C "$wt" log --format=%s "$base..HEAD")" == "$(for c in "${commits[@]}"; do git -C "$REPO" log -1 --format=%s "$c"; done | tac)" ]] \
    || fail "the replayed subjects differ from the manifest's"

  step "bun install --frozen-lockfile"
  (cd "$wt" && bun install --frozen-lockfile --silent) || fail "bun install"
  step "e01s01 tests and conventions on the replay"
  local tests=0
  (cd "$wt" && bun test "${E01S01_TESTS[@]}") >"$ROOT/test.log" 2>&1 || tests=$?
  redact <"$ROOT/test.log" | tail -n 25 >&2
  (( tests == 0 )) || fail "bun test exited $tests"
  log "upstream base $base + ${#replayed[@]} commits: e01s01 tests passed"
  printf 'upstream base: %s\n' "$base"
  for at in "${!commits[@]}"; do printf 'replayed: %s -> %s\n' "${commits[$at]}" "${replayed[$at]}"; done
  printf 'tests: bun test %s -> exit 0\n' "${E01S01_TESTS[*]}"
}

# ---------------------------------------------------------------------------------------------- smoke

smoke() {
  fail "not implemented yet"
}

MODE=${1:-}
case "$MODE" in
  upstream|smoke) trap cleanup EXIT; trap 'exit 130' INT; trap 'exit 143' TERM; "$MODE" ;;
  *) echo "usage: $0 upstream|smoke" >&2; exit 2 ;;
esac
