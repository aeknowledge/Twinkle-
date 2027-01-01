/* =========================================================
   TWINKLE — COMPLETE UPDATED APP ENGINE
   Immersive Scrolling • Navigation • Posts • Comments
   Stars • Reposts • Bookmarks • Post Details • Create
   Full-screen Composer • Search • Media • Local Storage
   ========================================================= */

document.addEventListener("DOMContentLoaded", () => {
  "use strict";

  /* =======================================================
     1. ELEMENTS AND CONFIGURATION
     ======================================================= */

  const body = document.body;
  const html = document.documentElement;

  const appMain = document.querySelector("[data-scroll-area]");
  const feed = document.querySelector("[data-feed]");
  const themeButton = document.querySelector("[data-theme-toggle]");

  const floatingCreate = document.querySelector("[data-nav='create']");
  const bottomNav = document.querySelector(".bottom-nav");

  const createPage = document.querySelector('[data-page="create"]');
  const publishButton = document.querySelector("[data-publish]");
  const textInput = createPage?.querySelector("[data-post-text]");

  const mediaPreview = document.querySelector("[data-media-preview]");
  const previewContent = document.querySelector("[data-preview-content]");

  const imageInput = document.querySelector("[data-image-input]");
  const cameraInput = document.querySelector("[data-camera-input]");
  const videoInput = document.querySelector("[data-video-input]");

  const searchInput = document.querySelector("[data-search-input]");
  const searchSubmit = document.querySelector("[data-search-submit]");

  const STORAGE_KEY = "twinkle-permanent-data-v1";
  const USER_KEY = "twinkle-browser-user-v1";
  const THEME_KEY = "twinkle-theme";

  const MAX_MEDIA_SIZE = 3 * 1024 * 1024;

  let currentPage = "hub";
  let currentPostId = null;
  let navigationHistory = [];

  let selectedMedia = null;
  let selectedMediaType = null;

  let posts = [];

  const pages = [...document.querySelectorAll("[data-page]")];
  const navigationButtons = [
    ...document.querySelectorAll("[data-nav]")
  ];

  const fullScreenPages = [
    "ai",
    "search",
    "messages",
    "notifications",
    "profile",
    "saved",
    "connect",
    "explore",
    "post-detail",
    "create"
  ];

  /* =======================================================
     2. UTILITIES
     ======================================================= */

  /**
   * Generate a unique identifier.
   * Uses the browser's cryptographic API when available.
   * Includes a fallback for older environments.
   */
  function createId() {
    try {
      if (
        globalThis.crypto &&
        typeof globalThis.crypto.randomUUID === "function"
      ) {
        return globalThis.crypto.randomUUID();
      }

      if (
        globalThis.crypto &&
        typeof globalThis.crypto.getRandomValues === "function"
      ) {
        const bytes = new Uint8Array(16);

        globalThis.crypto.getRandomValues(bytes);

        return "twinkle-" +
          Array.from(bytes)
            .map(byte => byte.toString(16).padStart(2, "0"))
            .join("");
      }
    } catch (error) {
      console.warn("TWINKLE: Secure ID generation unavailable.", error);
    }

    return "twinkle-" +
      Date.now().toString(36) +
      "-" +
      Math.random().toString(36).slice(2) +
      Math.random().toString(36).slice(2);
  }

  /**
   * Escape HTML-sensitive characters.
   * Prevents user-generated text from becoming executable HTML.
   */
  function escapeHTML(value) {
    const replacements = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    };

    return String(value ?? "").replace(
      /[&<>"']/g,
      character => replacements[character]
    );
  }

  /**
   * Retrieve or create a persistent browser user ID.
   */
  function getUserId() {
    try {
      const existingId = localStorage.getItem(USER_KEY);

      if (
        typeof existingId === "string" &&
        existingId.trim().length > 0
      ) {
        return existingId;
      }

      const newId = "user-" + createId();

      localStorage.setItem(USER_KEY, newId);

      return newId;

    } catch (error) {
      console.warn(
        "TWINKLE: Persistent user identification unavailable.",
        error
      );

      return "temporary-" + createId();
    }
  }

  /**
   * Current browser user.
   */
  const userId = getUserId();

  /* =======================================================
     3. NOTIFICATIONS
     ======================================================= */

  let noticeTimer = null;

  function showGlobalMessage(message) {
    let notice = document.querySelector(".twinkle-global-notice");

    if (!notice) {
      notice = document.createElement("div");

      notice.className = "twinkle-global-notice";
      notice.setAttribute("role", "status");
      notice.setAttribute("aria-live", "polite");

      Object.assign(notice.style, {
        position: "fixed",
        zIndex: "10000",
        left: "50%",
        bottom: "calc(25px + env(safe-area-inset-bottom, 0px))",
        transform: "translateX(-50%)",
        padding: "12px 18px",
        maxWidth: "90%",
        borderRadius: "12px",
        background: "var(--surface)",
        color: "var(--text)",
        border: "1px solid var(--border)",
        boxShadow: "var(--cosmic-glow)",
        textAlign: "center",
        fontSize: "13px"
      });

      body.appendChild(notice);
    }

    notice.textContent = message;
    notice.style.display = "block";

    clearTimeout(noticeTimer);

    noticeTimer = setTimeout(() => {
      notice.style.display = "none";
    }, 3000);
  }

  /* =======================================================
     4. DEFAULT POST
     ======================================================= */

  const welcomePost = {
    id: "twinkle-welcome",
    ownerId: null,
    author: "TWINKLE Community",
    username: "@twinkle · Welcome",

    text: [
      "Every great connection begins with an idea. Every great journey begins with one step.",
      "Welcome to TWINKLE — a place where people, knowledge and opportunities meet."
    ],

    media: null,
    mediaType: null,
    isWelcome: true,

    starBaseCount: 0,
    stars: [],
    reposts: [],
    comments: [],
    savedBy: [],

    createdAt: Date.now()
  };

  /* =======================================================
     5. POST DATA AND STORAGE
     ======================================================= */

  function normalizePost(post) {
    if (!post || typeof post !== "object" || !post.id) {
      return null;
    }

    return {
      ...post,

      id: String(post.id),
      ownerId: post.ownerId || null,

      author: String(post.author || "TWINKLE User"),
      username: String(post.username || "@user"),

      text: Array.isArray(post.text)
        ? post.text.map(String)
        : typeof post.text === "string"
          ? [post.text]
          : [],

      media: typeof post.media === "string"
        ? post.media
        : null,

      mediaType: ["image", "video"].includes(post.mediaType)
        ? post.mediaType
        : null,

      stars: Array.isArray(post.stars)
        ? [...new Set(post.stars.map(String))]
        : [],

      reposts: Array.isArray(post.reposts)
        ? [...new Set(post.reposts.map(String))]
        : [],

      savedBy: Array.isArray(post.savedBy)
        ? [...new Set(post.savedBy.map(String))]
        : [],

      comments: Array.isArray(post.comments)
        ? post.comments
            .filter(comment => comment && comment.id)
            .map(comment => ({
              id: String(comment.id),
              userId: comment.userId || null,
              author: String(comment.author || "User"),
              text: String(comment.text || ""),
              createdAt: Number(comment.createdAt) || Date.now()
            }))
        : [],

      starBaseCount: Math.max(
        0,
        Number(post.starBaseCount) || 0
      ),

      createdAt: Number(post.createdAt) || Date.now()
    };
  }

  function savePosts(showError = true) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(posts));
      return true;
    } catch (error) {
      console.error("TWINKLE storage error:", error);

      if (showError) {
        showGlobalMessage(
          "Storage is full. Remove large attachments or older posts."
        );
      }

      return false;
    }
  }

  function loadPosts() {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);

      posts = stored ? JSON.parse(stored) : [];

      if (!Array.isArray(posts)) posts = [];

      posts = posts.map(normalizePost).filter(Boolean);

    } catch (error) {
      console.error("Unable to load posts:", error);
      posts = [];
    }

    if (!posts.some(post => post.id === welcomePost.id)) {
      posts.unshift(welcomePost);
    }

    const seen = new Set();

    posts = posts.filter(post => {
      if (seen.has(post.id)) return false;
      seen.add(post.id);
      return true;
    });

    savePosts(false);
  }

  function updateData(callback) {
    const previous = JSON.stringify(posts);

    try {
      callback();

      if (!savePosts()) {
        posts = JSON.parse(previous);
        return false;
      }

      return true;

    } catch (error) {
      console.error("TWINKLE update failed:", error);
      posts = JSON.parse(previous);

      showGlobalMessage("Unable to complete that action.");

      return false;
    }
  }

  function getPost(id) {
    return posts.find(post => post.id === id);
  }

  function isStarred(post) {
    return post.stars.includes(userId);
  }

  function isReposted(post) {
    return post.reposts.includes(userId);
  }

  function isSaved(post) {
    return post.savedBy.includes(userId);
  }

  function isOwner(post) {
    return post.ownerId === userId;
  }

  /* =======================================================
     6. THEME
     ======================================================= */

  function applyTheme(theme) {
    theme = theme === "light" ? "light" : "dark";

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
      localStorage.setItem(THEME_KEY, theme);
    } catch {}
  }

  let initialTheme = "dark";

  try {
    initialTheme = localStorage.getItem(THEME_KEY) || "dark";
  } catch {}

  applyTheme(initialTheme);

  themeButton?.addEventListener("click", () => {
    applyTheme(
      html.dataset.theme === "dark" ? "light" : "dark"
    );
  });

  /* =======================================================
     7. IMMERSIVE NAVIGATION
     ======================================================= */

  function updateFloatingButton() {
    if (!floatingCreate) return;

    const isFeed =
      currentPage === "hub" ||
      currentPage === "following";

    const isFullscreen = fullScreenPages.includes(currentPage);

    floatingCreate.hidden = isFullscreen;

    body.classList.toggle("is-feed-page", isFeed);
    body.classList.toggle("is-create-screen", currentPage === "create");
    body.classList.toggle("is-fullscreen", isFullscreen);
    body.classList.toggle("is-detail", currentPage === "post-detail");
  }

  function navigateTo(pageName, remember = true) {
    const target = pages.find(
      page => page.dataset.page === pageName
    );

    if (!target) {
      console.warn("Page not found:", pageName);
      return false;
    }

    if (remember && currentPage !== pageName) {
      navigationHistory.push(currentPage);

      if (navigationHistory.length > 50) {
        navigationHistory.shift();
      }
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

    body.classList.remove(
      "is-scrolling",
      "is-feed-scrolling"
    );

    if (appMain) {
      appMain.scrollTo({
        top: 0,
        behavior: "auto"
      });
    }

    lastScrollPosition = 0;

    updateFloatingButton();

    if (pageName === "saved") renderSavedPosts();

    if (pageName === "hub") renderFeed();

    if (pageName === "following") renderFollowingFeed();

    return true;
  }

  function goBack() {
    const previous = navigationHistory.pop();

    if (currentPage === "post-detail") {
      currentPostId = null;
    }

    navigateTo(previous || "hub", false);
  }

  navigationButtons.forEach(button => {
    button.addEventListener("click", event => {
      event.preventDefault();

      const destination = button.dataset.nav;

      if (destination === "create") {
        openComposer();
        return;
      }

      if (destination !== currentPage) {
        navigateTo(destination);
      }
    });
  });

  document.querySelectorAll("[data-screen-back]").forEach(button => {
    button.addEventListener("click", goBack);
  });

  window.addEventListener("popstate", goBack);

 
 
  /* =======================================================
     8. IMMERSIVE FEED SCROLLING + FLOATING CREATE BUTTON
     ======================================================= */

  let scrollTimer = null;
  let lastScrollPosition = 0;

  function handleFeedScroll() {
    const immersiveFeed =
      currentPage === "hub" ||
      currentPage === "following";

    if (!immersiveFeed || !appMain) {
      body.classList.remove(
        "is-feed-scrolling",
        "is-scrolling",
        "is-scroll-down",
        "is-scroll-up"
      );

      return;
    }

    const position = appMain.scrollTop;
    const difference = position - lastScrollPosition;

    if (Math.abs(difference) > 1) {

      body.classList.add("is-feed-scrolling");
      body.classList.add("is-scrolling");

      if (difference < 0) {
        // Scrolling UP: move the plus button to the bottom-left.
        body.classList.add("is-scroll-up");
        body.classList.remove("is-scroll-down");

      } else {
        // Scrolling DOWN: restore the original plus position.
        body.classList.add("is-scroll-down");
        body.classList.remove("is-scroll-up");
      }
    }

    lastScrollPosition = position;

    clearTimeout(scrollTimer);

    scrollTimer = setTimeout(() => {

      // Scrolling stopped: restore the original position.
      body.classList.remove(
        "is-feed-scrolling",
        "is-scrolling",
        "is-scroll-down",
        "is-scroll-up"
      );

      lastScrollPosition = appMain.scrollTop;

    }, 650);
  }

  appMain?.addEventListener("scroll", handleFeedScroll, {
    passive: true
  });



  /* =======================================================
     9. MEDIA RENDERING
     ======================================================= */

  function safeMedia(post) {
    if (!post.media) return "";

    const validImage =
      /^data:image\/(jpeg|jpg|png|gif|webp);base64,/i;

    const validVideo =
      /^data:video\/(mp4|webm|ogg);base64,/i;

    if (
      post.mediaType === "image" &&
      validImage.test(post.media)
    ) {
      return `
        <img class="post-media"
          src="${escapeHTML(post.media)}"
          alt="Post attachment"
          loading="lazy">
      `;
    }

    if (
      post.mediaType === "video" &&
      validVideo.test(post.media)
    ) {
      return `
        <video class="post-media"
          src="${escapeHTML(post.media)}"
          controls playsinline preload="metadata"></video>
      `;
    }

    return "";
  }

  /* =======================================================
     10. POST RENDERING
     ======================================================= */

  
function renderPost(post) {
  const starred = isStarred(post);
  const reposted = isReposted(post);
  const saved = isSaved(post);

  const starCount =
    post.starBaseCount + post.stars.length;

  const commentCount = post.comments.length;
  const repostCount = post.reposts.length;

  const content = post.text
    .map(paragraph => `<p>${escapeHTML(paragraph)}</p>`)
    .join("");

  const welcomeVisual = post.isWelcome
    ? `
      <div class="post-image">
        <span class="post-star">✦</span>
        <strong>CONNECT. DISCOVER. CREATE.</strong>
        <small>A world of possibilities.</small>
      </div>
    `
    : "";

  return `
    <article class="post-card"
      data-post-id="${escapeHTML(post.id)}">

      <div class="post-top-row">

        <div class="post-header">
          <div class="avatar post-avatar">✦</div>

          <div class="post-author">
            <strong>${escapeHTML(post.author)}</strong>
            <small>${escapeHTML(post.username)}</small>
          </div>
        </div>

        <button class="post-menu-button"
          data-open-post-menu
          aria-label="Post options"
          aria-haspopup="menu"
          aria-expanded="false"
          type="button">⋯</button>

      </div>

      <div class="post-content">
        ${content}
        ${safeMedia(post)}
      </div>

      ${welcomeVisual}

      <div class="post-actions">

        <!-- STAR -->
        <button class="star-action ${starred ? "starred" : ""}"
          data-post-star
          aria-pressed="${starred}"
          aria-label="${starred ? "Remove star" : "Star this post"}"
          type="button">

          <span class="star-icon">
            ${starred ? "💫" : "⭐️"}
          </span>

          ${starCount > 0
            ? `<span class="star-count">${starCount}</span>`
            : ""}

        </button>

        <!-- COMMENT: CIRCULAR REPLY ARROW -->
        <button data-post-comment
          aria-label="Comment"
          title="Comment"
          type="button">

          <svg width="25" height="25"
            viewBox="0 0 32 32"
            fill="none"
            stroke="currentColor"
            stroke-width="2.5"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true">

            <path d="
              M16 3.5
              C9.1 3.5 3.5 9.1 3.5 16
              C3.5 18.9 4.5 21.5 6.1 23.6
              L4.5 29
              L10.3 27.2
              C12.1 28.1 14 28.5 16 28.5
              C22.9 28.5 28.5 22.9 28.5 16
              C28.5 9.1 22.9 3.5 16 3.5Z
            "/>

            <path d="
              M21.5 17.5
              V16
              C21.5 13.2 19.3 11 16.5 11
              H10
            "/>

            <path d="
              M14.5 6.5
              L10 11
              L14.5 15.5
            "/>

          </svg>

          ${commentCount > 0
            ? `<span class="action-count">${commentCount}</span>`
            : ""}

        </button>

        <!-- REPOST: TWO VERTICAL OPPOSITE ARROWS -->
        <button data-post-repost
          class="${reposted ? "reposted" : ""}"
          aria-pressed="${reposted}"
          aria-label="${reposted ? "Undo repost" : "Repost"}"
          title="Repost"
          type="button">

          <svg width="25" height="25"
            viewBox="0 0 32 32"
            fill="none"
            stroke="currentColor"
            stroke-width="2.7"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true">

            <path d="M11 3.5 V28.5"/>
            <path d="M5.5 23 L11 28.5 L16.5 23"/>

            <path d="M21 28.5 V3.5"/>
            <path d="M15.5 9 L21 3.5 L26.5 9"/>

          </svg>

          ${repostCount > 0
            ? `<span class="action-count">${repostCount}</span>`
            : ""}

        </button>

        <!-- BOOKMARK -->
        <button data-post-save
          class="${saved ? "saved" : ""}"
          aria-pressed="${saved}"
          aria-label="${saved ? "Remove bookmark" : "Save post"}"
          title="Save post"
          type="button">

          <svg width="25" height="25"
            viewBox="0 0 32 32"
            fill="none"
            stroke="currentColor"
            stroke-width="2.2"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true">

            <path d="
              M8 4
              H24
              V28
              L16 22.5
              L8 28
              Z
            "/>

          </svg>

        </button>

        <!-- SHARE: PAPER PLANE -->
        <button data-post-share
          aria-label="Share post"
          title="Share post"
          type="button">

          <svg width="25" height="25"
            viewBox="0 0 32 32"
            fill="currentColor"
            stroke="none"
            aria-hidden="true">

            <path d="
              M28.5 3.5
              L3.8 13.2
              C2.1 13.9 2.2 15.3 3.9 15.8
              L12.5 18.7
              L15.4 27.3
              C15.9 29 17.3 29.1 18 27.4
              Z
            "/>

          </svg>

        </button>

      </div>

    </article>
  `;
}

  /* =======================================================
     11. FEED
     ======================================================= */

  function getOrderedPosts() {
    const welcome = posts.filter(
      post => post.id === "twinkle-welcome"
    );

    const others = posts
      .filter(post => post.id !== "twinkle-welcome")
      .sort((a, b) => b.createdAt - a.createdAt);

    return [...welcome, ...others];
  }

  function renderFeed() {
    if (!feed) return;

    feed.innerHTML = getOrderedPosts()
      .map(renderPost)
      .join("");
  }

  function renderFollowingFeed() {
    const followingPage = document.querySelector(
      '[data-page="following"]'
    );

    if (!followingPage) return;

    let followingFeed = followingPage.querySelector(
      "[data-following-feed]"
    );

    if (!followingFeed) {
      followingFeed = document.createElement("div");
      followingFeed.dataset.followingFeed = "";

      const featureCard = followingPage.querySelector(".feature-card");

      if (featureCard) {
        followingPage.insertBefore(followingFeed, featureCard);
      } else {
        followingPage.appendChild(followingFeed);
      }
    }

    // No following relationship or backend is connected yet.
    followingFeed.innerHTML = `
      <div class="empty-state">
        <p>Posts from people you follow will appear here.</p>
      </div>
    `;
  }

  /* =======================================================
     12. POST DETAILS
     ======================================================= */

  function openPost(postId) {
    const post = getPost(postId);

    if (!post) return;

    const detailContainer = document.querySelector(
      "[data-detail-post]"
    );

    if (!detailContainer) {
      showGlobalMessage("Post detail screen is unavailable.");
      return;
    }

    currentPostId = postId;

    detailContainer.innerHTML = renderPost(post);

    renderComments();

    const menu = document.querySelector("[data-detail-menu]");

    if (menu) menu.hidden = true;

    updateDetailMenu();

    navigateTo("post-detail");
  }

  function updateDetailMenu() {
    const post = getPost(currentPostId);

    const editButton = document.querySelector("[data-edit-post]");
    const deleteButton = document.querySelector("[data-delete-post]");
    const saveButton = document.querySelector("[data-save-detail]");

    if (editButton) {
      editButton.hidden = !post || !isOwner(post);
    }

    if (deleteButton) {
      deleteButton.hidden =
        !post || !isOwner(post) || post.isWelcome;
    }

    if (saveButton && post) {
      saveButton.textContent = isSaved(post)
        ? "Remove saved post"
        : "Save post";
    }
  }

  function refreshViews() {
    renderFeed();
    renderSavedPosts();
    renderFollowingFeed();

    if (currentPage === "post-detail" && currentPostId) {
      const post = getPost(currentPostId);

      if (post) {
        const detail = document.querySelector("[data-detail-post]");

        if (detail) {
          detail.innerHTML = renderPost(post);
        }

        renderComments();
        updateDetailMenu();

      } else {
        goBack();
      }
    }
  }

  document.querySelector("[data-post-back]")
    ?.addEventListener("click", goBack);

  /* =======================================================
     13. POST ACTIONS
     ======================================================= */

  function handlePostAction(event) {
    const button = event.target.closest("button");

    if (!button) return;

    const article = button.closest("[data-post-id]");

    if (!article) return;

    const post = getPost(article.dataset.postId);

    if (!post) return;

    if (button.matches("[data-post-star]")) {
      const success = updateData(() => {
        post.stars = isStarred(post)
          ? post.stars.filter(id => id !== userId)
          : [...post.stars, userId];
      });

      if (success) refreshViews();

      return;
    }

    if (button.matches("[data-post-repost]")) {
      const wasReposted = isReposted(post);

      const success = updateData(() => {
        post.reposts = wasReposted
          ? post.reposts.filter(id => id !== userId)
          : [...post.reposts, userId];
      });

      if (success) {
        refreshViews();

        showGlobalMessage(
          wasReposted ? "Repost removed." : "Post reposted."
        );
      }

      return;
    }

    if (button.matches("[data-post-save]")) {
      const wasSaved = isSaved(post);

      const success = updateData(() => {
        post.savedBy = wasSaved
          ? post.savedBy.filter(id => id !== userId)
          : [...post.savedBy, userId];
      });

      if (success) {
        refreshViews();

        showGlobalMessage(
          wasSaved ? "Post removed from saved posts." : "Post saved."
        );
      }

      return;
    }

    if (button.matches("[data-post-comment]")) {
      openPost(post.id);

      setTimeout(() => {
        document.querySelector("[data-comment-input]")?.focus();
      }, 200);

      return;
    }

    if (button.matches("[data-post-share]")) {
      sharePost(post);
      return;
    }

    if (button.matches("[data-open-post-menu]")) {
      event.stopPropagation();
      toggleFeedPostMenu(post, button);
      return;
    }

    if (button.matches("[data-feed-menu-action]")) {
      event.stopPropagation();
      handleFeedMenuAction(post, button.dataset.feedMenuAction);
      return;
    }
  }

  /* =======================================================
     14. FUNCTIONAL PRE-OPEN POST MENU
     ======================================================= */

  function closeFeedPostMenus() {
    document.querySelectorAll("[data-feed-post-menu]").forEach(menu => {
      menu.remove();
    });

    document.querySelectorAll("[data-open-post-menu][aria-expanded='true']")
      .forEach(button => button.setAttribute("aria-expanded", "false"));
  }

  function toggleFeedPostMenu(post, button) {
    const existing = button.parentElement.querySelector("[data-feed-post-menu]");

    if (existing) {
      existing.remove();
      button.setAttribute("aria-expanded", "false");
      return;
    }

    closeFeedPostMenus();

    const menu = document.createElement("div");
    menu.className = "post-options-menu";
    menu.dataset.feedPostMenu = "";
    menu.setAttribute("role", "menu");

    const actions = [];

    if (isOwner(post)) {
      actions.push(
        { action: "edit", label: "Edit post" },
        { action: "delete", label: "Delete post", danger: true }
      );
    }

    actions.push(
      {
        action: "save",
        label: isSaved(post) ? "Remove saved post" : "Save post"
      },
      { action: "report", label: "Report post", danger: true }
    );

    menu.innerHTML = actions.map(item => `
      <button type="button" role="menuitem"
        data-feed-menu-action="${item.action}"
        class="${item.danger ? "menu-danger" : ""}">
        ${item.label}
      </button>
    `).join("");

    Object.assign(menu.style, {
      position: "absolute",
      top: "calc(100% + 8px)",
      right: "0",
      zIndex: "500",
      minWidth: "170px",
      display: "grid",
      gap: "4px",
      padding: "8px",
      border: "1px solid var(--border)",
      borderRadius: "12px",
      background: "var(--surface)",
      boxShadow: "0 12px 32px rgba(0,0,0,.25)"
    });

    menu.querySelectorAll("button").forEach(item => {
      Object.assign(item.style, {
        width: "100%",
        padding: "10px 12px",
        border: "0",
        borderRadius: "8px",
        background: "transparent",
        color: "var(--text)",
        textAlign: "left",
        cursor: "pointer"
      });
    });

    const topRow = button.closest(".post-top-row");

    if (topRow) {
      if (getComputedStyle(topRow).position === "static") {
        topRow.style.position = "relative";
      }

      topRow.appendChild(menu);
    } else {
      button.parentElement.appendChild(menu);
    }

    button.setAttribute("aria-expanded", "true");
  }

  function handleFeedMenuAction(post, action) {
    closeFeedPostMenus();

    if (action === "edit") {
      if (!isOwner(post)) {
        showGlobalMessage("You can only edit your own posts.");
        return;
      }

      const updatedText = prompt(
        "Edit your post:",
        post.text.join("\n\n")
      );

      if (updatedText === null) return;

      const cleaned = updatedText.trim();

      if (!cleaned && !post.media) {
        showGlobalMessage("A post cannot be empty.");
        return;
      }

      if (updateData(() => {
        post.text = cleaned
          ? cleaned.split(/\n\s*\n/)
          : [];
      })) {
        refreshViews();
        showGlobalMessage("Post updated.");
      }

      return;
    }

    if (action === "delete") {
      if (!isOwner(post) || post.isWelcome) {
        showGlobalMessage("This post cannot be deleted.");
        return;
      }

      if (!confirm("Are you sure you want to delete this post?")) {
        return;
      }

      if (updateData(() => {
        posts = posts.filter(item => item.id !== post.id);
      })) {
        refreshViews();
        showGlobalMessage("Post deleted.");
      }

      return;
    }

    if (action === "save") {
      const wasSaved = isSaved(post);

      if (updateData(() => {
        post.savedBy = wasSaved
          ? post.savedBy.filter(id => id !== userId)
          : [...post.savedBy, userId];
      })) {
        refreshViews();

        showGlobalMessage(
          wasSaved
            ? "Post removed from saved posts."
            : "Post saved."
        );
      }

      return;
    }

    if (action === "report") {
      if (!confirm("Would you like to report this post?")) {
        return;
      }

      showGlobalMessage(
        "Report noted on this device. Server-side reporting is not connected."
      );
    }
  }

  document.addEventListener("click", handlePostAction);

  document.addEventListener("click", event => {
    if (
      event.target.closest(
        "[data-open-post-menu], [data-feed-post-menu]"
      )
    ) {
      return;
    }

    closeFeedPostMenus();
  });

  document.addEventListener("click", event => {
    const article = event.target.closest(
      ".post-card[data-post-id]"
    );

    if (!article) return;

    if (event.target.closest("button, input, video, a")) return;

    openPost(article.dataset.postId);
  });

  /* =======================================================
     15. SHARE POST
     ======================================================= */

  async function sharePost(post) {
    const shareData = {
      title: "TWINKLE",
      text: (post.text || []).join("\n")
    };

    try {
      if (navigator.share) {
        await navigator.share(shareData);

      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(
          `${shareData.title}\n${shareData.text}`
        );

        showGlobalMessage("Post copied to clipboard.");

      } else {
        showGlobalMessage("Sharing is unavailable on this browser.");
      }

    } catch (error) {
      if (error.name !== "AbortError") {
        showGlobalMessage("Unable to share this post.");
      }
    }
  }

  /* =======================================================
     16. COMMENTS
     ======================================================= */

  function renderComments() {
    const list = document.querySelector("[data-comments-list]");

    if (!list || !currentPostId) return;

    const post = getPost(currentPostId);

    if (!post) return;

    if (!post.comments.length) {
      list.innerHTML = `
        <div class="empty-state">
          <p>No comments yet. Start the conversation.</p>
        </div>
      `;

      return;
    }

    list.innerHTML = post.comments.map(comment => `
      <div class="comment-item"
        data-comment-id="${escapeHTML(comment.id)}">

        <p>
          <strong>${escapeHTML(comment.author)}</strong><br>
          ${escapeHTML(comment.text)}
        </p>

        ${comment.userId === userId
          ? `
            <button class="delete-comment"
              data-delete-comment
              type="button">Delete</button>
          `
          : ""}

      </div>
    `).join("");
  }

  const commentForm = document.querySelector("[data-comment-form]");

  commentForm?.addEventListener("submit", event => {
    event.preventDefault();

    const input = document.querySelector("[data-comment-input]");
    const message = input?.value.trim();

    if (!message || !currentPostId) return;

    const post = getPost(currentPostId);

    if (!post) return;

    const success = updateData(() => {
      post.comments.push({
        id: createId(),
        userId,
        author: "You",
        text: message,
        createdAt: Date.now()
      });
    });

    if (success) {
      input.value = "";

      refreshViews();

      input.focus();
    }
  });

  document.addEventListener("click", event => {
    const button = event.target.closest("[data-delete-comment]");

    if (!button) return;

    const item = button.closest("[data-comment-id]");
    const post = getPost(currentPostId);

    if (!post || !item) return;

    const comment = post.comments.find(
      entry => entry.id === item.dataset.commentId
    );

    if (!comment || comment.userId !== userId) return;

    const success = updateData(() => {
      post.comments = post.comments.filter(
        entry => entry.id !== comment.id
      );
    });

    if (success) refreshViews();
  });

  /* =======================================================
     17. POST DETAIL MENU
     ======================================================= */

  const detailMenuButton = document.querySelector(
    "[data-detail-menu-button]"
  );

  const detailMenu = document.querySelector("[data-detail-menu]");

  detailMenuButton?.addEventListener("click", event => {
    event.stopPropagation();

    if (detailMenu) {
      detailMenu.hidden = !detailMenu.hidden;
    }
  });

  document.addEventListener("click", event => {
    if (
      detailMenu &&
      !event.target.closest("[data-detail-menu]") &&
      !event.target.closest("[data-detail-menu-button]")
    ) {
      detailMenu.hidden = true;
    }
  });

  /* EDIT POST */

  document.querySelector("[data-edit-post]")
    ?.addEventListener("click", () => {
      const post = getPost(currentPostId);

      if (!post || !isOwner(post)) {
        showGlobalMessage("You can only edit your own posts.");
        return;
      }

      const updatedText = prompt(
        "Edit your post:",
        post.text.join("\n\n")
      );

      if (updatedText === null) return;

      const cleaned = updatedText.trim();

      if (!cleaned && !post.media) {
        showGlobalMessage("A post cannot be empty.");
        return;
      }

      const success = updateData(() => {
        post.text = cleaned
          ? cleaned.split(/\n\s*\n/)
          : [];
      });

      if (success) {
        refreshViews();
        showGlobalMessage("Post updated.");
      }

      if (detailMenu) detailMenu.hidden = true;
    });

  /* DELETE POST */

  document.querySelector("[data-delete-post]")
    ?.addEventListener("click", () => {
      const post = getPost(currentPostId);

      if (!post || !isOwner(post) || post.isWelcome) {
        showGlobalMessage("This post cannot be deleted.");
        return;
      }

      if (!confirm("Are you sure you want to delete this post?")) {
        return;
      }

      const success = updateData(() => {
        posts = posts.filter(item => item.id !== post.id);
      });

      if (!success) return;

      currentPostId = null;

      renderFeed();
      renderSavedPosts();

      showGlobalMessage("Post deleted.");

      goBack();
    });

  /* SAVE POST */

  document.querySelector("[data-save-detail]")
    ?.addEventListener("click", () => {
      const post = getPost(currentPostId);

      if (!post) return;

      const wasSaved = isSaved(post);

      const success = updateData(() => {
        post.savedBy = wasSaved
          ? post.savedBy.filter(id => id !== userId)
          : [...post.savedBy, userId];
      });

      if (success) {
        refreshViews();

        showGlobalMessage(
          wasSaved ? "Post unsaved." : "Post saved."
        );
      }

      if (detailMenu) detailMenu.hidden = true;
    });

  /* REPORT POST */

  document.querySelector("[data-report-post]")
    ?.addEventListener("click", () => {
      if (!getPost(currentPostId)) return;

      const confirmed = confirm(
        "Would you like to report this post?"
      );

      if (!confirmed) return;

      showGlobalMessage(
        "Report noted on this device. Server-side reporting is not connected."
      );

      if (detailMenu) detailMenu.hidden = true;
    });

  /* =======================================================
     18. SAVED POSTS
     ======================================================= */

  function renderSavedPosts() {
    const savedFeed = document.querySelector("[data-saved-feed]");
    const emptyState = document.querySelector("[data-saved-empty]");

    if (!savedFeed || !emptyState) return;

    const saved = getOrderedPosts().filter(isSaved);

    savedFeed.innerHTML = saved.map(renderPost).join("");

    emptyState.hidden = saved.length > 0;
  }

  /* =======================================================
     19. FULL-SCREEN COMPOSER
     ======================================================= */

  function checkPublishButton() {
    if (!publishButton) return;

    const hasText = Boolean(textInput?.value.trim());

    publishButton.disabled = !(hasText || selectedMedia);
  }

  function openComposer() {
    navigateTo("create");

    updateFloatingButton();

    textInput?.focus();
  }

  function resetComposer() {
    selectedMedia = null;
    selectedMediaType = null;

    if (textInput) textInput.value = "";

    if (previewContent) previewContent.innerHTML = "";

    if (mediaPreview) mediaPreview.hidden = true;

    [imageInput, cameraInput, videoInput].forEach(input => {
      if (input) input.value = "";
    });

    checkPublishButton();
  }

  textInput?.addEventListener("input", checkPublishButton);

  document.querySelector("[data-cancel-create]")
    ?.addEventListener("click", () => {
      const hasContent =
        Boolean(textInput?.value.trim()) || Boolean(selectedMedia);

      if (
        hasContent &&
        !confirm("Discard your unpublished post?")
      ) {
        return;
      }

      resetComposer();
      goBack();
    });

  /* =======================================================
     20. CREATE MEDIA
     ======================================================= */

  function fileToDataURL(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();

      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(reader.error);

      reader.readAsDataURL(file);
    });
  }

  async function showMedia(file, type) {
    if (!file) return;

    const allowedTypes = type === "video"
      ? ["video/mp4", "video/webm", "video/ogg"]
      : ["image/jpeg", "image/png", "image/gif", "image/webp"];

    if (!allowedTypes.includes(file.type)) {
      showGlobalMessage("That media format is not supported.");
      return;
    }

    if (file.size > MAX_MEDIA_SIZE) {
      showGlobalMessage(
        "Please choose a file smaller than 3 MB for browser storage."
      );

      return;
    }

    try {
      const data = await fileToDataURL(file);

      selectedMedia = data;
      selectedMediaType = type;

      if (previewContent) {
        previewContent.innerHTML = "";

        const media = document.createElement(
          type === "video" ? "video" : "img"
        );

        media.src = data;

        if (type === "video") {
          media.controls = true;
          media.playsInline = true;
        } else {
          media.alt = "Selected post image";
        }

        Object.assign(media.style, {
          width: "100%",
          maxHeight: "400px",
          objectFit: "contain"
        });

        previewContent.appendChild(media);
      }

      if (mediaPreview) mediaPreview.hidden = false;

      checkPublishButton();

    } catch (error) {
      console.error(error);
      showGlobalMessage("Unable to load this attachment.");
    }
  }

  document.querySelector("[data-pick-image]")
    ?.addEventListener("click", () => imageInput?.click());

  document.querySelector("[data-pick-camera]")
    ?.addEventListener("click", () => cameraInput?.click());

  document.querySelector("[data-pick-video]")
    ?.addEventListener("click", () => videoInput?.click());

  imageInput?.addEventListener("change", () => {
    showMedia(imageInput.files?.[0], "image");
  });

  cameraInput?.addEventListener("change", () => {
    showMedia(cameraInput.files?.[0], "image");
  });

  videoInput?.addEventListener("change", () => {
    showMedia(videoInput.files?.[0], "video");
  });

  document.querySelector("[data-remove-media]")
    ?.addEventListener("click", () => {
      selectedMedia = null;
      selectedMediaType = null;

      if (previewContent) previewContent.innerHTML = "";

      if (mediaPreview) mediaPreview.hidden = true;

      [imageInput, cameraInput, videoInput].forEach(input => {
        if (input) input.value = "";
      });

      checkPublishButton();
    });

  /* EMOJI */

  document.querySelector("[data-add-emoji]")
    ?.addEventListener("click", () => {
      if (!textInput) return;

      textInput.value += " ✨";

      textInput.dispatchEvent(
        new Event("input", { bubbles: true })
      );

      textInput.focus();
    });

  /* =======================================================
     21. PUBLISH POST
     ======================================================= */

  publishButton?.addEventListener("click", () => {
    const message = textInput?.value.trim() || "";

    if (!message && !selectedMedia) return;

    const post = {
      id: createId(),

      ownerId: userId,

      author: "Your TWINKLE space",
      username: "@you · Just now",

      text: message
        ? message.split(/\n\s*\n/)
        : [],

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

    const success = updateData(() => {
      posts.push(post);
    });

    if (!success) return;

    resetComposer();

    renderFeed();
    renderSavedPosts();

    navigateTo("hub");

    showGlobalMessage("Your post has been published. ✨");
  });

  /* =======================================================
     22. SEARCH
     ======================================================= */

  function performSearch() {
    const query = searchInput?.value.trim().toLowerCase();

    if (!query) {
      showGlobalMessage("Enter something to search.");
      return;
    }

    const results = getOrderedPosts().filter(post => {
      const content = [
        post.author,
        post.username,
        ...post.text
      ].join(" ").toLowerCase();

      return content.includes(query);
    });

    const searchPage = document.querySelector(
      '[data-page="search"]'
    );

    let resultsContainer = searchPage?.querySelector(
      "[data-search-results]"
    );

    if (searchPage && !resultsContainer) {
      resultsContainer = document.createElement("div");
      resultsContainer.dataset.searchResults = "";

      searchPage.appendChild(resultsContainer);
    }

    if (resultsContainer) {
      resultsContainer.innerHTML = results.length
        ? results.map(renderPost).join("")
        : `
          <div class="empty-state">
            <p>No matching posts found.</p>
          </div>
        `;
    }

    navigateTo("search");

    if (!results.length) {
      showGlobalMessage("No matching posts found.");
    }
  }

  searchSubmit?.addEventListener("click", performSearch);

  searchInput?.addEventListener("keydown", event => {
    if (event.key === "Enter") {
      event.preventDefault();
      performSearch();
    }
  });

  /* =======================================================
     23. INITIALIZATION
     ======================================================= */

  loadPosts();

  renderFeed();
  renderSavedPosts();
  renderFollowingFeed();

  checkPublishButton();

  navigateTo("hub", false);

  updateFloatingButton();

  console.log(
    "TWINKLE — Complete updated app engine initialized."
  );

});
