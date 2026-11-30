// ==========================================
// FIREBASE CONFIGURATION
// ==========================================
const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT_ID.appspot.com",
  messagingSenderId: "YOUR_SENDER_ID",
  appId: "YOUR_APP_ID"
};
// Initialize Firebase
let app;
let auth;
let db;
let isFirebaseReady = false;

try {
  app = firebase.initializeApp(firebaseConfig);
  auth = firebase.auth();
  db = firebase.firestore();
  if (firebaseConfig.apiKey === "YOUR_API_KEY" || firebaseConfig.apiKey.includes("YOUR_")) {
    console.warn("Firebase config has placeholder values - using mock authentication");
    isFirebaseReady = false;
  } else {
    isFirebaseReady = true;
  }
} catch (e) {
  console.error("Firebase initialization error:", e);
  isFirebaseReady = false;
}

// Mock user data for when Firebase isn't available
const mockUser = {
  uid: "mock_user_123",
  displayName: "GamerPro",
  email: "gamerpro@example.com",
  photoURL: "https://static.steamstatic.com/public/images/msg_steam.png"
};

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

// Playtime display
const playtimeDisplay = document.getElementById("playtime-display");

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
    storeUrl: "#",
    onPlay: startPlaytimeTracker
  },
  {
    id: 2,
    title: "Realm Clash",
    genre: "Strategy",
    players: "2-8",
    image: "https://static.steamstatic.com/appheader/568/pic_456.jpg",
    storeUrl: "#",
    onPlay: startPlaytimeTracker
  },
  {
    id: 3,
    title: "Galaxy Runner",
    genre: "Racing",
    players: "1",
    image: "https://static.steamstatic.com/appheader/568/pic_789.jpg",
    storeUrl: "#",
    onPlay: startPlaytimeTracker
  },
  {
    id: 4,
    title: "Fantasy Wars",
    genre: "RPG",
    players: "1-4",
    image: "https://static.steamstatic.com/appheader/568/pic_321.jpg",
    storeUrl: "#",
    onPlay: startPlaytimeTracker
  },
  {
    id: 5,
    title: "Mystic Valley",
    genre: "Adventure",
    players: "1",
    image: "https://static.steamstatic.com/appheader/568/pic_654.jpg",
    storeUrl: "#",
    onPlay: startPlaytimeTracker
  },
  {
    id: 6,
    title: "Neon Drift",
    genre: "Racing",
    players: "1-2",
    image: "https://static.steamstatic.com/appheader/568/pic_987.jpg",
    storeUrl: "#",
    onPlay: startPlaytimeTracker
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
// SHOP ITEMS (custom gifs and profile deco)
// ==========================================
const shopItems = [
  {
    id: 1,
    name: "Custom Gif Banner",
    price: 1200,
    image: "https://via.placeholder.com/300/FF0000/FFFFFF?text=Custom+Gif+Banner",
    description: "A custom animated banner for your profile",
    category: "banner"
  },
  {
    id: 2,
    name: "Profile Deco",
    price: 600,
    image: "https://via.placeholder.com/300/00FF00/000000?text=Profile+Deco",
    description: "A decorative border for your profile",
    category: "deco"
  }
];

// ==========================================
// PLAYTIME REWARD SETTINGS
// ==========================================
const REWARD_INTERVAL_MS = 10 * 60 * 1000; // 10 minutes
const REWARD_AMOUNT = 20; // 20 coins

// ==========================================
// LOCALSTORAGE KEYS
// ==========================================
const CHAT_KEY = "gamesite_chat_messages";
const USER_DATA_KEY = "gamesite_user_data";

// ==========================================
// FIREBASE AUTH STATE OBSERVER WITH MOCK FALLBACK
// ==========================================
function getAuth() {
  return isFirebaseReady ? auth : { currentUser: mockUser };
}

function getFirestore() {
  return isFirebaseReady ? db : { collection: () => ({
    orderBy: () => ({ onSnapshot: () => {} }),
    doc: () => ({
      get: () => Promise.resolve({ exists: true, data: () => ({}) }),
      set: () => Promise.resolve(),
      update: () => Promise.resolve(),
      delete: () => Promise.resolve()
    }),
    add: () => Promise.resolve({ id: "mock", get: () => Promise.resolve({ data: () => {} }) })
  }) });
}

authStateChangedListener();

