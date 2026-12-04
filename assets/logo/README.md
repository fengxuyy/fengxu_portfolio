# Fengxu Yang logo: Diamond Pixel Fx

"Fx" (Fengxu, and *f(x)*) written in pixels, set inside a diamond of dim dots, in the site's teal → blue → violet gradient.
Every file is built from the same 11 × 11 grid, so all versions line up exactly.

## Which file to use

| File | Use it for |
|---|---|
| `fx-mark.svg` | The main mark, on dark backgrounds |
| `fx-mark-light.svg` | The main mark, on light or white backgrounds |
| `fx-mark-letters.svg` | Just the Fx, without the diamond of dots, for very tight or busy spaces |
| `fx-mark-mono-white.svg` | One colour, white: on photos or dark single-colour printing |
| `fx-mark-mono-black.svg` | One colour, black: on paper, stamps or single-colour printing |
| `fx-lockup.svg` | Mark beside "Fengxu Yang", on dark backgrounds (slides, headers, CVs) |
| `fx-lockup-light.svg` | Mark beside "Fengxu Yang", on light backgrounds |
| `fx-app-icon.svg` | The mark on a dark rounded tile (app and home-screen icons) |
| `fx-avatar.svg` | The mark on a dark square, for profile pictures (GitHub, LinkedIn, Slack); platforms crop their own circle |
| `favicon.svg`, `favicon.ico` | Browser-tab icon: the dark logo on its tile, so it looks the same in light and dark tabs. The ICO is the fallback for older browsers |
| `site.webmanifest` | Tells phones which icon to use when the site is added to a home screen |

`png/` has ready-made images of the same files: 1024 px marks (transparent), app icons at 1024/512/192 px,
`apple-touch-icon.png` (180 px), an 800 px avatar, 1200 px lockups and 16/32/48 px favicons.

The name in the lockups is Space Grotesk Bold, converted to outlines so it looks right without the font installed.

## Colours

| | Hex |
|---|---|
| Gradient start (teal) | `#30e3bf` |
| Gradient middle (blue) | `#44bef8` |
| Gradient end (violet) | `#9e80f7` |
| Dots on dark | `#1a2234` |
| Dots on light | `#e3e6ee` |
| Ink (text on light) | `#141829` |
| Night (dark tile) | `#0a0d14` |

## Do and don't

- Keep space around the mark of at least one pixel column (about a tenth of its width).
- Scale it evenly; never stretch, rotate or recolour individual pixels.
- Use the light version on light backgrounds: the dark version's dots disappear on white.
- Below about 24 px, prefer `fx-app-icon` or the favicon, which are tuned for small sizes.
