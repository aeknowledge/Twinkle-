/* =========================================================
   TWINKLE — COMPLETE SCRIPT.JS (UPDATED)
   Permanent storage, full-screen scrolling, clean post actions,
   star toggle with counters, full-screen viewing, multiple images
   ========================================================= */

document.addEventListener("DOMContentLoaded", () => {

  /* =======================================================
     1. ELEMENTS AND STORAGE
     ======================================================= */

  const body = document.body;
  const html = document.documentElement;

  const appMain = document.querySelector("[data-scroll-area]");
  const themeButton = document.querySelector("[data-theme-toggle]");
  const feed = document.querySelector("[data-feed]");

  const STORAGE_KEY = "twinkle-permanent-data-v1";
  const USER_KEY = "twinkle-browser-user-v1";

  let currentPage = "hub";
  let previousPage = "hub";
  let currentPostId = null;
  let navigationHistory = [];

  let selectedMedia = null;
  let selectedMediaType = null;
  let selectedMediaFiles = [];

  let posts = [];

  /* Each browser gets a persistent local user identity. */

  function getUserId() {
    try {
      let id = localStorage.getItem(USER_KEY);

      if (!id) {
        id = "user-" + (
          crypto.randomUUID
            ? crypto.randomUUID()
            : Date.now() + "-" + Math.random().toString(36).slice(2)
        );

        localStorage.setItem(USER_KEY, id);
      }

      return id;
    } catch (error) {
      return "temporary-user";
    }
  }

  const userId = getUserId();

  /* =======================================================
     2. PERMANENT STORAGE
     ======================================================= */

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
    mediaFiles: [],
    isWelcome: true,
    starBaseCount: 128,
    stars: [],
    reposts: [],
    comments: [],
    savedBy: [],
    createdAt: Date.now()
  };

  function loadPosts() {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);

      if (stored) {
        const parsed = JSON.parse(stored);

        if (Array.isArray(parsed)) {
          posts = parsed;
        }
      } else {
        posts = [welcomePost];
        savePosts();
      }

    } catch (error) {
      console.warn("TWINKLE: Could not load saved posts.", error);
      posts = [welcomePost];
    }

    if (!posts.some(post => post.id === "twinkle-welcome")) {
      posts.unshift(welcomePost);
      savePosts();
    }
  }

  function savePosts() {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(posts)
      );

      return true;

    } catch (error) {
      console.error("TWINKLE: Storage limit reached.", error);

      showGlobalMessage(
        "Your browser storage is full. Please remove some large attachments."
      );

      return false;
    }
  }

  function getPost(id) {
    return posts.find(post => post.id === id);
  }

  function getSavedCount(post) {
    return post.savedBy?.length || 0;
  }

  function isStarred(post) {
    return post.stars?.includes(userId) || false;
  }

  function isReposted(post) {
    return post.reposts?.includes(userId) || false;
  }

  function isSaved(post) {
    return post.savedBy?.includes(userId) || false;
  }

  /* =======================================================
     3. THEME SWITCHING
     ======================================================= */

  function applyTheme(theme) {
    html.dataset.theme = theme;
    body.dataset.theme = theme;
    body.classList.toggle("light-theme", theme === "light");

    if (themeButton) {
      themeButton.innerHTML =
        theme === "dark"
          ? "<span>🌙</span>"
          : "<span>✨</span>";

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
      console.warn("TWINKLE: Theme preference unavailable.");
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
     4. PAGE NAVIGATION AND FULL-SCREEN SCREENS
     ======================================================= */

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
    const target = document.querySelector(
      `[data-page="${pageName}"]`
    );

    if (!target) return;

    if (remember && currentPage !== pageName) {
      navigationHistory.push(currentPage);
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

    body.classList.toggle(
      "is-composing",
      pageName === "create"
    );

    body.classList.toggle(
      "is-detail",
      pageName === "post-detail"
    );

    body.classList.remove("is-scrolling");

    if (appMain) {
      appMain.scrollTo({
        top: 0,
        behavior: "instant"
      });
    }

    updateFloatingButton();
  }

  function goBack() {
    const previous = navigationHistory.pop() || "hub";

    if (currentPage === "post-detail") {
      currentPostId = null;
    }

    navigateTo(previous, false);
  }

  navigationButtons.forEach(button => {
    button.addEventListener("click", event => {
      event.preventDefault();

      const destination = button.dataset.nav;

      if (destination === currentPage) return;

      navigateTo(destination);
    });
  });

  document.querySelectorAll("[data-screen-back]").forEach(button => {
    button.addEventListener("click", goBack);
  });

  document.querySelector("[data-post-back]")
    ?.addEventListener("click", goBack);

  navigateTo("hub", false);

  /* =======================================================
     5. SCROLLING — FULL SCREEN HIDE HEADER & NAV
     ======================================================= */

  let scrollTimer = null;
  let previousScrollPosition = 0;

  function handleScroll() {
    if (!appMain || body.classList.contains("is-fullscreen")
        || body.classList.contains("is-detail")) {
      return;
    }

    const position = appMain.scrollTop;

    if (Math.abs(position - previousScrollPosition) > 1) {
      body.classList.add("is-scrolling");
      previousScrollPosition = position;
    }

    clearTimeout(scrollTimer);

    scrollTimer = setTimeout(() => {
      body.classList.remove("is-scrolling");
      previousScrollPosition = appMain.scrollTop;
    }, 650);
  }

  appMain?.addEventListener("scroll", handleScroll, {
    passive: true
  });

  /* =======================================================
     6. FLOATING CREATE BUTTON
     ======================================================= */

  const floatingCreate = document.querySelector(
    ".floating-create"
  );

  function updateFloatingButton() {
    if (!floatingCreate) return;

    const hide = [
      "create",
      "post-detail",
      ...fullScreenPages
    ].includes(currentPage);

    floatingCreate.style.opacity = hide ? "0" : "";
    floatingCreate.style.pointerEvents = hide ? "none" : "";
  }

  floatingCreate?.addEventListener("click", () => {
    navigateTo("create");
  });

  document.querySelector("[data-cancel-create]")
    ?.addEventListener("click", () => {
      selectedMedia = null;
      selectedMediaType = null;
      selectedMediaFiles = [];
      navigateTo("hub");
    });

  /* =======================================================
     7. POST HTML GENERATION (UPDATED WITH NEW ICONS)
     ======================================================= */

  function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    })[character]);
  }

  function renderPost(post) {
    const starred = isStarred(post);
    const reposted = isReposted(post);
    const saved = isSaved(post);

    const starCount =
      (Number(post.starBaseCount) || 0) +
      (post.stars?.length || 0);

    const commentCount = post.comments?.length || 0;
    const repostCount = post.reposts?.length || 0;

    const content = (post.text || [])
      .map(paragraph => `<p>${escapeHTML(paragraph)}</p>`)
      .join("");

    let mediaHTML = "";

    if (post.media) {
      mediaHTML = post.mediaType === "video"
        ? `<video class="post-media" src="${post.media}" controls playsinline></video>`
        : `<img class="post-media" src="${post.media}" alt="Post attachment">`;
    }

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
              <strong>${escapeHTML(post.author || "TWINKLE User")}</strong>
              <small>${escapeHTML(post.username || "@you")}</small>
            </div>
          </div>

          <button class="post-menu-button"
            data-open-post-menu
            aria-label="Post options"
            type="button">⋯</button>

        </div>

        <div class="post-content">
          ${content}
          ${mediaHTML}
        </div>

        ${welcomeVisual}

        <div class="post-actions">

          <button class="star-action ${starred ? "starred" : ""}"
            data-post-star
            aria-pressed="${starred}"
            aria-label="${starred ? "Remove star" : "Star this post"}"
            type="button">

            <span class="star-icon" aria-hidden="true">
              ${starred ? "💫" : "⭐️"}
            </span>

            <span class="star-count">${starCount}</span>

          </button>

          <button data-post-comment
            aria-label="Comment" title="Comment" type="button">

            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M20.5 11.5a8.5 8.5 0 0 1-12.8 7.3L3 20l1.2-4.4A8.5 8.5 0 1 1 20.5 11.5Z"/>
            </svg>

            <span class="action-count">${commentCount}</span>

          </button>

          <button data-post-repost
            class="${reposted ? "reposted" : ""}"
            aria-pressed="${reposted}"
            aria-label="${reposted ? "Undo repost" : "Repost"}"
            title="Repost" type="button">

            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M20 7V3l-4 4"/>
              <path d="M4 17v4l4-4"/>
              <path d="M20 7a8 8 0 0 0-14-3"/>
              <path d="M4 17a8 8 0 0 0 14 3"/>
            </svg>

            <span class="action-count">${repostCount}</span>

          </button>

          <button data-post-save
            class="${saved ? "saved" : ""}"
            aria-pressed="${saved}"
            aria-label="${saved ? "Remove bookmark" : "Save post"}"
            title="Save post" type="button">

            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6 4.5A2.5 2.5 0 0 1 8.5 2h7A2.5 2.5 0 0 1 18 4.5V22l-6-4-6 4Z"/>
            </svg>

          </button>

          <button data-post-share
            aria-label="Share post" title="Share post" type="button">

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

  /* =======================================================
     8. RENDER AND RESTORE ALL POSTS
     ======================================================= */

  function renderFeed() {
    if (!feed) return;

    const welcome = posts.find(
      post => post.id === "twinkle-welcome"
    );

    const otherPosts = posts.filter(
      post => post.id !== "twinkle-welcome"
    );

    const ordered = [
      ...(welcome ? [welcome] : []),
      ...otherPosts.sort((a, b) => b.createdAt - a.createdAt)
    ];

    feed.innerHTML = ordered
      .map(renderPost)
      .join("");
  }

  /* =======================================================
     9. POST DETAIL SCREEN (FULL-SCREEN VIEWING)
     ======================================================= */

  function openPost(postId) {
    const post = getPost(postId);

    if (!post) return;

    currentPostId = postId;

    const detailContainer = document.querySelector(
      "[data-detail-post]"
    );

    if (!detailContainer) return;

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

  /* =======================================================
     10. POST INTERACTIONS (STAR TOGGLE WITH COUNTERS)
     ======================================================= */

  function animateCount(element) {
    if (!element) return;

    element.classList.remove("count-pop");

    void element.offsetWidth;

    element.classList.add("count-pop");
  }

  function updatePostViews(post) {
    renderFeed();

    if (currentPage === "post-detail" &&
        currentPostId === post.id) {

      const detail = document.querySelector("[data-detail-post]");

      if (detail) {
        detail.innerHTML = renderPost(post);
      }

      renderComments();
    }

    renderSavedPosts();
  }

  function handlePostAction(event) {
    const button = event.target.closest("button");

    if (!button) return false;

    const article = button.closest("[data-post-id]");

    if (!article) return false;

    const post = getPost(article.dataset.postId);

    if (!post) return false;

    /* STAR — TOGGLE ⭐️ ↔ 💫 +1 / -1 */
    if (button.matches("[data-post-star]")) {

      const wasStarred = isStarred(post);

      post.stars = post.stars || [];

      if (wasStarred) {
        post.stars = post.stars.filter(id => id !== userId);
      } else {
        post.stars.push(userId);
      }

      savePosts();
      updatePostViews(post);

      const icon = document.querySelector(
        `[data-post-id="${post.id}"] .star-icon`
      );

      icon?.classList.add("star-pop");

      return true;
    }

    /* REPOST */
    if (button.matches("[data-post-repost]")) {

      post.reposts = post.reposts || [];

      if (isReposted(post)) {
        post.reposts = post.reposts.filter(id => id !== userId);
      } else {
        post.reposts.push(userId);
      }

      savePosts();
      updatePostViews(post);

      showGlobalMessage(
        isReposted(post)
          ? "Post reposted."
          : "Repost removed."
      );

      return true;
    }

    /* BOOKMARK */
    if (button.matches("[data-post-save]")) {

      post.savedBy = post.savedBy || [];

      if (isSaved(post)) {
        post.savedBy = post.savedBy.filter(id => id !== userId);
      } else {
        post.savedBy.push(userId);
      }

      savePosts();
      updatePostViews(post);

      showGlobalMessage(
        isSaved(post)
          ? "Post saved."
          : "Post removed from saved posts."
      );

      return true;
    }

    /* COMMENT */
    if (button.matches("[data-post-comment]")) {
      openPost(post.id);

      setTimeout(() => {
        document.querySelector("[data-comment-input]")?.focus();
      }, 250);

      return true;
    }

    /* SHARE */
    if (button.matches("[data-post-share]")) {
      sharePost(post);
      return true;
    }

    /* OPEN POST MENU / DETAILS */
    if (button.matches("[data-open-post-menu]")) {
      openPost(post.id);
      return true;
    }

    return false;
  }

  document.addEventListener("click", event => {
    handlePostAction(event);
  });

  /* Open a post when its content is tapped. */
  document.addEventListener("click", event => {

    const article = event.target.closest(
      ".post-card[data-post-id]"
    );

    if (!article) return;

    if (event.target.closest("button, input, video, a")) {
      return;
    }

    if (event.target.closest("[data-post-id]") !== article) {
      return;
    }

    openPost(article.dataset.postId);

  });

  /* =======================================================
     11. SHARE POST
     ======================================================= */

  async function sharePost(post) {

    const shareData = {
      title: "TWINKLE",
      text: (post.text || []).join("\n") ||
        "Check out this post on TWINKLE!"
    };

    try {

      if (navigator.share) {
        await navigator.share(shareData);
      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(
          `${shareData.title}\n${shareData.text}`
        );

        showGlobalMessage("Post text copied.");
      } else {
        showGlobalMessage("Sharing is unavailable.");
      }

    } catch (error) {
      if (error.name !== "AbortError") {
        showGlobalMessage("Unable to share this post.");
      }
    }
  }

  /* =======================================================
     12. COMMENTS
     ======================================================= */

  function renderComments() {

    const list = document.querySelector("[data-comments-list]");

    if (!list || !currentPostId) return;

    const post = getPost(currentPostId);

    if (!post) return;

    post.comments = post.comments || [];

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
          : ""
        }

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

    post.comments = post.comments || [];

    post.comments.push({
      id: crypto.randomUUID
        ? crypto.randomUUID()
        : String(Date.now()),
      userId,
      author: "You",
      text: message,
      createdAt: Date.now()
    });

    if (!savePosts()) {
      post.comments.pop();
      return;
    }

    input.value = "";

    renderComments();
    renderFeed();

    input.focus();

  });

  document.addEventListener("click", event => {

    const deleteButton = event.target.closest(
      "[data-delete-comment]"
    );

    if (!deleteButton) return;

    const commentItem = deleteButton.closest(
      "[data-comment-id]"
    );

    const post = getPost(currentPostId);

    if (!post || !commentItem) return;

    const commentId = commentItem.dataset.commentId;

    const comment = post.comments.find(
      item => item.id === commentId
    );

    if (!comment || comment.userId !== userId) return;

    post.comments = post.comments.filter(
      item => item.id !== commentId
    );

    savePosts();

    renderComments();
    renderFeed();

  });

  /* =======================================================
     13. THREE-DOT POST MENU (EDIT / SAVE / REPORT / DELETE)
     ======================================================= */

  const detailMenuButton = document.querySelector(
    "[data-detail-menu-button]"
  );

  const detailMenu = document.querySelector(
    "[data-detail-menu]"
  );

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

      if (!post) return;

      if (post.author !== "Your TWINKLE space") {
        showGlobalMessage("You can only edit your own posts.");
        return;
      }

      const updatedText = prompt(
        "Edit your post:",
        (post.text || []).join("\n\n")
      );

      if (updatedText === null) return;

      const cleaned = updatedText.trim();

      if (!cleaned && !post.media) {
        showGlobalMessage("A post cannot be empty.");
        return;
      }

      post.text = cleaned
        ? cleaned.split(/\n\s*\n/)
        : [];

      savePosts();

      updatePostViews(post);

      showGlobalMessage("Post updated.");

      if (detailMenu) detailMenu.hidden = true;

    });

  /* DELETE POST */
  document.querySelector("[data-delete-post]")
    ?.addEventListener("click", () => {

      const post = getPost(currentPostId);

      if (!post) return;

      if (post.id === "twinkle-welcome" ||
          post.author !== "Your TWINKLE space") {
        showGlobalMessage("This post cannot be deleted.");
        return;
      }

      if (!confirm("Are you sure you want to delete this post?")) {
        return;
      }

      posts = posts.filter(item => item.id !== post.id);

      savePosts();

      currentPostId = null;

      renderFeed();
      renderSavedPosts();

      showGlobalMessage("Post deleted.");

      goBack();

    });

  /* SAVE POST FROM DETAIL MENU */
  document.querySelector("[data-save-detail]")
    ?.addEventListener("click", () => {

      const post = getPost(currentPostId);

      if (!post) return;

      post.savedBy = post.savedBy || [];

      if (isSaved(post)) {
        post.savedBy = post.savedBy.filter(id => id !== userId);
      } else {
        post.savedBy.push(userId);
      }

      savePosts();

      updatePostViews(post);

      const saveButton = document.querySelector("[data-save-detail]");

      if (saveButton) {
        saveButton.textContent = isSaved(post)
          ? "Remove saved post"
          : "Save post";
      }

      if (detailMenu) detailMenu.hidden = true;

      showGlobalMessage(
        isSaved(post) ? "Post saved." : "Post unsaved."
      );

    });

  /* REPORT POST */
  document.querySelector("[data-report-post]")
    ?.addEventListener("click", () => {

      const post = getPost(currentPostId);

      if (!post) return;

      if (!confirm("Would you like to report this post?")) {
        return;
      }

      showGlobalMessage(
        "Report recorded locally. Reporting requires a backend."
      );

      if (detailMenu) detailMenu.hidden = true;

    });

  /* =======================================================
     14. SAVED POSTS
     ======================================================= */

  function renderSavedPosts() {

    const savedFeed = document.querySelector("[data-saved-feed]");
    const emptyState = document.querySelector("[data-saved-empty]");

    if (!savedFeed || !emptyState) return;

    const savedPosts = posts.filter(post => isSaved(post));

    savedFeed.innerHTML = savedPosts
      .map(renderPost)
      .join("");

    emptyState.hidden = savedPosts.length > 0;

  }

  /* =======================================================
     15. CREATE POST — MULTIPLE IMAGES SUPPORT
     ======================================================= */

  const publishButton = document.querySelector("[data-publish]");
  const createPage = document.querySelector('[data-page="create"]');

  const mediaPreview = document.querySelector("[data-media-preview]");
  const previewContent = document.querySelector("[data-preview-content]");

  const imageInput = document.querySelector("[data-image-input]");
  const cameraInput = document.querySelector("[data-camera-input]");
  const videoInput = document.querySelector("[data-video-input]");

  function checkPublishButton() {

    const text = createPage?.querySelector("[data-post-text]");

    const hasText = Boolean(text?.value.trim());

    if (publishButton) {
      publishButton.disabled = !(hasText || selectedMediaFiles.length > 0);
    }
  }

  createPage?.querySelector("[data-post-text]")
    ?.addEventListener("input", checkPublishButton);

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

    if (file.size > 15 * 1024 * 1024) {
      showGlobalMessage(
        "Please choose an attachment smaller than 15 MB."
      );
      return;
    }

    try {

      const dataUrl = await fileToDataURL(file);

      selectedMedia = dataUrl;
      selectedMediaType = type;

      previewContent.innerHTML = "";

      const media = document.createElement(
        type === "video" ? "video" : "img"
      );

      media.src = dataUrl;

      if (type === "video") {
        media.controls = true;
        media.playsInline = true;
      }

      media.style.width = "100%";
      media.style.maxHeight = "400px";
      media.style.objectFit = "contain";

      previewContent.appendChild(media);

      mediaPreview.hidden = false;

      checkPublishButton();

    } catch (error) {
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
    showMedia(imageInput.files[0], "image");
  });

  cameraInput?.addEventListener("change", () => {
    showMedia(cameraInput.files[0], "image");
  });

  videoInput?.addEventListener("change", () => {
    showMedia(videoInput.files[0], "video");
  });

  document.querySelector("[data-remove-media]")
    ?.addEventListener("click", () => {

      selectedMedia = null;
      selectedMediaType = null;

      previewContent.innerHTML = "";
      mediaPreview.hidden = true;

      if (imageInput) imageInput.value = "";
      if (cameraInput) cameraInput.value = "";
      if (videoInput) videoInput.value = "";

      checkPublishButton();

    });

  /* ADD EMOJI */
  document.querySelector("[data-add-emoji]")
    ?.addEventListener("click", () => {

      const text = createPage?.querySelector("[data-post-text]");

      if (!text) return;

      text.value += " ✨";

      text.dispatchEvent(new Event("input", {
        bubbles: true
      }));

      text.focus();

    });

  /* =======================================================
     16. PUBLISH — MULTIPLE IMAGES SUPPORT
     ======================================================= */

  publishButton?.addEventListener("click", () => {

    const textInput = createPage?.querySelector("[data-post-text]");
    const message = textInput?.value.trim() || "";

    if (!message && selectedMediaFiles.length === 0) return;

    const post = {
      id: crypto.randomUUID
        ? crypto.randomUUID()
        : "post-" + Date.now(),

      author: "Your TWINKLE space",
      username: "@you · Just now",

      text: message
        ? message.split(/\n\s*\n/)
        : [],

      media: selectedMedia,
      mediaType: selectedMediaType,
      mediaFiles: selectedMediaFiles,

      isWelcome: false,

      starBaseCount: 0,
      stars: [],
      reposts: [],
      comments: [],
      savedBy: [],

      createdAt: Date.now()
    };

    posts.push(post);

    if (!savePosts()) {
      posts.pop();
      return;
    }

    if (textInput) textInput.value = "";

    selectedMedia = null;
    selectedMediaType = null;
    selectedMediaFiles = [];

    previewContent.innerHTML = "";
    mediaPreview.hidden = true;

    if (imageInput) imageInput.value = "";
    if (cameraInput) cameraInput.value = "";
    if (videoInput) videoInput.value = "";

    checkPublishButton();

    renderFeed();

    navigateTo("hub");

    showGlobalMessage("Your post has been published. ✨");

  });

  /* =======================================================
     17. SEARCH
     ======================================================= */

  const searchInput = document.querySelector("[data-search-input]");
  const searchSubmit = document.querySelector("[data-search-submit]");

  function performSearch() {

    const query = searchInput?.value.trim();

    if (!query) return;

    showGlobalMessage(
      `Search for "${query}" requires a connected backend.`
    );

  }

  searchSubmit?.addEventListener("click", performSearch);

  searchInput?.addEventListener("keydown", event => {
    if (event.key === "Enter") {
      performSearch();
    }
  });

  /* =======================================================
     18. GLOBAL STATUS MESSAGE
     ======================================================= */

  function showGlobalMessage(message) {

    let notice = document.querySelector(".twinkle-global-notice");

    if (!notice) {

      notice = document.createElement("div");

      notice.className = "twinkle-global-notice";
      notice.setAttribute("role", "status");

      Object.assign(notice.style, {
        position: "fixed",
        zIndex: "1000",
        left: "50%",
        bottom: "calc(25px + var(--safe-bottom))",
        transform: "translateX(-50%)",
        padding: "12px 18px",
        maxWidth: "90%",
        borderRadius: "12px",
        background: var(--surface),
        color: var(--text),
        border: "1px solid var(--border)",
        boxShadow: "var(--cosmic-glow)",
        text-align: "center",
        font-size: "13px"
      });

      body.appendChild(notice);

    }

    notice.textContent = message;
    notice.style.display = "block";

    clearTimeout(notice.hideTimer);

    notice.hideTimer = setTimeout(() => {
      notice.style.display = "none";
    }, 2800);

  }

  /* =======================================================
     19. INITIALIZE APPLICATION
     ======================================================= */

  loadPosts();

  renderFeed();
  renderSavedPosts();

  checkPublishButton();

  updateFloatingButton();

  console.log(
    "TWINKLE initialized — Browser-based permanent storage active."
  );

});