function authStateChangedListener() {
  const currentUser = getAuth().currentUser;
  
  if (currentUser) {
    loginScreen.style.display = "none";
    loadingScreen.style.display = "block";

    const userDisplayName = isFirebaseReady && auth.currentUser ? auth.currentUser.displayName : mockUser.displayName;
    const userPhotoURL = isFirebaseReady && auth.currentUser ? auth.currentUser.photoURL : mockUser.photoURL;

    accountAvatar.src = userPhotoURL;
    accountName.textContent = userDisplayName;
    topAvatar.src = userPhotoURL;
    topName.textContent = userDisplayName;

    setTimeout(() => {
      loadingScreen.style.display = "none";
      mainApp.style.display = "block";
      initUserInterface();

      renderFriends();
      renderGames(sampleGames);
    }, 1500);
  } else {
    if (!isFirebaseReady) {
      setTimeout(() => {
        loginScreen.style.display = "none";
        loadingScreen.style.display = "block";

        accountAvatar.src = mockUser.photoURL;
        accountName.textContent = mockUser.displayName;
        topAvatar.src = mockUser.photoURL;
        topName.textContent = mockUser.displayName;

        setTimeout(() => {
          loadingScreen.style.display = "none";
          mainApp.style.display = "block";
          initUserInterface();
          renderFriends();
          renderGames(sampleGames);
        }, 1500);
      }, 1000);
    } else {
      loginScreen.style.display = "block";
      mainApp.style.display = "none";
    }
  }
}
setTimeout(authStateChangedListener, 500);

// ==========================================
// INITIALIZE USER INTERFACE
// ==========================================
function initUserInterface() {
  const userData = getUserData();
  profileAvatar.src = userData.photoURL || "https://static.steamstatic.com/public/images/msg_steam.png";
  profileName.textContent = userData.displayName || "YourName";
  profileCoins.textContent = `Coins: ${userData.coins || 0}`;

  updateNavState();
  renderProfileContent(userData);
  loadShopItems();
  renderAchievements(userData.achievements || []);

  // Set playtime display event listeners
  setupPlaytimeUI();
}

// ==========================================
// GET USER DATA FROM FIRESTORE OR MOCK/LOCALSTORAGE
// ==========================================
function getUserData() {
  if (isFirebaseReady) {
    const userDoc = usersCollection.doc(auth.currentUser.uid);
    // Try to get from Firestore, fallback to localStorage
    return new Promise((resolve) => {
      userDoc.get().then(doc => {
        if (doc.exists) {
          resolve({
            displayName: doc.data().displayName,
            coins: doc.data().coins,
            purchasedCosmetics: doc.data().purchasedCosmetics || [],
            achievements: doc.data().achievements || [],
            playTime: doc.data().playTime || 0
          });
        } else {
          // Create new user doc
          const defaultData = {
            displayName: auth.currentUser.displayName,
            coins: 0,
            purchasedCosmetics: [],
            achievements: [],
            playTime: 0
          };
          userDoc.set(defaultData);
          resolve(defaultData);
        }
      }).catch(() => {
        // Fallback to localStorage
        const lsData = JSON.parse(localStorage.getItem(USER_DATA_KEY) || "{}");
        resolve({
          displayName: lsData.displayName || auth.currentUser.displayName,
          coins: lsData.coins || 0,
          purchasedCosmetics: lsData.purchasedCosmetics || [],
          achievements: lsData.achievements || [],
          playTime: lsData.playTime || 0
        });
      });
    });
  } else {
    // Use mock or localStorage
    const lsData = JSON.parse(localStorage.getItem(USER_DATA_KEY) || "{}");
    return {
      displayName: lsData.displayName || mockUser.displayName,
      coins: lsData.coins || 150, // default 150 for demo
      purchasedCosmetics: lsData.purchasedCosmetics || [],
      achievements: lsData.achievements || [],
      playTime: lsData.playTime || 0
    };
  }
}

// ==========================================
// UPDATE NAVIGATION STATE
// ==========================================
function updateNavState() {}

// ==========================================
// RENDER PROFILE CONTENT
// ==========================================
function renderProfileContent(userData) {
  const coins = userData.coins || 0;
  const purchased = userData.purchasedCosmetics || [];

  let html = `
    <p style="margin-bottom:1rem;color:var(--steam-muted);">Your Profile</p>
    <p style="margin-bottom:0.5rem;">Coins: <span style="color:var(--steam-accent);">${coins}</span></p>
    <div style="margin-top:1rem;">
      <button class="btn-small" onclick="openShopModal()">Visit Shop</button>
      <button class="btn-small" style="margin-left:1rem;" onclick="openAchievementsModal()">View Achievements</button>
    </div>
    <div id="playtime-info" style="margin-top:1rem; font-size:0.85rem; color:var(--steam-muted);">
      Playtime: tracking active...
    </div>
  `;

  profileContent.innerHTML = html;
  updatePlaytimeDisplay(userData.playTime);
}

