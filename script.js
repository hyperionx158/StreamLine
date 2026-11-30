// ==========================================
// FIREBASE CONFIGURATION
// ==========================================
// TODO: Replace with your Firebase project configuration
const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT_ID.appspot.com",
  messagingSenderId: "YOUR_SENDER_ID",
  appId: "YOUR_APP_ID"
};
// Initialize Firebase
firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();
const db = firebase.firestore();

// ==========================================
// DOM ELEMENTS
// ==========================================
const loginScreen = document.getElementById("login-screen");
const loadingScreen = document.getElementById("loading-screen");
const mainApp = document.getElementById("main-app");

const loginForm = document.getElementById("login-form");
const signupLink = document.getElementById("signup-link");
const authError = document.getElementById("auth-error");

const accountAvatar = document.getElementById("account-avatar");
const accountName = document.getElementById("account-name");
const topAvatar = document.getElementById("top-avatar");
const topName = document.getElementById("top-name");

// Nav links
const navItems = document.querySelectorAll(".nav-item");
const sectionMap = {
  store: document.getElementById("store-section"),
  library: document.getElementById("library-section"),
  community: document.getElementById("chat-section"),
  profile: document.getElementById("profile-section")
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

// Profile elements
const profileSection = document.getElementById("profile-section");
const profileAvatar = document.getElementById("profile-avatar");
const profileName = document.getElementById("profile-name");
const profileCoins = document.getElementById("profile-coins");
const profileTabs = document.querySelectorAll(".profile-tabs button");
const profileContent = document.getElementById("profile-content");

// Achievements modal
const achievementsModal = document.getElementById("achievements-modal");
const achievementsList = document.getElementById("achievements-list");
const modalClose = achievementsModal ? achievementsModal.querySelector(".modal-close") : null;

// Shop modal
const shopModal = document.getElementById("shop-modal");
const shopList = document.getElementById("shop-list");
const purchaseResult = document.getElementById("purchase-result");
const shopModalClose = shopModal ? shopModal.querySelector(".modal-close") : null;

// ==========================================
// FIRESTORE COLLECTIONS REFERENCE
// ==========================================
const usersCollection = db.collection("users");
const chatCollection = db.collection("chat");

// ==========================================
// SAMPLE GAME DATA
// ==========================================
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

// ==========================================
// SAMPLE FRIENDS DATA
// ==========================================
const friends = [
  { id: 1, name: "Alex", avatar: "https://static.steamstatic.com/public/images/friends/ava_01.jpg", status: "online", game: "Counter-Strike 2" },
  { id: 2, name: "Sam", avatar: "https://static.steamstatic.com/public/images/friends/ava_02.jpg", status: "offline", game: null },
  { id: 3, name: "Riley", avatar: "https://static.steamstatic.com/public/images/friends/ava_03.jpg", status: "online", game: "Apex Legends" },
  { id: 4, name: "Jordan", avatar: "https://static.steamstatic.com/public/images/friends/ava_04.jpg", status: "online", game: "VALORANT" }
];

// ==========================================
// COSMETIC SHOP DATA (items available for purchase)
// ==========================================
const shopItems = [
  { id: 1, name: "Red Avatar Frame", price: 50, image: "https://via.placeholder.com/80/FF0000/FFFFFF?text=Red", unlocked: false },
  { id: 2, name: "Blue Avatar Frame", price: 50, image: "https://via.placeholder.com/80/0000FF/FFFFFF?text=Blue", unlocked: false },
  { id: 3, name: "Gold Avatar Frame", price: 150, image: "https://via.placeholder.com/80/FFD700/000000?text=Gold", unlocked: false },
  { id: 4, name: "Dark Theme", price: 75, image: "https://via.placeholder.com/80/2C2C2C/FFFFFF?text=Dark", unlocked: false },
  { id: 5, name: "Discord Status", price: 100, image: "https://via.placeholder.com/80/6A0DAD/FFFFFF?text=Discord", unlocked: false }
];

// ==========================================
// LOCALSTORAGE FOR CHAT (fallback)
// ==========================================
const CHAT_KEY = "gamesite_chat_messages";

// ==========================================
// FIREBASE AUTH STATE OBSERVER
// ==========================================
auth.onAuthStateChanged(async (user) => {
  if (user) {
    // User is logged in
    loginScreen.style.display = "none";
    loadingScreen.style.display = "block";

    // Set account info
    accountAvatar.src = user.photoURL || "https://static.steamstatic.com/public/images/msg_steam.png";
    accountName.textContent = user.displayName || user.email.split("@")[0];
    topAvatar.src = user.photoURL || "https://static.steamstatic.com/public/images/msg_steam.png";
    topName.textContent = user.displayName || "YourName";

    // Fetch or create user document in Firestore
    const userDoc = await usersCollection.doc(user.uid).get();
    if (!userDoc.exists) {
      // Create new user document with default values
      const defaultData = {
        displayName: user.displayName || user.email.split("@")[0],
        email: user.email,
        coins: 0,                       // Starting currency
        purchasedCosmetics: [],         // IDs of owned cosmetics
        achievements: []                // Array of achieved IDs
      };
      await usersCollection.doc(user.uid).set(defaultData);
      console.log("New user document created");
    }

    // After a short delay, show main app and set up everything
    setTimeout(() => {
      loadingScreen.style.display = "none";
      mainApp.style.display = "block";

      // Initialize UI with user data
      initUserInterface(userDoc.data());

      // Set up real-time chat listener
      setupChatListener(user.uid);

      // Render friends and games
      renderFriends();
      renderGames(sampleGames);
    }, 1500);
  } else {
    // User is logged out
    mainApp.style.display = "none";
    loadingScreen.style.display = "none";
    loginScreen.style.display = "block";
    usernameInput.value = "";
    passwordInput.value = "";
    chatMessages.innerHTML = "";
  }
});

// ==========================================
// INITIALIZE USER INTERFACE
// ==========================================
function initUserInterface(userData) {
  // Update profile sidebar
  profileAvatar.src = userData.photoURL || "https://static.steamstatic.com/public/images/msg_steam.png";
  profileName.textContent = userData.displayName || "YourName";
  profileCoins.textContent = `Coins: ${userData.coins}`;

  // Show/hide sections based on nav selection
  updateNavState();

  // Render profile content
  renderProfileContent(userData);

  // Update nav active state
  navItems.forEach(item => item.classList.remove("active"));
  // We'll set active in updateNavSection
}

// ==========================================
// UPDATE NAVIGATION SECTION VISIBILITY
// ==========================================
function updateNavSection(sectionKey) {
  // Hide all sections
  Object.values(sectionMap).forEach(s => s.style.display = "none");
  // Show selected
  if (sectionMap[sectionKey]) sectionMap[sectionKey].style.display = "block";

  // Update nav item active states
  navItems.forEach(item => item.classList.remove("active"));
  const activeNav = document.querySelector(`.nav-item[data-section="${sectionKey}"]`);
  if (activeNav) activeNav.classList.add("active");
}

// ==========================================
// RENDER PROFILE CONTENT
// ==========================================
function renderProfileContent(userData) {
  const coins = userData.coins || 0;
  const purchased = userData.purchasedCosmetics || [];

  // Build profile info HTML
  let html = `
    <p style="margin-bottom:1rem;color:var(--steam-muted);">Your Profile</p>
    <p style="margin-bottom:0.5rem;">Coins: <span style="color:var(--steam-accent);">${coins}</span></p>
    <div style="margin-top:1rem;">
      <button class="btn-small" onclick="openShopModal()">Visit Shop</button>
      <button class="btn-small" style="margin-left:1rem;" onclick="openAchievementsModal()">View Achievements</button>
    </div>
  `;

  profileContent.innerHTML = html;
}

// ==========================================
// UPDATE NAV STATE (call when section changes)
// ==========================================
function updateNavState() {
  // This is called after auth; nav active state set per section click
}

// ==========================================
// FRIENDS RENDER
// ==========================================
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

  // Update popup content
  const popupContent = document.querySelector(".friend-popup .popup-header");
  if (popupContent) {
    popupContent.innerHTML = `
      <img src="${friend.avatar}" alt="${friend.name}" class="popup-avatar">
      <span class="popup-name">${friend.name}</span>
    `;
  }
  const popupStatus = document.querySelector(".friend-popup .popup-status");
  if (popupStatus) popupStatus.className = `popup-status ${friend.status}`;
  const popupGame = document.getElementById("popup-game-name");
  if (popupGame) popupGame.textContent = friend.game || "—";
}

