# GameSite – Steam/Discord‑style Library (Static)

A single‑page, static‑site prototype that looks like a Steam library with a friends sidebar and a popup showing what friends are playing. No backend required – everything runs in the browser.

## 📁 Project Structure
```
GameSite/
│
├─ index.html      # Main markup (Steam‑style nav, grid, friends list, popup)
├─ styles.css      # Dark‑theme CSS resembling Steam/ Discord
└─ script.js       # Friends data, render logic, popup interactions
```

## 🚀 Quick Deploy to GitHub Pages
1. **Create a new repo** on GitHub (e.g., `gamesite`).
2. **Upload these three files** (`index.html`, `styles.css`, `script.js`) to the repo’s root.
3. (Optional) Add a `gh-pages` branch or set the `main` branch to deploy:
   * Go to **Settings → Pages** → Source: `main` branch / `/(root)` folder.
4. Your site will be available at `https://<username>.github.io/gamesite/` (or `https://github.com/<username>/gamesite` if you keep it as a regular repo).

## 🛠 Customisation
- **Add more friends** – edit the `friends` array in `script.js`.
- **Add more games** – extend the `grid-cards` section in `index.html` or load them dynamically via JS.
- **Change colours / fonts** – edit `styles.css`; the dark palette matches Steam’s `#23262f` background and `#7289da` accent.
- **Make the grid fetch real games** – you could later hook this up to an API (IGDB, RAWG) or just list the HTML5/WebGL builds you host.

## 📦 Hosting Your HTML5 / WebGL Games
Because this site is static, you can host the actual game files next to it:

| Option | How |
|--------|-----|
| **GitHub Pages** (same repo) | Put your `build/` or `webgl/` folder in the repo. GitHub Pages will serve it at `username.github.io/repo/game.html`. |
| **Netlify** | Drag‑and‑drop the folder or connect the repo; Netlify gives you a free custom domain and instant rollbacks. |
| **Itch.io** | Upload WebGL/HTML5 exports to itch.io; you get a subdomain (`game.itch.io/name`) and can point a custom domain. |

## 🤝 Friend System (demo)
- The left sidebar lists four example friends.
- Click a friend → a modal pops up showing their avatar, online/offline status, and the game they’re currently playing.
- You can expand this to fetch real Steam data via the Steam Web API (requires an API key) if you need live data.

## 📄 License
Free to use and modify. If you build on this, credit is appreciated but not required.