// ==========================================
// UPDATE NAVIGATION SECTION VISIBILITY
// ==========================================
function updateNavSection(sectionKey) {
  Object.values(sectionMap).forEach(s => s.style.display = "none");
  if (sectionMap[sectionKey]) sectionMap[sectionKey].style.display = "block";

  navItems.forEach(item => item.classList.remove("active"));
  const activeNav = document.querySelector(`.nav-item[data-section="${sectionKey}"]`);
  if (activeNav) activeNav.classList.add("active");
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
    // Add play button
    card.innerHTML = `
      <img src="${g.image}" alt="${g.title}">
      <h3>${g.title}</h3>
      <span>${g.players}</span>
      <a href="${g.storeUrl}" class="play-btn" target="_blank">Add to Library</a>
      <button class="start-play-btn" style="position:absolute;bottom:0;left:0;width:100%;padding:0.4rem;background:#2ecc71;color:#fff;border:none;border-radius:0 0 4px 4px;font-size:0.6rem;">Start Play</button>
    `;
    // Add event listener to the start play button
    const startPlayBtn = card.querySelector(".start-play-btn");
    if (startPlayBtn) {
      startPlayBtn.addEventListener("click", (e) => {
        e.stopPropagation(); // prevent card click
        g.onPlay(g);
      });
    } else {
      // fallback add to library
      card.querySelector(".play-btn").addEventListener("click", (e) => {
        e.preventDefault();
        if (g.storeUrl && g.storeUrl !== "#") {
          window.open(g.storeUrl, "_blank");
        } else {
          alert(`${g.title} added to your library!`);
        }
      });
    }
    gameGrid.appendChild(card);
  });
}

// ==========================================
// START PLAYTIME TRACKER
// ==========================================
let activePlaytimeTimer = null;
let totalPlayTimeMs = 0; // cumulative play time in ms

function startPlaytimeTracker(game) {
  // Show playtime display
  playtimeDisplay.textContent = `Playing: ${game.title}`;
  playtimeDisplay.style.display = "block";
  playtimeDisplay.classList.add("playing");

  // Start a timer that tracks this session
  const sessionStart = Date.now();
  
  // Clear any existing timer
  if (activePlaytimeTimer) {
    clearInterval(activePlaytimeTimer);
  }

  // Add reward every 10 minutes of continuous play
  activePlaytimeTimer = setInterval(() => {
    const elapsed = Date.now() - sessionStart + totalPlayTimeMs;
    const minutesElapsed = elapsed / 60000;
    
    if (minutesElapsed >= 10) {
      // Give reward
      givePlaytimeReward();
      // Reset session timer but keep cumulative
      totalPlayTimeMs = 0; // reset since we just rewarded
      sessionStart = Date.now(); // reset start time
    } else {
      // Update display with minutes until next reward
      const minutesUntil = 10 - Math.floor(minutesElapsed);
      playtimeDisplay.textContent = `Playing: ${game.title} - reward in ${minutesUntil}min`;
    }
  }, 30000); // check every 30 seconds

  // Also update display every second
  let secondsElapsed = 0;
  const displayInterval = setInterval(() => {
    secondsElapsed++;
    const mins = Math.floor(secondsElapsed / 60);
    playtimeDisplay.textContent = `Playing: ${game.title} - ${mins}min played`;
    
    // Stop after 10 minutes for demo (remove setTimeout)
    if (mins >= 10) {
      clearInterval(displayInterval);
      givePlaytimeReward();
      clearInterval(activePlaytimeTimer);
      playtimeDisplay.style.display = "none";
      playtimeDisplay.classList.remove("playing");
    }
  }, 1000);
}

// ==========================================
// GIVE PLAYTIME REWARD
// ==========================================
function givePlaytimeReward() {
  // Hide playtime display
  playtimeDisplay.style.display = "none";
  playtimeDisplay.classList.remove("playing");
  
  // Update user's coin balance
  const userData = getUserData();
  const currentCoins = userData.coins || 0;
  const newCoins = currentCoins + REWARD_AMOUNT;
  
  // Save to Firestore or localStorage
  if (isFirebaseReady) {
    usersCollection.doc(auth.currentUser.uid).update({ coins: newCoins });
  } else {
    localStorage.setItem(USER_DATA_KEY, JSON.stringify({
      coins: newCoins,
      displayName: getUserData().displayName,
      purchasedCosmetics: getUserData().purchasedCosmetics,
      achievements: getUserData().achievements,
      playTime: (getUserData().playTime || 0) + REWARD_AMOUNT // give extra playtime credit
    }));
  }
  
  // Show notification
  alert(`+${REWARD_AMOUNT} coins earned for playing! Your balance is now ${newCoins} coins.`);
  
  // Refresh UI
  initUserInterface();
}

