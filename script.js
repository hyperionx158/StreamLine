// ==== Sample game data (replace with your own HTML5/WebGL games) ====
const sampleGames = [
  {
    id: 1,
    title: "CyberQuest",
    genre: "Action",
    players: "1-4",
    image: "https://static.steamstatic.com/appheader/568/pic_123.jpg",
    storeUrl: "#"
  },
  {
    id: 2,
    title: "Realm Clash",
    genre: "Strategy",
    players: "2-8",
    image: "https://static.steamstatic.com/appheader/568/pic_456.jpg",
    storeUrl: "#"
  },
  {
    id: 3,
    title: "Galaxy Runner",
    genre: "Racing",
    players: "1",
    image: "https://static.steamstatic.com/appheader/568/pic_789.jpg",
    storeUrl: "#"
  },
  {
    id: 4,
    title: "Fantasy Wars",
    genre: "RPG",
    players: "1-4",
    image: "https://static.steamstatic.com/appheader/568/pic_321.jpg",
    storeUrl: "#"
  },
  {
    id: 5,
    title: "Mystic Valley",
    genre: "Adventure",
    players: "1",
    image: "https://static.steamstatic.com/appheader/568/pic_654.jpg",
    storeUrl: "#"
  },
  {
    id: 6,
    title: "Neon Drift",
    genre: "Racing",
    players: "1-2",
    image: "https://static.steamstatic.com/appheader/568/pic_987.jpg",
    storeUrl: "#"
  }
];

// ==== Sample friends data ====
const friends = [
  { id: 1, name: "Alex", avatar: "https://static.steamstatic.com/public/images/friends/ava_01.jpg", status: "online", game: "Counter-Strike 2" },
  { id: 2, name: "Sam", avatar: "https://static.steamstatic.com/public/images/friends/ava_02.jpg", status: "offline", game: null },
  { id: 3, name: "Riley", avatar: "https://static.steamstatic.com/public/images/friends/ava_03.jpg", status: "online", game: "Apex Legends" },
  { id: 4, name: "Jordan", avatar: "https://static.steamstatic.com/public/images/friends/ava_04.jpg", status: "online", game: "VALORANT" }
];

// ==== Chat storage (localStorage) ====
const CHAT_KEY = "gamesite_chat_messages";
let chatMessages = JSON.parse(localStorage.getItem(CHAT_KEY)) || [
  { user: "System", text: "Welcome to GameSite Chat!", time: new Date(), type: "system" }
];
function saveChat() { localStorage.setItem(CHAT_KEY, JSON.stringify(chatMessages)); }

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
const sectionMap = {
  store: document.getElementById("store-section"),
  library: document.getElementById("library-section"),
  community: document.getElementById("chat-section")
};

// Game grid
const gameGrid = document.getElementById("game-grid");

