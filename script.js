
/* =========================================================
   TWINKLE — IMPROVED APP ENGINE
   Posts • Comments • Stars • Reposts • Bookmarks
   Navigation • Search • Media • Local persistence
   ========================================================= */

document.addEventListener("DOMContentLoaded", () => {
  "use strict";

  /* 1. ELEMENTS AND CONFIGURATION */

  const body = document.body;
  const html = document.documentElement;

  const appMain = document.querySelector("[data-scroll-area]");
  const feed = document.querySelector("[data-feed]");
  const themeButton = document.querySelector("[data-theme-toggle]");

  const STORAGE_KEY = "twinkle-permanent-data-v1";
  const USER_KEY = "twinkle-browser-user-v1";
  const THEME_KEY = "twinkle-theme";

  // localStorage is relatively small. Keep uploads conservative.
  const MAX_MEDIA_SIZE = 3 * 1024 * 1024;

  let currentPage = "hub";
  let currentPostId = null;
  let navigationHistory = [];

  let selectedMedia = null;
  let selectedMediaType = null;

  let posts = [];

  const createId = () => {
    if (globalThis.crypto?.randomUUID) {
      return crypto.randomUUID();
    }

    return "twinkle-" + Date.now() + "-" +
      Math.random().toString(36).slice(2);
  };

  function getUserId() {
    try {
      let id = localStorage.getItem(USER_KEY);

      if (!id) {
        id = "user-" + createId();
        localStorage.setItem(USER_KEY, id);
      }

      return id;
    } catch {
      return "temporary-" + createId();
    }
  }

  const userId = getUserId();

  /* 2. DEFAULT POST */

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
    starBaseCount: 128,
    stars: [],
    reposts: [],
    comments: [],
    savedBy: [],
    createdAt: Date.now()
  };

  /* 3. DATA VALIDATION AND STORAGE */

  function normalizePost(post) {
    if (!post || typeof post !== "object") return null;
    if (!post.id) return null;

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

      mediaType: post.mediaType === "video"
        ? "video"
        : post.mediaType === "image"
          ? "image"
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
            .filter(comment =>
              comment &&
              typeof comment === "object" &&
              comment.id
            )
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

  function loadPosts() {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);

      if (stored) {
        const parsed = JSON.parse(stored);

        if (Array.isArray(parsed)) {
          posts = parsed
            .map(normalizePost)
            .filter(Boolean);
        } else {
          posts = [];
        }
      } else {
        posts = [];
      }
    } catch (error) {
      console.error("TWINKLE: Unable to load posts.", error);
      posts = [];
      showGlobalMessage("Some saved data could not be loaded.");
    }

    if (!posts.some(post => post.id === welcomePost.id)) {
      posts.unshift(welcomePost);
    }

    // Remove duplicate IDs.
    const seen = new Set();

    posts = posts.filter(post => {
      if (seen.has(post.id)) return false;
      seen.add(post.id);
      return true;
    });

    savePosts(false);
  }

  function savePosts(showError = true) {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(posts)
      );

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

  // Perform a mutation and restore the previous state if saving fails.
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

  /* 4. THEME */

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
    } catch (error) {
      console.warn("Theme preference could not be saved.");
    }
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

  /* 5. NAVIGATION */

  const pages = document.querySelectorAll("[data-page]");
  const navigationButtons = document.querySelectorAll("[data-nav]");

  const fullScreenPages = [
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

  function navigateTo(pageName, remember = true) {
    const target = [...pages].find(
      page => page.dataset.page === pageName
    );

    if (!target) {
      console.warn("TWINKLE: Page not found:", pageName);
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

    body.classList.toggle(
      "is-fullscreen",
      fullScreenPages.includes(pageName)
    );

    body.classList.toggle("is-composing", pageName === "create");
    body.classList.toggle("is-detail", pageName === "post-detail");

    body.classList.remove("is-scrolling");

    if (appMain) {
      appMain.scrollTo({
        top: 0,
        behavior: "auto"
      });
    }

    updateFloatingButton();

    if (pageName === "saved") renderSavedPosts();

    return true;
  }

  function goBack() {
    const previous = navigationHistory.pop();

    currentPostId = null;

    navigateTo(previous || "hub", false);
  }

  navigationButtons.forEach(button => {
    button.addEventListener("click", event => {
      event.preventDefault();

      const destination = button.dataset.nav;

      if (destination !== currentPage) {
        navigateTo(destination);
      }
    });
  });

  document.querySelectorAll("[data-screen-back]").forEach(button => {
    button.addEventListener("click", goBack);
  });

  document.querySelector("[data-post-back]")
    ?.addEventListener("click", goBack);

  /* Browser back button support. */

  window.addEventListener("popstate", () => {
    goBack();
  });


/* 6. IMMERSIVE FEED SCROLLING */

let scrollTimer = null;
let lastScrollPosition = 0;

function handleFeedScroll() {
  const immersiveFeed =
    currentPage === "hub" ||
    currentPage === "following";

  if (!immersiveFeed || !appMain) {
    body.classList.remove("is-feed-scrolling");
    return;
  }

  const position = appMain.scrollTop;
  const moving = Math.abs(position - lastScrollPosition) > 1;

  if (moving) {
    body.classList.add("is-feed-scrolling");
    body.classList.add("is-scrolling");
  }

  lastScrollPosition = position;

  clearTimeout(scrollTimer);

  scrollTimer = setTimeout(() => {
    body.classList.remove("is-feed-scrolling");
    body.classList.remove("is-scrolling");
    lastScrollPosition = appMain.scrollTop;
  }, 700);
}

appMain?.addEventListener("scroll", handleFeedScroll, {
  passive: true
});

  /* 7. FLOATING CREATE BUTTON */

  
function updateFloatingButton() {
  if (!floatingCreate) return;

  const hide = [
    "create",
    "post-detail",
    ...fullScreenPages
  ].includes(currentPage);

  floatingCreate.style.opacity = hide ? "0" : "";
  floatingCreate.style.pointerEvents = hide ? "none" : "";

  body.classList.toggle(
    "is-create-screen",
    currentPage === "create"
  );

  body.classList.toggle(
    "is-feed-page",
    currentPage === "hub" || currentPage === "following"
  );
}

/* FULL-SCREEN CREATE TOOLBAR */

function setupCreateToolbar() {
  if (!createPage || !publishButton) return;

  let toolbar = createPage.querySelector(
    "[data-create-toolbar]"
  );

  if (!toolbar) {
    toolbar = document.createElement("div");

    toolbar.className = "twinkle-create-toolbar";
    toolbar.dataset.createToolbar = "";

    const backButton = document.createElement("button");

    backButton.type = "button";
    backButton.className = "create-back-button";
    backButton.setAttribute("aria-label", "Go back");
    backButton.textContent = "←";

    backButton.addEventListener("click", () => {
      resetComposer();
      goBack();
    });

    toolbar.appendChild(backButton);

    // Move the existing publish button into the top toolbar.
    publishButton.classList.add("create-publish-button");
    toolbar.appendChild(publishButton);

    createPage.prepend(toolbar);
  }
}

setupCreateToolbar();


  /* 8. SAFE HTML RENDERING */

  function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    })[character]);
  }

  function safeMedia(post) {
    if (!post.media) return "";

    const validImage = /^data:image\/(jpeg|jpg|png|gif|webp);base64,/i;
    const validVideo = /^data:video\/(mp4|webm|ogg);base64,/i;

    if (
      post.mediaType === "image" &&
      validImage.test(post.media)
    ) {
      return `<img class="post-media"
        src="${escapeHTML(post.media)}"
        alt="Post attachment"
        loading="lazy">`;
    }

    if (
      post.mediaType === "video" &&
      validVideo.test(post.media)
    ) {
      return `<video class="post-media"
        src="${escapeHTML(post.media)}"
        controls playsinline preload="metadata"></video>`;
    }

    return "";
  }

  function renderPost(post) {
    const starred = isStarred(post);
    const reposted = isReposted(post);
    const saved = isSaved(post);

    const starCount =
      post.starBaseCount + post.stars.length;

    const content = post.text
      .map(paragraph => `<p>${escapeHTML(paragraph)}</p>`)
      .join("");

    const welcomeVisual = post.isWelcome
      ? `<div class="post-image">
           <span class="post-star">✦</span>
           <strong>CONNECT. DISCOVER. CREATE.</strong>
           <small>A world of possibilities.</small>
         </div>`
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
            type="button">⋯</button>
        </div>

        <div class="post-content">
          ${content}
          ${safeMedia(post)}
        </div>

        ${welcomeVisual}

        <div class="post-actions">

          <button class="star-action ${starred ? "starred" : ""}"
            data-post-star
            aria-pressed="${starred}"
            aria-label="${starred ? "Remove star" : "Star this post"}"
            type="button">

            <span class="star-icon">${starred ? "💫" : "⭐️"}</span>
            <span class="star-count">${starCount}</span>
          </button>

          <button data-post-comment
            aria-label="Comment"
            type="button">

            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M20.5 11.5a8.5 8.5 0 0 1-12.8 7.3L3 20l1.2-4.4A8.5 8.5 0 1 1 20.5 11.5Z"/>
            </svg>

            <span class="action-count">${post.comments.length}</span>
          </button>

          <button data-post-repost
            class="${reposted ? "reposted" : ""}"
            aria-pressed="${reposted}"
            aria-label="${reposted ? "Undo repost" : "Repost"}"
            type="button">

            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M20 7V3l-4 4"/>
              <path d="M4 17v4l4-4"/>
              <path d="M20 7a8 8 0 0 0-14-3"/>
              <path d="M4 17a8 8 0 0 0 14 3"/>
            </svg>

            <span class="action-count">${post.reposts.length}</span>
          </button>

          <button data-post-save
            class="${saved ? "saved" : ""}"
            aria-pressed="${saved}"
            aria-label="${saved ? "Remove bookmark" : "Save post"}"
            type="button">

            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6 4.5A2.5 2.5 0 0 1 8.5 2h7A2.5 2.5 0 0 1 18 4.5V22l-6-4-6 4Z"/>
            </svg>
          </button>

          <button data-post-share
            aria-label="Share post"
            type="button">

            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="18" cy="5" r="3"/>
              <circle cx="6" cy="12" r="3"/>
              <circle cx="18" cy="19" r="3"/>
              <path d="m8.7 10.6 6.6-4.2"/>
              <path d="m8.7 13.4 6.6 4.2"/>
            </svg>
          </button>

        </div>
      </article>
    `;
  }

  /* 9. FEED */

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

  /* 10. POST DETAIL */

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

    const saveButton = document.querySelector("[data-save-detail]");

    if (saveButton) {
      saveButton.textContent = isSaved(post)
        ? "Remove saved post"
        : "Save post";
    }

    navigateTo("post-detail");
  }

  function refreshViews() {
    renderFeed();
    renderSavedPosts();

    if (currentPage === "post-detail" && currentPostId) {
      const post = getPost(currentPostId);

      if (post) {
        const detail = document.querySelector("[data-detail-post]");

        if (detail) detail.innerHTML = renderPost(post);

        renderComments();
      }
    }
  }

  /* 11. POST ACTIONS */

  function handlePostAction(event) {
    const button = event.target.closest("button");

    if (!button) return false;

    const article = button.closest("[data-post-id]");

    if (!article) return false;

    const post = getPost(article.dataset.postId);

    if (!post) return false;

    if (button.matches("[data-post-star]")) {
      const success = updateData(() => {
        if (isStarred(post)) {
          post.stars = post.stars.filter(id => id !== userId);
        } else {
          post.stars.push(userId);
        }
      });

      if (success) refreshViews();
      return true;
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

      return true;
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

      return true;
    }

    if (button.matches("[data-post-comment]")) {
      openPost(post.id);

      setTimeout(() => {
        document.querySelector("[data-comment-input]")?.focus();
      }, 200);

      return true;
    }

    if (button.matches("[data-post-share]")) {
      sharePost(post);
      return true;
    }

    if (button.matches("[data-open-post-menu]")) {
      openPost(post.id);
      return true;
    }

    return false;
  }

  document.addEventListener("click", handlePostAction);

  document.addEventListener("click", event => {
    const article = event.target.closest(
      ".post-card[data-post-id]"
    );

    if (!article) return;

    if (event.target.closest("button, input, video, a")) return;

    openPost(article.dataset.postId);
  });

  /* 12. SHARE */

  async function sharePost(post) {
    const shareData = {
      title: "TWINKLE",
      text: [
        ...(post.text || []),
        post.media ? "[Post includes an attachment]" : ""
      ].filter(Boolean).join("\n")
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

  /* 13. COMMENTS */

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
          ? `<button class="delete-comment"
              data-delete-comment type="button">
              Delete
            </button>`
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

  /* 14. DETAIL MENU */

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

  /* SAVE FROM DETAIL MENU */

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

  /* REPORT */

  document.querySelector("[data-report-post]")
    ?.addEventListener("click", () => {
      if (!getPost(currentPostId)) return;

      if (!confirm("Would you like to report this post?")) return;

      showGlobalMessage(
        "Report noted on this device. Server-side reporting is not connected."
      );

      if (detailMenu) detailMenu.hidden = true;
    });

  /* 15. SAVED POSTS */

  function renderSavedPosts() {
    const savedFeed = document.querySelector("[data-saved-feed]");
    const emptyState = document.querySelector("[data-saved-empty]");

    if (!savedFeed || !emptyState) return;

    const saved = getOrderedPosts().filter(isSaved);

    savedFeed.innerHTML = saved.map(renderPost).join("");

    emptyState.hidden = saved.length > 0;
  }

  /* 16. MEDIA AND COMPOSER */

  const publishButton = document.querySelector("[data-publish]");
  const createPage = document.querySelector('[data-page="create"]');

  const mediaPreview = document.querySelector("[data-media-preview]");
  const previewContent = document.querySelector("[data-preview-content]");

  const imageInput = document.querySelector("[data-image-input]");
  const cameraInput = document.querySelector("[data-camera-input]");
  const videoInput = document.querySelector("[data-video-input]");

  const textInput = createPage?.querySelector("[data-post-text]");

  function checkPublishButton() {
    if (!publishButton) return;

    const hasText = Boolean(textInput?.value.trim());

    publishButton.disabled = !(hasText || selectedMedia);
  }

  textInput?.addEventListener("input", checkPublishButton);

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

        media.style.width = "100%";
        media.style.maxHeight = "400px";
        media.style.objectFit = "contain";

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

      textInput.dispatchEvent(new Event("input", {
        bubbles: true
      }));

      textInput.focus();
    });

  /* 17. PUBLISH */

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

  /* 18. FUNCTIONAL LOCAL SEARCH */

  const searchInput = document.querySelector("[data-search-input]");
  const searchSubmit = document.querySelector("[data-search-submit]");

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

    const resultsContainer = document.querySelector(
      "[data-search-results]"
    );

    if (resultsContainer) {
      resultsContainer.innerHTML = results.length
        ? results.map(renderPost).join("")
        : `<div class="empty-state">
             <p>No matching posts found.</p>
           </div>`;
    }

    // If the HTML doesn't have a dedicated results container,
    // show matching posts in the existing main feed.
    if (!resultsContainer && feed) {
      feed.innerHTML = results.length
        ? results.map(renderPost).join("")
        : `<div class="empty-state">
             <p>No matching posts found.</p>
           </div>`;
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

  /* 19. GLOBAL NOTICE */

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
        bottom: "calc(25px + var(--safe-bottom, 0px))",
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

  /* 20. INITIALIZATION */

  loadPosts();

  renderFeed();
  renderSavedPosts();

  checkPublishButton();
  updateFloatingButton();

  navigateTo("hub", false);

  console.log(
    "TWINKLE initialized — improved browser storage and navigation active."
  );
});
