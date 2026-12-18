
/* =========================================
   TWINKLE ✨ APPLICATION ENGINE
   PERSISTENT SOCIAL FEED
========================================= */

const Twinkle = {

  currentPage: "hub",
  previousPage: "hub",

  selectedFile: null,
  editingPostId: null,
  posts: [],
  db: null,

  validPages: [
    "hub",
    "following",
    "connect",
    "explore",
    "ai",
    "search",
    "create",
    "notifications",
    "messages",
    "profile",
    "saved"
  ],

  // =====================================
  // DATABASE
  // =====================================

  async initDatabase() {

    return new Promise((resolve, reject) => {

      const request = indexedDB.open(
        "TWINKLE_DATABASE",
        1
      );

      request.onupgradeneeded = event => {

        const db = event.target.result;

        if (!db.objectStoreNames.contains("posts")) {

          db.createObjectStore("posts", {
            keyPath: "id"
          });

        }

      };

      request.onsuccess = event => {

        this.db = event.target.result;
        resolve(this.db);

      };

      request.onerror = () => {

        reject(request.error);

      };

    });

  },

  async getAllPosts() {

    return new Promise((resolve, reject) => {

      const transaction = this.db.transaction(
        "posts",
        "readonly"
      );

      const store = transaction.objectStore("posts");
      const request = store.getAll();

      request.onsuccess = () => {

        resolve(request.result || []);

      };

      request.onerror = () => reject(request.error);

    });

  },

  async saveToDatabase(post) {

    return new Promise((resolve, reject) => {

      const transaction = this.db.transaction(
        "posts",
        "readwrite"
      );

      transaction.objectStore("posts").put(post);

      transaction.oncomplete = () => resolve(true);
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);

    });

  },

  async deleteFromDatabase(id) {

    return new Promise((resolve, reject) => {

      const transaction = this.db.transaction(
        "posts",
        "readwrite"
      );

      transaction.objectStore("posts").delete(id);

      transaction.oncomplete = () => resolve(true);
      transaction.onerror = () => reject(transaction.error);

    });

  },

  // =====================================
  // LOAD POSTS
  // =====================================

  async loadPosts() {

    this.posts = await this.getAllPosts();

    this.posts.sort(
      (a, b) => b.createdAt - a.createdAt
    );

    this.renderPosts();

  },

  // =====================================
  // THEME
  // =====================================

  setTheme(theme) {

    document.documentElement.dataset.theme = theme;

    try {

      localStorage.setItem("twinkle-theme", theme);

    } catch (error) {

      console.warn("Theme preference unavailable.");

    }

    document.querySelectorAll("[data-theme-toggle]")
      .forEach(button => {

        const icon = button.querySelector("span");

        if (icon) {

          icon.textContent =
            theme === "dark" ? "☾" : "✨";

        }

        button.setAttribute(
          "aria-label",
          theme === "dark"
            ? "Switch to light mode"
            : "Switch to dark mode"
        );

      });

  },

  toggleTheme() {

    const current =
      document.documentElement.dataset.theme || "dark";

    this.setTheme(
      current === "dark" ? "light" : "dark"
    );

  },

  // =====================================
  // NAVIGATION
  // =====================================

  navigate(page) {

    if (!this.validPages.includes(page)) return;

    if (
      page === "create" &&
      this.currentPage !== "create"
    ) {

      this.previousPage = this.currentPage;

      this.resetComposer();

    }

    this.currentPage = page;

    document.querySelectorAll("[data-page]")
      .forEach(section => {

        section.hidden =
          section.dataset.page !== page;

      });

    document.querySelectorAll(
      ".section-heading [data-nav]"
    ).forEach(button => {

      const active = button.dataset.nav === page;

      button.classList.toggle("active", active);

      if (active) {
        button.setAttribute("aria-current", "page");
      } else {
        button.removeAttribute("aria-current");
      }

    });

    document.querySelectorAll(
      ".bottom-nav [data-nav]"
    ).forEach(button => {

      const active = button.dataset.nav === page;

      button.classList.toggle("active", active);

      if (active) {
        button.setAttribute("aria-current", "page");
      } else {
        button.removeAttribute("aria-current");
      }

    });

    document.body.classList.toggle(
      "is-composing",
      page === "create"
    );

    document.body.classList.remove("is-nav-hidden");

    const main = document.querySelector(
      "[data-scroll-area]"
    );

    if (main) main.scrollTop = 0;

    this.lastScrollTop = 0;

    if (page === "saved") {
      this.renderSavedPosts();
    }

  },

  // =====================================
  // COMPOSER
  // =====================================

  resetComposer() {

    const textarea = document.querySelector(
      "[data-post-text]"
    );

    if (textarea) textarea.value = "";

    this.selectedFile = null;
    this.editingPostId = null;

    this.clearAttachmentPreview();

    const indicator = document.querySelector(
      ".editing-indicator"
    );

    if (indicator) {
      indicator.classList.remove("visible");
    }

    const publish = document.querySelector(
      "[data-publish]"
    );

    if (publish) {
      publish.textContent = "Publish";
    }

    this.updateComposer();

  },

  clearAttachmentPreview() {

    const preview = document.querySelector(
      "[data-media-preview]"
    );

    const content = document.querySelector(
      "[data-preview-content]"
    );

    if (preview) preview.hidden = true;

    if (content) content.replaceChildren();

    document.querySelectorAll(".file-input")
      .forEach(input => input.value = "");

  },

  updateComposer() {

    const textarea = document.querySelector(
      "[data-post-text]"
    );

    const count = document.querySelector(
      "[data-char-count]"
    );

    const publish = document.querySelector(
      "[data-publish]"
    );

    const text = textarea
      ? textarea.value.trim()
      : "";

    if (count && textarea) {
      count.textContent = textarea.value.length;
    }

    if (publish) {
      publish.disabled = !text && !this.selectedFile;
    }

  },

  attachFile(file) {

    if (!file) return;

    const valid =
      file.type.startsWith("image/") ||
      file.type.startsWith("video/");

    if (!valid) {

      alert("Please choose an image or video.");

      return;

    }

    this.selectedFile = file;

    this.showAttachmentPreview(file);

    this.updateComposer();

  },

  showAttachmentPreview(file) {

    const preview = document.querySelector(
      "[data-media-preview]"
    );

    const content = document.querySelector(
      "[data-preview-content]"
    );

    if (!preview || !content) return;

    content.replaceChildren();

    const url = URL.createObjectURL(file);

    const isVideo = file.type.startsWith("video/");

    const media = document.createElement(
      isVideo ? "video" : "img"
    );

    media.src = url;

    if (isVideo) {

      media.controls = true;
      media.playsInline = true;

    } else {

      media.alt = "Post attachment preview";

    }

    content.append(media);

    preview.hidden = false;

  },

  clearAttachment() {

    this.selectedFile = null;

    this.clearAttachmentPreview();

    this.updateComposer();

  },

  // =====================================
  // CREATE AND UPDATE POSTS
  // =====================================

  async publishPost() {

    const textarea = document.querySelector(
      "[data-post-text]"
    );

    const text = textarea
      ? textarea.value.trim()
      : "";

    if (!text && !this.selectedFile) return;

    const now = Date.now();

    let post;

    if (this.editingPostId) {

      const existing = this.posts.find(
        item => item.id === this.editingPostId
      );

      if (!existing) return;

      post = {
        ...existing,
        text,
        updatedAt: now,
        edited: true
      };

      if (this.selectedFile) {

        post.media = this.selectedFile;
        post.mediaType = this.selectedFile.type;

      }

    } else {

      post = {

        id: crypto.randomUUID(),

        text,

        createdAt: now,

        updatedAt: now,

        edited: false,

        starred: false,

        saved: false,

        starCount: 0,

        likeCount: 0,

        media: this.selectedFile || null,

        mediaType: this.selectedFile
          ? this.selectedFile.type
          : null

      };

    }

    try {

      await this.saveToDatabase(post);

      await this.loadPosts();

      this.resetComposer();

      this.navigate("hub");

    } catch (error) {

      console.error(
        "Post could not be saved:",
        error
      );

      alert(
        "Your post could not be saved. Please check your browser storage."
      );

    }

  },

  // =====================================
  // EDIT POST
  // =====================================

  editPost(id) {

    const post = this.posts.find(
      item => item.id === id
    );

    if (!post) return;

    this.editingPostId = id;

    this.selectedFile = null;

    const textarea = document.querySelector(
      "[data-post-text]"
    );

    textarea.value = post.text || "";

    const indicator = document.querySelector(
      ".editing-indicator"
    );

    if (indicator) {
      indicator.classList.add("visible");
    }

    const publish = document.querySelector(
      "[data-publish]"
    );

    if (publish) {
      publish.textContent = "Save changes";
    }

    if (post.media) {
      this.showAttachmentPreview(post.media);
    }

    this.updateComposer();

    this.navigate("create");

  },

  // =====================================
  // DELETE POST
  // =====================================

  async deletePost(id) {

    const confirmed = confirm(
      "Are you sure you want to permanently delete this post?"
    );

    if (!confirmed) return;

    try {

      await this.deleteFromDatabase(id);

      await this.loadPosts();

      this.renderSavedPosts();

    } catch (error) {

      console.error(error);

      alert("Unable to delete this post.");

    }

  },

  // =====================================
  // SAVE / UNSAVE
  // =====================================

  async toggleSaved(id) {

    const post = this.posts.find(
      item => item.id === id
    );

    if (!post) return;

    post.saved = !post.saved;

    try {

      await this.saveToDatabase(post);

      await this.loadPosts();

      this.renderSavedPosts();

    } catch (error) {

      console.error(error);

    }

  },

  // =====================================
  // STAR POSTS
  // =====================================

  async toggleStar(id) {

    const post = this.posts.find(
      item => item.id === id
    );

    if (!post) return;

    post.starred = !post.starred;

    post.starCount = Math.max(
      0,
      (post.starCount || 0) +
      (post.starred ? 1 : -1)
    );

    try {

      await this.saveToDatabase(post);

      await this.loadPosts();

    } catch (error) {

      console.error(error);

    }

  },

  // =====================================
  // SAFE POST ELEMENT CREATION
  // =====================================

  createPostCard(post) {

    const card = document.createElement("article");

    card.className = "post-card";
    card.dataset.postId = post.id;

    const top = document.createElement("div");

    top.className = "post-top-row";

    const author = document.createElement("div");

    author.className = "post-author";

    const avatar = document.createElement("div");

    avatar.className = "avatar";
    avatar.textContent = "✦";

    const details = document.createElement("div");

    details.className = "author-details";

    const name = document.createElement("strong");

    name.textContent = "Your TWINKLE post";

    const username = document.createElement("p");

    username.textContent = "@you";

    const date = document.createElement("small");

    date.className = "post-date";

    date.textContent = new Date(
      post.createdAt
    ).toLocaleString();

    if (post.edited) {

      const edited = document.createElement("span");

      edited.className = "edited-label";
      edited.textContent = " · Edited";

      date.append(edited);

    }

    details.append(name, username, date);

    author.append(avatar, details);

    const menuButton = document.createElement("button");

    menuButton.className = "post-menu-button";

    menuButton.dataset.postMenu = "";

    menuButton.setAttribute(
      "aria-label",
      "Post options"
    );

    menuButton.textContent = "⋯";

    top.append(author, menuButton);

    card.append(top);

    // POST MENU

    const menu = document.createElement("div");

    menu.className = "post-menu";
    menu.hidden = true;

    const edit = document.createElement("button");

    edit.dataset.editPost = post.id;
    edit.textContent = "✎ Edit post";

    const remove = document.createElement("button");

    remove.dataset.deletePost = post.id;
    remove.className = "delete-post";
    remove.textContent = "Delete post";

    menu.append(edit, remove);

    card.append(menu);

    // TEXT

    if (post.text) {

      const content = document.createElement("div");

      content.className = "post-content";

      const paragraph = document.createElement("p");

      paragraph.textContent = post.text;

      content.append(paragraph);

      card.append(content);

    }

    // MEDIA

    if (post.media) {

      const wrapper = document.createElement("div");

      wrapper.className =
        "post-image published-media";

      const isVideo =
        (post.mediaType || post.media.type)
          .startsWith("video/");

      const media = document.createElement(
        isVideo ? "video" : "img"
      );

      media.src = URL.createObjectURL(post.media);

      if (isVideo) {

        media.controls = true;
        media.playsInline = true;

      } else {

        media.alt = "Post attachment";

      }

      wrapper.append(media);

      card.append(wrapper);

    }

    // ACTIONS

    const actions = document.createElement("div");

    actions.className = "post-actions";

    const star = document.createElement("button");

    star.dataset.starPost = post.id;

    star.classList.toggle(
      "starred",
      !!post.starred
    );

    star.innerHTML = `
      <span class="gold-symbol">💫</span>
      <span>${post.starCount || 0}</span>
    `;

    star.setAttribute(
      "aria-pressed",
      String(!!post.starred)
    );

    const like = document.createElement("button");

    like.className = "like-display";
    like.disabled = true;

    like.textContent = `♡ ${post.likeCount || 0}`;

    const save = document.createElement("button");

    save.dataset.savePost = post.id;

    save.classList.toggle(
      "saved",
      !!post.saved
    );

    save.textContent = post.saved
      ? "★ Saved"
      : "☆ Save";

    save.setAttribute(
      "aria-pressed",
      String(!!post.saved)
    );

    actions.append(star, like, save);

    card.append(actions);

    return card;

  },

  // =====================================
  // RENDER FEEDS
  // =====================================

  renderPosts() {

    const feed = document.querySelector("[data-feed]");

    if (!feed) return;

    feed.querySelectorAll(".new-post").forEach(
      element => element.remove()
    );

    this.posts.forEach(post => {

      feed.append(this.createPostCard(post));

    });

  },

  renderSavedPosts() {

    const feed = document.querySelector(
      "[data-saved-feed]"
    );

    if (!feed) return;

    feed.replaceChildren();

    const savedPosts = this.posts.filter(
      post => post.saved
    );

    savedPosts.forEach(post => {

      feed.append(this.createPostCard(post));

    });

  },

  // =====================================
  // NAVIGATION VISIBILITY
  // =====================================

  lastScrollTop: 0,

  handleFeedScroll() {

    const main = document.querySelector(
      "[data-scroll-area]"
    );

    if (!main || this.currentPage === "create") {
      return;
    }

    const current = Math.max(0, main.scrollTop);

    const difference = current - this.lastScrollTop;

    if (Math.abs(difference) < 3) return;

    if (difference > 0 && current > 15) {

      document.body.classList.add(
        "is-nav-hidden"
      );

    } else if (difference < 0) {

      document.body.classList.remove(
        "is-nav-hidden"
      );

    }

    this.lastScrollTop = current;

  }

};

