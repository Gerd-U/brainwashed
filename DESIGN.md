# Design · Brainwashed! sticker album

The game is a sticker album. Every round is an album page printed in one bold color; the
board is that page's numbered slots; finding a pair "sticks" two die-cut stickers into place.
Built for a projector in a **lit classroom**: light, saturated grounds, ink text, real shadows,
no glow. Source of truth: `client/src/styles/album.css` (theme) on top of `global.css` (layout)
and `responsive.css` (breakpoints).

## Color

Strategy: **Committed** — the page color owns the whole screen; white paper and stickers sit on it.

| Role            | Value                                   | Use                                                                               |
| --------------- | --------------------------------------- | --------------------------------------------------------------------------------- |
| Page 0/1 cobalt | `#2346c8`                               | lobby, podium, round 1                                                            |
| Page 2 tomato   | `#c4321e`                               | round 2                                                                           |
| Page 3 emerald  | `#0b7a52`                               | round 3                                                                           |
| Page 4 violet   | `#5b35c4`                               | round 4                                                                           |
| Page 5 rust     | `#ad4c00`                               | round 5                                                                           |
| Ink             | `#16172b`                               | text on paper / stickers / yellow                                                 |
| Ink 2           | `#555873`                               | secondary text on paper                                                           |
| Paper           | `#ffffff`, `#f2f3f8`                    | panels, stickers, quiet buttons                                                   |
| Sun             | `#ffd23a`                               | primary actions, wordmark, round title band, "your turn" phone screen, focus ring |
| Heart           | `#d81b5a`                               | likes on paper, urgent timer                                                      |
| Answer A-D      | `#5b33c7` `#c81e5b` `#0a7484` `#a35a00` | poll options (white text)                                                         |

The page color is set with `data-page` on `<html>` (`usePageColor`). White on every page color
is ≥5.2:1; sun is used for large type or as a ground under ink, never for small text on a page.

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

Waiting = the round's page color. **Your turn = the whole screen turns sun yellow** with ink
slots, so a student knows it is their move from across the room.

## Characters

The chibis are fixed artwork (see PRODUCT.md): 10 originals + the raccoon (@trash.panda.tv).
