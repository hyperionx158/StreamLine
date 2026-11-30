/* ==== Friends Data (simulate) ==== */
const friends = [
  { id: 1, name: "Alex", avatar: "https://static.steamstatic.com/public/images/friends/ava_01.jpg", status: "online", game: "Counter-Strike 2" },
  { id: 2, name: "Sam", avatar: "https://static.steamstatic.com/public/images/friends/ava_02.jpg", status: "offline", game: null },
  { id: 3, name: "Riley", avatar: "https://static.steamstatic.com/public/images/friends/ava_03.jpg", status: "online", game: "Apex Legends" },
  { id: 4, name: "Jordan", avatar: "https://static.steamstatic.com/public/images/friends/ava_04.jpg", status: "online", game: "VALORANT" },
];

/* ==== Render Friends List ==== */
function renderFriendsList() {
  const container = document.getElementById("friends-list");
  container.innerHTML = "";
  friends.forEach(f => {
    const el = document.createElement("div");
    el.className = `friend-item friend-${f.status}`;
    el.innerHTML = `
      <img src="${f.avatar}" alt="${f.name}" style="width:28px;height:28px;border-radius:4px;margin-right:0.6rem;">
      <span>${f.name}</span>
    `;
    el.addEventListener("click", () => openFriendPopup(f));
    container.appendChild(el);
  });
}

/* ==== Open Friend Popup ==== */
function openFriendPopup(friend) {
  const popup = document.getElementById("friend-popup");
  const popupContent = popup.querySelector(".popup-content");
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
  popup.classList.add("active");

  // Close button
  popup.querySelector(".popup-close").addEventListener("click", () => popup.classList.remove("active"));
  // Click outside to close
  popup.addEventListener("click", (e) => { if (e.target === popup) popup.classList.remove("active"); });
}

/* ==== Initialize ==== */
document.addEventListener("DOMContentLoaded", () => {
  renderFriendsList();

  // Search bar simple filter (placeholder)
  const searchInput = document.querySelector(".search-bar input");
  searchInput.addEventListener("input", () => {
    const term = searchInput.value.toLowerCase();
    document.querySelectorAll(".grid-card h3").forEach(h3 => {
      h3.parentElement.style.display = h3.textContent.toLowerCase().includes(term) ? "" : "none";
    });
  });
});