// ==========================================
// GAMES RENDER
// ==========================================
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
        // Optionally add to Firestore library list
        alert(`${g.title} added to your library!`);
      }
    });
    gameGrid.appendChild(card);
  });
}

// ==========================================
// CHAT SETUP WITH FIRESTORE REAL-TIME
// ==========================================
function setupChatListener(uid) {
  // Real-time listener for chat messages
  const unsubscribe = chatCollection.orderBy("timestamp", "asc").onSnapshot((snapshot) => {
    chatMessages.innerHTML = "";
    snapshot.docChanges().forEach((change) => {
      if (change.type === "added") {
        const msg = change.doc.data();
        const div = document.createElement("div");
        div.className = `message ${msg.user === uid ? "message" : "message system"}`;
        const username = msg.user === uid ? "You" : "System";
        const isSystem = msg.user !== uid;
        const textColor = isSystem ? "var(--steam-muted)" : "var(--steam-text)";
        div.innerHTML = `
          ${isSystem ? `` : `<span class="user">${username}</span>`}
          <span class="text" style="color:${textColor}">${nl2br(msg.text)}</span>
          <span class="time" style="color:var(--steam-muted);font-size:0.7rem;">${msg.time.toDate().toLocaleTimeString()}</span>
        `;
        chatMessages.appendChild(div);
      }
    });
    // Scroll to bottom
    chatMessages.scrollTop = chatMessages.scrollHeight;
  });

  // Store initial system message if chat is empty
  const initialSnapshot = await chatCollection.limit(1).get();
  if (initialSnapshot.empty) {
    await chatCollection.add({
      user: "System",
      text: "Welcome to GameSite Chat!",
      timestamp: firebase.firestore.FieldValue.serverTimestamp()
    });
  }
}

