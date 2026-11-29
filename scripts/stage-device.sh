#!/usr/bin/env bash
# SPDX-License-Identifier: AGPL-3.0-or-later
# Copyright 2026 the Klimper authors
#
# Build Klimper for the staging servers and install it on an iPhone connected over USB
# (clapandpay TASK-170, owner 2026-11-29). Never uploaded: TestFlight and the App Store get the
# production build of scripts/testflight.sh, which has no staging address in it.
#
#   scripts/stage-device.sh                 # the one iPhone connected over USB
#   scripts/stage-device.sh --device <id>   # one of several (xcrun devicectl list devices)
#
# The build talks to api.stage.nodexch.com (src/klimper/serverEnv.ts) and shows STAGING on
# every screen. It has the production app's bundle id, so it replaces the TestFlight install and
# keeps its data (wallets, settings); install from TestFlight to go back. Development-signed
# with the App Store Connect key of scripts/testflight.sh (~/.appstoreconnect/klimper.env), so
# the phone must be registered on the team (the first build registers it).
set -euo pipefail

cd "$(dirname "$0")/.."

device=""
while [ $# -gt 0 ]; do
  case "$1" in
    --device) device="$2"; shift 2 ;;
    *) echo "Unknown option: $1" >&2; exit 1 ;;
  esac
done

if [ -z "$device" ]; then
  # The connected physical devices (CoreDevice), by identifier.
  list="$(mktemp)"
  xcrun devicectl list devices --json-output "$list" >/dev/null
  devices="$(node -e '
    const d = JSON.parse(require("fs").readFileSync(process.argv[1], "utf8")).result.devices;
    for (const x of d) {
      // Over the cable only: a phone paired over Wi-Fi is "network" and is left out.
      if (x.hardwareProperties?.reality === "physical" && x.connectionProperties?.transportType === "wired"
          && x.connectionProperties?.pairingState === "paired") console.log(x.identifier);
    }' "$list")"
  rm -f "$list"
  count="$(printf '%s' "$devices" | grep -c . || true)"
  if [ "$count" -ne 1 ]; then
    echo "Connect one iPhone over USB, unlocked and trusted (found $count); or pass --device <id>." >&2
    exit 1
  fi
  device="$devices"
fi

env_file="$HOME/.appstoreconnect/klimper.env"
if [ -z "${APPLE_API_KEY:-}" ] && [ -f "$env_file" ]; then
  # shellcheck disable=SC1090
  . "$env_file"
fi
: "${APPLE_API_KEY:?set APPLE_API_KEY or write it to $env_file}"
: "${APPLE_API_ISSUER:?set APPLE_API_ISSUER or write it to $env_file}"
export APPLE_API_KEY APPLE_API_ISSUER
export APPLE_API_KEY_PATH="$HOME/.appstoreconnect/private_keys/AuthKey_${APPLE_API_KEY}.p8"
[ -f "$APPLE_API_KEY_PATH" ] || { echo "No API key at $APPLE_API_KEY_PATH" >&2; exit 1; }

# The build rewrites two committed files (see scripts/testflight.sh): put back the clean ones.
rewritten=(src-tauri/gen/apple/sage-tauri_iOS/Info.plist
  src-tauri/gen/apple/sage-tauri_iOS/sage-tauri_iOS.entitlements)
restore=()
for file in "${rewritten[@]}"; do
  git diff --quiet -- "$file" && restore+=("$file")
done
# Put them back however the build ends, a failed one included.
put_back() { [ "${#restore[@]}" -eq 0 ] || git checkout --quiet -- "${restore[@]}"; }
trap put_back EXIT

build_number="$(( $(date -u +%s) / 60 ))"
pnpm install --frozen-lockfile
# As scripts/testflight.sh: Xcode 27's strip breaks the host-only proc macros otherwise.
export CARGO_PROFILE_RELEASE_BUILD_OVERRIDE_STRIP=false
VITE_KLIMPER_STAGE=true pnpm tauri ios build --export-method debugging --ci \
  --config "{\"bundle\":{\"iOS\":{\"bundleVersion\":\"$build_number\"}}}"


ipa="$(ls -t src-tauri/gen/apple/build/arm64/*.ipa | head -1)"
grep -q "api.stage.nodexch.com" dist/assets/*.js ||
  { echo "The build has no staging address: VITE_KLIMPER_STAGE did not reach it." >&2; exit 1; }
echo "Built $ipa for staging (build $build_number, $(git rev-parse --short HEAD))"

xcrun devicectl device install app --device "$device" "$ipa"
xcrun devicectl device process launch --device "$device" com.clapandpay.klimper >/dev/null ||
  echo "Installed; open Klimper on the phone." >&2
echo "Klimper STAGING is on the phone. Install from TestFlight to go back to production."
