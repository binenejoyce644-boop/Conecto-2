const socket = io();

const authDiv = document.getElementById("auth");
const appDiv = document.getElementById("app");
const usernameInput = document.getElementById("username");
const registerBtn = document.getElementById("registerBtn");
const postBtn = document.getElementById("postBtn");
const postText = document.getElementById("postText");
const feed = document.getElementById("feed");
const currentUser = document.getElementById("currentUser");
const logoutBtn = document.getElementById("logoutBtn");
const authError = document.getElementById("authError");

const avatarInput = document.getElementById("avatarInput");
const uploadAvatarBtn = document.getElementById("uploadAvatarBtn");
const userAvatar = document.getElementById("userAvatar");
const usersList = document.getElementById("usersList");

let user = null;
let posts = [];
let users = [];

registerBtn.onclick = () => {
  const username = usernameInput.value.trim();
  if (username) socket.emit("register", username);
};

socket.on("register_success", (u) => {
  user = u;
  authDiv.classList.add("hidden");
  appDiv.classList.remove("hidden");
  currentUser.textContent = "Connecté : " + user.username;
  if(user.avatar) {
    userAvatar.src = user.avatar;
    userAvatar.classList.remove("hidden");
  }
});

socket.on("register_failed", (msg) => {
  authError.textContent = msg;
});

logoutBtn.onclick = () => location.reload();

postBtn.onclick = () => {
  if (postText.value.trim()) {
    const post = { author: user.username, text: postText.value, likes: 0 };
    socket.emit("new_post", post);
    postText.value = "";
  }
};

socket.on("new_post", (post) => {
  posts.push(post);
  renderPosts();
});

socket.on("update_posts", (data) => {
  posts = data;
  renderPosts();
});

socket.on("update_users", (data) => {
  users = data;
  renderUsers();
});

function renderPosts() {
  feed.innerHTML = "";
  posts.forEach((p, i) => {
    const div = document.createElement("div");
    div.className = "border p-3 rounded-lg bg-gray-50";
    div.innerHTML = `
      <p><strong>${p.author}</strong></p>
      <p>${p.text}</p>
      <button onclick="likePost(${i})" class="text-indigo-500 mt-2">❤️ ${p.likes}</button>
    `;
    feed.appendChild(div);
  });
}

function likePost(i) {
  socket.emit("like_post", i);
}

function renderUsers() {
  usersList.innerHTML = "";
  users.forEach(u => {
    if(u.username !== user.username) {
      const div = document.createElement("div");
      div.className = "flex justify-between items-center border p-2 rounded-lg bg-gray-50";
      div.innerHTML = `
        <span>${u.username} (${u.followers.length} abonnés)</span>
        <button onclick="followUser('${u.username}')" class="text-indigo-500">Suivre</button>
      `;
      usersList.appendChild(div);
    }
  });
}

function followUser(target) {
  socket.emit("follow_user", user.username, target);
}

// Upload avatar
uploadAvatarBtn.onclick = () => {
  if(avatarInput.files.length === 0) return;
  const formData = new FormData();
  formData.append('avatar', avatarInput.files[0]);
  fetch('/upload-avatar', { method: 'POST', body: formData })
    .then(res => res.json())
    .then(data => {
      user.avatar = data.url;
      userAvatar.src = user.avatar;
      userAvatar.classList.remove("hidden");
    });
};
