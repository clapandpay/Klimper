# Klimper logo

The vector sources of the logo (1024 viewBox, exact geometry): `klimper-logo-light.svg` on the
light canvas, `klimper-logo-dark.svg` on the dark canvas, `klimper-logo-mark.svg` without a
canvas. Every raster in the app is rendered from them:

- `src/icon-light.png`, `src/icon-dark.png`: the light and dark SVG at 1024px, opaque.
- the app icons: `scripts/update-logo.sh` with the light SVG rendered at 2048px.
- `src/klimper/mark-stage.svg`: the mark without a canvas for dark grounds (the ink coin in cream,
  cropped to the coins), used by the wallet switcher and the welcome screen. The themes no longer
  carry a backdrop (design guide, 2026-11-23).