// Chat elements
const chatSection = document.getElementById("chat-section");
const chatClose = chatSection ? chatSection.querySelector(".chat-close") : null;
const chatMessages = document.getElementById("chat-messages");
const chatInput = document.getElementById("chat-input");
const chatSend = chatSection ? chatSection.querySelector(".chat-send") : null;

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
  if (!document.getElementById("friend-popup")) return;
  const popup = document.getElementById("friend-popup");
  const closeBtn = popup.querySelector(".popup-close");
  popup.style.display = "flex";
  
  closeBtn.addEventListener("click", () => popup.style.display = "none");
  popup.addEventListener("click", (e) => {
    if (e.target === popup) popup.style.display = "none";
  });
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
      <a href="${g.storeUrl}" class="play-btn" target="_blank">Add to Library</a>
    `;
    card.querySelector(".play-btn").addEventListener("click", (e) => {
      e.preventDefault();
      if (g.storeUrl && g.storeUrl !== "#") {
        window.open(g.storeUrl, "_blank");
      } else {
        alert(`${g.title} added to your library!`);
      }
    });
    gameGrid.appendChild(card);
  });
}

// Render chat messages
function renderChat() {
  chatMessages.innerHTML = "";
  chatMessages.style.height = "auto";
  
  chatMessages.insertAdjacentHTML("afterbegin", `
    <div style="height:100%;overflow:auto;padding-right:1rem;">
  `);
  
  chatMessages.innerHTML = "";
  chatMessages.style.height = "calc(100% - 2rem)";
  
  chatMessages.insertAdjacentHTML("beforeend", `
    <div id="chat-container" style="height:100%;overflow:auto;padding-right:1rem;">
      ${chatMessages.map(msg => {
        const isSystem = msg.type === "system";
        const username = isSystem ? "System" : (msg.user || "You");
        const cls = isSystem ? "message system" : (msg.user === "You" ? "message" : "message");
        return `<div class="${cls}" style="margin-bottom:0.6rem;">
          ${isSystem ? `` : `<span class="user">${username}</span>`}
          <span class="text" style="color:${isSystem ? var(--steam-muted) : var(--steam-text);}">${nl2br(msg.text)}</span>
          <span class="time" style="color:var(--steam-muted);font-size:0.7rem;">${msg.time}</span>
        </div>`;
      }).join('')}
    </div>
  `);
}

// Helper: newline to br
function nl2br(str) { return str.replace(/\n/g, '<br>'); }

// ==== Event Listeners ====

// Login form
loginForm.addEventListener("submit", e => {
  e.preventDefault();
  const username = usernameInput.value.trim();
  if (!username) { input.classList.add("shake"); return; }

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
    renderChat();

    // Update chat UI after render
    updateChatScroll();
  }, 1500);
});

// Nav item clicks
navItems.forEach(item => {
  item.addEventListener("click", e => {
    e.preventDefault();
    navItems.forEach(i => i.classList.remove("active"));
    item.classList.add("active");

    // Hide all sections
    Object.values(sectionMap).forEach(s => s.style.display = "none");
    // Show selected
    if (sectionMap[item.dataset.section]) sectionMap[item.dataset.section].style.display = "block";
  });
});

// Library section click to show library view
document.querySelector('.nav-item[data-section="library"]').addEventListener("click", e => {
  e.preventDefault();
  navItems.forEach(i => i.classList.toggle("active"));
  document.getElementById("store-section").style.display = "none";
  document.getElementById("library-section").style.display = "block";
  document.getElementById("chat-section").style.display = "none";
});

// Chat close
if (chatClose) {
  chatClose.addEventListener("click", () => {
    chatSection.style.display = "none";
    document.querySelector('.nav-item[data-section="store"]').classList.add("active");
    document.querySelector('.nav-item[data-section="store"]').click();
  });
}

// Send chat message
if (chatSend) {
  chatSend.addEventListener("click", () => sendChatMessage());
}
chatInput.addEventListener("keypress", e => {
  if (e.key === "Enter") { sendChatMessage(); }
});

function sendChatMessage() {
  const text = chatInput.value.trim();
  if (!text) return;
  
  const now = new Date();
  const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  
  chatMessages.unshift({ user: "You", text, time: timeStr, type: "user" });
  saveChat();
  renderChat();
  chatInput.value = "";
  updateChatScroll();
}

// Logout
document.getElementById("logout-btn").addEventListener("click", e => {
  e.preventDefault();
  // Reset to login
  mainApp.style.display = "none";
  loadingScreen.style.display = "none";
  loginScreen.style.display = "block";
  usernameInput.value = "";
  passwordInput.value = "";
  chatMessages = [{ user: "System", text: "Welcome back!", time: new Date(), type: "system" }];
  saveChat();
});

// Friends popup close on escape
document.addEventListener("keydown", e => {
  if (e.key === "Escape") {
    const popup = document.getElementById("friend-popup");
    if (popup && popup.style.display === "flex") popup.style.display = "none";
  }
});

// Initial chat render
renderChat();
updateChatScroll = () => { setTimeout(() => { const chat = document.getElementById("chat-container"); if (chat) chat.scrollTop = chat.scrollHeight; }, 100); };

// ==== Auto-focus login input ====
usernameInput.focus();