// ==========================================
// SEND CHAT MESSAGE
// ==========================================
function sendChatMessage() {
  const text = chatInput.value.trim();
  if (!text) return;

  const uid = auth.currentUser.uid;
  const now = new Date();

  chatCollection.add({
    user: auth.currentUser.displayName || "You",
    text,
    timestamp: firebase.firestore.FieldValue.serverTimestamp()
  });

  chatInput.value = "";
}

// Helper: newline to br
function nl2br(str) { return str.replace(/\n/g, '<br>'); }

// ==========================================
// ACHIEVEMENTS RENDER
// ==========================================
function renderAchievements(userAchievements) {
  achievementsList.innerHTML = "";
  // Sample achievements - in a real app, these would come from Firestore
  const sampleAchievements = [
    { id: "first_game", title: "First Game", description: "Add your first game to library", requirement: 1, completed: userAchievements.includes("first_game") },
    { id: "chat_10", title: "Chatty", description: "Send 10 messages in chat", requirement: 10, completed: userAchievements.includes("chat_10") },
    { id: "shopper", title: "Shopper", description: "Purchase a cosmetic item", requirement: 1, completed: userAchievements.includes("shopper") }
  ];

  sampleAchievements.forEach(ach => {
    const div = document.createElement("div");
    div.className = `achievement-card ${ach.completed ? "completed" : "incomplete"}`;
    div.innerHTML = `
      <h4>${ach.title}</h4>
      <p>${ach.description}</p>
      <p class="status">${ach.completed ? "Completed!" : `${ach.requirement} required`}</p>
    `;
    achievementsList.appendChild(div);
  });
}

// ==========================================
// OPEN/MODAL FUNCTIONS
// ==========================================
function openAchievementsModal() {
  achievementsModal.style.display = "block";
  // Fetch user achievements from Firestore
  const uid = auth.currentUser.uid;
  usersCollection.doc(uid).get().then(doc => {
    if (doc.exists) {
      renderAchievements(doc.data().achievements || []);
    }
  });
}

function openShopModal() {
  shopModal.style.display = "block";
  loadShopItems();
}

