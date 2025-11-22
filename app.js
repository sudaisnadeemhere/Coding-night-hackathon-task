(() => {
// Utilities for localStorage
const USERS_KEY = "mini_users_v1";
const LOGGED_KEY = "mini_logged_user";
const POSTS_KEY = "mini_posts_v1";
const THEME_KEY = "mini_theme_v1";

function readUsers(){ try{ return JSON.parse(localStorage.getItem(USERS_KEY)) || []; } catch(e){ return []; } }
function saveUsers(users){ localStorage.setItem(USERS_KEY, JSON.stringify(users)); }

function readPosts(){ try{ return JSON.parse(localStorage.getItem(POSTS_KEY)) || []; } catch(e){ return []; } }
function savePosts(posts){ localStorage.setItem(POSTS_KEY, JSON.stringify(posts)); }

function setLogged(user){ localStorage.setItem(LOGGED_KEY, JSON.stringify(user)); }
function getLogged(){ try{ return JSON.parse(localStorage.getItem(LOGGED_KEY)); } catch(e){ return null; } }
function clearLogged(){ localStorage.removeItem(LOGGED_KEY); }

function setTheme(t){
localStorage.setItem(THEME_KEY, t);
document.body.classList.toggle("dark", t === "dark");
}
function loadTheme(){
const t = localStorage.getItem(THEME_KEY) || "light";
setTheme(t);
}

const body = document.body;
loadTheme();

if(body.classList.contains("page-auth")){
// Signup or Login page
const signupForm = document.getElementById("signupForm");
const loginForm = document.getElementById("loginForm");

if(signupForm){
  signupForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = document.getElementById("signupName").value.trim();
    const email = document.getElementById("signupEmail").value.trim().toLowerCase();
    const password = document.getElementById("signupPassword").value;
    if(!name || !email || !password){ alert("Please fill all fields"); return; }

    const users = readUsers();
    if(users.some(u => u.email === email)){
      alert("An account with this email already exists. Please log in.");
      window.location.href = "login.html";
      return;
    }
    users.push({ name, email, password });
    saveUsers(users);
    alert("Account created! Please log in.");
    window.location.href = "login.html";
  });
}

if(loginForm){
  loginForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const email = document.getElementById("loginEmail").value.trim().toLowerCase();
    const password = document.getElementById("loginPassword").value;
    const users = readUsers();
    const found = users.find(u => u.email === email && u.password === password);
    if(!found){
      alert("Invalid email or password.");
      return;
    }
    setLogged({ name: found.name, email: found.email });
    window.location.href = "feed.html";
  });
}
return;

}

