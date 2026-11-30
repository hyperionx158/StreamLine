// ==== Sample game data (will be replaced by user-provided games) ====
const sampleGames = [
  { id: 1, title: "CyberQuest", genre: "Action", players: "1-4", image: "https://static.steamstatic.com/appheader/568/pic_123.jpg" },
  { id: 2, title: "Realm Clash", genre: "Strategy", players: "2-8", image: "https://static.steamstatic.com/appheader/568/pic_456.jpg" },
  { id: 3, title: "Galaxy Runner", genre: "Racing", players: "1", image: "https://static.steamstatic.com/appheader/568/pic_789.jpg" },
  { id: 4, title: "Fantasy Wars", genre: "RPG", players: "1-4", image: "https://static.steamstatic.com/appheader/568/pic_321.jpg" },
];

const friends = [
  { id: 1, name: "Alex", avatar: "https://static.steamstatic.com/public/images/friends/ava_01.jpg", status: "online", game: "Counter-Strike 2" },
  { id: 2, name: "Sam", avatar: "https://static.steamstatic.com/public/images/friends/ava_02.jpg", status: "offline", game: null },
  { id: 3, name: "Riley", avatar: "https://static.steamstatic.com/public/images/friends/ava_03.jpg", status: "online", game: "Apex Legends" },
];

// ==== DOM Elements ====
const loginScreen = document.getElementById("login-screen");
const loadingScreen = document.getElementById("loading-screen");
const mainApp = document.getElementById("main-app");

const loginForm = document.getElementById("login-form");
const usernameInput = document.getElementById("username");
const passwordInput = document.getElementById("password");

// Loading screen account info
const accountAvatar = document.getElementById("account-avatar");
const accountName = document.getElementById("account-name");
const topAvatar = document.getElementById("top-avatar");
const topName = document.getElementById("top-name");

// Nav links
const navItems = document.querySelectorAll(".nav-item");
const sections = { store: document.getElementById("store-section"), library: null, community: document.getElementById("chat-section") };

// Game grid
const gameGrid = document.getElementById("game-grid");

// Chat elements
const chatSection = document.getElementById("chat-section");
const chatClose = chatSection.querySelector(".chat-close");
const chatMessages = document.getElementById("chat-messages");
const chatInput = document.getElementById("chat-input");
const chatSend = chatSection.querySelector(".chat-send");

// Friends list
const friendsList = document.getElementById("friends-list");

// ==== Render Functions ====

function renderFriends() {
  friendsList.innerHTML = "";
  friends.forEach(f => {
    const el = document.createElement("div");
    el.className = `friend-item friend-${f.status}`;
    el.innerHTML = `
      <img src="${f.avatar}" alt="${f.name}" style="width:28px;height:28px;border-radius:4px;margin-right:0.6rem;">
      <span>${f.name}</span>
    `;
    el.addEventListener("click", () => openFriendPopup(f));
    friendsList.appendChild(el);
  });
}

function openFriendPopup(friend) {
  const popup = document.getElementById("friend-popup");
  const popupContent = document.querySelector(".friend-popup .popup-content");
  popupContent.innerHTML = `
    <span class="popup-close">&times;</span>
    <div class="popup-header">
      <img src="${friend.avatar}" alt="${friend.name}" class="popup-avatar">
      <span class="popup-name">${friend.name}</span>
    </div>
    <div class="popup-status ${friend.status}">${friend.status}</div>
    <div class="popup-game-playing">
      <span>Currently playing:</span>
      <span id="popup-game-name">${friend.game || "—"}</span>
    </div>
  `;
  popup.style.display = "flex";

  popup.querySelector(".popup-close").addEventListener("click", () => popup.style.display = "none");
  popup.addEventListener("click", (e) => { if (e.target === popup) popup.style.display = "none"; });
}

// Render games
function renderGames(games) {
  gameGrid.innerHTML = "";
  games.forEach(g => {
    const card = document.createElement("div");
    card.className = "grid-card";
    card.innerHTML = `
      <img src="${g.image}" alt="${g.title}">
      <h3>${g.title}</h3>
      <span>${g.players}</span>
      <a href="#" class="play-btn">Add</a>
    `;
    card.querySelector(".play-btn").addEventListener("click", (e) => {
      e.preventDefault();
      alert(`${g.title} added to library!`); // placeholder
    });
    gameGrid.appendChild(card);
  });
}

// ==== Event Listeners ====

// Login form
loginForm.addEventListener("submit", e => {
  e.preventDefault();
  const username = usernameInput.value.trim();
  if (!username) return;

  // Hide login, show loading
  loginScreen.style.display = "none";
  loadingScreen.style.display = "block";

  // Set account info
  accountAvatar.src = "https://static.steamstatic.com/public/images/msg_steam.png";
  accountName.textContent = username;
  topAvatar.src = "https://static.steamstatic.com/public/images/msg_steam.png";
  topName.textContent = username;

  // Simulate loading delay then show main app
  setTimeout(() => {
    loadingScreen.style.display = "none";
    mainApp.style.display = "block";

    // Render friends and games
    renderFriends();
    renderGames(sampleGames);
  }, 1500);
});

// Nav item clicks
navItems.forEach(item => {
  item.addEventListener("click", e => {
    e.preventDefault();
    navItems.forEach(i => i.classList.remove("active"));
    item.classList.add("active");

    const section = item.dataset.section;
    // hide all sections
    Object.values(sections).forEach(s => s.style.display = "none");
    // show selected
    if (sections[section]) sections[section].style.display = "block";
    if (section === "community") {
      chatSection.style.display = "block";
    }
  });
});

// Community toggles chat area
document.querySelector(".nav-item[data-section='community']").click();

// Chat close
chatClose.addEventListener("click", () => {
  chatSection.style.display = "none";
  // Optionally show game grid again
  sections.store.style.display = "block";
});

// Send chat message
chatSend.addEventListener("click", () => {
  const text = chatInput.value.trim();
  if (!text) return;
  const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const msgDiv = document.createElement("div");
  msgDiv.className = "message";
  msgDiv.innerHTML = `<span class="user">You</span> <span class="text">${text}</span> <span class="time">${now}</span>`;
  chatMessages.appendChild(msgDiv);
  chatMessages.scrollTop = chatMessages.scrollHeight;
  chatInput.value = "";
});

// Logout
document.getElementById("logout-btn").addEventListener("click", e => {
  e.preventDefault();
  // Reset to login
  mainApp.style.display = "none";
  loadingScreen.style.display = "none";
  loginScreen.style.display = "block";
  usernameInput.value = "";
  passwordInput.value = "";
});