function loadShopItems() {
  const uid = auth.currentUser.uid;
  usersCollection.doc(uid).get().then(doc => {
    if (doc.exists) {
      const userData = doc.data();
      const coins = userData.coins || 0;
      const purchased = userData.purchasedCosmetics || [];

      shopList.innerHTML = "";
      shopItems.forEach(item => {
        const itemDiv = document.createElement("div");
        itemDiv.className = `shop-item ${purchased.includes(item.id) ? "owned" : ""}`;
        itemDiv.innerHTML = `
          <img src="${item.image}" alt="${item.name}">
          <h4>${item.name}</h4>
          <p class="price">${item.price} coins</p>
          ${purchased.includes(item.id) ? `<span class="owned">Owned</span>` : `<button class="buy-btn" data-id="${item.id}">Buy</button>`}
        `;
        shopList.appendChild(itemDiv);
      });

      // Add buy button event listeners
      document.querySelectorAll(".buy-btn").forEach(btn => {
        btn.addEventListener("click", async (e) => {
          const itemId = btn.getAttribute("data-id");
          const item = shopItems.find(i => i.id == itemId);
          if (!item) return;

          const userDoc = await usersCollection.doc(uid).get();
          const userData = userDoc.data();
          const currentCoins = userData.coins || 0;

          if (currentCoins < item.price) {
            purchaseResult.textContent = "Not enough coins!";
            purchaseResult.style.color = "var(--error-red)";
            return;
          }

          // Deduct coins and mark as purchased
          await usersCollection.doc(uid).update({
            coins: currentCoins - item.price,
            purchasedCosmetics: [...(userData.purchasedCosmetics || []), item.id]
          });

          // Refresh shop modal
          loadShopItems();
          purchaseResult.textContent = `Purchased ${item.name}!`;
          purchaseResult.style.color = "var(--success-green)";
        });
      });
    }
  });
}

// ==========================================
// EVENT LISTENERS
// ==========================================

// Login form
loginForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const username = document.getElementById("login-username").value.trim();
  const password = document.getElementById("login-password").value.trim();

  try {
    await auth.signInWithEmailAndPassword(username, password);
  } catch (error) {
    authError.style.display = "block";
    authError.textContent = error.message;
    setTimeout(() => authError.style.display = "none", 3000);
  }
});

// Signup link - redirect to simple sign-up or just hide/show
signupLink.addEventListener("click", (e) => {
  e.preventDefault();
  // For now, just show an alert; you can implement real sign-up with Firebase Auth
  alert("Sign-up functionality can be implemented using Firebase Auth createUserWithEmailAndPassword");
});

// Nav item clicks
navItems.forEach(item => {
  item.addEventListener("click", (e) => {
    e.preventDefault();
    navItems.forEach(i => i.classList.remove("active"));
    item.classList.add("active");
    const section = item.dataset.section;
    updateNavSection(section);
  });
});

// Library section click
document.querySelector('.nav-item[data-section="library"]').addEventListener("click", (e) => {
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
    // Also trigger the store section click
    document.querySelector('.nav-item[data-section="store"]').click();
  });
}

// Send chat message
if (chatSend) {
  chatSend.addEventListener("click", sendChatMessage);
}
chatInput.addEventListener("keypress", (e) => {
  if (e.key === "Enter") sendChatMessage();
});

// Logout
document.getElementById("logout-btn").addEventListener("click", (e) => {
  e.preventDefault();
  auth.signOut().then(() => {
    // Sign-out successful, state change handled by onAuthStateChanged
  });
});

// Modal closes
if (modalClose) {
  modalClose.addEventListener("click", () => {
    achievementsModal.style.display = "none";
  });
}
if (shopModalClose) {
  shopModalClose.addEventListener("click", () => {
    shopModal.style.display = "none";
  });
}
// Close modals on outside click
window.addEventListener("click", (e) => {
  if (e.target === achievementsModal) {
    achievementsModal.style.display = "none";
  }
  if (e.target === shopModal) {
    shopModal.style.display = "none";
  }
});

// ==========================================
// INITIAL RENDER
// ==========================================

// Initialize chat on page load (will be overridden by Firebase listener)
(() => {
  const now = new Date();
  chatMessages.innerHTML = `
    <div class="message system">
      <span>Welcome to GameSite Chat!</span>
    </div>
  `;
})();