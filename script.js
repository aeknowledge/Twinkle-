
/* =========================================================
   TWINKLE — COMPLETE COSMIC SCRIPT.JS
   Theme • Navigation • Scrolling • Post Actions
   Frontend-only version
   ========================================================= */

document.addEventListener("DOMContentLoaded", () => {

  /* =======================================================
     1. ELEMENTS
     ======================================================= */

  const body = document.body;
  const html = document.documentElement;

  const appMain = document.querySelector("[data-scroll-area]");
  const topChrome = document.querySelector(".top-chrome");
  const bottomNav = document.querySelector(".bottom-nav");
  const floatingCreate = document.querySelector(".floating-create");

  const themeButton = document.querySelector("[data-theme-toggle]");

  /* =======================================================
     2. THEME SWITCHING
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
        theme === "dark" ? "Switch to light theme" : "Switch to dark theme"
      );
    }

    try {
      localStorage.setItem("twinkle-theme", theme);
    } catch (error) {
      console.warn("TWINKLE: Theme preference could not be saved.");
    }
  }

  let savedTheme = "dark";

  try {
    savedTheme = localStorage.getItem("twinkle-theme") || "dark";
  } catch (error) {
    console.warn("TWINKLE: Using default theme.");
  }

  applyTheme(savedTheme);

  themeButton?.addEventListener("click", () => {

    const currentTheme = html.dataset.theme;

    applyTheme(currentTheme === "dark" ? "light" : "dark");

  });


  /* =======================================================
     3. PAGE NAVIGATION
     ======================================================= */

  const pages = document.querySelectorAll("[data-page]");
  const navigationButtons = document.querySelectorAll("[data-nav]");

  let currentPage = "hub";

  function navigateTo(pageName) {

    const targetPage = document.querySelector(
      `[data-page="${pageName}"]`
    );

    if (!targetPage) return;

    currentPage = pageName;

    pages.forEach(page => {

      const isActive = page.dataset.page === pageName;

      page.hidden = !isActive;

      page.classList.remove("is-entering");

      if (isActive) {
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

    body.classList.toggle("is-composing", pageName === "create");
    body.classList.toggle("is-detail", pageName === "post-detail");

    body.classList.remove("is-scrolling");

    if (appMain) {
      appMain.scrollTo({
        top: 0,
        behavior: "instant"
      });
    }

    updateFloatingButton();

  }

  navigationButtons.forEach(button => {

    button.addEventListener("click", () => {

      navigateTo(button.dataset.nav);

    });

  });

  /* Start on Your World */

  navigateTo("hub");


  /* =======================================================
     4. SCROLLING HEADER AND BOTTOM NAVIGATION
     ======================================================= */

  let scrollTimer = null;
  let previousScrollPosition = 0;

  function handleScroll() {

    if (!appMain) return;

    const currentPosition = appMain.scrollTop;

    if (Math.abs(currentPosition - previousScrollPosition) > 1) {

      body.classList.add("is-scrolling");

      previousScrollPosition = currentPosition;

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
     5. FLOATING CREATE BUTTON
     ======================================================= */

  function updateFloatingButton() {

    if (!floatingCreate) return;

    const hideButton =
      currentPage === "create" ||
      currentPage === "post-detail";

    floatingCreate.style.opacity = hideButton ? "0" : "";

    floatingCreate.style.pointerEvents =
      hideButton ? "none" : "";

  }

  floatingCreate?.addEventListener("click", () => {

    navigateTo("create");

  });

  /* Cancel creation */

  document.querySelector("[data-cancel-create]")
    ?.addEventListener("click", () => {

      navigateTo("hub");

    });


  /* =======================================================
     6. CREATE POST
     ======================================================= */

  const publishButton = document.querySelector("[data-publish]");
  const mediaPreview = document.querySelector("[data-media-preview]");
  const previewContent = document.querySelector("[data-preview-content]");

  const imageInput = document.querySelector("[data-image-input]");
  const cameraInput = document.querySelector("[data-camera-input]");
  const videoInput = document.querySelector("[data-video-input]");

  const createPage = document.querySelector('[data-page="create"]');

  let selectedMedia = null;
  let selectedMediaType = null;

  let posts = [];

  function checkPublishButton() {

    const hasText = Boolean(
      createPage?.querySelector("[data-post-text]")?.value.trim()
    );

    publishButton.disabled = !(hasText || selectedMedia);

  }

  function showMedia(file, type) {

    if (!file) return;

    if (selectedMedia) {
      URL.revokeObjectURL(selectedMedia);
    }

    selectedMedia = URL.createObjectURL(file);
    selectedMediaType = type;

    previewContent.innerHTML = "";

    const mediaElement = document.createElement(
      type === "video" ? "video" : "img"
    );

    mediaElement.src = selectedMedia;

    if (type === "video") {
      mediaElement.controls = true;
      mediaElement.playsInline = true;
    }

    mediaElement.style.width = "100%";
    mediaElement.style.maxHeight = "400px";
    mediaElement.style.objectFit = "contain";

    previewContent.appendChild(mediaElement);

    mediaPreview.hidden = false;

    checkPublishButton();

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

      if (selectedMedia) {
        URL.revokeObjectURL(selectedMedia);
      }

      selectedMedia = null;
      selectedMediaType = null;

      previewContent.innerHTML = "";
      mediaPreview.hidden = true;

      if (imageInput) imageInput.value = "";
      if (cameraInput) cameraInput.value = "";
      if (videoInput) videoInput.value = "";

      checkPublishButton();

    });


  /* =======================================================
     7. ADD FEELING / EMOJI
     ======================================================= */

  document.querySelector("[data-add-emoji]")
    ?.addEventListener("click", () => {

      const text = createPage?.querySelector("[data-post-text]");

      if (!text) {
        showGlobalMessage("Add a text area to your Create page first.");
        return;
      }

      text.value += " ✨";

      text.dispatchEvent(new Event("input", {
        bubbles: true
      }));

      text.focus();

    });


  /* =======================================================
     8. PUBLISH POST
     ======================================================= */

  publishButton?.addEventListener("click", () => {

    const text = createPage?.querySelector("[data-post-text]");
    const message = text?.value.trim() || "";

    if (!message && !selectedMedia) return;

    const article = document.createElement("article");

    article.className = "post-card";

    const author = document.createElement("div");
    author.className = "post-author";

    const avatar = document.createElement("div");
    avatar.className = "avatar";
    avatar.textContent = "✦";

    const details = document.createElement("div");

    const name = document.createElement("strong");
    name.textContent = "Your TWINKLE space";

    const username = document.createElement("p");
    username.textContent = "@you · Just now";

    details.append(name, username);
    author.append(avatar, details);

    const content = document.createElement("div");
    content.className = "post-content";

    if (message) {
      const paragraph = document.createElement("p");
      paragraph.textContent = message;
      content.appendChild(paragraph);
    }

    if (selectedMedia) {

      const media = document.createElement(
        selectedMediaType === "video" ? "video" : "img"
      );

      media.src = selectedMedia;
      media.className = "post-media";

      if (selectedMediaType === "video") {
        media.controls = true;
        media.playsInline = true;
      }

      content.appendChild(media);

    }

    article.append(author, content);

    const feed = document.querySelector("[data-feed]");

    feed?.prepend(article);

    posts.push({
      text: message,
      media: selectedMedia,
      type: selectedMediaType
    });

    selectedMedia = null;
    selectedMediaType = null;

    if (text) text.value = "";

    previewContent.innerHTML = "";
    mediaPreview.hidden = true;

    if (imageInput) imageInput.value = "";
    if (cameraInput) cameraInput.value = "";
    if (videoInput) videoInput.value = "";

    checkPublishButton();

    navigateTo("hub");

    showGlobalMessage("Your post has been published locally. ✨");

  });


  /* =======================================================
     9. POST ACTIONS — WELCOME POST
     ======================================================= */

  const post = document.querySelector("[data-welcome-post]");

  if (post) {

    const starButton = post.querySelector("[data-demo-star]");
    const starIcon = starButton?.querySelector(".star-icon");
    const starCount = post.querySelector("[data-demo-star-count]");

    const commentButton = post.querySelector("[data-demo-comment]");
    const repostButton = post.querySelector("[data-demo-repost]");
    const saveButton = post.querySelector("[data-demo-save]");
    const shareButton = post.querySelector("[data-demo-share]");

    let starred = false;
    let reposted = false;
    let saved = false;

    let currentStarCount = Number(starCount?.textContent) || 0;

    function showMessage(message) {

      let notice = post.querySelector(".twinkle-action-notice");

      if (!notice) {

        notice = document.createElement("p");
        notice.className = "twinkle-action-notice";
        notice.setAttribute("role", "status");

        post.appendChild(notice);

      }

      notice.textContent = message;

      clearTimeout(notice.hideTimer);

      notice.hideTimer = setTimeout(() => {
        notice.textContent = "";
      }, 2500);

    }


    /* STAR */

    starButton?.addEventListener("click", () => {

      starred = !starred;

      currentStarCount = Math.max(
        0,
        currentStarCount + (starred ? 1 : -1)
      );

      starButton.setAttribute("aria-pressed", String(starred));

      starButton.setAttribute(
        "aria-label",
        starred ? "Remove star" : "Star this post"
      );

      starButton.classList.toggle("starred", starred);

      if (starIcon) {

        starIcon.textContent = starred ? "💫" : "⭐️";

        starIcon.classList.remove("star-pop");
        void starIcon.offsetWidth;
        starIcon.classList.add("star-pop");

      }

      if (starCount) {

        starCount.textContent = currentStarCount;

        starCount.classList.remove("count-pop");
        void starCount.offsetWidth;
        starCount.classList.add("count-pop");

      }

    });


    /* COMMENT */

    commentButton?.addEventListener("click", () => {

      let comments = post.querySelector(".twinkle-demo-comments");

      if (!comments) {

        comments = document.createElement("div");
        comments.className = "twinkle-demo-comments";

        const heading = document.createElement("strong");
        heading.textContent = "Comments";

        const form = document.createElement("form");
        form.className = "comment-form";

        const input = document.createElement("input");
        input.type = "text";
        input.placeholder = "Write a comment...";
        input.maxLength = 1000;

        const submit = document.createElement("button");
        submit.type = "submit";
        submit.textContent = "Send";

        const list = document.createElement("div");

        form.append(input, submit);

        comments.append(heading, form, list);

        post.appendChild(comments);

        form.addEventListener("submit", event => {

          event.preventDefault();

          const message = input.value.trim();

          if (!message) return;

          const item = document.createElement("p");
          item.textContent = message;

          list.appendChild(item);

          input.value = "";
          input.focus();

        });

      }

      comments.scrollIntoView({
        behavior: "smooth",
        block: "nearest"
      });

      comments.querySelector("input")?.focus();

    });


    /* REPOST */

    repostButton?.addEventListener("click", () => {

      reposted = !reposted;

      repostButton.setAttribute("aria-pressed", String(reposted));

      repostButton.classList.toggle("reposted", reposted);

      repostButton.setAttribute(
        "aria-label",
        reposted ? "Undo repost" : "Repost"
      );

      showMessage(
        reposted ? "Post reposted locally." : "Repost undone."
      );

    });


    /* BOOKMARK */

    saveButton?.addEventListener("click", () => {

      saved = !saved;

      saveButton.setAttribute("aria-pressed", String(saved));

      saveButton.classList.toggle("saved", saved);

      saveButton.setAttribute(
        "aria-label",
        saved ? "Remove bookmark" : "Save post"
      );

      showMessage(
        saved
          ? "Post saved locally."
          : "Post removed from saved items."
      );

      renderSavedPosts();

    });


    /* SHARE */

    shareButton?.addEventListener("click", async () => {

      const shareData = {
        title: "TWINKLE",
        text: "Check out this post on TWINKLE!"
      };

      try {

        if (navigator.share) {

          await navigator.share(shareData);

        } else if (navigator.clipboard?.writeText) {

          await navigator.clipboard.writeText(
            `${shareData.title}: ${shareData.text}`
          );

          showMessage("Share text copied.");

        } else {

          showMessage("Sharing is not available.");

        }

      } catch (error) {

        if (error.name !== "AbortError") {
          showMessage("Unable to share this post.");
        }

      }

    });


    /* SAVED POSTS */

    function renderSavedPosts() {

      const savedFeed = document.querySelector("[data-saved-feed]");
      const emptyState = document.querySelector("[data-saved-empty]");

      if (!savedFeed || !emptyState) return;

      savedFeed.innerHTML = "";

      if (!saved) {
        emptyState.hidden = false;
        return;
      }

      emptyState.hidden = true;

      const savedCopy = post.cloneNode(true);

      savedCopy.removeAttribute("data-welcome-post");

      savedCopy.querySelectorAll("button").forEach(button => {
        button.disabled = true;
      });

      savedFeed.appendChild(savedCopy);

    }

  }


  /* =======================================================
     10. SEARCH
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
     11. GLOBAL STATUS MESSAGE
     ======================================================= */

  function showGlobalMessage(message) {

    let notice = document.querySelector(".twinkle-global-notice");

    if (!notice) {

      notice = document.createElement("div");

      notice.className = "twinkle-global-notice";
      notice.setAttribute("role", "status");

      Object.assign(notice.style, {
        position: "fixed",
        zIndex: "500",
        left: "50%",
        bottom: "100px",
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

    clearTimeout(notice.hideTimer);

    notice.hideTimer = setTimeout(() => {
      notice.style.display = "none";
    }, 2800);

  }


  /* =======================================================
     12. INITIAL STATE
     ======================================================= */

  updateFloatingButton();

  console.log("TWINKLE Cosmic Interface initialized ✨");

});
