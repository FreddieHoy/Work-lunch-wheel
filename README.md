# Lunch Roulette

A spinner wheel for settling the office lunch argument. Paste in a pile of ideas,
hit the big red hub, and the wheel picks one. No debate.

**One file, no build step, no dependencies.** Open `index.html` in a browser and it works.

```bash
open index.html          # or: npx serve .
```

## What it does

- **Paste a list** — one idea per line, or comma separated. The wheel rebuilds as you type.
- **Spin** — click the hub or hit <kbd>Space</kbd>. Ticking as it passes each segment, a
  fanfare and confetti when it lands.
- **Kitchen-ticket verdict** — the winner lands as an order slip with the time, the table
  size, and the odds it beat ("1 in 14 · 7.1%").
- **Knock it off the list** — strike the winner and respin for the next best thing.
- **Copy for Slack** — one-line verdict on the clipboard, ready to paste.
- **Who's in today** — the ten of us, tap a face to sit someone out. "Who's ordering?"
  shuffles through the seated crew and settles on one.
- **Recently eaten** — the last eight verdicts, so you can't claim you had Padella yesterday.
- Light and dark themes (follows your system, or override with the Theme button), sound
  toggle, and everything persists in `localStorage`.

## Design notes

- **Palette** is named after the food, not the hex: tomato, paprika, saffron, olive,
  avocado, mint, blueberry, indigo, aubergine, plum — on plum-biased neutrals so the greys
  read as chosen rather than inherited. Label text flips between ink and white per segment
  based on measured luminance, so every option stays readable.
- **Type**: Bricolage Grotesque for display, Hanken Grotesk for body, Martian Mono for the
  ticket meta and labels.
- **The wheel** is drawn on canvas each frame, with 28 rim bulbs that chase while it spins
  and shimmer while it's idle. Landing position is chosen up front with
  `crypto.getRandomValues`, then the animation is solved backwards to land there — so the
  spin is honest, not theatre with a rigged stop.
- Respects `prefers-reduced-motion` (short spin, no confetti), keyboard operable
  throughout, and the wheel exposes its full option list to screen readers.

## Sound

Every sound is synthesised in the browser with Web Audio — the segment ticks, the landing
fanfare, the little blips on the controls. No audio files.

## The crew

Names, nicknames and roles are pulled from our Slack directory. Profile photos are not:
`avatars.slack-edge.com` is blocked by the egress policy, so avatars are generated from
each name — a deterministic two-tone gradient plus initials. Drop real images into the
`CREW` array in `index.html` if you'd rather have faces.
