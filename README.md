# StreamLine

A Steam-style game storefront, library, community chat and profile — backed by Firebase, hosted on GitHub Pages.

**Live:** https://hyperionx158.github.io/StreamLine/

## Features

- **Store** — Steam-style hero, Special Offers with discount badges, New & Trending, Free to Play, category filtering and search. Game art comes from Steam's own CDN.
- **Library** — vertical capsule grid with playtime tracking.
- **Accounts** — username + password only (no email field). Firebase's Email/Password provider gets a private `<username>@streamline.local` address derived from the username.
- **Coins** — start with 150, earn **20 coins per 10 minutes** of playtime.
- **Points Shop** — Custom GIF Banner (1200), Profile Deco (600); purchases apply to your profile.
- **Achievements** — six achievements tied to playtime, purchases and chat.
- **Community chat** — Discord-style channels (`#general`, `#announcements`, `#game-nights`, `#trade`) with real messages in Firestore.
- **Friends** — live online list and chat member list from a `presence` collection (no fake friends).
- **Password reset** — writes a request to `passwordResetRequests`; the admin resets username accounts from the Firebase console.

## Files

```
index.html              markup and screens
styles.css              Steam-style theme
script.js               Firebase init, auth, store, chat, playtime, shop
FIREBASE_SETUP_GUIDE.md console setup + security rules
```

## Firebase setup

See `FIREBASE_SETUP_GUIDE.md`. In short:

1. Enable **Authentication → Email/Password**.
2. Create a **Firestore** database.
3. Publish the rules from the guide (collections: `users`, `chat`, `passwordResetRequests`, `presence`).

Without reachable Firebase the site falls back to local demo mode (`DemoUser` / `demo123`), which still exercises every feature.

## Hosting games

The store currently links to Steam catalogue entries. To host your own games (planned on Cloudflare), point a game's `Play` action at your hosted build instead of starting the playtime tracker.
