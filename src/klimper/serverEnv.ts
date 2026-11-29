// SPDX-License-Identifier: AGPL-3.0-or-later
// Which servers this build talks to (clapandpay TASK-170, owner 2026-11-29).
//
// Production unless the build was made with VITE_KLIMPER_STAGE=true, which only
// scripts/stage-device.sh does: such a build is installed over USB on a developer's iPhone and
// never uploaded. TestFlight and the App Store get the same production binary, with no switch
// and no staging address in it (App Review guideline 2.3.1: nothing hidden). Websites need no
// entry here: Xchonnect takes the domain and the relay from each pairing code.

/** True in a build made for staging; fixed when the frontend is built. */
export const stagingBuild = import.meta.env.VITE_KLIMPER_STAGE === 'true';

/** nodexch's gateway: prices, and the asset list and icons. */
export const NODEXCH_API = stagingBuild
  ? 'https://api.stage.nodexch.com'
  : 'https://api.nodexch.com';