// =====================================
// INITIALIZE APPLICATION
// =====================================

async function initializeTwinkle() {

  let theme = "dark";

  try {

    theme =
      localStorage.getItem("twinkle-theme") || "dark";

  } catch (error) {}

  Twinkle.setTheme(theme);

  try {

    await Twinkle.initDatabase();

    await Twinkle.loadPosts();

  } catch (error) {

    console.error(
      "TWINKLE database initialization failed:",
      error
    );

    alert(
      "TWINKLE could not access browser storage. Please check your browser settings."
    );

  }

  Twinkle.navigate("hub");

}

// =====================================
// GLOBAL CLICK HANDLER
// =====================================

document.addEventListener("click", async event => {

  const target = event.target;

  // THEME

  if (target.closest("[data-theme-toggle]")) {

    Twinkle.toggleTheme();

    return;

  }

  // NAVIGATION

  const nav = target.closest("[data-nav]");

  if (nav) {

    if (
      nav.dataset.nav === "create" &&
      Twinkle.currentPage === "create"
    ) return;

    Twinkle.navigate(nav.dataset.nav);

    return;

  }

  // CANCEL

  if (target.closest("[data-cancel-create]")) {

    const destination =
      Twinkle.previousPage || "hub";

    Twinkle.resetComposer();

    Twinkle.navigate(
      destination === "create" ? "hub" : destination
    );

    return;

  }

  // PUBLISH

  if (target.closest("[data-publish]")) {

    await Twinkle.publishPost();

    return;

  }

  // FILE PICKERS

  if (target.closest("[data-pick-image]")) {

    document.querySelector(
      "[data-image-input]"
    ).click();

    return;

  }

  if (target.closest("[data-pick-camera]")) {

    document.querySelector(
      "[data-camera-input]"
    ).click();

    return;

  }

  if (target.closest("[data-pick-video]")) {

    document.querySelector(
      "[data-video-input]"
    ).click();

    return;

  }

  // EMOJI

  if (target.closest("[data-add-emoji]")) {

    const textarea = document.querySelector(
      "[data-post-text]"
    );

    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;

    textarea.setRangeText(
      " ✨ ",
      start,
      end,
      "end"
    );

    textarea.focus();

    Twinkle.updateComposer();

    return;

  }

  // REMOVE MEDIA

  if (target.closest("[data-remove-media]")) {

    Twinkle.clearAttachment();

    return;

  }

  // POST MENU

  const menuButton = target.closest(
    "[data-post-menu]"
  );

  if (menuButton) {

    const menu = menuButton.closest(
      ".post-card"
    ).querySelector(".post-menu");

    menu.hidden = !menu.hidden;

    return;

  }

  // EDIT

  const editButton = target.closest(
    "[data-edit-post]"
  );

  if (editButton) {

    Twinkle.editPost(
      editButton.dataset.editPost
    );

    return;

  }

  // DELETE

  const deleteButton = target.closest(
    "[data-delete-post]"
  );

  if (deleteButton) {

    await Twinkle.deletePost(
      deleteButton.dataset.deletePost
    );

    return;

  }

  // SAVE

  const saveButton = target.closest(
    "[data-save-post]"
  );

  if (saveButton) {

    await Twinkle.toggleSaved(
      saveButton.dataset.savePost
    );

    return;

  }

  // STAR

  const starButton = target.closest(
    "[data-star-post]"
  );

  if (starButton) {

    await Twinkle.toggleStar(
      starButton.dataset.starPost
    );

    return;

  }

});

// =====================================
// TEXT INPUT
// =====================================

document.addEventListener("input", event => {

  if (event.target.matches("[data-post-text]")) {

    Twinkle.updateComposer();

  }

});

// =====================================
// FILE INPUT
// =====================================

document.addEventListener("change", event => {

  if (
    event.target.matches(
      "[data-image-input], [data-camera-input], [data-video-input]"
    )
  ) {

    const file = event.target.files?.[0];

    if (file) {

      Twinkle.attachFile(file);

    }

  }

});

// =====================================
// SCROLL
// =====================================

const mainScroll = document.querySelector(
  "[data-scroll-area]"
);

if (mainScroll) {

  mainScroll.addEventListener(
    "scroll",
    () => Twinkle.handleFeedScroll(),
    { passive: true }
  );

}

// =====================================
// START
// =====================================

initializeTwinkle();
