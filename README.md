# Lunch Roulette

A spinner wheel for settling the office lunch argument. Paste in some places to eat,
spin the wheel, and go wherever it lands.

Plain HTML, CSS and JavaScript. No build step, no packages, nothing to install.

## Run it locally

Open `index.html` in a browser. That's it.

If you'd rather serve it, any static server works:

```bash
python3 -m http.server 8000
```

Then go to <http://localhost:8000>.

## How to use it

- **Options**: type or paste places into the box, one per line or comma separated. The
  wheel updates as you type, holds up to 40 options and drops duplicates. Remove one with
  its **×**, or use **Shuffle**, **Load the classics** and **Clear**.
- **Spin**: click the hub or press <kbd>Space</kbd>. The winner shows on a ticket with the
  time, the table size and the odds.
- **Knock it off the list**: remove the winner and spin again.
- **Copy for Slack**: copies a one-line verdict to the clipboard.
- **Who's in today**: tap a face to sit someone out. **Who's ordering?** picks one of the
  people who are in.
- **Recently eaten**: the last eight results.
- <kbd>R</kbd> reloads the default list. **Sound** and **Theme** toggle in the top corner.

Your options, history, crew and settings are saved in the browser's `localStorage`, so
they survive a reload but stay on that one browser.

## Make it yours

Everything lives in three files:

| File         | What's in it                                          |
| ------------ | ----------------------------------------------------- |
| `index.html` | Page markup                                           |
| `styles.css` | Styles, including light and dark themes               |
| `app.js`     | The wheel, sound, confetti and all the state handling |

To change the defaults, edit `DEFAULTS` (the classic lunch spots) and `CREW` (the team)
near the top of `app.js`.

## How it works

- The wheel is drawn on a `<canvas>`. The winner is picked up front with
  `crypto.getRandomValues`, then the spin animation is worked out backwards to land on
  it, so the result is random rather than wherever the animation happens to stop.
- Sounds are generated with the Web Audio API, so there are no audio files.
- Fonts come from Google Fonts (Bricolage Grotesque, Hanken Grotesk and Martian Mono).
  Offline, it falls back to system fonts.
- It follows your system's light or dark setting until you press **Theme**, and it
  shortens the spin and skips the confetti if you've asked your OS for reduced motion.
