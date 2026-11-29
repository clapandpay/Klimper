# Upstream

> **Own repository (2026-10-24).** Klimper lived in `klimper/` of the clapandpay monorepo from
> 2026-09-20 until it moved here, with Sage's commits and ours intact. Upstream Sage has the same
> files at the same paths, so every path in this document is relative to the repository root
> and the sync script merges with a plain `git merge`. Never relocate files away from where
> upstream has them. Upstream's own workflows are in `.github/workflows/` and disabled here
> ("Sage's workflows", below); Klimper itself is not built in CI.

Klimper is a fork of Sage: https://github.com/xch-dev/sage (Apache-2.0, see `LICENSE-APACHE` and
`NOTICE`). Remote name `upstream`. Upstream is merged, never rebased.

|                     |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Merged version      | **v0.13.1**, merged 2026-09-20                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| Hotfix merges since | 2026-11-17: `upstream/main` up to `c66c096c` (v0.13.1 + 404: currency and price settings, the Settings pages, transaction expiration, mempool discovery, the per-wallet spend lock, Rust 1.100, chia 0.53 and chia-wallet-sdk 0.38); before that 2026-11-11: `upstream/main` up to `d0abda21` (v0.13.1 + 287: #976 pre-split offers, an opt-in switch on Make Offer, and #986 coin ids bound as SQL parameters, which closes ids from the app bridge reaching SQL as text), by owner decision before v0.13.2; Klimper's six `coins_by_ids`/`are_coins_spendable` callers now pass `Bytes32`. 2026-11-07: `upstream/main` up to `ce9de66d` (v0.13.1 + 278: watch wallets, key management, contacts, verified XCHandles in every recipient field, Swap removed, `SAGE_ROOT`, clawback V1, chia 0.52.1 and chia-wallet-sdk 0.37.1), by owner decision to take upstream before v0.13.2. 2026-10-23: `upstream/main` up to `63291148` (#888 sandbox tooltips, #893 WalletConnect `chia_updateCat`), an early merge of non-security commits by owner decision, before v0.13.2. `chia_updateCat` is unreachable in Klimper: WalletConnect is off (`VITE_DISABLE_WALLETCONNECT`) and Xchonnect does not grant it |
| Last checked        | 2026-11-17: `upstream/main` = `c66c096c` (v0.13.1 + 404), merged                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| Klimper version     | **1.0.0**, its own (`scripts/set-version.sh`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |

**Klimper numbers its own releases; the version is not Sage's** (TASK-106).
`scripts/set-version.sh <major.minor.patch>` writes it to
`src-tauri/tauri.{macos,linux,windows,ios,android}.conf.json`, the committed iOS project
(`gen/apple/project.yml`, `Info.plist`) and `src/klimper/version.json`, and
`scripts/set-version.sh --check` fails when they disagree. That number is what the bundle, the
stores and TestFlight show. A Sage merge does not touch it.

The App Store Connect version records stay at **1.0** while TestFlight builds are 0.x (owner's
decision of 2026-10-07, TASK-109). App Store Connect attaches a build only to the version with
the same CFBundleShortVersionString, so the first store submission starts with
`scripts/set-version.sh 1.0.0` (or with renaming the record to the build's version).

Sage's app system (`crates/sage-apps`) checks an app's minimum Sage version against the running
app's version (`package_info().version`), not the engine's, so a Klimper number there made every
app that needs Sage 0.13 refuse to run ("You are running Sage 0.1.0"; TASK-063). So the running
app reports Sage's version instead: `context()` at the end of `src-tauri/src/lib.rs` sets it to
the version of the `sage-tauri` crate (`src-tauri/Cargo.toml`), which is upstream's line and
moves with each merge. `getVersion()` in the webview therefore answers with the Sage version;
Settings shows both, from `src/klimper/version.ts` ("Version 0.1.0 (Sage 0.13.1)"). Once
upstream compares against the engine version, `context()` can go.

## Routine

```sh
scripts/sync-upstream.sh --check    # what is new upstream, security-relevant paths listed
scripts/sync-upstream.sh            # merge the newest release tag
scripts/sync-upstream.sh <commit>   # hotfix: merge upstream/main up to a fix commit
```

And the other direction. The size of the next merge is exactly the number of shared files we
have touched, so that list is worth watching rather than remembering:

```sh
scripts/sync-upstream.sh --diff     # every file that differs from the merged tag, ours vs shared
scripts/sync-upstream.sh --export   # the flag work as a patch that applies to a clean Sage tree
```

`--diff` compares upstream's tree with ours directly, so every path it prints is spelled the
way Sage spells it. If it lists a shared file that the table below does
not, either the table is stale or the change belongs behind a flag — settle it then, not at the
next merge. `--export` writes the rows marked _propose upstream_ as one patch; it applies to a
clean checkout of the merged tag with `git apply`.

A fix that cannot be merged because the commits before it are not wanted yet:
`git cherry-pick -x <commit>` on a `hotfix/` branch; the next tag merge resolves it.

## Staying current

Pulling from Sage comes before pushing to Sage. A patch we carry (the flags, the iOS build
shims) costs some work at each merge; a Sage release we have not merged is a wallet, keychain
or bridge fix our users do not have. So we accept carrying patches, and we never delay a merge
waiting for upstream to take one.

**How we find out.** No clock runs anywhere (AGENTS.md, "CI"), so it is people who look:

- Watch `xch-dev/sage` on GitHub with _Custom → Releases_ and _Security alerts_. A release or an
  advisory then arrives as a notification.
- Run `scripts/sync-upstream.sh --check` at the start of every work week, and before every build
  that leaves the team. It lists the new upstream commits touching the watched paths: the wallet,
  keychain, apps and database crates, the engine, `src-tauri`, `tauri-plugin-sage` and the
  lockfiles.

**How fast.**

| What is new upstream                                                      | Merge within    | How                                                                                                                       |
| ------------------------------------------------------------------------- | --------------- | ------------------------------------------------------------------------------------------------------------------------- |
| A security fix or advisory, or a fix in a watched path marked as security | the same day    | `scripts/sync-upstream.sh <commit>` on `hotfix/sage-<short sha>`; `cherry-pick -x` if the commits before it are not ready |
| A release tag                                                             | one week        | "The upgrade, step by step" below, on `upstream/sage-<tag>`                                                               |
| Other commits on `upstream/main`                                          | at the next tag | nothing; releases carry them                                                                                              |

A hotfix goes through the same checks as an upgrade (step 5) and gets a row in "Hotfix merges
since" above. When a store build is in review, the fix still merges; the build is replaced.

**What makes a merge slow, and what to do about it.** Only the shared files in `--diff` can
conflict. Keep that list short: new code goes in files of our own, a shared file gets one import
and one element at most. Sage's engine and its key storage carry no change of ours: the keys
sit in Sage's `keys.bin` as upstream keeps them, and Sage's own "Biometric Authentication"
setting is what guards them (Klimper's passkey login was removed on 2026-10-09).

## The upgrade, step by step

Staying on the newest Sage is the point of the fork: the engine and the app bridge are theirs,
and a release we have not merged is a bridge fix we do not have. Do this on its own branch —
`upstream/sage-v0.13.2` — never mixed with other work, so a bad merge is one branch to drop.

1. **Look.** `scripts/sync-upstream.sh --check` — what is new, and which of it touches the
   watched paths. It lists only those paths, so it is not a changelog: a pure frontend fix will
   not appear, though the merge still brings it.
2. **Know what it will cost.** `scripts/sync-upstream.sh --diff`. The size of the merge is the
   number of shared files we have touched, and nothing else.
3. **Branch and merge.** `git switch -c upstream/sage-<tag>` then `scripts/sync-upstream.sh`,
   or `scripts/sync-upstream.sh <tag>` for a particular one. Never merge upstream by hand: the
   script also sets the `merge=ours` driver for the files that are wholly ours.
4. **Resolve** by the playbook below. A conflict in a file this document lists is ours to keep,
   line by line; a conflict anywhere else means we edited a shared file, and upstream wins while
   our change moves behind a flag or into a file of our own.
5. **Prove it still works**, in this order, cheapest first:

   ```sh
   pnpm install
   cargo fmt --all -- --files-with-diff --check
   cargo clippy --workspace --all-features --all-targets
   cargo test --workspace --all-features
   pnpm prettier:check && pnpm exec tsc -b && pnpm lint
   pnpm run build:frontend
   pnpm tauri:build
   ```

   Then the bridge smoke test by hand: install mempoolxch.space and sage-permission-probe, grant
   the capabilities, make one bridge call. CI will not catch a broken bridge.

6. **Check nothing of ours was quietly reverted.** An auto-merge can take upstream's side of a
   line we own without ever reporting a conflict:

   ```sh
   grep -h identifier src-tauri/tauri.*.conf.json   # com.clapandpay.klimper, every one
   scripts/set-version.sh --check                   # Klimper's version, not the merged tag
   grep -c 'fn context' src-tauri/src/lib.rs        # 1: apps are told the Sage version
   grep -c '^VITE_' .env.production .env.desktop     # 15 each (`releaseFlags.test.ts` checks each value)
   grep -c 'klimperRouter\|KlimperRoot' src/App.tsx # 3: the import, the router, the root
   ```

7. **Credit the people whose work this is.** `scripts/sync-upstream.sh --credits`, and update
   `NOTICE` if the list moved. Apache-2.0 asks a fork to keep attribution, and since Sage ships
   no `NOTICE` of its own, ours is the only place its authors are named. A new contributor
   upstream is a name missing from ours until someone regenerates it.
8. **Write it down.** The merged version in the table above (Klimper's own version stays as it
   is: a merge is not a Klimper release) and any new row in the file tables below — `--diff`
   tells you if one is missing.

## Hook points

`src/App.tsx` is where every Klimper feature used to land — a flag around seven routes, three
route groups, three elements, two imports — so any upstream change to Sage's route block was a
merge conflict. Since 2026-10-05 it differs from Sage's in **four lines**, and Sage's route
block is byte for byte upstream's:

```tsx
import { KlimperRoot, klimperRouter } from '@/klimper/KlimperRoot'; // + a comment line
const router = klimperRouter(createHashRouter)(   // was: createHashRouter(
        <KlimperRoot />                           // inside <I18nProvider>
```

- `src/klimper/routes.tsx` — `withKlimper(routes)`: a feature switched off in `features.ts`
  turns its route into a redirect, looked up **by path** in one table (`GATED`,
  `GATED_CHILDREN`); Klimper's own screens (`/xchonnect/*`, `/scanner`) are
  appended. A new upstream route needs nothing; a new gated feature is one table line.
  `klimperRouter(create)` wraps Sage's own factory, so neither the indentation of the block
  nor Sage's imports change. Tested in `routes.test.tsx`.
- `src/klimper/KlimperRoot.tsx` — everything rendered next to the app (the Xchonnect
  approval overlay, the coin sound) and the `klimperTheme` import.
- `src/main.tsx` — two lines (TASK-105): `<App />` is wrapped in `AppRecovery`
  (`src/klimper/KlimperErrorBoundary.tsx`). Sage has no error boundary, so one component
  that throws while rendering unmounts everything and leaves a black window. With it, a
  thrown render shows a recovery screen with "Back to my wallet" and "Reload";
  `withKlimper` gives every route the same screen as its `errorElement`, and `KlimperRoot`
  puts the approval overlay behind a boundary of its own.

Sage's toast container is outside `I18nProvider`: content passed to `toast.*` uses the `t`
macro, never the `Trans` component, which throws there (TASK-105: the "sent" toast blacked
out the app after every transaction a website asked for).

New Klimper screens and app-wide pieces go there, never into `App.tsx`. The rest of the shared
frontend diff is single elements wrapped in a flag (`Nav.tsx`, `Settings.tsx`,
`TokenList.tsx`, `Login.tsx`) and the @handle field in `Send.tsx` — all rows marked _propose
upstream_ below, so they leave the diff once Sage takes the hiding points.

## Our files (the whole diff against upstream)

New files never conflict. Files shared with Sage are kept to the lines listed here.

Each shared file we changed also carries one line near its top, in its own comment syntax:
`Modified by Klimper (2026): see docs/UPSTREAM.md` (Apache-2.0 §4(b)). That line and the
tables below together are Klimper's record of its modifications. Files that cannot take a
comment, or that a tool rewrites, are recorded by the tables alone: the `package.json`s,
`Cargo.toml`s, `Cargo.lock`, `pnpm-lock.yaml`, `tauri*.conf.json`, the `Info.plist`s and
entitlements, `project.pbxproj`, the `messages.po` catalogues and the images. A new edit to a
shared file adds the line; a file that becomes upstream's again loses it. `--diff` also lists
files that differ from the merged tag only because a hotfix merge brought upstream's own later
commits (see the table at the top): those are not ours and carry no line.

| File                                                                                                                                          | Ours                                                          | Note                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| --------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `README.md`, `LICENSE`                                                                                                                        | whole file                                                    | `.gitattributes` `merge=ours`; the script sets the driver                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `LICENSE-APACHE`, `NOTICE`, `deny.toml`, `LICENSE-APP-STORE-EXCEPTION.md`, `TRADEMARK.md`, `CONTRIBUTING.md`, `SECURITY.md`, `.gitattributes` | new                                                           |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `docs/UPSTREAM.md`, `scripts/sync-upstream.sh`, `scripts/testflight.sh`, `.github/workflows/*.yml` (repository root)                          | new                                                           |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `src-tauri/tauri.macos.conf.json`, `tauri.linux.conf.json`, `tauri.windows.conf.json`                                                         | new                                                           | Tauri merges the platform file over `tauri.conf.json`: product name, identifier, version, window title, and `pnpm run build:desktop` as the beforeBuildCommand, so the desktop builds read `.env.desktop` (TASK-160). `tauri.conf.json` itself is untouched. The window block is a copy (JSON merge patch replaces arrays): compare it with upstream at each merge. Since 2026-11-07 it must say `"create": false`: Sage builds the main window itself (`create_main_window` in `src-tauri/src/lib.rs`), and without it the desktop app opens the window twice and fails at start |
| `src-tauri/tauri.ios.conf.json`, `tauri.android.conf.json`                                                                                    | 3 lines added, and `bundle.iOS`                               | product name, version, identifier; our Apple team `HTP35W93ZF` (`tauri.conf.json` keeps Sage's)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `src-tauri/gen/apple/project.yml`, `sage-tauri.xcodeproj/project.pbxproj`, `sage-tauri_iOS/Info.plist`                                        | bundle id; team; iOS 15.0 minimum; product name and version   | `DEVELOPMENT_TEAM` is ours, `HTP35W93ZF` (TASK-003): take ours on a conflict. Xcode 27 refuses the iOS 14.0 minimum. `tauri ios build` writes the product name and version from `tauri.ios.conf.json` into the pbxproj and Info.plist on every build, so those lines are committed as it writes them                                                                                                                                                                                                                                                                              |
| `src-tauri/gen/android/app/build.gradle.kts`, `.gitignore`, `res/values/strings.xml`, `MainActivity.kt` (moved to `com/clapandpay/klimper/`)  | package and app name                                          | not yet built, no Android SDK on the dev machine (2026-09-17)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `scripts/set-version.sh`, `src/klimper/version.json`, `src/klimper/version.ts`                                                                | new                                                           | Klimper's own version (TASK-106, see the top): the script writes it, Settings reads it                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `src-tauri/src/lib.rs`, `src/pages/Settings.tsx`                                                                                              | `context()` appended and one call changed; one import changed | the running app reports Sage's version, which the app system checks apps against; Settings takes `getVersion` from `src/klimper/version.ts`                                                                                                                                                                                                                                                                                                                                                                                                                                       |

### Reduced interface (TASK-007)

Klimper shows the wallet primitives only: assets, send, receive, addresses, coins, transactions,
peers, settings, and the Apps screen with its bridge approval dialogs. The rest is switched off
with build flags that extend Sage's own `VITE_DISABLE_OFFERS / OPTIONS` pattern (Sage removed Swap and its flag in 99685a7a); nothing
is deleted, the engine and the bridge keep every capability, and every flag defaults to Sage's
behaviour.

Klimper's own `@handle` sending (`src/lib/handles.ts`, `src/hooks/useHandle.ts`, `HandleResolution.tsx`, +60 lines in
Send, +32 in TransferDialog) is gone since the 2026-11-07 merge: Sage resolves and verifies handles in
the backend for every recipient field, behind its own `VITE_DISABLE_XCHANDLES` (set to `false` in the
release files). Send and TransferDialog are upstream's again.

| File                                                                                | Ours                          | Note                                                                                                                                                                                                                                                                                                                                |
| ----------------------------------------------------------------------------------- | ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `.env.production`, `.env.desktop`, `.env.example`, `package.json` (`build:desktop`) | new                           | the release flags: the phones read `.env.production` (`vite build`, wins over a developer's `.env`: all on, offers too since 1.2.0; Sage keeps its app bridge off on phones), the desktop builds `.env.desktop` (`vite build --mode desktop`: all on, TASK-160), and the development template; no secrets, those go in `.env.local` |
| `src/lib/featureElement.tsx`                                                        | new                           | route gate: a disabled feature redirects to `/wallet`                                                                                                                                                                                                                                                                               |
| `src/lib/features.ts`, `src/vite-env.d.ts`                                          | seven flags appended          | NFTs, NFT minting, profiles, token issuing, WalletConnect, RPC settings, theme gallery                                                                                                                                                                                                                                              |
| `src/klimper/routes.tsx` (`GATED`, `GATED_CHILDREN`)                                | new                           | offers, options, NFTs, NFT minting, profiles, token issuing and the theme gallery redirect by path when off; `src/App.tsx` is only the hook point (see "Hook points")                                                                                                                                                               |
| `src/components/Nav.tsx`, `src/pages/TokenList.tsx`, `src/pages/Settings.tsx`       | guards around existing blocks |                                                                                                                                                                                                                                                                                                                                     |

These seven files are what `scripts/sync-upstream.sh --export` writes out, and they are meant to
stop being ours: propose them to Sage as one pull request ("more build-time feature flags, and
gate the routes"). They are not the whole frontend diff — the feature below is ours to keep.

### Our own features, behind their own flags

Added the same way and just as removable, but nothing Sage would want: it is Clap and Pay's,
not a wallet primitive. It defaults to off in `features.ts`, so a build without `.env` is Sage's
behaviour.

| File           | Ours                     | Note                                                                |
| -------------- | ------------------------ | ------------------------------------------------------------------- |
| `package.json` | `workspaces` array added | for bun; pnpm reads `pnpm-workspace.yaml`. Drop it if bun goes away |

### Coins (TASK-124)

| File                                               | Ours                                    | Note                                                                                                    |
| -------------------------------------------------- | --------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `src/components/OwnedCoinsCard.tsx`                | imports, an effect, the submit handlers | coins locked in an offer can be combined and split after a warning; the coin pouch shares the selection |
| `crates/sage-wallet/src/wallet/coin_management.rs` | one test appended                       | combining a coin locked in an offer cancels the offer; a test only, no engine change                    |

### Partial offers (TASK-164)

Three parts, each replaceable on its own once Sage or chia-wallet-sdk ships partial offers
(`docs/partial-offers.md`): the driver, chia-wallet-sdk's own, copied in `crates/chia-sdk-next`
(new, Apache-2.0) until Sage's SDK release has it, the plugin `tauri-plugin-klimper-partial-offers` (new) and the screens in
`src/klimper/partial/` (new). Sage's crates are not changed. Off unless
`VITE_ENABLE_PARTIAL_OFFERS=true`; on for the phones (`.env.production`, since 1.2.0), off on the desktop.

| File                                                         | Ours                                          | Note                                                                                                                                                                                                                                                                                         |
| ------------------------------------------------------------ | --------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Cargo.toml`, `src-tauri/Cargo.toml`, `src-tauri/src/lib.rs` | workspace member, dep, one plugin             | three lines; `crates/chia-sdk-next` is a member through `crates/*`                                                                                                                                                                                                                           |
| `src/pages/Offers.tsx`                                       | one import, a hook, two headings, one element | Two groups under Sage's filters: "Offers" (Sage's paged list, its heading with the total only with the flag on) and `<MyPartialOffers />` under it, matched to Sage's status filter; the intro card ("No offers yet") hides while partial offers exist. _Propose upstream_ as a hiding point |
| `src/pages/MakeOffer.tsx`                                    | one import, one element                       | `<PartialFillsOption />`: opens `/offers/make-partial` with Sage's offer state. _Propose upstream_ as a hiding point                                                                                                                                                                         |
| `src/lib/features.ts`, `src/vite-env.d.ts`                   | one flag                                      | `VITE_ENABLE_PARTIAL_OFFERS`. `/offers/view/:offer` and `/offers/make-partial` are switched in `src/klimper/partial/routes.tsx`                                                                                                                                                              |

### Auctions (owner's "dutch offers", 2026-11-07)

NFT auctions with bids in XCH, on chia-wallet-sdk's auction (`docs/auctions.md`): the driver in
`crates/chia-sdk-next` (with the partial offer driver), the plugin
`tauri-plugin-klimper-auctions` (new) and the screens in `src/klimper/auctions/` (new), reached
from `/auctions` (Klimper's nav link), an NFT's page and the Scan tab (`auction:0x…`). Sage's
crates are not changed. Off unless `VITE_ENABLE_AUCTIONS=true`; off in both release files until
tried on testnet.

| File                                                         | Ours                    | Note                                                                                                               |
| ------------------------------------------------------------ | ----------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `Cargo.toml`, `src-tauri/Cargo.toml`, `src-tauri/src/lib.rs` | member, dep, one plugin | three lines, as for partial offers                                                                                 |
| `src/pages/Nft.tsx`                                          | one import, one element | `<StartAuctionButton />` beside the external links; nothing without the flag. _Propose upstream_ as a hiding point |
| `src/lib/features.ts`, `src/vite-env.d.ts`                   | one flag                | `VITE_ENABLE_AUCTIONS` (needs NFTs)                                                                                |

### Phone data and push

Klimper's keys are Sage's: `keys.bin` under Sage's empty password, guarded by Sage's own
"Biometric Authentication" setting. The passkey login that once sealed them was removed on
2026-10-09 (TASK-126); a phone that had it enrolled re-imports its recovery words. The one
deliberate difference from Sage: the wallet data never goes into a phone backup, because a
`keys.bin` under the empty password protects nothing once it leaves the phone. On iOS
`tauri-plugin-klimper-storage` flags the app data directory `isExcludedFromBackup` at start;
Android turns backup and device transfer off in the manifest. Check on a phone after a
release build with a wallet in it: Settings → [name] → iCloud → Manage Account Storage →
Backups → this iPhone lists Klimper at a few KB, not the size of its wallet databases; a
failure is logged as `could not keep … out of backups` (success as `… is kept out of
backups`), about 15 seconds after start, once Sage's logging is up. Sage writes `keys.bin` in
place (`fs::write`), as upstream; with no backup, a write torn by a crash leaves only the
recovery words, which is accepted for engine parity.

| File                                                                                                                                             | Ours                             | Note                                                                                                                                                                               |
| ------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `tauri-plugin-klimper-storage/`, `src-tauri/src/lib.rs` (one `.plugin()` line)                                                                   | new, 1 line                      | iOS: the app data directory is excluded from iCloud and device backups (TASK-057, TASK-126). No commands, nothing in the webview                                                   |
| `src-tauri/gen/android/app/src/main/AndroidManifest.xml`, `res/xml/data_extraction_rules.xml`                                                    | 2 attributes, new                | no backup, no device transfer: the wallet data never leaves the phone (TASK-057)                                                                                                   |
| `src-tauri/gen/apple/sage-tauri_iOS/sage-tauri_iOS.entitlements`, `src-tauri/gen/android/{build.gradle.kts,app/build.gradle.kts,app/.gitignore}` | 4 lines, 1 line, 4 lines, 1 line | push wake-ups (TASK-087): `aps-environment` and time-sensitive notifications; the `google-services` Gradle plugin, applied only when `google-services.json` exists. `docs/push.md` |
| `src-tauri/gen/apple/sage-tauri_iOS/Info.plist`                                                                                                  | usage strings                    | `NSFaceIDUsageDescription` says what Sage's biometric check guards: payments and the recovery words                                                                                |

### iOS build on Xcode 27 (TASK-003)

Under Xcode 27 swift-rs makes each Swift package's own `@_cdecl` functions public again, but
not its own runtime (`retain_object`, `release_object`, `string_from_bytes`, `data_from_bytes`),
which every package archive embeds, so no iOS app links. Our copy of swift-rs promotes that
runtime in the Tauri archive alone. `scripts/testflight.sh` carries the build settings Xcode 27
needs on top (unstripped build-time macros, `llvm-tools`).

| File                       | Ours                          | Note                                                                                                                                                                          |
| -------------------------- | ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `vendor/swift-rs/`         | new: swift-rs 1.0.8, 1 change | `src-rs/build.rs`, the "Klimper patch" comment. Drop the directory and the patch line once a swift-rs release exports its runtime; propose it upstream                        |
| `Cargo.toml`, `Cargo.lock` | 2 lines; swift-rs from a path | the `swift-rs` line under `[patch.crates-io]`; on a lock conflict keep the path source                                                                                        |
| `Cargo.lock`               | `swift-rs` 1.0.7 → 1.0.8      | 1.0.7 builds Swift for macOS under Xcode 27, so no iOS build works; on a conflict take upstream's lock, then `cargo update -p swift-rs` unless upstream is already past 1.0.7 |
| `.prettierignore`          | 1 line                        | `vendor`                                                                                                                                                                      |

### iOS release build (TASK-003)

Apps linked against the iOS 27 SDK must use the UIScene life cycle or UIKit refuses to launch
them; tao 0.34 (Sage's pinned Tauri) has none. A shim of our own bridges it until tao 0.37.

| File                                                                                | Ours                   | Note                                                                                                |
| ----------------------------------------------------------------------------------- | ---------------------- | --------------------------------------------------------------------------------------------------- |
| `src-tauri/gen/apple/Sources/sage-tauri/KlimperScene.m`, `src-tauri/Info.ios.plist` | new                    | the scene delegate and its manifest; drop both once Sage's Tauri uses tao 0.37 or later             |
| `src-tauri/gen/apple/sage-tauri.xcodeproj/project.pbxproj`                          | `KlimperScene.m`       | registered as a source                                                                              |
| `src-tauri/tauri.ios.conf.json`                                                     | `bundle.iOS.infoPlist` | points Tauri at `Info.ios.plist`, which it does not pick up by itself                               |
| `src/locales/*/messages.po`                                                         | regenerated            | `pnpm extract` after a merge: a production build shows a message id, not text, for anything missing |

### Look: Beidwerk canon v2 (TASK-062, 2026-11-23)

The design guide is `docs/design-guide.md`. It is applied as two themes, one stylesheet scoped to
them and a few Klimper components. The themes are named `light` and `dark`, so they replace Sage's
core themes of that name; Sage's other themes stay selectable and unchanged, except Colorful,
which is deleted.

| File                                                                                                             | Ours                     | Note                                                                                                                                                       |
| ---------------------------------------------------------------------------------------------------------------- | ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `docs/design-guide.md`, `src/themes/klimper-light/`, `src/themes/klimper-dark/`                                  | new                      | ordinary theme-o-rama themes named `light` and `dark`: theme-o-rama keys themes by name, so they replace its built-ins                                     |
| `src/lib/klimperTheme.ts`, `src/klimper.css`, `src/klimper/xchonnect/xchonnect.css`                              | new                      | default theme once per install; stage sidebar, square buttons, coins, home card, receipt, labels, tab bar, focus, 44px controls, motion                    |
| `src/klimper/fonts/`, `src/klimper/mark-*.svg`                                                                   | new                      | Archivo and IBM Plex Mono (SIL OFL), the transparent mark                                                                                                  |
| `src/klimper/KlimperRoot.tsx`                                                                                    | new                      | `import '@/lib/klimperTheme'`, evaluated before the `ThemeProvider` reads the saved theme                                                                  |
| `src/pages/Login.tsx`                                                                                            | `Welcome` body, 1 import | `Welcome` returns `<KlimperWelcome />` (the stage welcome screen); the unused `Container` import is gone. On a conflict keep both lines, take the rest     |
| `src/components/Layout.tsx`                                                                                      | 1 import, 1 element      | `<KlimperTabBar />` after `{props.children}` in `FullLayout` (phones only)                                                                                 |
| `src/icon-dark.png`, `src/icon-light.png`, `src-tauri/icons/*`, the iOS `AppIcon.appiconset`, Android `mipmap-*` | replaced                 | the Klimper logo; every app icon is regenerated by `scripts/update-logo.sh` (new, ours). Take ours on a conflict                                           |
| `src-tauri/gen/android/app/src/main/res/values/ic_launcher_background.xml`                                       | one colour               | set by `scripts/update-logo.sh` from the logo's corner                                                                                                     |
| `src/themes/colorful/`, `src/components/ThemeSelector.tsx`                                                       | deleted, one fallback    | Colorful is gone, and with it the picker's fallback to it; `klimperTheme.ts` sends an install that had it back to the default. On a merge, keep it deleted |

A trial merge of Sage `40b8c488` on 2026-11-23 added no conflicts for this look (`git merge-tree`,
with and without it: the same files).

`src/klimper.css` also styles some Sage markup on phones without changing Sage's files
(2026-11-29). A merge does not conflict on these, so after each Sage merge check them by eye at
390px width (sandbox): if Sage changed the markup, the rule silently stops applying.

| Sage file                   | Markup the rule relies on                                                                                                            | What Klimper does on a phone                                   |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------- |
| `src/components/Header.tsx` | `header[role='banner']`, the back `button.hidden` inside a `div` (`.invisible` on root pages), actions in `.flex.items-center.gap-2` | shows the back chevron left of the title; actions become icons |
| `src/pages/Settings.tsx`    | the section's `button.md:hidden.self-start` "< Settings" link, first child                                                           | hidden, since the header's chevron is the way back             |
| `src/pages/Offers.tsx`      | the paste hint, the app's only `<kbd>`                                                                                               | hidden on touch screens (`pointer: coarse`)                    |

### Xchonnect dApp connections

Klimper answers CHIP-0002 requests from outside websites over Xchonnect (decision-008,
milestone m-4). Same shape as the other features: one crate of our own, screens of our own,
and single-line hooks in shared files. `docs/xchonnect.md` has the detail.

| File                                                                                                                  | Ours                                                                                     | Note                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| --------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `tauri-plugin-klimper-xchonnect/`, `src/klimper/xchonnect*.{ts,tsx}`, `useXchonnect*.ts`                              | new                                                                                      | the plugin, the typed command wrappers, the screens and their tests. `docs/xchonnect-screens.md` and `docs/xchonnect-links.md` are the design and the entry points                                                                                                                                                                                                                                                                                                                                                          |
| `Cargo.toml`, `src-tauri/Cargo.toml`, `src-tauri/src/lib.rs`                                                          | workspace member, dep, one plugin                                                        | three lines                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `src-tauri/capabilities/klimper.json`                                                                                 | one permission                                                                           | `klimper-xchonnect:default`, main webview only — app webviews must never reach it                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `src/klimper/routes.tsx`                                                                                              | new                                                                                      | `xchonnectRoutes` appended by `withKlimper`; the routes live in `src/klimper/xchonnect/XchonnectRoutes.tsx`, each behind `featureElement`; the approval overlay is in `KlimperRoot`                                                                                                                                                                                                                                                                                                                                         |
| `src/pages/Settings.tsx`                                                                                              | one import, one element                                                                  | `<XchonnectSettings />`, which renders nothing when the flag is off. The only entry point: before it, `/xchonnect` was reachable by typed URL alone                                                                                                                                                                                                                                                                                                                                                                         |
| `src/components/Nav.tsx`                                                                                              | one import, one element                                                                  | `<KlimperNavLinks />`: the Scan tab (`scanEnabled`) and Websites (`xchonnectEnabled`); every flag is checked inside it                                                                                                                                                                                                                                                                                                                                                                                                      |
| `src/lib/features.ts`, `src/vite-env.d.ts`                                                                            | one flag                                                                                 | `{scannerRoutes}` (`/scanner`, `src/klimper/Scanner.tsx`) and `VITE_DISABLE_SCAN`                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `src-tauri/gen/apple/sage-tauri_iOS/sage-tauri_iOS.entitlements`                                                      | 1 line                                                                                   | `applinks:clapandpay.com`. Serve `docs/well-known/apple-app-site-association` (TASK-040)                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `src-tauri/Info.plist`                                                                                                | 2 lines                                                                                  | `NSCameraUsageDescription`: the desktop pairing screen reads QR codes from the camera (`src/klimper/QrCamera.tsx`)                                                                                                                                                                                                                                                                                                                                                                                                          |
| `src-tauri/Info.ios.plist`, `capabilities/klimper.json`, `lib.rs`, both `Cargo.toml`, `package.json`                  | `CFBundleURLTypes`, permission, plugin, deps                                             | the `xchonnect` URL scheme and `tauri-plugin-deep-link` `~2.4` (the last line for Tauri 2.10; TASK-072.01). No `plugins.deep-link` in any Tauri conf: its build script would rewrite the hand-maintained iOS entitlements                                                                                                                                                                                                                                                                                                   |
| `tauri-plugin-klimper-jingle/`, `src/klimper/sound/`, `scripts/klimper-sound.py`, `docs/sound.md`                     | new                                                                                      | the Klimper sound (decision-009, TASK-111): coin jingle, haptics, shake; behind `VITE_ENABLE_KLIMPER_COINS` (with the coin pouch, `src/klimper/pouch/`) and a Settings switch. Its `feel` command is the slide-to-approve haptic (`src/klimper/haptics.ts`)                                                                                                                                                                                                                                                                 |
| `KlimperRoot.tsx`, `pages/Settings.tsx`, `src/klimper/KlimperSettings.tsx`, `lib.rs`, `Cargo.toml` x2, `klimper.json` | lazy element, one element first in Settings, plugin, dep, permission, flag               | the hook points of the sound (and the flag in `.env*`); `KlimperSettings` is Klimper's own card at the top of Settings: 'Enable coins sound and feel' and privacy mode                                                                                                                                                                                                                                                                                                                                                      |
| `src/components/NumberFormat.tsx`, `src/components/ui/dialog.tsx`, `src/klimper/privacy.tsx`                          | 1 line each; new                                                                         | privacy mode: `NumberFormat` shows ••••• while it is on, and every dialog (confirmations included) shows amounts again (`RevealAmounts` around `DialogContent`'s children)                                                                                                                                                                                                                                                                                                                                                  |
| `src/pages/TokenList.tsx`, `src/klimper/WalletTotal.tsx`                                                              | the total block replaced by one element at the top; new                                  | the total balance as a card on top of the assets, with its XCH value; 'an estimate' behind an info dot                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `pages/Token.tsx`, `pages/TokenList.tsx`, `src/klimper/pageValue.ts`                                                  | one `usePageValue` line each; new                                                        | the shake weighs what the open page shows: the pages publish the dollar value they already compute (decision-009, TASK-111); the registry is outside the sound chunk so the import is a few lines                                                                                                                                                                                                                                                                                                                           |
| `src/lib/features.ts`, `src/vite-env.d.ts`, `.env`                                                                    | one flag                                                                                 | `VITE_ENABLE_XCHONNECT`, on in `.env.production`, so release builds include it; unset means off                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `src/pages/Login.tsx`, `index.html`                                                                                   | 1 line each                                                                              | the welcome screen (now `KlimperWelcome`, see Look) and the page title say Klimper, not Sage (App Review 2.3: the name the user sees is the app's)                                                                                                                                                                                                                                                                                                                                                                          |
| `src-tauri/Info{,.ios}.plist`, `gen/apple/{project.yml,sage-tauri.xcodeproj,sage-tauri_iOS}`, `PrivacyInfo.xcprivacy` | purpose strings, entitlements, privacy manifest, device family                           | no photo-library string; display name, Face ID and NFC strings in `Info.ios.plist`; no NFC entitlement (the Offers screen's NFC button stays disabled); the unused Group Activities entitlement stays, since tauri-plugin-sharesheet's build script adds it on every Mac build; iPhone only, portrait; product name Klimper and team HTP35W93ZF in `project.yml` and `project.pbxproj`; the privacy manifest (required-reason APIs, the push token as its one collected item) is registered in `project.pbxproj` (TASK-109) |
| `src/contexts/PriceContext.tsx`, `src/klimper/price.ts`                                                               | three fetches became one call; new                                                       | one price source (TASK-113): nodexch.com `/api/prices` on mainnet (TASK-112), CoinGecko + dexie as the fallback, 0 USD on testnet; the sound reads the same prices. On a conflict keep upstream's structure and re-add the one call                                                                                                                                                                                                                                                                                         |
| `src/pages/Transaction.tsx`, `src/klimper/explorer.ts`                                                                | 3 imports, 3 lines, one button                                                           | "View on mempoolxch.space": the transaction's block on the explorer (a wallet transaction is one block height)                                                                                                                                                                                                                                                                                                                                                                                                              |
| `components/AssetCoin.tsx`, `components/CoinList.tsx`, `pages/{Nft,Option,CollectionMetaData}.tsx`, `lib/urls.ts`     | one import and the link each; Spacescan helpers and logo removed                         | every explorer link goes to mempoolxch.space (`src/klimper/explorer.ts`): coins to `/coin/0x…`, the NFT button to `/nft/0x<launcher id>`, the option's coin likewise. Collections lose their Spacescan button, since the explorer has no collection page; MintGarden's stays, shown only with offers on (TASK-138). On a merge, take upstream's Spacescan changes into these spots as mempoolxch.space links                                                                                                                |
| `components/AssetCoin.tsx`, `pages/Transaction.tsx`, `src/klimper/{CoinAddress,AddressText}.tsx`                      | an optional `children` slot rendered under the coin; one element per coin and one import | the transaction page shows each coin's address (Sage has `address` and `address_kind` per coin and showed neither): shortened, the whole on a tap, a copy button, and whose it is (Yours, Burned, Offer, Launcher, Other), then Sage's contact and handle labels (`AddressLabels`). `AssetCoin` keeps upstream's `address` prop as well; the transaction page passes `children` instead. The explorer row wraps on a phone (`flex-wrap`). `AddressText` is also the address in website requests                             |
| `pages/TokenList.tsx`, `src/klimper/{MyHandles.tsx,ownedHandles.ts}`                                                  | one import, one element under the total                                                  | the wallet's XCHandles as chips that copy `@handle`: the NFTs of the XCHandles collection in the wallet, each checked against `api.xchandles.com` (expired ones marked, leftovers whose name now points elsewhere dropped). Mainnet and Sage's `xchandlesEnabled` only                                                                                                                                                                                                                                                      |
| `pages/TokenList.tsx`, `src/klimper/TestnetFaucet.tsx`                                                                | one import, one element under the handles                                                | testnet only: "Get test XCH" copies the receive address and opens Chia's testnet11 faucet (fixed URL) in the system browser; the faucet needs a reCAPTCHA, so the wallet never requests coins itself. No mainnet faucet: it asks for the master public key                                                                                                                                                                                                                                                                  |
| `pages/{Nft,NftList}.tsx`, `components/{NftCard,NftGroupCard,MultiSelectActions}.tsx`                                 | one import, conditions around existing elements                                          | NFTs on, minting and the rest off (TASK-138): "Mint NFT" behind `nftMintingEnabled`; "Assign/Edit Profile" behind `profilesEnabled`; the "View on MintGarden" buttons behind `offersEnabled` (no route to buying outside in-app purchase, guideline 3.1.1). On a merge, keep upstream's elements and put the conditions back around them                                                                                                                                                                                    |
| `src-tauri/tauri.conf.json`                                                                                           | `security.csp`                                                                           | a Content Security Policy for the main webview (scripts only from the app; images, media and fonts from the web; fetch over https, IPC and the WalletConnect relay only; no frames, plugins or form posts; TASK-114). `withGlobalTauri` stays on: Sage's app sandbox probe (`crates/sage-apps/src/sandbox/probes/isolation.rs`) and the app SDKs use `window.__TAURI__`. Desktop dev loads `devUrl`, so no CSP there. Sage apps set their own CSP in `crates/sage-apps`. _Propose upstream_; on a conflict keep the block   |
| `vite.preview.config.ts`, `preview-*.html`, `src/preview/`                                                            | new                                                                                      | the approval screens rendered with mock data in a plain browser, for screenshots and headless checks; never part of `vite build` (own config)                                                                                                                                                                                                                                                                                                                                                                               |
| `.prettierignore`                                                                                                     | 1 line                                                                                   | the plugin's generated permissions                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `Cargo.lock`                                                                                                          | the plugin and its dependencies                                                          | `keyring` 3, and `xchonnect-core` / `xchonnect-wallet-kit` from crates.io (see below). On a conflict take upstream's lock and re-run `cargo check`                                                                                                                                                                                                                                                                                                                                                                          |

The two xchonnect crates come from crates.io at an exact pre-release version
(`=0.1.0-rc.2`, clapandpay TASK-071 AC #1), so the workspace resolves on a machine without
an xchonnect checkout. Cargo never selects a pre-release for a plain requirement, and the
kit requires the core at exactly its own version: bump both lines in
`tauri-plugin-klimper-xchonnect/Cargo.toml` together, then `cargo check` to refresh
`Cargo.lock`. Since 2026-11-07 both crates are patched in the root `Cargo.toml`
(`[patch.crates-io]`) to the xchonnect branch `chore/wallet-kit-chia-0-52` at a fixed commit:
the published 0.1.0 is built on chia 0.36 and Sage is on 0.52, and two chia lines do not mix.
Drop the two patch lines once a wallet-kit release on chia 0.52 is on crates.io. The xchonnect checkout is still needed for the development relay and
gateway (`scripts/push-dev.sh`, `docs/xchonnect.md`), not for building Klimper.

Nothing under `crates/` (one test aside, see "Coins"), `crates/sage-apps` or `packages/sage-app-sdk` is touched. The
plugin reads the Sage database through `sage-database`'s public API and signs through
`sage-keychain`, the same way `crates/sage/src/endpoints/wallet_connect.rs` does.

Identifier: `com.clapandpay.klimper`. Klimper therefore has its own data directory and never
opens a Sage wallet's data. Crate, package and binary names stay `sage-*`.

Known leftovers, deliberately not patched:

- `crates/sage-cli` and `crates/sage-client` look for the RPC certificates in the
  `com.rigidnetwork.sage` data directory. Propose an override upstream before relying on the CLI.

### Sage's state type in Klimper's plugins (2026-11-29)

Klimper's plugins read Sage with `app.state::<AppState>()`, and Tauri finds managed state by its
exact type. Each plugin names that type itself (it cannot depend on `src-tauri`). Sage's merge
`c66c096c` changed it from `Arc<Mutex<Sage>>` to `Arc<RwLock<Sage>>`; the plugins still compiled,
and from build 29932679 on every Xchonnect, partial-offer and auction command panicked at runtime
(the screens waited forever).

| File                                                                                                                                         | Ours         | Note                                                                                      |
| -------------------------------------------------------------------------------------------------------------------------------------------- | ------------ | ----------------------------------------------------------------------------------------- |
| `src-tauri/src/klimper_state.rs`                                                                                                             | new          | compiles only while every plugin's `AppState` is `app_state::AppState`                    |
| `src-tauri/src/lib.rs`                                                                                                                       | 1 `mod` line | `mod klimper_state;` after `mod error;`                                                   |
| `tauri-plugin-klimper-xchonnect/src/wallet.rs`, `tauri-plugin-klimper-partial-offers/src/lib.rs`, `tauri-plugin-klimper-auctions/src/lib.rs` | ours         | `AppState` matches Sage's; when a merge breaks the guard, change these to Sage's new type |

### The network follows a switch (2026-11-29)

`src/hooks/useNetwork.ts` read the network once, on mount. The price provider mounts before
login, so it kept the default network, and after a switch to mainnet (a wallet's override or the
default) prices stayed on the testnet path, at zero, until the app was closed.

| File                            | Ours       | Note                                                                                                             |
| ------------------------------- | ---------- | ---------------------------------------------------------------------------------------------------------------- |
| `src/hooks/useNetwork.ts`       | the effect | reads the network again when the wallet's fingerprint changes and on every sync `start`. On a conflict keep ours |
| `src/hooks/useNetwork.test.tsx` | new        | the switch, the wallet change, other sync events ignored                                                         |

### The offer list's labels are translated (2026-11-29)

`OfferSummaryCard` passed `Offered` and `Requested` to `AssetPreview` as plain strings, so the
offer list showed them in English in every language. They use the catalogs' existing messages.
Worth offering upstream.

| File                                  | Ours     | Note                                                                 |
| ------------------------------------- | -------- | -------------------------------------------------------------------- |
| `src/components/OfferSummaryCard.tsx` | 2 labels | ``label={t`Offered`}``, ``label={t`Requested`}`` (was plain strings) |

### Sage merge of 2026-11-17 (`c66c096c`)

Sage changed several places Klimper builds on. What we did with each:

| File                                                                                                                                | Ours                                                  | Note                                                                                                                                                                                                                                                                                        |
| ----------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/contexts/PriceContext.tsx`, `src/klimper/price.ts`                                                                             | Sage's file, its two fetches replaced by ours         | Sage's display currency and "price lookups off" switch, on Klimper's one price source: nodexch quotes the currencies under its `xch`; any other comes from CoinGecko. Dollars are kept too (`xchUsd`), for the sound and the approvals; `fiatToUsd` turns a display value back into dollars |
| `src/pages/TokenList.tsx`, `src/pages/Token.tsx`, `src/klimper/WalletTotal.tsx`                                                     | Sage's total dropped again; the page value in dollars | `WalletTotal` shows the total in the display currency                                                                                                                                                                                                                                       |
| `src/pages/Settings.tsx`                                                                                                            | one import, one element                               | Sage split Settings into pages (`src/pages/settings/`); `KlimperSettings` sits above the list                                                                                                                                                                                               |
| `src/pages/settings/ConnectionSettings.tsx`                                                                                         | one import line each, three elements                  | `XchonnectSettings` first; the WalletConnect and RPC flags                                                                                                                                                                                                                                  |
| `src/pages/settings/AppearanceSettings.tsx`                                                                                         | one import, a guard                                   | the theme-gallery flag                                                                                                                                                                                                                                                                      |
| `src/pages/settings/AboutSettings.tsx`, `src/klimper/AppVersion.tsx`                                                                | one import, one element; new                          | Version shows Klimper's version (with Sage's under it), not the Tauri app version                                                                                                                                                                                                           |
| `src/contexts/UpdateContext.tsx`, `src/lib/features.ts`, `src/vite-env.d.ts`, `.env.desktop`, `.env.production`, `vitest.config.ts` | one guard; one flag                                   | Sage's desktop update check offers Sage's releases. `VITE_ENABLE_UPDATE_CHECKS` keeps it off in Klimper builds; the tests turn it on so Sage's own tests of it still run. To offer Klimper's releases instead, point it at `clapandpay/Klimper` (tags `klimper-v*`)                         |
| `src/components/AmountCell.tsx`                                                                                                     | none now                                              | Sage dropped the accessibility label, which was our only edit; privacy mode still masks the shown amount (`NumberFormat`)                                                                                                                                                                   |
| `Cargo.toml`                                                                                                                        | our `[profile.dev]` dropped                           | Sage added the same one; ours keeps only `[profile.dev.package."*"]`                                                                                                                                                                                                                        |
| `crates/chia-sdk-next/Cargo.toml`, `tauri-plugin-klimper-xchonnect/Cargo.toml`                                                      | version requirements                                  | chia 0.53 and chia-wallet-sdk 0.38, Sage's line; no code changed                                                                                                                                                                                                                            |
| `tauri-plugin-klimper-xchonnect/src/chain.rs`                                                                                       | the ack status passed on                              | `Status::Pending` now carries the node's status (1 in the mempool, 2 held), as Sage's `send_transaction_immediately` returns it                                                                                                                                                             |
| `tauri-plugin-klimper-{storage,jingle}/Cargo.toml`                                                                                  | `tracing` iOS-only or removed                         | Rust 1.100 warns on unused dependencies                                                                                                                                                                                                                                                     |
| `scripts/sandbox.mjs`                                                                                                               | the binary's folder from `cargo metadata`             | Sage's sandbox assumed `target/`; this Mac builds into `../klimper-target` (`../.cargo/config.toml`). Worth proposing upstream                                                                                                                                                              |
| `src/pages/TokenList.tsx`                                                                                                           | the home card always shown                            | `WalletTotal` carries Send, Receive and Scan, so it shows without prices too                                                                                                                                                                                                                |

**Follow-up (not done in the merge): Sage's spend lock.** Sage now holds a per-wallet lock
(`Wallet::lock_spends`) from coin selection until a transaction or offer is recorded, so two of
its requests never pick the same coin. No Klimper plugin calls it yet: Xchonnect's take
(`execute.rs` `build_take`), create offer (`execute/create_offer.rs`) and option methods
(`execute/options.rs`, `select_spends_excluding`); Xchonnect's send, which Sage builds with the
lock but which `chain.rs` `send_transaction` records later without it (Sage's own
`send_transaction_immediately` holds it across submit and record); partial offers (`wallet.rs`,
selection and `insert_transaction`) and auctions (`wallet.rs`). They ask the user between
selection and recording, so holding the lock for that long needs a decision first. Until then a Klimper approval and a Sage
action at the same moment can still pick the same coin, as before the merge.

## Conflict playbook

1. Conflict in one of the files above: keep our lines, take everything else from upstream.
2. Conflict anywhere else means we edited a shared file. Take upstream, then re-apply our change
   as a flag, a theme value or a file of our own; if the hiding point is missing, propose it
   upstream first.
3. Never resolve anything under `crates/sage-apps` or `packages/sage-app-sdk` in our favour.
4. Merge an upstream pull request into `main` with a merge commit, never squash or rebase. A
   squash drops Sage's history, and the next merge then replays every Sage commit since the
   last real merge. PR #13 was squash-merged (2026-11-11); the 2026-11-17 merge first recorded
   `d0abda21` as merged with `git merge -s ours` (no files changed: #13's branch tree equals
   its squash commit) and then merged `upstream/main`. It happened again with PR #21
   (2026-11-17, Sage `c66c096c`): a trial merge of Sage `40b8c488` showed 118 conflicts instead
   of 15 until PR #22 recorded the old branch tip `01835ff2` as merged the same way. Twice is a
   pattern: turning off "Allow squash merging" in the repository settings stops a third time.
5. `Cargo.lock` conflicts: start from upstream's lock and let cargo add ours
   (`git checkout upstream/main -- Cargo.lock`, then `cargo metadata`). Check that every
   upstream crate kept its version; re-resolving can move one (2026-11-17: `bindgen` picked
   `syn` 3, which does not build; pinned back to 2 as upstream has it).

## Sage's workflows

Sage's `.github/workflows/build.yml` and `npm.yml` are deleted in Klimper (TASK-163): they need
Sage's runners and secrets, they run on every push, and `npm.yml` publishes Sage's packages.
`scripts/sync-upstream.sh` removes them, and any workflow Sage adds, from every upstream merge,
so a Sage release that changes one merges without a conflict.

Klimper's only workflow is `.github/workflows/release.yml` ("Release"): it runs when a
`klimper-v*` release is published, builds the desktop installers from the tag with
`.env.desktop` (macOS universal, Linux and Windows x64 and ARM64), and attaches them to the
release. macOS is signed with the Developer ID certificate and notarized; Linux and Windows are
unsigned.

Transaction list navigation: every confirmed transaction row opens its detail page, with a mempoolxch.space link beside the date. Pending transactions link by spend bundle id; confirmed transactions by block height. Interactive controls and text selection keep their own behavior. `TransactionColumns`, `TransactionListView` and `ui/data-table` contain the small hooks; `src/klimper/TransactionExplorer.tsx` owns the explorer behavior. First rows are marked in one pass.
