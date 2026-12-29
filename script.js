/* TWINKLE — integrated browser app. Local-only persistence; no server required. */
document.addEventListener("DOMContentLoaded", () => {
  const body = document.body, html = document.documentElement;
  const appMain = document.querySelector("[data-scroll-area]");
  const themeButton = document.querySelector("[data-theme-toggle]");
  const feed = document.querySelector("[data-feed]");
  const STORAGE_KEY = "twinkle-permanent-data-v1", USER_KEY = "twinkle-browser-user-v1";
  let currentPage = "hub", currentPostId = null, navigationHistory = [];
  let selectedMedia = null, selectedMediaType = null, posts = [];
  const uid = () => crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

  function getUserId() {
    try {
      let id = localStorage.getItem(USER_KEY);
      if (!id) {
        id = "user-" + uid();
        localStorage.setItem(USER_KEY, id);
      }
      return id;
    } catch {
      return "temporary-user";
    }
  }

  const userId = getUserId();

  const welcomePost = {
    id: "twinkle-welcome",
    author: "TWINKLE Community",
    username: "@twinkle · Welcome",
    text: [
      "Every great connection begins with an idea. Every great journey begins with one step.",
      "Welcome to TWINKLE — a place where people, knowledge and opportunities meet."
    ],
    media: null,
    mediaType: null,
    isWelcome: true,
    starBaseCount: 128,
    stars: [],
    reposts: [],
    comments: [],
    savedBy: [],
    createdAt: Date.now()
  };

  function showGlobalMessage(message) {
    let n = document.querySelector(".twinkle-global-notice");
    if (!n) {
      n = document.createElement("div");
      n.className = "twinkle-global-notice";
      n.setAttribute("role", "status");
      body.append(n);
    }
    n.textContent = message;
    n.style.display = "block";
    clearTimeout(n.hideTimer);
    n.hideTimer = setTimeout(() => n.style.display = "none", 2800);
  }

  function savePosts() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(posts));
      return true;
    } catch (e) {
      showGlobalMessage("Browser storage is full. Remove a large attachment.");
      return false;
    }
  }

  function loadPosts() {
    try {
      const p = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
      posts = Array.isArray(p) ? p : [welcomePost];
      if (!posts.some(x => x.id === "twinkle-welcome")) posts.unshift(welcomePost);
      savePosts();
    } catch {
      posts = [welcomePost];
    }
  }

  const getPost = id => posts.find(p => p.id === id);
  const has = (p, k) => Array.isArray(p[k]) && p[k].includes(userId);

  function applyTheme(t) {
    html.dataset.theme = t;
    body.dataset.theme = t;
    themeButton.textContent = t === "dark" ? "🌙" : "✨";
    themeButton.setAttribute(
      "aria-label",
      t === "dark" ? "Switch to light theme" : "Switch to dark theme"
    );
    try {
      localStorage.setItem("twinkle-theme", t);
    } catch {}
  }

  applyTheme(localStorage.getItem("twinkle-theme") || "dark");

  themeButton.addEventListener("click", () =>
    applyTheme(html.dataset.theme === "dark" ? "light" : "dark")
  );

  const pages = [...document.querySelectorAll("[data-page]")];
  const nav = [...document.querySelectorAll("[data-nav]")];

  const full = [
    "ai",
    "search",
    "messages",
    "notifications",
    "profile",
    "saved",
    "following",
    "connect",
    "explore"
  ];

  function navigateTo(name, remember = true) {
    if (!pages.some(p => p.dataset.page === name)) return;

    if (remember && currentPage !== name) {
      navigationHistory.push(currentPage);
    }

    currentPage = name;

    pages.forEach(p => {
      p.hidden = p.dataset.page !== name;
      p.classList.toggle("is-entering", !p.hidden);
    });

    nav.forEach(b => {
      const active = b.dataset.nav === name;
      b.classList.toggle("active", active);

      if (active) b.setAttribute("aria-current", "page");
      else b.removeAttribute("aria-current");
    });

    body.classList.toggle("is-fullscreen", full.includes(name));
    body.classList.toggle("is-composing", name === "create");
    body.classList.toggle("is-detail", name === "post-detail");

    appMain.scrollTo({ top: 0, behavior: "instant" });
    updateFloatingButton();
  }

  function goBack() {
    navigateTo(navigationHistory.pop() || "hub", false);
    if (currentPage !== "post-detail") currentPostId = null;
  }

  nav.forEach(b =>
    b.addEventListener("click", e => {
      e.preventDefault();
      navigateTo(b.dataset.nav);
    })
  );

  document.querySelectorAll("[data-screen-back]").forEach(b =>
    b.addEventListener("click", goBack)
  );

  document.querySelector("[data-post-back]").addEventListener("click", goBack);

  document.querySelector("[data-cancel-create]").addEventListener("click", () => {
    clearComposer();
    navigateTo("hub");
  });

  const floating = document.querySelector(".floating-create");

  function updateFloatingButton() {
    floating.style.display =
      ["create", "post-detail", ...full].includes(currentPage) ? "none" : "";
  }

  floating.addEventListener("click", () => navigateTo("create"));

  function escapeHTML(v) {
    return String(v ?? "").replace(/[&<>"']/g, c => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    }[c]));
  }

  function renderPost(p) {
    const star = has(p, "stars");
    const repost = has(p, "reposts");
    const saved = has(p, "savedBy");

    const media = p.media
      ? p.mediaType === "video"
        ? `<video class="post-media" src="${p.media}" controls playsinline></video>`
        : `<img class="post-media" src="${p.media}" alt="Post attachment">`
      : "";

    return `
      <article class="post-card" data-post-id="${escapeHTML(p.id)}">
        <div class="post-top-row">
          <div class="post-header">
            <div class="avatar post-avatar">✦</div>
            <div class="post-author">
              <strong>${escapeHTML(p.author || "TWINKLE User")}</strong>
              <small>${escapeHTML(p.username || "@you")}</small>
            </div>
          </div>
          <button class="post-menu-button" data-open-post-menu aria-label="Post options" type="button">⋯</button>
        </div>

        <div class="post-content">
          ${(p.text || []).map(x => `<p>${escapeHTML(x)}</p>`).join("")}
          ${media}
        </div>

        ${p.isWelcome
          ? '<div class="post-image"><span class="post-star">✦</span><strong>CONNECT. DISCOVER. CREATE.</strong><small>A world of possibilities.</small></div>'
          : ""}

        <div class="post-actions">
          <button class="star-action ${star ? "starred" : ""}" data-post-star aria-pressed="${star}" type="button">
            <span class="star-icon">${star ? "💫" : "⭐️"}</span>
            <span>${(Number(p.starBaseCount) || 0) + (p.stars?.length || 0)}</span>
          </button>

          <button data-post-comment type="button" aria-label="Comment">
            ♡ <span>${p.comments?.length || 0}</span>
          </button>

          <button data-post-repost class="${repost ? "reposted" : ""}" aria-pressed="${repost}" type="button">
            ⇄ <span>${p.reposts?.length || 0}</span>
          </button>

          <button data-post-save class="${saved ? "saved" : ""}" aria-pressed="${saved}" type="button">▣</button>
          <button data-post-share type="button" aria-label="Share">↗</button>
        </div>
      </article>
    `;
  }

  function renderFeed() {
    if (!feed) return;

    const welcome = posts.find(p => p.id === "twinkle-welcome");
    const other = posts
      .filter(p => p.id !== "twinkle-welcome")
      .sort((a, b) => b.createdAt - a.createdAt);

    feed.innerHTML = [...(welcome ? [welcome] : []), ...other]
      .map(renderPost)
      .join("");
  }

  function renderSavedPosts() {
    const box = document.querySelector("[data-saved-feed]");
    const empty = document.querySelector("[data-saved-empty]");
    const saved = posts.filter(p => has(p, "savedBy"));

    box.innerHTML = saved.map(renderPost).join("");
    empty.hidden = saved.length > 0;
  }

  function renderComments() {
    const list = document.querySelector("[data-comments-list]");
    const p = getPost(currentPostId);

    if (!list || !p) return;

    list.innerHTML = p.comments?.length
      ? p.comments.map(c => `
          <div class="comment-item" data-comment-id="${escapeHTML(c.id)}">
            <p>
              <strong>${escapeHTML(c.author)}</strong><br>
              ${escapeHTML(c.text)}
            </p>
            ${c.userId === userId
              ? '<button class="delete-comment" data-delete-comment type="button">Delete</button>'
              : ""}
          </div>
        `).join("")
      : '<div class="empty-state"><p>No comments yet. Start the conversation.</p></div>';
  }

  function openPost(id) {
    const p = getPost(id);
    if (!p) return;

    currentPostId = id;
    document.querySelector("[data-detail-post]").innerHTML = renderPost(p);
    renderComments();

    document.querySelector("[data-save-detail]").textContent =
      has(p, "savedBy") ? "Remove saved post" : "Save post";

    document.querySelector("[data-detail-menu]").hidden = true;
    navigateTo("post-detail");
  }

  function refresh(p) {
    renderFeed();
    renderSavedPosts();

    if (currentPage === "post-detail" && currentPostId === p.id) {
      document.querySelector("[data-detail-post]").innerHTML = renderPost(p);
      renderComments();

      document.querySelector("[data-save-detail]").textContent =
        has(p, "savedBy") ? "Remove saved post" : "Save post";
    }
  }

  async function sharePost(p) {
    const data = {
      title: "TWINKLE",
      text: (p.text || []).join("\n") || "Check out this post on TWINKLE!"
    };

    try {
      if (navigator.share) {
        await navigator.share(data);
      } else {
        await navigator.clipboard.writeText(data.title + "\n" + data.text);
        showGlobalMessage("Post text copied.");
      }
    } catch (e) {
      if (e.name !== "AbortError") {
        showGlobalMessage("Unable to share this post.");
      }
    }
  }

  document.addEventListener("click", e => {
    const b = e.target.closest("button");
    const article = b?.closest("[data-post-id]");

    if (b && article) {
      const p = getPost(article.dataset.postId);
      if (!p) return;

      if (b.matches("[data-post-star],[data-post-repost],[data-post-save]")) {
        const key = b.matches("[data-post-star]")
          ? "stars"
          : b.matches("[data-post-repost]")
            ? "reposts"
            : "savedBy";

        p[key] = p[key] || [];
        p[key] = has(p, key)
          ? p[key].filter(x => x !== userId)
          : [...p[key], userId];

        savePosts();
        refresh(p);

        if (key !== "stars") {
          showGlobalMessage(
            key === "reposts"
              ? (has(p, key) ? "Post reposted." : "Repost removed.")
              : (has(p, key) ? "Post saved." : "Post removed from saved posts.")
          );
        }

        return;
      }

      if (b.matches("[data-post-comment]")) {
        openPost(p.id);
        setTimeout(() => document.querySelector("[data-comment-input]").focus(), 150);
        return;
      }

      if (b.matches("[data-post-share]")) {
        sharePost(p);
        return;
      }

      if (b.matches("[data-open-post-menu]")) {
        openPost(p.id);
        return;
      }
    }

    const del = e.target.closest("[data-delete-comment]");

    if (del) {
      const row = del.closest("[data-comment-id]");
      const p = getPost(currentPostId);

      if (p && row) {
        p.comments = p.comments.filter(
          c => c.id !== row.dataset.commentId || c.userId !== userId
        );

        savePosts();
        renderComments();
        renderFeed();
      }
    }

    if (e.target.closest("[data-detail-menu-button]")) {
      const m = document.querySelector("[data-detail-menu]");
      m.hidden = !m.hidden;
    } else if (!e.target.closest("[data-detail-menu]")) {
      document.querySelector("[data-detail-menu]").hidden = true;
    }
  });

  document.addEventListener("click", e => {
    const a = e.target.closest(".post-card[data-post-id]");

    if (a && !e.target.closest("button,input,video,a")) {
      openPost(a.dataset.postId);
    }
  });

  document.querySelector("[data-comment-form]").addEventListener("submit", e => {
    e.preventDefault();

    const input = document.querySelector("[data-comment-input]");
    const message = input.value.trim();
    const p = getPost(currentPostId);

    if (!message || !p) return;

    p.comments = p.comments || [];
    p.comments.push({
      id: uid(),
      userId,
      author: "You",
      text: message,
      createdAt: Date.now()
    });

    if (!savePosts()) {
      p.comments.pop();
      return;
    }

    input.value = "";
    renderComments();
    renderFeed();
    input.focus();
  });

  document.querySelector("[data-edit-post]").addEventListener("click", () => {
    const p = getPost(currentPostId);

    if (!p || p.author !== "Your TWINKLE space") {
      showGlobalMessage("You can only edit your own posts.");
      return;
    }

    const v = prompt("Edit your post:", (p.text || []).join("\n\n"));
    if (v === null) return;

    const clean = v.trim();

    if (!clean && !p.media) {
      showGlobalMessage("A post cannot be empty.");
      return;
    }

    p.text = clean ? clean.split(/\n\s*\n/) : [];
    savePosts();
    refresh(p);
    showGlobalMessage("Post updated.");

    document.querySelector("[data-detail-menu]").hidden = true;
  });

  document.querySelector("[data-delete-post]").addEventListener("click", () => {
    const p = getPost(currentPostId);

    if (!p || p.id === "twinkle-welcome" || p.author !== "Your TWINKLE space") {
      showGlobalMessage("This post cannot be deleted.");
      return;
    }

    if (!confirm("Are you sure you want to delete this post?")) return;

    posts = posts.filter(x => x.id !== p.id);
    savePosts();
    currentPostId = null;
    renderFeed();
    renderSavedPosts();
    showGlobalMessage("Post deleted.");
    goBack();
  });

  document.querySelector("[data-save-detail]").addEventListener("click", () => {
    const p = getPost(currentPostId);
    if (!p) return;

    p.savedBy = p.savedBy || [];
    p.savedBy = has(p, "savedBy")
      ? p.savedBy.filter(x => x !== userId)
      : [...p.savedBy, userId];

    savePosts();
    refresh(p);

    showGlobalMessage(has(p, "savedBy") ? "Post saved." : "Post unsaved.");
    document.querySelector("[data-detail-menu]").hidden = true;
  });

  document.querySelector("[data-report-post]").addEventListener("click", () => {
    if (confirm("Would you like to report this post?")) {
      showGlobalMessage("Report recorded locally. Reporting requires a backend.");
    }

    document.querySelector("[data-detail-menu]").hidden = true;
  });

  const create = document.querySelector('[data-page="create"]');
  const textInput = create.querySelector("[data-post-text]");
  const publish = create.querySelector("[data-publish]");
  const preview = create.querySelector("[data-media-preview]");
  const previewContent = create.querySelector("[data-preview-content]");

  function checkPublish() {
    publish.disabled = !(textInput.value.trim() || selectedMedia);
  }

  function clearComposer() {
    selectedMedia = null;
    selectedMediaType = null;
    previewContent.innerHTML = "";
    preview.hidden = true;
    textInput.value = "";

    ["[data-image-input]", "[data-camera-input]", "[data-video-input]"]
      .forEach(s => document.querySelector(s).value = "");

    checkPublish();
  }

  textInput.addEventListener("input", checkPublish);

  function fileToDataURL(file) {
    return new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(r.result);
      r.onerror = () => reject(r.error);
      r.readAsDataURL(file);
    });
  }

  async function showMedia(file, type) {
    if (!file) return;

    if (file.size > 15 * 1024 * 1024) {
      showGlobalMessage("Please choose an attachment smaller than 15 MB.");
      return;
    }

    try {
      selectedMedia = await fileToDataURL(file);
      selectedMediaType = type;
      previewContent.innerHTML = "";

      const el = document.createElement(type === "video" ? "video" : "img");
      el.src = selectedMedia;

      if (type === "video") {
        el.controls = true;
        el.playsInline = true;
      }

      el.style.cssText = "width:100%;max-height:400px;object-fit:contain";
      previewContent.append(el);
      preview.hidden = false;
      checkPublish();
    } catch {
      showGlobalMessage("Unable to load this attachment.");
    }
  }

  document.querySelector("[data-pick-image]").addEventListener("click", () =>
    document.querySelector("[data-image-input]").click()
  );

  document.querySelector("[data-pick-camera]").addEventListener("click", () =>
    document.querySelector("[data-camera-input]").click()
  );

  document.querySelector("[data-pick-video]").addEventListener("click", () =>
    document.querySelector("[data-video-input]").click()
  );

  document.querySelector("[data-image-input]").addEventListener("change", e =>
    showMedia(e.target.files[0], "image")
  );

  document.querySelector("[data-camera-input]").addEventListener("change", e =>
    showMedia(e.target.files[0], "image")
  );

  document.querySelector("[data-video-input]").addEventListener("change", e =>
    showMedia(e.target.files[0], "video")
  );

  document.querySelector("[data-remove-media]").addEventListener("click", () => {
    selectedMedia = null;
    selectedMediaType = null;
    previewContent.innerHTML = "";
    preview.hidden = true;

    ["[data-image-input]", "[data-camera-input]", "[data-video-input]"]
      .forEach(s => document.querySelector(s).value = "");

    checkPublish();
  });

  document.querySelector("[data-add-emoji]").addEventListener("click", () => {
    textInput.value += " ✨";
    checkPublish();
    textInput.focus();
  });

  publish.addEventListener("click", () => {
    const message = textInput.value.trim();
    if (!message && !selectedMedia) return;

    const p = {
      id: uid(),
      author: "Your TWINKLE space",
      username: "@you · Just now",
      text: message ? message.split(/\n\s*\n/) : [],
      media: selectedMedia,
      mediaType: selectedMediaType,
      isWelcome: false,
      starBaseCount: 0,
      stars: [],
      reposts: [],
      comments: [],
      savedBy: [],
      createdAt: Date.now()
    };

    posts.push(p);

    if (!savePosts()) {
      posts.pop();
      return;
    }

    clearComposer();
    renderFeed();
    navigateTo("hub");
    showGlobalMessage("Your post has been published. ✨");
  });

  const searchInput = document.querySelector("[data-search-input]");

  function performSearch() {
    const q = searchInput.value.trim();

    if (q) {
      showGlobalMessage(`Search for "${q}" requires a connected backend.`);
    }
  }

  document.querySelector("[data-search-submit]").addEventListener("click", performSearch);

  searchInput.addEventListener("keydown", e => {
    if (e.key === "Enter") performSearch();
  });

  loadPosts();
  renderFeed();
  renderSavedPosts();
  checkPublish();
  updateFloatingButton();

  console.log("TWINKLE initialized — browser-based storage active.");
});
