# Klimper design guide: Beidwerk canon v2

The visual source of truth for the wallet. Where a screen and this file disagree, this file wins.
How it is wired into the code is at the end ([In this repository](#in-this-repository)).

- **Domain:** shared expenses, group money.
- **Family:** Klimper is a Beidwerk product. Its look is the Beidwerk canon v2 (beidwerk-studio,
  `brand/canon.md`, the MCP tool `canon`): Klimper changes the colour, never the rule.
- **Character:** calm and exact around playful marks. The three coins of the logo (night blue,
  saffron, the ink coin with its red spark) are the mascot; around them the screens are paper and
  night, ruled lines and mono numbers.
- **It must not look like Sage.** The wallet engine is Sage's; the face is ours.

## History

The first draft was _Beidwerk UI v2_ (ink, wine, coral-red and brass on warm paper; ruled and
restrained). In the app it still read as Sage with a warmer paint, so the owner asked for a
brighter, more colourful direction built on the coin and the logo (2026-09-27): _Klimper Coin_,
with pill buttons, soft shadows and 20px tiles.

2026-10-12 (TASK-135, TASK-062): the logo became the three-coin brand mark of the Beidwerk family
(p059) and the coins took Beidwerk's colours (night blue `#3B5BA9`, red light `#E75839`, saffron
`#E9B23A`). The same day the director chose the Beidwerk system for the Klimper UI.

2026-11-23 (this version): the owner found Klimper Coin still looked like Sage and asked for the
Beidwerk design to stand out, with its art. The UI now follows canon v2, which replaces the
Klimper Coin rules where they disagree: **square corners instead of pills, borders instead of
drop shadows, Archivo and IBM Plex Mono instead of the rounded system face, the stage and the
receipt.** The coin colours stay, with coin blue as Klimper's accent: the studio's Klimper theme
proposes brass (`tokens/themes/klimper.json`, marked "proposal, confirm with the director"), and
the owner's 2026-10-12 choice of the logo's colours stands until the director decides otherwise.
Revisit when that proposal is confirmed or dropped. The old full-page logo backdrop is gone: the
mark appears once per screen (on phones, faintly on the home card's stage).

## 1. Colour

| Role        | Light     | Dark      | Use                                                            |
| ----------- | --------- | --------- | -------------------------------------------------------------- |
| Canvas      | `#F4F0E8` | `#0E130C` | page ground: Beidwerk paper; the stage                         |
| Surface     | `#FBF8F2` | `#161C15` | cards, dialogs, inputs (Beidwerk `paper-raised`)               |
| Ink         | `#1C1B19` | `#EFEAE1` | text                                                           |
| Muted       | `#5E5A52` | `#A9A397` | secondary text, labels                                         |
| Hairline    | `#DDD6C8` | `#2A3127` | card borders, table lines (Beidwerk `rule-soft`)               |
| Rule        | `#8C867A` | `#6B665D` | input and outline-button borders, scrollbars (Beidwerk `rule`) |
| Stage       | `#FBF8F2` | `#0E130C` | the home card, the sidebar and menu (`buehne`); light is paper |
| Stage gold  | `#C69C66` | same      | hairlines on the stage; never text (`gold`)                    |
| Paper gold  | `#8C6B3A` | same      | the rule along the top of a receipt                            |
| Coin blue   | `#3B5BA9` | same      | the primary action, the current tab, links; white text         |
| Coin yellow | `#E9B23A` | same      | the second action (Receive); ink text                          |
| Rotlicht    | `#C93A20` | `#E75839` | the one red: the receipt's ring stamp, the logo's spark        |
| Primary     | `#3B5BA9` | `#7D9BE8` | text links and `text-primary`, readable on the canvas          |
| Destructive | `#B42318` | `#F04438` | functional only, never branding                                |

Rules:

- **One red per screen,** and it marks: the logo's spark, or the receipt's ring. Never red as
  decoration or as a surface.
- **Blue is the one loud action.** Text on blue is white; text on yellow is ink.
- **Gold is matter:** hairlines and the receipt's rule. Never a gradient, never text (canon).
- No decorative gradient, no neon, no purple, no glass.

## 2. The stage and the receipt

The contrast is the brand (canon principle 6).

- **The stage** is night with a green cast on the dark theme and paper on the light one (owner,
  2026-11-29: light looks light), always with the gold hairline. Headers and first steps live
  there: the home card on top of the assets, the token page's balance card, the sidebar and the
  phone's menu. The welcome screen is night on both themes. On phones the home card carries
  the three coins as a faint backdrop bleeding off its
  corner (the vector mark, 14% opacity); the welcome screen shows the mark once, in full. No
  photographs for now: the studio's Klimper still (`look-klimper` p001) is 1536px, too low for a phone screen
  (owner, 2026-11-23). Revisit with a higher-resolution still.
- **The receipt** is the moment someone confirms, signs or pays: Sage's confirmation dialog (every
  spend) and the Xchonnect approval. It is paper in both themes, ink text, mono numbers, a 3px paper
  gold rule along its top edge and one rotlicht ring as the stamp. Never decorate it further.

## 3. Components

- **Corners:** square. 2px on controls, 3–4px on cards and dialogs. Only true circles stay round:
  coins, dots, switches, avatars.
- **Shadows:** none. Borders and hairlines separate things; popovers get a 1px rule ring.
- **Primary button:** coin blue, white text, 700 weight, square. **Secondary:** coin yellow, ink text.
  **Outline:** surface with a 1px rule.
- **Inputs:** at least 44px high, surface fill, 1px rule, blue focus ring. A copy box's button is
  44px square and joins its field with a hairline.
- **Home card** (`WalletTotal.tsx`): the stage with a gold hairline, a mono caps label, the
  balance in IBM Plex Mono with its unit in the muted stage colour (gold is never text), a gold
  rule, then Send (blue), Receive (yellow) and Scan (outline on the stage). On phones the faint
  mark bleeds off its corner; from the md breakpoint the sidebar carries the mark and the card
  drops it, so a screen never shows it twice.
- **Labels:** section titles, table headers and the home card's label are small mono capitals in
  the muted colour.
- **Tab bar** (phones): Wallet, Scan, Transactions, Settings on paper with a top hairline; the
  current tab has a blue bar on its top edge and a blue icon. The rest stays in the menu.
- **Sidebar and menu:** the stage of the theme (paper on light, night on dark), one surface to
  the screen's edges on phones; the logo is the transparent three-coin mark for that ground
  (`mark-light.svg` on paper, `mark-stage.svg` on night).
- **Touch:** on phones a long press selects no interface text (typed text stays selectable), and
  hover effects apply only where there is a mouse (`@media (hover: hover)`), so nothing stays
  highlighted after a touch. The tab bar runs to the bottom edge, its tabs just above the home
  indicator.
- **Logo:** once per screen at most. Not as a page backdrop.

## 4. Type

- **Words:** Archivo (bundled, `src/klimper/fonts/`). Titles Archivo 800, −0.02em; card titles 700.
- **The record:** IBM Plex Mono for amounts, balances, addresses, hashes, labels in capitals.
- Numbers: tabular figures everywhere.
- 8px spacing rhythm.

## 5. Motion

Canon: pair, contact, trace, settle.

- 160–240ms for common transitions (200ms with a soft ease-out).
- The home card's balance settles when it changes (360ms, once).
- No looping, pulsing or glowing in work areas. `prefers-reduced-motion` turns motion off.

## 6. Avoid

- anything that makes it look like Sage again: grey sidebars, black primary buttons, pills, soft
  shadows, rounded tiles
- more than one red on a screen
- the logo twice on a screen, or as a backdrop behind content (the faint mark on the phone's home
  card is the one exception: it sits on the stage, not behind data)
- decoration on a receipt, or behind forms, tables or transaction data
- glassmorphism, neon, purple gradients, rainbow charts
- text, numbers or logos inside a picture

## In this repository

Sage styles everything through [theme-o-rama](https://www.npmjs.com/package/theme-o-rama)
themes, so the design is two themes plus one stylesheet and a few Klimper components; shared Sage
components are changed only where a hook is missing, one line each, listed in `UPSTREAM.md`.
The two themes are named `light` and `dark` and so replace Sage's core Light and Dark.

| What                                                                          | Where                                                                                         |
| ----------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| Colours, radii, shadows, fonts, tables, switches                              | `src/themes/klimper-light/theme.json`, `src/themes/klimper-dark/theme.json`                   |
| Buttons, cards, stage, receipt, labels, tab bar, focus, 44px controls, motion | `src/klimper.css`, scoped to `html.theme-light` / `.theme-dark` (touch rules for every theme) |
| Xchonnect screens                                                             | `src/klimper/xchonnect/xchonnect.css`                                                         |
| Fonts (Archivo, IBM Plex Mono, SIL OFL)                                       | `src/klimper/fonts/` (from `beidwerk-studio/fonts`)                                           |
| Transparent mark (welcome, sidebar and menu via CSS `content`)                | `src/klimper/mark-stage.svg` (night), `src/klimper/mark-light.svg` (paper)                    |
| Welcome screen, tab bar                                                       | `src/klimper/KlimperWelcome.tsx`, `src/klimper/KlimperTabBar.tsx`                             |
| Default theme, once per install by system appearance                          | `src/lib/klimperTheme.ts`                                                                     |
| App icons                                                                     | `src/icon-{dark,light}.png`, every app icon from `scripts/update-logo.sh`                     |

`klimper.css` finds Sage's elements by structure and by Sage's own class hooks, never by
translated text. These rules depend on a particular upstream layout and are the first to check
after an upstream merge:

- the sidebar (`[style*='--sidebar-background']`, not `<html>`, which carries the same variable);
- Send/Receive on the token page (the first two outline buttons in the balance card's action row);
- the token page's balance card (`.bg-card:has(.font-mono.sm\:text-4xl)`);
- the Settings list (`nav.flex-col.gap-6`) and a settings section's title
  (`section.divide-y.bg-card > div.p-3:first-child > h3`);
- the confirmation dialog (`[role='dialog'].md\:h-\[80vh\]`, the receipt);
- the copy box (`div.flex > input.!rounded-r-none + button.!rounded-l-none`);
- the theme tiles in Appearance (`[style*='--card-foreground:']`: `applyThemeIsolated` replaces their
  classes);
- Issue Token after the home card.

theme-o-rama writes `color-scheme` inline with `!important` and inverted (`mostLike: light` gets
`dark`), so the stylesheet cannot fix native controls through `color-scheme`; scrollbars get the
rule colour through `scrollbar-color` instead.

Check them in `pnpm sandbox` (docs/sandbox.md), which shows every screen in a browser.

Not done yet: empty states on the stage (no tokens, no transactions), the Secession display face
for titles (canon: coming), the token list under the home card is still Sage's grid.

### Changing the logo

1. Replace `src/icon-light.png` (the logo on the light canvas; square, at least 1024px, opaque) and
   `src/icon-dark.png` (the same on the dark canvas). These are the app icon sources.
   The vector sources are in `branding/` (its README says how each raster is made); the
   transparent mark in the app is `src/klimper/mark-stage.svg`.
2. Run `scripts/update-logo.sh` from `klimper/`. It rebuilds every app icon from
   `src/icon-light.png`: full bleed for iOS and Android, the macOS rounded square for the desktop,
   and the Android launcher background from the logo's corner colour. Pass another file to use
   that instead: `scripts/update-logo.sh ~/Downloads/logo.png`.
3. Restart `pnpm tauri:dev`. macOS can keep showing the old Dock icon until the app restarts.