// ==========================================
// SETUP PLAYTIME UI
// ==========================================
function setupPlaytimeUI() {
  // Add playtime display to page if not exists
  if (!playtimeDisplay) {
    const div = document.createElement('div');
    div.id = "playtime-display";
    div.textContent = "No game playing";
    document.body.appendChild(div);
  }
}

// ==========================================
// CHAT SETUP WITH FALLBACK
// ==========================================
function setupChatListener() {
  const uid = getAuth().currentUser.uid;

  if (isFirebaseReady) {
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
    // Return unsubscribe function for cleanup later
    return unsubscribe;
  }

  // Fallback: use preloaded messages
  chatMessages.innerHTML = `
    <div class="message system">
      <span>Welcome to GameSite Chat!</span>
    </div>
    <div class="message user">
      <span class="user">You</span>
      <span class="text" style="color:var(--steam-text);">Hey! This is a Discord‑style chat preview.</span>
      <span class="time" style="color:var(--steam-muted);font-size:0.7rem;">10:00</span>
    </div>
    <div class="message user">
      <span class="user">Alex</span>
      <span class="text" style="color:var(--steam-text);">Cool, looks like Steam!</span>
      <span class="time" style="color:var(--steam-muted);font-size:0.7rem;">10:02</span>
    </div>
  `;
}

// ==========================================
// SEND CHAT MESSAGE
// ==========================================
function sendChatMessage() {
  const text = chatInput.value.trim();
  if (!text) return;

  const uid = getAuth().currentUser.uid;
  const now = new Date();

  chatCollection.add({
    user: auth.currentUser.displayName || "You",
    text,
    timestamp: firebase.firestore.FieldValue.serverTimestamp()
  });

  chatMessages.unshift({
    user: auth.currentUser.displayName || "You",
    text,
    time: now,
    type: "user"
  });

  saveChat();
  renderChatMessages();
  chatInput.value = "";
  updateChatScroll();
}

// Helper: newline to br
function nl2br(str) { return str.replace(/\n/g, '<br>'); }

// Render chat messages from the array
function renderChatMessages() {
  chatMessages.innerHTML = "";
  // Show last 10 messages or so
  const recent = chatMessages.slice ? chatMessages.slice(0, 10) : chatMessages;
  
  recent.forEach(msg => {
    const div = document.createElement("div");
    div.className = `message ${msg.user === "You" ? "message" : "message system"}`;
    const username = msg.user !== "System" ? msg.user : "System";
    const isSystem = msg.user === "System";
    const textColor = isSystem ? "var(--steam-muted)" : "var(--steam-text)";
    div.innerHTML = `
      ${isSystem ? `` : `<span class="user">${username}</span>`}
      <span class="text" style="color:${textColor}">${nl2br(msg.text)}</span>
      <span class="time" style="color:var(--steam-muted);font-size:0.7rem;">${msg.time.toLocaleTimeString()}</span>
    `;
    chatMessages.appendChild(div);
  });
  chatMessages.scrollTop = chatMessages.scrollHeight;
}

