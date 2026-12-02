# Brand assets

Charcoal's mark is a C drawn with one charcoal stroke. Light assets put ink on cream paper; dark assets put cream on warm near-black.

| File | Use |
|---|---|
| `logos/charcoal-logo-light.svg` | Mark and wordmark on white or light surfaces. Transparent background. |
| `logos/charcoal-logo-dark.svg` | Mark and wordmark on near-black surfaces. Transparent background. |
| `github/charcoal-readme-banner-light.svg`, `github/charcoal-readme-banner-dark.svg` | README banner. Carries its own background. |
| `icons/charcoal-icon.svg` | Square icon. Carries its own background, so it works on any theme. |
| `icons/charcoal-icon-256.png`, `icons/charcoal-icon-32.png` | The icon rendered at 256 and 32 px. |

Pick the light or dark variant by the surface behind it. The README selects the banner with `prefers-color-scheme`.

Verified minimum display sizes: banner 343 px wide, logo 280 px wide, icon 16 px.

## Fonts

SVGs that draw text embed WOFF2 subsets of DejaVu Serif Bold (wordmark) and DejaVu Sans Mono (tagline), version 2.37, because GitHub blocks external fonts in README images. To change the text, rebuild the subset and replace the base64 data in the SVG's `@font-face` rule:

```sh
python3 -m fontTools.subset /usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf --text='CHARCOAL' --flavor=woff2 --layout-features='kern' --output-file=serif.woff2
python3 -m fontTools.subset /usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf --text='Prepare a repository or turn ideas into a complete specification.' --flavor=woff2 --layout-features='kern' --output-file=mono.woff2
base64 -w0 serif.woff2
```

WOFF2 output needs the `brotli` Python module. The font licence is in [fonts/DejaVu-LICENSE.txt](fonts/DejaVu-LICENSE.txt).

## PNG icons

Render from the SVG with any headless Chromium (`chromium`, `chrome` or `chrome-headless-shell`), from the repository root. Add `--no-sandbox` where Chromium cannot use its sandbox, as in some containers:

```sh
chromium --headless --hide-scrollbars --window-size=256,256 --screenshot=brand/icons/charcoal-icon-256.png "file://$PWD/brand/icons/charcoal-icon.svg"
printf '<body style="margin:0"><img src="%s" width="32" height="32" style="display:block">' "file://$PWD/brand/icons/charcoal-icon.svg" > "${TMPDIR:-/tmp}/charcoal-icon-32.html"
chromium --headless --hide-scrollbars --window-size=32,32 --screenshot=brand/icons/charcoal-icon-32.png "file://${TMPDIR:-/tmp}/charcoal-icon-32.html"
```
