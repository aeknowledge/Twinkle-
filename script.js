
/* =========================================================
   TWINKLE — COMPLETE UPDATED SCRIPT.JS
   Fullscreen Navigation • Posts • Post Options
   Multi-photo Upload • IndexedDB Persistence
   Stars • Comments • Reposts • Bookmarks • Sharing
   ========================================================= */

document.addEventListener("DOMContentLoaded", async () => {
  "use strict";

  /* =======================================================
     1. ELEMENTS AND CONFIGURATION
     ======================================================= */

  const html = document.documentElement;
  const body = document.body;

  const appMain = document.querySelector("[data-scroll-area]");
  const topChrome = document.querySelector(".top-chrome");
  const bottomNav = document.querySelector(".bottom-nav");
  const floatingCreate = document.querySelector(".floating-create");

  const themeButton = document.querySelector("[data-theme-toggle]");

  const feed = document.querySelector("[data-feed]");
  const savedFeed = document.querySelector("[data-saved-feed]");
  const savedEmpty = document.querySelector("[data-saved-empty]");

  const createPage = document.querySelector('[data-page="create"]');
  const detailPage = document.querySelector('[data-page="post-detail"]');

  const publishButton = document.querySelector("[data-publish]");
  const mediaPreview = document.querySelector("[data-media-preview]");
  const previewContent = document.querySelector("[data-preview-content]");

  const imageInput = document.querySelector("[data-image-input]");
  const cameraInput = document.querySelector("[data-camera-input]");
  const videoInput = document.querySelector("[data-video-input]");

  const MAX_PHOTOS = 50;
  const DB_NAME = "TWINKLE_DATABASE";
  const DB_VERSION = 1;
  const STORE_NAME = "posts";

  let currentPage = "hub";
  let previousPage = "hub";
  let activePostId = null;

  let selectedFiles = [];
  let previewUrls = [];

  let posts = [];
  let database = null;

  /* =======================================================
     2. UTILITIES
     ======================================================= */

  function createId() {
    return crypto.randomUUID
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  }

  function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    })[char]);
  }

  function formatDate(timestamp) {
    return new Intl.DateTimeFormat(undefined, {
      dateStyle: "medium",
      timeStyle: "short"
    }).format(new Date(timestamp));
  }

  function notify(message) {
    let notice = document.querySelector(".twinkle-global-notice");

    if (!notice) {
      notice = document.createElement("div");
      notice.className = "twinkle-global-notice";
      notice.setAttribute("role", "status");

      Object.assign(notice.style, {
        position: "fixed",
        zIndex: "99999",
        left: "50%",
        bottom: "100px",
        transform: "translateX(-50%)",
        padding: "13px 19px",
        maxWidth: "90%",
        borderRadius: "14px",
        background: "var(--surface, #171629)",
        color: "var(--text, white)",
        border: "1px solid var(--border, #444)",
        boxShadow: "0 8px 30px rgba(0,0,0,.3)",
        textAlign: "center",
        fontSize: "13px"
      });

      body.appendChild(notice);
    }

    notice.textContent = message;
    notice.style.display = "block";

    clearTimeout(notice.timer);

    notice.timer = setTimeout(() => {
      notice.style.display = "none";
    }, 2800);
  }

  /* =======================================================
     3. INDEXEDDB — PERMANENT LOCAL PERSISTENCE
     ======================================================= */

  function openDatabase() {
    return new Promise((resolve, reject) => {
      if (!("indexedDB" in window)) {
        reject(new Error("IndexedDB is unavailable."));
        return;
      }

      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = event => {
        const db = event.target.result;

        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, {
            keyPath: "id"
          });
        }
      };

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  function databaseRequest(mode, operation) {
    return new Promise((resolve, reject) => {
      if (!database) {
        reject(new Error("Database is unavailable."));
        return;
      }

      const transaction = database.transaction(
        STORE_NAME,
        mode
      );

      const store = transaction.objectStore(STORE_NAME);

      let request;

      try {
        request = operation(store);
      } catch (error) {
        reject(error);
        return;
      }

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  function savePostToDatabase(post) {
    return databaseRequest("readwrite", store => store.put(post));
  }

  function deletePostFromDatabase(id) {
    return databaseRequest("readwrite", store => store.delete(id));
  }

  function getAllDatabasePosts() {
    return databaseRequest("readonly", store => store.getAll());
  }

  /* =======================================================
     4. THEME SWITCHING
     ======================================================= */

  function applyTheme(theme) {
    html.dataset.theme = theme;
    body.dataset.theme = theme;

    body.classList.toggle("light-theme", theme === "light");

    if (themeButton) {
      themeButton.innerHTML =
        theme === "dark" ? "<span>🌙</span>" : "<span>✨</span>";

      themeButton.setAttribute(
        "aria-label",
        theme === "dark"
          ? "Switch to light theme"
          : "Switch to dark theme"
      );
    }

    try {
      localStorage.setItem("twinkle-theme", theme);
    } catch (error) {
      console.warn("Theme preference could not be saved.");
    }
  }

  let savedTheme = "dark";

  try {
    savedTheme = localStorage.getItem("twinkle-theme") || "dark";
  } catch (error) {}

  applyTheme(savedTheme);

  themeButton?.addEventListener("click", () => {
    applyTheme(
      html.dataset.theme === "dark" ? "light" : "dark"
    );
  });

  /* =======================================================
     5. CREATE POST TEXT AREA
     ======================================================= */

  let postTextarea = createPage?.querySelector("[data-post-text]");

  if (createPage && !postTextarea) {
    postTextarea = document.createElement("textarea");

    postTextarea.dataset.postText = "";
    postTextarea.placeholder = "What's on your mind? ✨";
    postTextarea.maxLength = 10000;
    postTextarea.setAttribute("aria-label", "Write your post");

    Object.assign(postTextarea.style, {
      display: "block",
      width: "100%",
      minHeight: "150px",
      resize: "vertical",
      padding: "18px",
      margin: "20px 0",
      borderRadius: "16px",
      background: "var(--surface, #171629)",
      color: "var(--text, white)",
      border: "1px solid var(--border, #444)",
      font: "inherit"
    });

    const author = createPage.querySelector(".create-author");

    author?.after(postTextarea);
  }

  /* =======================================================
     6. FULL-SCREEN NAVIGATION
     ======================================================= */

  const pages = document.querySelectorAll("[data-page]");

  const navigationButtons = document.querySelectorAll("[data-nav]");

  // The first bottom navigation button represents TWINKLE AI.
  const bottomButtons = bottomNav
    ? [...bottomNav.querySelectorAll("[data-nav]")]
    : [];

  if (bottomButtons[0]) {
    bottomButtons[0].dataset.nav = "ai";
    bottomButtons[0].setAttribute("aria-label", "TWINKLE AI");
    bottomButtons[0].setAttribute("title", "TWINKLE AI");

    bottomButtons[0].innerHTML = `
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 2.5 14.7 9.3 21.5 12
        14.7 14.7 12 21.5 9.3 14.7
        2.5 12 9.3 9.3Z"/>
      </svg>
    `;
  }

  // Use the same outline speech-bubble style for Messages.
  const messageButton = bottomNav?.querySelector(
    '[data-nav="messages"]'
  );

  if (messageButton) {
    messageButton.innerHTML = `
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M20.5 11.5a8.5 8.5 0 0 1-12.8 7.3L3 20
        l1.2-4.4A8.5 8.5 0 1 1 20.5 11.5Z"/>
      </svg>
    `;
  }

  const fullscreenPages = [
    "ai",
    "search",
    "messages",
    "notifications",
    "profile",
    "create",
    "saved",
    "post-detail"
  ];

  function addBackButton(page) {
    if (!page || page.querySelector(".twinkle-back-button")) return;

    const button = document.createElement("button");

    button.className = "twinkle-back-button";
    button.type = "button";
    button.setAttribute("aria-label", "Go back");
    button.innerHTML = `
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="m15 18-6-6 6-6"/>
      </svg>
    `;

    button.addEventListener("click", goBack);

    page.prepend(button);
  }

  function updateNavigationChrome(pageName) {
    const isFullscreen = fullscreenPages.includes(pageName);

    body.classList.toggle("is-fullscreen-page", isFullscreen);

    body.classList.toggle(
      "is-detail",
      pageName === "post-detail"
    );

    body.classList.toggle(
      "is-composing",
      pageName === "create"
    );

    if (topChrome) {
      topChrome.hidden = isFullscreen;
    }

    if (bottomNav) {
      bottomNav.hidden = isFullscreen;
    }

    if (floatingCreate) {
      floatingCreate.hidden =
        isFullscreen || pageName === "create";
    }

    const activePage = document.querySelector(
      `[data-page="${pageName}"]`
    );

    if (isFullscreen) {
      addBackButton(activePage);
    }
  }

  function navigateTo(pageName, remember = true) {
    const target = document.querySelector(
      `[data-page="${pageName}"]`
    );

    if (!target) return;

    if (remember && pageName !== currentPage) {
      previousPage = currentPage;
    }

    currentPage = pageName;

    pages.forEach(page => {
      const active = page.dataset.page === pageName;

      page.hidden = !active;
      page.classList.remove("is-entering");

      if (active) {
        void page.offsetWidth;
        page.classList.add("is-entering");
      }
    });

    navigationButtons.forEach(button => {
      const active = button.dataset.nav === pageName;

      button.classList.toggle("active", active);

      if (active) {
        button.setAttribute("aria-current", "page");
      } else {
        button.removeAttribute("aria-current");
      }
    });

    updateNavigationChrome(pageName);

    body.classList.remove("is-scrolling");

    appMain?.scrollTo({
      top: 0,
      behavior: "instant"
    });
  }

  function goBack() {
    if (currentPage === "post-detail") {
      navigateTo(previousPage === "post-detail" ? "hub" : previousPage);
      return;
    }

    if (currentPage === "create") {
      navigateTo("hub");
      return;
    }

    navigateTo("hub");
  }

  navigationButtons.forEach(button => {
    button.addEventListener("click", () => {
      navigateTo(button.dataset.nav);
    });
  });

  navigateTo("hub", false);

  /* =======================================================
     7. SCROLLING
     ======================================================= */

  let scrollTimer;

  appMain?.addEventListener("scroll", () => {
    body.classList.add("is-scrolling");

    clearTimeout(scrollTimer);

    scrollTimer = setTimeout(() => {
      body.classList.remove("is-scrolling");
    }, 650);
  }, {
    passive: true
  });

  /* =======================================================
     8. CREATE POST — MULTIPLE PHOTOS
     ======================================================= */

  if (imageInput) {
    imageInput.multiple = true;
    imageInput.accept = "image/*";
  }

  if (cameraInput) {
    cameraInput.multiple = true;
    cameraInput.accept = "image/*";
  }

  if (videoInput) {
    videoInput.multiple = true;
    videoInput.accept = "video/*";
  }

  function clearPreviewUrls() {
    previewUrls.forEach(url => URL.revokeObjectURL(url));
    previewUrls = [];
  }

  function updatePublishButton() {
    const text = postTextarea?.value.trim() || "";

    if (publishButton) {
      publishButton.disabled = !text && selectedFiles.length === 0;
    }
  }

  function renderMediaPreview() {
    if (!mediaPreview || !previewContent) return;

    clearPreviewUrls();

    previewContent.innerHTML = "";

    if (!selectedFiles.length) {
      mediaPreview.hidden = true;
      updatePublishButton();
      return;
    }

    mediaPreview.hidden = false;

    selectedFiles.forEach(file => {
      const url = URL.createObjectURL(file);
      previewUrls.push(url);

      const wrapper = document.createElement("div");

      wrapper.className = "twinkle-media-preview-item";

      const media = document.createElement(
        file.type.startsWith("video/") ? "video" : "img"
      );

      media.src = url;
      media.style.width = "100%";
      media.style.maxHeight = "300px";
      media.style.objectFit = "contain";

      if (media.tagName === "VIDEO") {
        media.controls = true;
        media.playsInline = true;
      }

      wrapper.appendChild(media);

      const name = document.createElement("small");
      name.textContent = file.name;

      wrapper.appendChild(name);
      previewContent.appendChild(wrapper);
    });

    updatePublishButton();
  }

  function addSelectedFiles(files, expectedType) {
    const incoming = [...files].filter(file => {
      if (expectedType === "image") {
        return file.type.startsWith("image/");
      }

      return file.type.startsWith("video/");
    });

    if (!incoming.length) {
      notify("Please select valid media files.");
      return;
    }

    if (expectedType === "video" && incoming.length > 1) {
      notify("Please select one video at a time.");
      return;
    }

    if (
      expectedType === "video" &&
      selectedFiles.some(file => file.type.startsWith("video/"))
    ) {
      notify("Only one video can be attached to a post.");
      return;
    }

    const total = selectedFiles.length + incoming.length;

    if (total > MAX_PHOTOS) {
      notify(`You can attach up to ${MAX_PHOTOS} media files.`);
      return;
    }

    if (
      expectedType === "video" &&
      selectedFiles.some(file => file.type.startsWith("image/"))
    ) {
      notify("Please choose photos or a video for each post.");
      return;
    }

    if (
      expectedType === "image" &&
      selectedFiles.some(file => file.type.startsWith("video/"))
    ) {
      notify("Please choose photos or a video for each post.");
      return;
    }

    selectedFiles.push(...incoming);

    renderMediaPreview();
  }

  document.querySelector("[data-pick-image]")
    ?.addEventListener("click", () => imageInput?.click());

  document.querySelector("[data-pick-camera]")
    ?.addEventListener("click", () => cameraInput?.click());

  document.querySelector("[data-pick-video]")
    ?.addEventListener("click", () => videoInput?.click());

  imageInput?.addEventListener("change", () => {
    addSelectedFiles(imageInput.files, "image");
    imageInput.value = "";
  });

  cameraInput?.addEventListener("change", () => {
    addSelectedFiles(cameraInput.files, "image");
    cameraInput.value = "";
  });

  videoInput?.addEventListener("change", () => {
    addSelectedFiles(videoInput.files, "video");
    videoInput.value = "";
  });

  document.querySelector("[data-remove-media]")
    ?.addEventListener("click", () => {
      selectedFiles = [];
      renderMediaPreview();
    });

  postTextarea?.addEventListener("input", updatePublishButton);

  document.querySelector("[data-add-emoji]")
    ?.addEventListener("click", () => {
      if (!postTextarea) return;

      postTextarea.value += " ✨";
      postTextarea.dispatchEvent(new Event("input"));
      postTextarea.focus();
    });

  document.querySelector("[data-cancel-create]")
    ?.addEventListener("click", () => {
      resetComposer();
      navigateTo("hub");
    });

  function resetComposer() {
    selectedFiles = [];
    clearPreviewUrls();

    if (postTextarea) postTextarea.value = "";

    if (previewContent) previewContent.innerHTML = "";

    if (mediaPreview) mediaPreview.hidden = true;

    if (imageInput) imageInput.value = "";
    if (cameraInput) cameraInput.value = "";
    if (videoInput) videoInput.value = "";

    updatePublishButton();
  }

  /* =======================================================
     9. POST CARD GENERATOR
     ======================================================= */

  function createMediaElement(file, index) {
    const url = URL.createObjectURL(file);

    const wrapper = document.createElement("div");
    wrapper.className = "post-media-item";

    const media = document.createElement(
      file.type.startsWith("video/") ? "video" : "img"
    );

    media.src = url;
    media.className = "post-media";

    if (media.tagName === "VIDEO") {
      media.controls = true;
      media.playsInline = true;
    }

    media.alt = `Post attachment ${index + 1}`;

    wrapper.appendChild(media);

    return wrapper;
  }

  function createPostCard(post) {
    const article = document.createElement("article");

    article.className = "post-card";
    article.dataset.postId = post.id;

    const authorRow = document.createElement("div");
    authorRow.className = "post-top-row";

    const author = document.createElement("div");
    author.className = "post-header";

    author.innerHTML = `
      <div class="avatar post-avatar">✦</div>
      <div class="post-author">
        <strong>${escapeHTML(post.author || "Your TWINKLE space")}</strong>
        <small>@you · ${escapeHTML(formatDate(post.createdAt))}</small>
      </div>
    `;

    const menu = document.createElement("button");
    menu.className = "post-menu-button";
    menu.dataset.post-menu = "";
    menu.type = "button";
    menu.setAttribute("aria-label", "Post options");
    menu.textContent = "⋯";

    authorRow.append(author, menu);

    const content = document.createElement("div");
    content.className = "post-content";

    if (post.text) {
      const paragraph = document.createElement("p");
      paragraph.textContent = post.text;
      content.appendChild(paragraph);
    }

    if (post.media?.length) {
      const gallery = document.createElement("div");
      gallery.className = "post-gallery";

      post.media.forEach((file, index) => {
        gallery.appendChild(createMediaElement(file, index));
      });

      content.appendChild(gallery);
    }

    article.append(authorRow, content);

    article.appendChild(createActionBar(post));

    return article;
  }

  /* =======================================================
     10. POST ACTION BAR
     ======================================================= */

  function createActionBar(post) {
    const actions = document.createElement("div");

    actions.className = "post-actions";

    const star = document.createElement("button");

    star.className = "star-action";
    star.dataset.postStar = "";
    star.type = "button";
    star.setAttribute("aria-pressed", String(!!post.starred));

    star.innerHTML = `
      <span class="star-icon">${post.starred ? "💫" : "⭐️"}</span>
      <span class="star-count">${Number(post.starCount) || 0}</span>
    `;

    const comment = document.createElement("button");
    comment.dataset.post-comment = "";
    comment.type = "button";
    comment.setAttribute("aria-label", "Comment");

    comment.innerHTML = `
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M20.5 11.5a8.5 8.5 0 0 1-12.8 7.3L3 20
        l1.2-4.4A8.5 8.5 0 1 1 20.5 11.5Z"/>
      </svg>
    `;

    const repost = document.createElement("button");
    repost.dataset.postRepost = "";
    repost.type = "button";
    repost.setAttribute("aria-label", "Repost");

    repost.innerHTML = `
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M20 7V3l-4 4"/>
        <path d="M4 17v4l4-4"/>
        <path d="M20 7a8 8 0 0 0-14-3"/>
        <path d="M4 17a8 8 0 0 0 14 3"/>
      </svg>
    `;

    const save = document.createElement("button");
    save.dataset.post-save = "";
    save.type = "button";
    save.setAttribute("aria-label", "Save post");
    save.setAttribute("aria-pressed", String(!!post.saved));

    save.innerHTML = `
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M6 4.5A2.5 2.5 0 0 1 8.5 2h7
        A2.5 2.5 0 0 1 18 4.5V22l-6-4-6 4Z"/>
      </svg>
    `;

    if (post.saved) save.classList.add("saved");

    const share = document.createElement("button");
    share.dataset.post-share = "";
    share.type = "button";
    share.setAttribute("aria-label", "Share post");

    share.innerHTML = `
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="18" cy="5" r="3"/>
        <circle cx="6" cy="12" r="3"/>
        <circle cx="18" cy="19" r="3"/>
        <path d="m8.7 10.6 6.6-4.2"/>
        <path d="m8.7 13.4 6.6 4.2"/>
      </svg>
    `;

    actions.append(star, comment, repost, save, share);

    return actions;
  }

  /* =======================================================
     11. RENDER POSTS
     ======================================================= */

  function renderPosts() {
    if (!feed) return;

    feed.querySelectorAll("[data-generated-post]")
      .forEach(element => element.remove());

    posts
      .sort((a, b) => b.createdAt - a.createdAt)
      .forEach(post => {
        const card = createPostCard(post);
        card.dataset.generatedPost = "";
        feed.prepend(card);
      });

    renderSavedPosts();
  }

  function renderSavedPosts() {
    if (!savedFeed || !savedEmpty) return;

    savedFeed.innerHTML = "";

    const savedPosts = posts.filter(post => post.saved);

    savedEmpty.hidden = savedPosts.length > 0;

    savedPosts.forEach(post => {
      savedFeed.appendChild(createPostCard(post));
    });
  }

  /* =======================================================
     12. PUBLISH POST
     ======================================================= */

  publishButton?.addEventListener("click", async () => {
    const text = postTextarea?.value.trim() || "";

    if (!text && !selectedFiles.length) return;

    publishButton.disabled = true;

    try {
      const newPost = {
        id: createId(),
        author: "Your TWINKLE space",
        text,
        media: selectedFiles.map(file => ({
          blob: file,
          name: file.name,
          type: file.type
        })),
        createdAt: Date.now(),
        starCount: 0,
        starred: false,
        saved: false,
        reposted: false,
        comments: []
      };

      await savePostToDatabase(newPost);

      posts.push(newPost);

      renderPosts();
      resetComposer();
      navigateTo("hub");

      notify("Your post has been published! ✨");

    } catch (error) {
      console.error(error);
      notify("Unable to save your post. Check available storage.");
      updatePublishButton();
    }
  });

  /* =======================================================
     13. POST LOOKUP AND PERSISTENCE
     ======================================================= */

  function findPost(id) {
    return posts.find(post => post.id === id);
  }

  async function updatePost(post) {
    try {
      await savePostToDatabase(post);
      renderPosts();
    } catch (error) {
      console.error(error);
      notify("Unable to save this change.");
    }
  }

  /* =======================================================
     14. STAR, REPOST, SAVE AND SHARE
     ======================================================= */

  async function handlePostAction(button, article) {
    const id = article.dataset.postId;
    const post = findPost(id);

    if (!post) return;

    if (button.matches("[data-post-star]")) {
      post.starred = !post.starred;

      post.starCount = Math.max(
        0,
        (Number(post.starCount) || 0) + (post.starred ? 1 : -1)
      );

      await updatePost(post);
      return;
    }

    if (button.matches("[data-post-save]")) {
      post.saved = !post.saved;
      await updatePost(post);

      notify(post.saved ? "Post saved! ✨" : "Post unsaved.");
      return;
    }

    if (button.matches("[data-post-repost]")) {
      post.reposted = !post.reposted;
      await updatePost(post);

      notify(post.reposted ? "Post reposted." : "Repost undone.");
      return;
    }

    if (button.matches("[data-post-comment]")) {
      openPostDetail(id);
      return;
    }

    if (button.matches("[data-post-share]")) {
      await sharePost(post);
    }
  }

  async function sharePost(post) {
    const shareData = {
      title: "TWINKLE",
      text: post.text || "Check out this post on TWINKLE!"
    };

    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareData.text);
        notify("Post text copied.");
      } else {
        notify("Sharing is unavailable on this browser.");
      }
    } catch (error) {
      if (error.name !== "AbortError") {
        notify("Unable to share this post.");
      }
    }
  }

  /* Welcome post interactions */

  function setupWelcomePost() {
    const welcome = document.querySelector("[data-welcome-post]");

    if (!welcome) return;

    const starButton = welcome.querySelector("[data-demo-star]");
    const starIcon = welcome.querySelector(".star-icon");
    const starCount = welcome.querySelector("[data-demo-star-count]");

    const saveButton = welcome.querySelector("[data-demo-save]");

    let state = {
      starred: false,
      saved: false,
      count: Number(starCount?.textContent) || 128
    };

    try {
      const stored = JSON.parse(
        localStorage.getItem("twinkle-welcome-state") || "{}"
      );

      state = { ...state, ...stored };
    } catch (error) {}

    function renderWelcomeState() {
      if (starIcon) {
        starIcon.textContent = state.starred ? "💫" : "⭐️";
      }

      if (starCount) {
        starCount.textContent = state.count;
      }

      starButton?.setAttribute(
        "aria-pressed",
        String(state.starred)
      );

      starButton?.classList.toggle("starred", state.starred);

      saveButton?.setAttribute(
        "aria-pressed",
        String(state.saved)
      );

      saveButton?.classList.toggle("saved", state.saved);
    }

    function persistWelcome() {
      try {
        localStorage.setItem(
          "twinkle-welcome-state",
          JSON.stringify(state)
        );
      } catch (error) {}
    }

    starButton?.addEventListener("click", () => {
      state.starred = !state.starred;

      state.count = Math.max(
        0,
        state.count + (state.starred ? 1 : -1)
      );

      renderWelcomeState();
      persistWelcome();
    });

    saveButton?.addEventListener("click", () => {
      state.saved = !state.saved;
      renderWelcomeState();
      persistWelcome();

      notify(state.saved ? "Welcome post saved." : "Post unsaved.");
    });

    welcome.querySelector("[data-demo-comment]")
      ?.addEventListener("click", () => {
        openPostDetail("welcome");
      });

    welcome.querySelector("[data-demo-repost]")
      ?.addEventListener("click", () => {
        notify("Welcome post reposted locally.");
      });

    welcome.querySelector("[data-demo-share]")
      ?.addEventListener("click", () => {
        sharePost({
          text: "Welcome to TWINKLE — Connect. Discover. Create."
        });
      });

    renderWelcomeState();
  }

  /* =======================================================
     15. POST OPTIONS MENU
     ======================================================= */

  function closePostMenu() {
    document.querySelector(".twinkle-post-menu-overlay")?.remove();
  }

  function openPostMenu(postId, isWelcome = false) {
    closePostMenu();

    const overlay = document.createElement("div");
    overlay.className = "twinkle-post-menu-overlay";

    Object.assign(overlay.style, {
      position: "fixed",
      inset: "0",
      zIndex: "100000",
      background: "rgba(0,0,0,.65)",
      display: "flex",
      justifyContent: "center",
      alignItems: "flex-end"
    });

    const panel = document.createElement("div");

    panel.className = "twinkle-post-menu";

    Object.assign(panel.style, {
      width: "100%",
      maxWidth: "600px",
      padding: "24px",
      paddingBottom: "max(28px, env(safe-area-inset-bottom))",
      borderRadius: "24px 24px 0 0",
      background: "var(--surface, #171629)",
      color: "var(--text, white)"
    });

    const options = [
      ["edit", "✎", "Edit post"],
      ["delete", "⌫", "Delete post"],
      ["report", "⚑", "Report post"],
      ["save", "☆", "Save post"]
    ];

    options.forEach(([action, icon, label]) => {
      const button = document.createElement("button");

      button.type = "button";
      button.textContent = `${icon}   ${label}`;

      Object.assign(button.style, {
        display: "block",
        width: "100%",
        padding: "17px",
        marginBottom: "8px",
        textAlign: "left",
        border: "0",
        borderRadius: "12px",
        background: "transparent",
        color: "inherit",
        font: "inherit",
        cursor: "pointer"
      });

      button.addEventListener("click", async () => {
        closePostMenu();

        await handleMenuAction(action, postId, isWelcome);
      });

      panel.appendChild(button);
    });

    overlay.appendChild(panel);

    overlay.addEventListener("click", event => {
      if (event.target === overlay) closePostMenu();
    });

    body.appendChild(overlay);
  }

  async function handleMenuAction(action, id, isWelcome) {
    const post = findPost(id);

    if (action === "report") {
      const reason = prompt("Why are you reporting this post?");

      if (reason?.trim()) {
        notify("Report recorded locally. Backend moderation is not connected.");
      }

      return;
    }

    if (isWelcome) {
      if (action === "edit") {
        notify("The official welcome post cannot be edited.");
      } else if (action === "delete") {
        notify("The official welcome post cannot be deleted.");
      } else if (action === "save") {
        const save = document.querySelector("[data-demo-save]");
        save?.click();
      }

      return;
    }

    if (!post) return;

    if (action === "delete") {
      if (!confirm("Are you sure you want to delete this post?")) return;

      await deletePostFromDatabase(id);

      posts = posts.filter(item => item.id !== id);

      renderPosts();

      if (currentPage === "post-detail") {
        navigateTo("hub");
      }

      notify("Post deleted.");
      return;
    }

    if (action === "edit") {
      const updatedText = prompt("Edit your post:", post.text);

      if (updatedText === null) return;

      post.text = updatedText.trim();

      await updatePost(post);

      notify("Post updated.");
      return;
    }

    if (action === "save") {
      post.saved = !post.saved;

      await updatePost(post);

      notify(post.saved ? "Post saved." : "Post removed from saved posts.");
    }
  }

  /* =======================================================
     16. POST CLICK / DETAIL VIEW
     ======================================================= */

  function openPostDetail(id) {
    activePostId = id;

    const detailContainer = document.querySelector("[data-detail-post]");
    const commentsList = document.querySelector("[data-comments-list]");

    if (!detailContainer || !commentsList) return;

    detailContainer.innerHTML = "";
    commentsList.innerHTML = "";

    let card;

    if (id === "welcome") {
      const original = document.querySelector("[data-welcome-post]");

      if (original) {
        card = original.cloneNode(true);
        card.removeAttribute("data-welcome-post");

        card.querySelectorAll("button").forEach(button => {
          button.disabled = false;
        });
      }
    } else {
      const post = findPost(id);

      if (post) card = createPostCard(post);
    }

    if (!card) {
      notify("This post is no longer available.");
      return;
    }

    detailContainer.appendChild(card);

    if (id !== "welcome") {
      const post = findPost(id);

      (post?.comments || []).forEach(comment => {
        addCommentToView(comment.text, comment.createdAt);
      });
    }

    previousPage = currentPage === "post-detail" ? "hub" : currentPage;

    navigateTo("post-detail");
  }

  function addCommentToView(text, createdAt) {
    const commentsList = document.querySelector("[data-comments-list]");

    if (!commentsList) return;

    const item = document.createElement("div");
    item.className = "twinkle-comment";

    const paragraph = document.createElement("p");
    paragraph.textContent = text;

    const date = document.createElement("small");
    date.textContent = formatDate(createdAt);

    item.append(paragraph, date);
    commentsList.appendChild(item);
  }

  /* =======================================================
     17. COMMENT SUBMISSION
     ======================================================= */

  const commentForm = document.querySelector("[data-comment-form]");
  const commentInput = document.querySelector("[data-comment-input]");

  commentForm?.addEventListener("submit", async event => {
    event.preventDefault();

    const message = commentInput?.value.trim();

    if (!message) return;

    const comment = {
      text: message,
      createdAt: Date.now()
    };

    if (activePostId === "welcome") {
      addCommentToView(comment.text, comment.createdAt);
      commentInput.value = "";
      return;
    }

    const post = findPost(activePostId);

    if (!post) return;

    post.comments ||= [];
    post.comments.push(comment);

    await savePostToDatabase(post);

    addCommentToView(comment.text, comment.createdAt);

    commentInput.value = "";
  });

  /* =======================================================
     18. EVENT DELEGATION FOR POSTS
     ======================================================= */

  document.addEventListener("click", event => {
    const menuButton = event.target.closest("[data-post-menu]");

    if (menuButton) {
      const article = menuButton.closest("[data-post-id]");

      if (article) {
        openPostMenu(article.dataset.postId);
      } else if (menuButton.closest("[data-welcome-post]")) {
        openPostMenu("welcome", true);
      }

      return;
    }

    const welcome = event.target.closest("[data-welcome-post]");

    if (welcome && event.target.closest(".post-menu-button")) {
      openPostMenu("welcome", true);
      return;
    }

    const actionButton = event.target.closest(
      "[data-post-star], [data-post-save], [data-post-repost], [data-post-comment], [data-post-share]"
    );

    if (actionButton) {
      const article = actionButton.closest("[data-post-id]");

      if (article) {
        handlePostAction(actionButton, article);
      }

      return;
    }

    const article = event.target.closest(
      ".post-card:not([data-welcome-post])"
    );

    if (
      article &&
      !event.target.closest("button, a, input, textarea, video")
    ) {
      openPostDetail(article.dataset.postId);
    }
  });

  /* =======================================================
     19. WELCOME POST MENU BUTTON
     ======================================================= */

  const welcomePost = document.querySelector("[data-welcome-post]");

  if (welcomePost && !welcomePost.querySelector("[data-post-menu]")) {
    const menu = document.createElement("button");

    menu.className = "post-menu-button";
    menu.dataset.postMenu = "";
    menu.type = "button";
    menu.setAttribute("aria-label", "Post options");
    menu.textContent = "⋯";

    const topRow = welcomePost.querySelector(".post-top-row");

    if (topRow) {
      topRow.appendChild(menu);
    } else {
      welcomePost.prepend(menu);
    }
  }

  /* =======================================================
     20. SEARCH
     ======================================================= */

  const searchInput = document.querySelector("[data-search-input]");
  const searchSubmit = document.querySelector("[data-search-submit]");

  function performSearch() {
    const query = searchInput?.value.trim();

    if (!query) return;

    const results = posts.filter(post =>
      post.text.toLowerCase().includes(query.toLowerCase())
    );

    if (!results.length) {
      notify("No matching local posts found.");
      return;
    }

    notify(`${results.length} matching post(s) found.`);
  }

  searchSubmit?.addEventListener("click", performSearch);

  searchInput?.addEventListener("keydown", event => {
    if (event.key === "Enter") performSearch();
  });

  /* =======================================================
     21. FLOATING CREATE BUTTON
     ======================================================= */

  floatingCreate?.addEventListener("click", () => {
    resetComposer();
    navigateTo("create");
  });

  /* =======================================================
     22. INITIALIZE DATABASE AND LOAD POSTS
     ======================================================= */

  try {
    database = await openDatabase();

    posts = await getAllDatabasePosts();

    renderPosts();

    console.log("TWINKLE: IndexedDB initialized.");
  } catch (error) {
    console.error("TWINKLE database error:", error);

    notify(
      "Local database unavailable. Posts may not persist."
    );
  }

  /* =======================================================
     23. INITIALIZE WELCOME POST
     ======================================================= */

  setupWelcomePost();

  updatePublishButton();

  console.log("TWINKLE Cosmic Interface initialized ✨");

});