// ==========================================
// ACHIEVEMENTS RENDER
// ==========================================
function renderAchievements(userAchievements) {
  achievementsList.innerHTML = "";
  const sampleAchievements = [
    { id: "first_game", title: "First Game", description: "Add your first game to library", requirement: 1, completed: userAchievements.includes("first_game") },
    { id: "chat_10", title: "Chatty", description: "Send 10 messages in chat", requirement: 10, completed: userAchievements.includes("chat_10") },
    { id: "shopper", title: "Shopper", description: "Purchase a cosmetic item", requirement: 1, completed: userAchievements.includes("shopper") },
    { id: "playtime_10m", title: "Dedicated Player", description: "Earn 20 coins by playing 10 minutes", requirement: 10, completed: userAchievements.includes("playtime_10m") }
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
  const userData = getUserData();
  renderAchievements(userData.achievements || []);
}

function openShopModal() {
  shopModal.style.display = "block";
  loadShopItems();
}

function loadShopItems() {
  const userData = getUserData();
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
      <p class="description">${item.description}</p>
      ${purchased.includes(item.id) ? `<span class="owned">Owned</span>` : `<button class="buy-btn" data-id="${item.id}">Buy</button>`}
    `;
    shopList.appendChild(itemDiv);
  });

  // Add buy button event listeners (delegated)
  const shopContainer = document.getElementById("shop-list");
  if (shopContainer) {
    shopContainer.addEventListener("click", async (e) => {
      const buyBtn = e.target.closest(".buy-btn");
      if (!buyBtn) return;
      
      const itemId = parseInt(buyBtn.getAttribute("data-id"));
      const item = shopItems.find(i => i.id === itemId);
      if (!item) return;

      const userData = await getUserData();
      const currentCoins = userData.coins;

      if (currentCoins < item.price) {
        purchaseResult.textContent = "Not enough coins!";
        purchaseResult.style.color = "var(--error-red)";
        return;
      }

      // Deduct coins and mark as purchased
      const newCoins = currentCoins - item.price;
      const newPurchased = [...userData.purchasedCosmetics, item.id];

      // Save to Firestore or localStorage
      if (isFirebaseReady) {
        await usersCollection.doc(auth.currentUser.uid).update({
          coins: newCoins,
          purchasedCosmetics: newPurchased
        });
      } else {
        localStorage.setItem(USER_DATA_KEY, JSON.stringify({
          coins: newCoins,
          displayName: userData.displayName,
          purchasedCosmetics: newPurchased,
          achievements: userData.achievements,
          playTime: userData.playTime
        }));
      }

      // Refresh shop modal
      loadShopItems();
      purchaseResult.textContent = `Purchased ${item.name}!`;
      purchaseResult.style.color = "var(--success-green)";
      
      // Update achievements
      const userAchievements = userData.achievements || [];
      if (!userAchievements.includes("shopper")) {
        userAchievements.push("shopper");
        // Could also update Firestore here
      }
    });
  }
}

// ==========================================
// EVENT LISTENERS
// ==========================================

// Login form
loginForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const username = document.getElementById("login-username").value.trim();
  const password = document.getElementById("login-password").value.trim();

  if (!isFirebaseReady) {
    // Mock login - proceed automatically
    loginScreen.style.display = "none";
    loadingScreen.style.display = "block";

    accountAvatar.src = "https://static.steamstatic.com/public/images/msg_steam.png";
    accountName.textContent = username;
    topAvatar.src = "https://static.steamstatic.com/public/images/msg_steam.png";
    topName.textContent = username;

    setTimeout(() => {
      loadingScreen.style.display = "none";
      mainApp.style.display = "block";
      initUserInterface();
      renderFriends();
      renderGames(sampleGames);
    }, 1500);
    return;
  }

  try {
    await auth.signInWithEmailAndPassword(username, password);
  } catch (error) {
    authError.style.display = "block";
    authError.textContent = error.message;
    setTimeout(() => authError.style.display = "none", 3000);
  }
});

// Signup link
signupLink.addEventListener("click", (e) => {
  e.preventDefault();
  if (!isFirebaseReady) {
    alert("Sign-up enabled after Firebase configuration. For demo, login with any username.");
    return;
  }
  alert("Sign-up ready after Firebase configuration");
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
  mainApp.style.display = "none";
  loginScreen.style.display = "block";
  usernameInput.value = "";
  passwordInput.value = "";
  chatMessages = [{ user: "System", text: "Welcome back!", time: new Date(), type: "system" }];
  if (activePlaytimeTimer) {
    clearInterval(activePlaytimeTimer);
    activePlaytimeTimer = null;
    totalPlayTimeMs = 0;
    playtimeDisplay.style.display = "none";
    playtimeDisplay.classList.remove("playing");
  }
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

// Initialize chat on page load
(() => {
  const now = new Date();
  chatMessages.innerHTML = `
    <div class="message system">
      <span>Welcome to GameSite Chat!</span>
    </div>
    <div class="message user">
      <span class="user">You</span>
      <span class="text" style="color:var(--steam-text);">Hey! This is a Discord‑style chat preview.</span>
      <span class="time" style="color:var(--steam-muted);font-size:0.7rem;">10:00</span>
    </div>
    <div class="message user">
      <span class="user">Alex</span>
      <span class="text" style="color:var(--steam-text);">Cool, looks like Steam!</span>
      <span class="time" style="color:var(--steam-muted);font-size:0.7rem;">10:02</span>
    </div>
  `;
})();