if(body.classList.contains("page-feed")){
// Feed page
const welcome = document.getElementById("welcome");
const logoutBtn = document.getElementById("logoutBtn");
const themeToggle = document.getElementById("themeToggle");
const searchBar = document.getElementById("searchBar");
const sortSelect = document.getElementById("sortSelect");

const postBtn = document.getElementById("postBtn");
const postText = document.getElementById("postText");
const postImageUrl = document.getElementById("postImageUrl");
const feedContainer = document.getElementById("feedContainer");
const noPosts = document.getElementById("noPosts");
const clearBtn = document.getElementById("clearBtn");

// Edit modal elements
const editModal = document.getElementById("editModal");
const editText = document.getElementById("editText");
const editImageUrl = document.getElementById("editImageUrl");


const saveEditBtn = document.getElementById("saveEditBtn");
const cancelEditBtn = document.getElementById("cancelEditBtn");

let posts = readPosts();
let currentUser = getLogged();
if(!currentUser){ window.location.href = "login.html"; return; }

welcome.textContent = `Welcome, ${currentUser.name}`;

logoutBtn.addEventListener("click", () => { clearLogged(); window.location.href = "login.html"; });

themeToggle.addEventListener("click", () => {
  const isDark = document.body.classList.toggle("dark");
  setTheme(isDark ? "dark" : "light");
  themeToggle.textContent = isDark ? "Light" : "Dark";
});
themeToggle.textContent = document.body.classList.contains("dark") ? "Light" : "Dark";

function timeString(ts){ try{ return new Date(ts).toLocaleString(); } catch(e){ return ""; } }

function displayPosts(arr){
  const list = arr || posts;
  feedContainer.innerHTML = "";
  if(!list || list.length === 0){ noPosts.classList.remove("hidden"); return; }
  noPosts.classList.add("hidden");

  list.forEach(post => {
    const el = document.createElement("article");
    el.className = "post card";

    const avatar = document.createElement("div");
    avatar.className = "avatar";
    avatar.innerHTML = `<img src="${post.avatar || 'assets/default-user.png'}" alt="avatar" style="width:100%; height:100%; object-fit:cover;" onerror="this.style.display='none'">`;

    const content = document.createElement("div");
    content.className = "content";

    const meta = document.createElement("div");
    meta.className = "meta";

    const author = document.createElement("div");
    author.innerHTML = `<strong>${escapeHtml(post.authorName)}</strong> <div class="time">${timeString(post.time)}</div>`;

    const rightMeta = document.createElement("div");
    rightMeta.style.display = "flex";
    rightMeta.style.gap = "8px";
    rightMeta.style.alignItems = "center";

    meta.appendChild(author);
    meta.appendChild(rightMeta);

    const textP = document.createElement("p");
    textP.className = "text";
    textP.textContent = post.text;

    content.appendChild(meta);
    content.appendChild(textP);

    if(post.img){
      const img = document.createElement("img");
      img.className = "post-image";
      img.src = post.img;
      img.alt = "post image";
      img.onerror = function(){ this.style.display = 'none'; };
      content.appendChild(img);
    }

    const controls = document.createElement("div");
    controls.className = "controls";

    const likeBtn = document.createElement("button");
    likeBtn.className = "icon-btn";
    const liked = Array.isArray(post.likedBy) && post.likedBy.includes(currentUser.email);
    likeBtn.innerHTML = liked ? `❤️ ${post.likedBy.length || 0}` : `🤍 ${post.likedBy.length || 0}`;
    likeBtn.title = "Like / Unlike";
    likeBtn.addEventListener("click", () => toggleLike(post.id));

    const editBtn = document.createElement("button");
    editBtn.className = "icon-btn";
    editBtn.textContent = "✏️";
    editBtn.title = "Edit";
    editBtn.addEventListener("click", () => openEditModal(post.id));

    const deleteBtn = document.createElement("button");
    deleteBtn.className = "icon-btn";
    deleteBtn.textContent = "🗑";
    deleteBtn.title = "Delete";
    deleteBtn.addEventListener("click", () => { if(confirm("Are you sure?")) deletePost(post.id); });

    controls.appendChild(likeBtn);
    if(post.authorEmail === currentUser.email){ controls.appendChild(editBtn); controls.appendChild(deleteBtn); }

    content.appendChild(controls);
    el.appendChild(avatar);
    el.appendChild(content);

    feedContainer.appendChild(el);
  });
}

function escapeHtml(s){ if(!s) return ""; return String(s).replace(/[&<>"]/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])); }

postBtn.addEventListener("click", () => {
  const text = postText.value.trim();
  const img = postImageUrl.value.trim();
  if(!text && !img){ alert("Write something or add an image."); return; }
  const newPost = {
    id: Date.now() + Math.random().toString(36).slice(2, 8),
    authorName: currentUser.name,
    authorEmail: currentUser.email,
    text, img: img || "",
    time: Date.now(),
    likedBy: []
  };
  posts.unshift(newPost);
  savePosts(posts);
  postText.value = "";
  postImageUrl.value = "";
  applyCurrentFiltersAndRender();
});

clearBtn.addEventListener("click", () => { postText.value = ""; postImageUrl.value = ""; });

function toggleLike(postId){
  posts = posts.map(p => {
    if(p.id !== postId) return p;
    p.likedBy = Array.isArray(p.likedBy) ? p.likedBy : [];
    const idx = p.likedBy.indexOf(currentUser.email);
    if(idx === -1) p.likedBy.push(currentUser.email);
    else p.likedBy.splice(idx,1);
    return p;
  });
  savePosts(posts);
  applyCurrentFiltersAndRender();
}

function deletePost(postId){
  posts = posts.filter(p => p.id !== postId);
  savePosts(posts);
  applyCurrentFiltersAndRender();
}

// --------- EDIT FUNCTIONALITY ----------
let editingPostId = null;


function openEditModal(postId){
  const post = posts.find(p => p.id === postId);
  if(!post) return;
  editingPostId = postId;
  editText.value = post.text;
  editImageUrl.value = post.img || "";
  editModal.classList.remove("hidden");
  editText.focus(); // focus on input so user can start typing immediately
}


cancelEditBtn.addEventListener("click", () => {
  editingPostId = null;
  editModal.classList.add("hidden");
});

saveEditBtn.addEventListener("click", () => {
  if(!editingPostId) return;
  const newText = editText.value.trim();
  const newImg = editImageUrl.value.trim();
  posts = posts.map(p => p.id === editingPostId ? {...p, text: newText, img: newImg} : p);
  savePosts(posts);
  editingPostId = null;
  editModal.classList.add("hidden");
  applyCurrentFiltersAndRender();
});

function applyCurrentFiltersAndRender(){
  const query = searchBar.value.trim().toLowerCase();
  let result = [...posts];
  const sortVal = sortSelect.value;
  if(sortVal === "latest") result.sort((a,b) => b.time - a.time);
  else if(sortVal === "oldest") result.sort((a,b) => a.time - b.time);
  else if(sortVal === "mostLiked") result.sort((a,b) => (b.likedBy?.length || 0) - (a.likedBy?.length || 0));

  if(query){
    result = result.filter(p => {
      const text = (p.text || "").toLowerCase();
      const author = (p.authorName || "").toLowerCase();
      return text.includes(query) || author.includes(query);
    });
  }
  displayPosts(result);
}

searchBar.addEventListener("input", applyCurrentFiltersAndRender);
sortSelect.addEventListener("change", applyCurrentFiltersAndRender);

// initial render
applyCurrentFiltersAndRender();

// close modal on ESC
window.addEventListener("keydown", (e) => { if(e.key === "Escape"){ editModal.classList.add("hidden"); editingPostId=null; } });
// close modal clicking outside
editModal.addEventListener("click", (ev) => { if(ev.target === editModal){ editModal.classList.add("hidden"); editingPostId=null; } });

}
})();