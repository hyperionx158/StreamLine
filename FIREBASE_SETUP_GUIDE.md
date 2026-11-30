# Firebase Setup Guide for GameSite

## Prerequisites
- A GitHub account (you have: `hyperionx158`)
- A modern browser

## Step 1: Create Firebase Project
1. Go to **[console.firebase.google.com](https://console.firebase.google.com)**
2. Click **"Add project"**
3. Enter project name: `gamesite-hyperionx158` (or your preferred name)
4. Click **"Continue"** (skip Google Analytics if prompted)
5. Wait for project creation (takes ~1 minute)

## Step 2: Enable Email/Password Authentication
1. In Firebase console, go to **Build → Authentication**
2. Click **"Get started"** under "Set up sign-in method"
3. Click **"Email/Password"** provider
4. Toggle **ENABLED** status
5. Click **"Save"**

## Step 3: Create Firestore Database
1. In Firebase console, go to **Build → Firestore Database**
2. Click **"Create database"**
3. Start in **test mode** (we'll set up rules later)
4. Choose a region close to you (e.g., us-central1)
5. Click **"Enable"**

## Step 4: Get Your Firebase Config
1. In Firebase console, go to **Project Settings** (gear icon → Project settings)
2. Under "Your apps", click the **Web icon** (`</>`)
3. Enter app name: `gamesite-web` (or similar)
4. Click **"Register app"**
5. **Copy the config object** - you'll see something like:
```javascript
const firebaseConfig = {
  apiKey: "abc123.apps.googleusercontent.com",
  authDomain: "your-project-id.firebaseapp.com",
  projectId: "your-project-id",
  storageBucket: "your-project-id.appspot.com",
  messagingSenderId: "123456789012",
  appId: "1:123456789012:web:abcdef1234567890"
};
```
6. **Save this somewhere safe** - you'll paste it into your code

## Step 5: Set Up Firestore Security Rules
1. In Firebase console, go to **Build → Firestore Database**
2. Click on the **Rules** tab
3. Replace with these rules (allows authenticated users to read/write their own data):

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Users can read/write their own user document
    match /users/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }

    // Anyone can read chat messages
    match /chat/{messageId} {
      allow read: if true;
      allow create: if request.auth != null;
    }

    // Password reset requests (written when someone uses "Forgot password?")
    match /passwordResetRequests/{requestId} {
      allow create: if true;
      allow read: if request.auth != null;
    }

    // Online presence (powers the Friends list and chat member list)
    match /presence/{userId} {
      allow read: if request.auth != null;
      allow write: if request.auth != null && request.auth.uid == userId;
    }
  }
}
```
4. Click **"Publish"**

## How accounts work (username only — no email)

Players never type an email. On signup, the site turns the username into a private
address (`<username>@streamline.local`) and passes that to Firebase Authentication,
because Firebase's Email/Password provider requires an address internally.

- **Sign up:** username + password only. If the username is taken, Firebase reports
  "That username is already taken."
- **Log in:** username + password. The site derives the same private address, so no
  lookup table or public email is involved.
- **Forgot password:** the request is written to the `passwordResetRequests`
  collection. Username accounts have no inbox, so **you (the admin) reset the
  password** in the Firebase console: *Authentication → Users → pick the
  `<username>@streamline.local` user → Reset password*, or delete the account and let
  the player sign up again.
- Real email addresses still work for anyone who already made one; those can use
  Firebase's own reset email.

## Step 5: Add Website to Firebase (Optional but recommended)
1. In Firebase console, go to **Project Settings → Your apps**
2. Click the **Web icon** again to register another app
3. Name: `gamesite-website`
4. Copy the new config if needed

## Step 6: Update Your GameSite Code

### 6a. Replace Firebase Config in `script.js`
Open `/home/super/.opencode/plan/script.js` and find the `firebaseConfig` object (around line 5-12). Replace the placeholder values with your actual config:

```javascript
const firebaseConfig = {
  apiKey: "YOUR_ACTUAL_API_KEY_HERE",
  authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT_ID.appspot.com",
  messagingSenderId: "YOUR_SENDER_ID",
  appId: "YOUR_APP_ID"
};
```

### 6b. Set Firebase to Ready Mode
The code automatically detects if you have proper config. Make sure:
- `firebaseConfig.apiKey` is NOT "YOUR_API_KEY"
- `firebaseConfig.projectId` is NOT "YOUR_PROJECT_ID"
- All fields have actual values

Once set, the system will auto-switch to real Firebase mode.

## Step 7: Test Your Site
1. Commit and push your changes to GitHub:
```bash
cd /home/super/.opencode/plan
git add -A
git commit -m "Firebase config added"
git push origin master
```
2. Wait for GitHub Pages to rebuild (~2 minutes)
3. Visit: `https://hyperionx158.github.io/StreamLine/`
4. Login with any username/password - it will now use real Firebase Auth
5. Check Firebase console → Authentication to see user accounts

## Step 8: (Optional) Add Test Users
1. In Firebase console, go to **Authentication → Users**
2. Click **"Add user"**
3. Enter email/password to create test accounts
4. Login to your site with those credentials

## Folder Structure in Your Repo
Your `StreamLine` repo should contain:
```
/ (root)
├─ index.html          # Main site HTML (unchanged)
├─ styles.css          # Styling (unchanged)  
├─ script.js           # Firebase config + all logic
└─ README.md           # Deployment guide
```

## Need Help?
- If you get errors, check the Firebase console for any red warnings
- Ensure Firestore is in **test mode** (not locked) during development
- The mock mode will automatically activate if you keep placeholder config values

## Quick Troubleshooting
| Issue | Solution |
|-------|----------|
| "Firebase: No Firebase App '[DEFAULT]' has been initialized" | Double-check your config values are correct and not the placeholders |
| Users can't login | Ensure Email/Password auth is ENABLED in Firebase console |
| Data not saving | Check Firestore Rules are published and allow write access |
| Playtime rewards not given | Ensure `isFirebaseReady` is `true` in the code |

---
*This guide was generated for your GameSite project at `hyperionx158/StreamLine`.*