# StreamLine

A Steam × Discord hybrid game hub with **five real, playable browser games**, a coin economy, a points shop, achievements and a live community — backed by Firebase and hosted on GitHub Pages.

**Live:** https://hyperionx158.github.io/StreamLine/

## The games are real

No fake catalogue. Every title is a self-contained HTML5 game in `games/`, rendered inside the in-app player (`<iframe>`), with playtime, per-game hours, best-score tracking and achievements.

| Game | Genre | File |
| --- | --- | --- |
| Block Breaker | Arcade | `games/block-breaker.html` |
| Reaction Rush | Reflex | `games/reaction-rush.html` |
| Memory Grid | Memory | `games/memory-grid.html` |
| Neon Snake | Classic | `games/neon-snake.html` |
| 2048 | Puzzle | `games/2048.html` |

Each game also works standalone in its own tab.

## Sections

- **Store** — featured game, genre filters, search, live online friends, wallet and a “how it works” panel.
- **Library** — continue-playing card, sorting by recent/most played, per-game hours and best scores.
- **Player** — real game in an iframe, session timer, coin countdown, best score, controls, fullscreen, and a shortcut to `#game-nights`.
- **Points Shop** — its own page (not a popup) with four cosmetics, balance, collection and earning guide.
- **Achievements** — its own page with progress and 12 trophies, including game-specific score goals.
- **Community** — Discord-style channels (`#general`, `#announcements`, `#game-nights`, `#trade`), member list and persistent messages.
- **Profile** — banner, avatar, level/XP, tabs, recently played, achievements and cosmetics.

## Economy

- New accounts start with **150 coins**.
- Stay in the player and earn **20 coins every 10 minutes**.
- Cosmetics: Custom GIF Banner **1200**, Profile Deco **600**, Name Gradient **450**, Avatar Ring **800**.
- Purchases are applied to your profile immediately.

## Accounts

Username + password only — there is no email field. Firebase's Email/Password provider gets a private `<username>@streamline.local` address derived from the username. Password resets are written to `passwordResetRequests` for the admin to handle in the Firebase console.

## Look and feel

The layout deliberately mixes both references rather than copying Steam: a Discord-style icon rail and rounded panels, a Steam-style dense game storefront with capsule cards and shelves, a Discord chat three-column layout, and a Steam-like profile with a banner and level badge. All cover art is hand-built with local CSS (bubbles, bricks, pads, tiles) so there are no placeholder images or external art dependencies.

## Files

```
index.html               markup, screens and sections
styles.css               hybrid theme + game cover art
script.js                Firebase, auth, store, player, coins, shop, chat, presence
games/                   five standalone playable games
FIREBASE_SETUP_GUIDE.md  console setup and security rules
```

## Run locally

```bash
python3 -m http.server 8777
# open http://127.0.0.1:8777/
```

Without reachable Firebase the site falls back to **demo mode** (`DemoUser` / `demo123`), which still exercises every feature. The demo account starts with 5000 coins for testing the shop.

## Firebase

See `FIREBASE_SETUP_GUIDE.md`. Enable **Authentication → Email/Password**, create **Firestore**, and publish the rules for `users`, `chat`, `passwordResetRequests` and `presence`. Firebase config lives at the top of `script.js`.

## Deploying

GitHub Pages serves the `master` branch from `/`. Push to `master` and the build runs automatically.
