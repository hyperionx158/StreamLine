# Firebase Setup Guide — StreamLine

The live site uses the Firebase project **`gamesite-hyperion158`** and the config is
already embedded at the top of `script.js`. This guide is the reference for what that
project needs, and for recreating it from scratch.

## 1. Enable Email/Password sign-in

1. Firebase console → **Build → Authentication**.
2. **Get started** → **Email/Password** provider.
3. Toggle **Enabled** and save.

StreamLine never asks for an email: on signup it derives a private address
`<username>@streamline.local` and gives that to Firebase. Username lookup is
deterministic, so no lookup collection or public email is involved.

## 2. Create Firestore

1. **Build → Firestore Database → Create database**.
2. Start in production mode and pick a region.
3. Publish the rules below.

## 3. Security rules

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Each player owns one profile document.
    match /users/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }

    // Chat is public to read, authenticated to write.
    match /chat/{messageId} {
      allow read: if true;
      allow create: if request.auth != null;
    }

    // Admin queue for username password resets.
    match /passwordResetRequests/{requestId} {
      allow create: if true;
      allow read: if request.auth != null;
    }

    // Online presence powers the friends list and member panel.
    match /presence/{userId} {
      allow read: if request.auth != null;
      allow write: if request.auth != null && request.auth.uid == userId;
    }
  }
}
```

## 4. Collections used by the app

| Collection | Written by | Purpose |
| --- | --- | --- |
| `users` | signed-in player | coins, playtime, per-game time, best scores, achievements, cosmetics, last played |
| `chat` | signed-in player | channel messages (`channel`, `user`, `text`, `createdAt`) |
| `passwordResetRequests` | anyone | username reset queue for the admin |
| `presence` | signed-in player | online list, current game, heartbeat |

## 5. Resetting a username account

Username accounts have no inbox, so a “Forgot password?” submission only queues a
request. To reset manually:

1. Open **Authentication → Users**.
2. Find `<username>@streamline.local`.
3. Use the menu → **Reset password**, or delete the account and let the player sign up again.

## 6. Config and demo mode

`script.js` initializes Firebase once:

```javascript
const firebaseConfig = { ... };
```

If the SDK cannot load or the key is missing, the app runs in **local demo mode** with
`DemoUser` / `demo123` and localStorage-backed data. Nothing crashes; useful for
offline development.

## 7. Hosting

GitHub Pages serves the repository root of `hyperionx158/StreamLine` from the
`master` branch. The five games in `games/` are static files, so they are served
automatically — no extra configuration is needed.
