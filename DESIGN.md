# Design · Brainwashed! sticker album

The game is a sticker album. Every round is an album page printed in one bold color; the
board is that page's numbered slots; finding a pair "sticks" two die-cut stickers into place.
Built for a projector in a **lit classroom**: light, saturated grounds, ink text, real shadows,
no glow. Source of truth: `client/src/styles/album.css` (theme) on top of `global.css` (layout)
and `responsive.css` (breakpoints).

## Color

Palette chosen by the user (pastels), balanced with two deep tones derived from it.
Strategy: **Committed** — the page color owns the whole screen; white paper and stickers sit on it,
all text is plum-tinted ink.

| Role        | Value                                   | Use                                                                                                             |
| ----------- | --------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| Cream       | `#f8f6df`                               | lobby, podium, round 5                                                                                          |
| Light pink  | `#ffdbdf`                               | round 1                                                                                                         |
| Light green | `#d6e8b6`                               | round 2                                                                                                         |
| Pink        | `#ffc3cb`                               | round 3, wordmark sticker, toast icon, text selection                                                           |
| Green       | `#c6d999`                               | round 4                                                                                                         |
| Ink         | `#2b2433`                               | all text on pages, paper and pastels (≥9.8:1)                                                                   |
| Ink 2       | `#5e5566`                               | secondary text (≥4.6:1 on every pastel)                                                                         |
| Paper       | `#ffffff`, `#fbf9ef`                    | stickers, panels, quiet buttons                                                                                 |
| Rose        | `#a8324a`                               | primary actions, round title band, "your turn" phone screen, focus ring, likes, urgent timer (white text 6.5:1) |
| Olive       | `#4e6a20`                               | selected options, correct answer, timer, progress (white text 6.2:1)                                            |
| Answer A-D  | `#a8324a` `#4e6a20` `#7b3f6a` `#8a4a2e` | poll options (white text ≥6:1)                                                                                  |

The page color is set with `data-page` on `<html>` (`usePageColor`). Pastels are never used for
text; rose and olive carry every strong signal so the pastels stay calm.

## Type

- **Big Shoulders Display** (variable, self-hosted): titles, round names, numbers, words on
  stickers, timers. Condensed sports-sticker voice; uppercase only for short labels and titles.
- **Figtree** (variable, self-hosted): everything else, including definitions and controls.
- Tabular numerals for likes, timers and tables.

## Shape & depth

- Stickers: white 7px die-cut edge, 18px radius, slight tilt (±0.6–1.8°), sticker shadow
  `0 12px 24px -10px rgb(10 12 40 / .5), 0 2px 5px rgb(10 12 40 / .18)`.
- Empty slots: darker page tint + 3px dashed white edge, big slot number.
- Paper panels: white, 16px radius, sticker shadow, no border.
- Matched sticker: finder's color as the die-cut edge + their chibi face badge.

## Motion

One authored moment: a **foil glint** sweeps across a sticker when a pair is stuck. Plus the
existing card flip, chibi lift and page-color crossfade between rounds. All honor
`prefers-reduced-motion`.

## Icons

lucide-react only (`components/icons.tsx`), 2px stroke; answer shapes are filled
triangle / diamond / circle / square. Emoji appear only as content (reactions, notification
copy), never as icons.

## Phone

Waiting = the round's pastel page. **Your turn = the whole screen turns rose** with white
slots, so a student knows it is their move from across the room.

## Characters

The chibis are fixed artwork (see PRODUCT.md): 10 originals + the raccoon (@trash.panda.tv).
