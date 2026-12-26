
/* =========================================================
   TWINKLE APPLICATION ENGINE
   Post navigation, interactions and local persistence
   ========================================================= */

const Twinkle = {
  currentPage: "hub",
  previousPage: "hub",
  pageHistory: [],
  selectedFile: null,
  editingPostId: null,
  posts: [],
  db: null,
  lastScrollTop: 0,
  currentPostId: null,

  validPages: [
    "hub", "following", "connect", "explore", "ai",
    "search", "create", "notifications", "messages",
    "profile", "saved", "post-detail"
  ],

  // DATABASE

  async initDatabase() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open("TWINKLE_DATABASE", 1);

      request.onupgradeneeded = e => {
        const db = e.target.result;

        if (!db.objectStoreNames.contains("posts")) {
          db.createObjectStore("posts", { keyPath: "id" });
        }
      };

      request.onsuccess = e => {
        this.db = e.target.result;
        resolve(this.db);
      };

      request.onerror = () => reject(request.error);
    });
  },

  async getAllPosts() {
    return new Promise((resolve, reject) => {
      const req = this.db
        .transaction("posts", "readonly")
        .objectStore("posts")
        .getAll();

      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
  },

  async saveToDatabase(post) {
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction("posts", "readwrite");

      tx.objectStore("posts").put(post);

      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  },

  async deleteFromDatabase(id) {
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction("posts", "readwrite");

      tx.objectStore("posts").delete(id);

      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  },

  async loadPosts() {
    this.posts = await this.getAllPosts();

    this.posts.sort((a, b) => b.createdAt - a.createdAt);

    this.renderPosts();
  },

  // POST NAVIGATION ICONS

  iconSVG(name) {
    const icons = {
      comment: `
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M20.5 11.5a8.5 8.5 0 0 1-12.8 7.3L3 20l1.2-4.4A8.5 8.5 0 1 1 20.5 11.5Z"/>
        </svg>
      `,

      repost: `
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M20 7V3l-4 4"/>
          <path d="M4 17v4l4-4"/>
          <path d="M20 7a8 8 0 0 0-14-3"/>
          <path d="M4 17a8 8 0 0 0 14 3"/>
        </svg>
      `,

      bookmark: `
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M6 4.5A2.5 2.5 0 0 1 8.5 2h7A2.5 2.5 0 0 1 18 4.5V22l-6-4-6 4Z"/>
        </svg>
      `,

      share: `
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="18" cy="5" r="3"/>
          <circle cx="6" cy="12" r="3"/>
          <circle cx="18" cy="19" r="3"/>
          <path d="m8.7 10.6 6.6-4.2"/>
          <path d="m8.7 13.4 6.6 4.2"/>
        </svg>
      `
    };

    return icons[name] || "";
  },

  // WELCOME POST INTERACTIONS

  getWelcomeState() {
    const defaults = {
      starred: false,
      starCount: 128,
      saved: false,
      reposted: false,
      repostCount: 0,
      comments: []
    };

    try {
      const saved = localStorage.getItem(
        "twinkle-welcome-actions"
      );

      return saved
        ? { ...defaults, ...JSON.parse(saved) }
        : defaults;

    } catch {
      return defaults;
    }
  },

  saveWelcomeState(state) {
    try {
      localStorage.setItem(
        "twinkle-welcome-actions",
        JSON.stringify(state)
      );
    } catch (error) {
      console.error("Welcome interaction storage failed:", error);
    }
  },

  renderWelcomeActions() {
    const state = this.getWelcomeState();

    const star = document.querySelector("[data-demo-star]");
    const save = document.querySelector("[data-demo-save]");
    const repost = document.querySelector("[data-demo-repost]");

    if (star) {
      star.setAttribute(
        "aria-pressed",
        String(state.starred)
      );

      star.setAttribute(
        "aria-label",
        state.starred ? "Remove star" : "Star this post"
      );

      const symbol = star.querySelector(".star-icon");
      const count = star.querySelector("[data-demo-star-count]");

      if (symbol) {
        symbol.textContent = state.starred ? "💫" : "⭐️";
      }

      if (count) {
        count.textContent = state.starCount;
      }

      star.classList.toggle("starred", state.starred);
    }

    if (save) {
      save.setAttribute(
        "aria-pressed",
        String(state.saved)
      );

      save.classList.toggle("saved", state.saved);

      save.innerHTML = this.iconSVG("bookmark");

      save.setAttribute(
        "aria-label",
        state.saved ? "Remove saved post" : "Save post"
      );
    }

    if (repost) {
      repost.classList.toggle("reposted", state.reposted);

      repost.setAttribute(
        "aria-pressed",
        String(state.reposted)
      );
    }
  },

  toggleWelcomeStar() {
    const state = this.getWelcomeState();

    state.starred = !state.starred;

    state.starCount = Math.max(
      0,
      state.starCount + (state.starred ? 1 : -1)
    );

    this.saveWelcomeState(state);
    this.renderWelcomeActions();
  },

  toggleWelcomeSave() {
    const state = this.getWelcomeState();

    state.saved = !state.saved;

    this.saveWelcomeState(state);
    this.renderWelcomeActions();
  },

  toggleWelcomeRepost() {
    const state = this.getWelcomeState();

    state.reposted = !state.reposted;

    state.repostCount = Math.max(
      0,
      state.repostCount + (state.reposted ? 1 : -1)
    );

    this.saveWelcomeState(state);
    this.renderWelcomeActions();
  },

  async commentOnWelcomePost() {
    const state = this.getWelcomeState();

    const text = prompt("Write your comment:");

    if (text === null || !text.trim()) return;

    state.comments.push({
      id: crypto.randomUUID(),
      text: text.trim(),
      createdAt: Date.now()
    });

    this.saveWelcomeState(state);

    alert("Your comment has been saved on this device.");
  },

  async shareWelcomePost() {
    const url = location.href.split("#")[0];

    const data = {
      title: "TWINKLE Community",
      text: "Connect. Discover. Create.",
      url
    };

    try {
      if (navigator.share) {
        await navigator.share(data);

      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
        alert("Post link copied.");

      } else {
        prompt("Copy this post link:", url);
      }

    } catch (error) {
      if (error.name !== "AbortError") {
        console.error(error);
      }
    }
  },

  // THEME

  setTheme(theme) {
    document.documentElement.dataset.theme = theme;

    try {
      localStorage.setItem("twinkle-theme", theme);
    } catch {}

    document.querySelectorAll("[data-theme-toggle] span")
      .forEach(el => {
        el.textContent = theme === "dark" ? "☾" : "✨";
      });

    document.querySelectorAll("[data-theme-toggle]")
      .forEach(button => {
        button.setAttribute(
          "aria-label",
          theme === "dark"
            ? "Switch to light mode"
            : "Switch to dark mode"
        );
      });
  },

  toggleTheme() {
    this.setTheme(
      (document.documentElement.dataset.theme || "dark") === "dark"
        ? "light"
        : "dark"
    );
  },

  // AUTOMATIC BACK BUTTON

  ensureBackButton(page) {
    const pageName = page.dataset.page;

    if (["hub", "following", "connect", "explore"].includes(pageName)) {
      page.querySelector("[data-section-back]")?.remove();
      return;
    }

    if (["create", "post-detail"].includes(pageName)) return;

    let button = page.querySelector("[data-section-back]");

    if (!button) {
      button = document.createElement("button");

      button.type = "button";
      button.dataset.sectionBack = "";
      button.dataset.back = "";
      button.className = "section-back";
      button.setAttribute("aria-label", "Go back");
      button.textContent = "←";

      page.prepend(button);
    }
  },

  // PAGE NAVIGATION

  navigate(page, {
    remember = true,
    direction = "forward"
  } = {}) {

    if (!this.validPages.includes(page)) return;

    const previousPage = this.currentPage;

    const oldPage = document.querySelector(
      `[data-page="${previousPage}"]`
    );

    const newPage = document.querySelector(
      `[data-page="${page}"]`
    );

    if (!newPage) {
      console.error("TWINKLE page not found:", page);
      return;
    }

    if (remember && page !== previousPage) {
      this.pageHistory.push({
        page: previousPage,
        scrollTop:
          document.querySelector("[data-scroll-area]")?.scrollTop || 0
      });
    }

    if (page === "create" && previousPage !== "create") {
      this.previousPage = previousPage;

      if (!this.editingPostId) {
        this.resetComposer();
      }
    }

    this.currentPage = page;

    this.ensureBackButton(newPage);

    if (oldPage && oldPage !== newPage) {
      oldPage.hidden = true;
    }

    newPage.hidden = false;

    document.querySelectorAll("[data-page]").forEach(section => {
      if (section !== newPage) {
        section.hidden = true;
      }
    });

    document.querySelectorAll("[data-nav]").forEach(button => {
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

    document.body.classList.toggle(
      "is-detail",
      page === "post-detail"
    );

    document.body.classList.remove("is-nav-hidden");

    const main = document.querySelector("[data-scroll-area]");

    if (main) {
      main.scrollTop = 0;
    }

    this.lastScrollTop = 0;

    if (page === "saved") {
      this.renderSavedPosts();
    }

    if (
      oldPage &&
      oldPage !== newPage &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      newPage.animate(
        [
          {
            transform:
              direction === "back"
                ? "translateX(-100%)"
                : "translateX(100%)",
            opacity: 0.7
          },
          {
            transform: "translateX(0)",
            opacity: 1
          }
        ],
        {
          duration: 340,
          easing: "cubic-bezier(0.22, 1, .36, 1)"
        }
      );
    }
  },

  // GO BACK

  goBack() {
    if (this.currentPage === "create") {
      this.resetComposer();

      this.navigate(
        this.previousPage === "create"
          ? "hub"
          : this.previousPage,
        {
          remember: false,
          direction: "back"
        }
      );

      return;
    }

    const previous = this.pageHistory.pop();

    if (previous) {
      this.navigate(previous.page, {
        remember: false,
        direction: "back"
      });

      const main = document.querySelector("[data-scroll-area]");

      if (main) {
        main.scrollTop = previous.scrollTop || 0;
      }

    } else {
      this.navigate("hub", {
        remember: false,
        direction: "back"
      });
    }
  },

  // POST COMPOSER

  resetComposer() {
    const ta = document.querySelector("[data-post-text]");

    if (ta) ta.value = "";

    this.selectedFile = null;
    this.editingPostId = null;

    this.clearAttachmentPreview();

    document.querySelector(".editing-indicator")
      ?.classList.remove("visible");

    const publish = document.querySelector("[data-publish]");

    if (publish) {
      publish.textContent = "Publish";
    }

    this.updateComposer();
  },

  clearAttachmentPreview() {
    const preview = document.querySelector("[data-media-preview]");
    const content = document.querySelector("[data-preview-content]");

    if (preview) preview.hidden = true;
    if (content) content.replaceChildren();

    document.querySelectorAll(".file-input")
      .forEach(input => input.value = "");
  },

  updateComposer() {
    const ta = document.querySelector("[data-post-text]");
    const count = document.querySelector("[data-char-count]");
    const publish = document.querySelector("[data-publish]");

    const text = ta ? ta.value.trim() : "";

    if (count && ta) {
      count.textContent = ta.value.length;
    }

    if (publish) {
      publish.disabled = !text && !this.selectedFile;
    }
  },

  attachFile(file) {
    if (!file) return;

    if (
      !file.type.startsWith("image/") &&
      !file.type.startsWith("video/")
    ) {
      alert("Please choose an image or video.");
      return;
    }

    this.selectedFile = file;

    this.showAttachmentPreview(file);
    this.updateComposer();
  },

  showAttachmentPreview(file) {
    const preview = document.querySelector("[data-media-preview]");
    const content = document.querySelector("[data-preview-content]");

    if (!preview || !content) return;

    content.replaceChildren();

    const url = URL.createObjectURL(file);
    const video = file.type.startsWith("video/");

    const media = document.createElement(
      video ? "video" : "img"
    );

    media.src = url;

    if (video) {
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

  // PUBLISH POST

  async publishPost() {
    const ta = document.querySelector("[data-post-text]");
    const text = ta ? ta.value.trim() : "";

    if (!text && !this.selectedFile) return;

    const now = Date.now();
    let post;

    if (this.editingPostId) {
      const old = this.posts.find(
        p => p.id === this.editingPostId
      );

      if (!old) return;

      post = {
        ...old,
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
        liked: false,
        likeCount: 0,
        reposted: false,
        reposts: 0,
        comments: [],
        media: this.selectedFile || null,
        mediaType: this.selectedFile?.type || null
      };
    }

    try {
      await this.saveToDatabase(post);
      await this.loadPosts();

      this.resetComposer();

      this.navigate("hub", {
        remember: false,
        direction: "back"
      });

    } catch (err) {
      console.error(err);

      alert(
        "Your post could not be saved. Please check your browser storage."
      );
    }
  },

  // EDIT POST

  editPost(id) {
    const post = this.posts.find(p => p.id === id);

    if (!post) return;

    this.editingPostId = id;
    this.selectedFile = null;

    const textarea = document.querySelector("[data-post-text]");

    if (textarea) {
      textarea.value = post.text || "";
    }

    document.querySelector(".editing-indicator")
      ?.classList.add("visible");

    const publish = document.querySelector("[data-publish]");

    if (publish) {
      publish.textContent = "Save changes";
    }

    if (post.media) {
      this.showAttachmentPreview(post.media);
    }

    this.updateComposer();
    this.navigate("create");
  },

  // DELETE POST

  async deletePost(id) {
    if (
      !confirm(
        "Are you sure you want to permanently delete this post?"
      )
    ) return;

    try {
      await this.deleteFromDatabase(id);
      await this.loadPosts();

      this.renderSavedPosts();

      if (this.currentPostId === id) {
        this.goBack();
      }

    } catch (e) {
      console.error(e);
      alert("Unable to delete this post.");
    }
  },

  // UPDATE POST

  async updatePost(id, change) {
    const post = this.posts.find(p => p.id === id);

    if (!post) return;

    Object.assign(post, change);

    try {
      await this.saveToDatabase(post);
      await this.loadPosts();

      if (this.currentPage === "post-detail") {
        this.openPost(id, { remember: false });
      }

    } catch (e) {
      console.error(e);
      alert("Unable to update this post.");
    }
  },

  // POST ACTIONS

  async toggleSaved(id) {
    const p = this.posts.find(x => x.id === id);

    if (!p) return;

    await this.updatePost(id, {
      saved: !p.saved
    });

    this.renderSavedPosts();
  },

  // STAR — WITH SMOOTH ANIMATION

  async toggleStar(id) {
    const p = this.posts.find(x => x.id === id);

    if (!p) return;

    const starred = !p.starred;

    await this.updatePost(id, {
      starred,
      starCount: Math.max(
        0,
        (p.starCount || 0) + (starred ? 1 : -1)
      )
    });

    // Animate only the star that was tapped.

    const card = [...document.querySelectorAll(".post-card")]
      .find(el => el.dataset.postId === id);

    const starIcon = card?.querySelector(".star-icon");
    const counter = card?.querySelector(".star-count");

    if (starIcon) {
      starIcon.classList.remove("star-pop");
      void starIcon.offsetWidth;
      starIcon.classList.add("star-pop");
    }

    if (counter) {
      counter.classList.remove("count-pop");
      void counter.offsetWidth;
      counter.classList.add("count-pop");
    }
  },

  async toggleLike(id) {
    const p = this.posts.find(x => x.id === id);

    if (!p) return;

    const liked = !p.liked;

    await this.updatePost(id, {
      liked,
      likeCount: Math.max(
        0,
        (p.likeCount || 0) + (liked ? 1 : -1)
      )
    });
  },

  async toggleRepost(id) {
    const p = this.posts.find(x => x.id === id);

    if (!p) return;

    const reposted = !p.reposted;

    await this.updatePost(id, {
      reposted,
      reposts: Math.max(
        0,
        (p.reposts || 0) + (reposted ? 1 : -1)
      )
    });
  },

  // COMMENTS

  async addComment(id, text) {
    const p = this.posts.find(x => x.id === id);

    if (!p || !text.trim()) return;

    const comments = [
      ...(p.comments || []),
      {
        id: crypto.randomUUID(),
        text: text.trim(),
        createdAt: Date.now()
      }
    ];

    await this.updatePost(id, { comments });
  },

  // POST DETAIL

  openPost(id, { remember = true } = {}) {
    const p = this.posts.find(x => x.id === id);

    if (!p) return;

    this.currentPostId = id;

    this.renderDetail(p);

    this.navigate("post-detail", { remember });
  },

  renderDetail(post) {
    const target = document.querySelector("[data-detail-post]");

    if (!target) return;

    target.replaceChildren(
      this.createPostCard(post, { detail: true })
    );

    this.renderComments(post);
  },

  renderComments(post) {
    const list = document.querySelector("[data-comments-list]");

    if (!list) return;

    list.replaceChildren();

    (post.comments || []).forEach(c => {
      const item = document.createElement("article");
      item.className = "comment-item";

      const author = document.createElement("strong");
      author.textContent = "You";

      const body = document.createElement("p");
      body.textContent = c.text;

      item.append(author, body);
      list.append(item);
    });

    if (!list.children.length) {
      const empty = document.createElement("p");

      empty.className = "page-description";
      empty.textContent =
        "No comments yet. Start the conversation.";

      list.append(empty);
    }
  },

  // SHARE POST

  async sharePost(id) {
    const url =
      `${location.href.split("#")[0]}#post-${encodeURIComponent(id)}`;

    const p = this.posts.find(x => x.id === id);

    const data = {
      title: "TWINKLE post",
      text: p?.text || "Check out this post on TWINKLE",
      url
    };

    try {
      if (navigator.share) {
        await navigator.share(data);

      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
        alert("Post link copied.");

      } else {
        prompt("Copy this post link:", url);
      }

    } catch (e) {
      if (e.name !== "AbortError") {
        console.error(e);
      }
    }
  },

  // CREATE POST CARD

  createPostCard(post, { detail = false } = {}) {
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
    date.textContent = new Date(post.createdAt).toLocaleString();

    if (post.edited) {
      const edited = document.createElement("span");

      edited.className = "edited-label";
      edited.textContent = " · Edited";

      date.append(edited);
    }

    details.append(name, username, date);
    author.append(avatar, details);
    top.append(author);

    if (!detail) {
      const menuBtn = document.createElement("button");

      menuBtn.className = "post-menu-button";
      menuBtn.dataset.postMenu = "";
      menuBtn.setAttribute("aria-label", "Post options");
      menuBtn.textContent = "⋯";

      top.append(menuBtn);
    }

    card.append(top);

    if (!detail) {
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
    }

    if (post.text) {
      const content = document.createElement("div");
      content.className = "post-content";

      const para = document.createElement("p");
      para.textContent = post.text;

      content.append(para);
      card.append(content);
    }

    if (post.media) {
      const wrap = document.createElement("div");
      wrap.className = "post-image published-media";

      const isVideo = (
        post.mediaType || post.media.type || ""
      ).startsWith("video/");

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

      wrap.append(media);
      card.append(wrap);
    }

    // POST NAVIGATION

    const actions = document.createElement("div");
    actions.className = "post-actions";

    // STAR

    const star = document.createElement("button");

    star.type = "button";
    star.className = `star-action ${post.starred ? "starred" : ""}`;

    star.setAttribute("aria-pressed", String(!!post.starred));
    star.setAttribute(
      "aria-label",
      post.starred ? "Remove star" : "Star this post"
    );

    const starIcon = document.createElement("span");
    starIcon.className = "star-icon";
    starIcon.textContent = post.starred ? "💫" : "⭐️";

    const starCount = document.createElement("span");
    starCount.className = "star-count";
    starCount.textContent = post.starCount || 0;

    star.append(starIcon, starCount);

    star.addEventListener("click", e => {
      e.stopPropagation();
      this.toggleStar(post.id);
    });

    actions.append(star);

    // COMMENT

    const comment = document.createElement("button");

    comment.type = "button";
    comment.setAttribute("aria-label", "Comment");
    comment.innerHTML = this.iconSVG("comment");

    comment.addEventListener("click", e => {
      e.stopPropagation();
      this.openPost(post.id);
    });

    actions.append(comment);

    // REPOST

    const repost = document.createElement("button");

    repost.type = "button";
    repost.className = post.reposted ? "reposted" : "";

    repost.setAttribute("aria-label", "Repost");
    repost.setAttribute("aria-pressed", String(!!post.reposted));

    repost.innerHTML = this.iconSVG("repost");

    repost.addEventListener("click", e => {
      e.stopPropagation();
      this.toggleRepost(post.id);
    });

    actions.append(repost);

    // BOOKMARK

    const save = document.createElement("button");

    save.type = "button";
    save.dataset.savePost = post.id;
    save.className = post.saved ? "saved" : "";

    save.setAttribute("aria-pressed", String(!!post.saved));
    save.setAttribute(
      "aria-label",
      post.saved ? "Remove saved post" : "Save post"
    );

    save.innerHTML = this.iconSVG("bookmark");

    save.addEventListener("click", e => {
      e.stopPropagation();
      this.toggleSaved(post.id);
    });

    actions.append(save);

    // SHARE

    const share = document.createElement("button");

    share.type = "button";
    share.setAttribute("aria-label", "Share post");

    share.innerHTML = this.iconSVG("share");

    share.addEventListener("click", e => {
      e.stopPropagation();
      this.sharePost(post.id);
    });

    actions.append(share);

    card.append(actions);

    if (!detail) {
      card.addEventListener("click", e => {
        if (e.target.closest("button,a,video")) return;

        this.openPost(post.id);
      });
    }

    return card;
  },

  // RENDER POSTS

  renderPosts() {
    const feed = document.querySelector("[data-feed]");

    if (!feed) return;

    feed.querySelectorAll(".new-post")
      .forEach(el => el.remove());

    this.posts.forEach(post => {
      const card = this.createPostCard(post);

      card.classList.add("new-post");

      feed.append(card);
    });
  },

  renderSavedPosts() {
    const feed = document.querySelector("[data-saved-feed]");
    const empty = document.querySelector("[data-saved-empty]");

    if (!feed) return;

    feed.replaceChildren();

    const savedPosts = this.posts.filter(p => p.saved);

    savedPosts.forEach(post => {
      feed.append(this.createPostCard(post));
    });

    if (empty) {
      empty.hidden = savedPosts.length > 0;
    }
  },

  // FEED SCROLL

  handleFeedScroll() {
    const main = document.querySelector("[data-scroll-area]");

    if (
      !main ||
      ["create", "post-detail"].includes(this.currentPage)
    ) return;

    const current = Math.max(0, main.scrollTop);
    const diff = current - this.lastScrollTop;

    if (Math.abs(diff) < 3) return;

    if (diff > 0 && current > 15) {
      document.body.classList.add("is-nav-hidden");

    } else if (diff < 0) {
      document.body.classList.remove("is-nav-hidden");
    }

    this.lastScrollTop = current;
  }
};


// =========================================================
// INITIALIZE APPLICATION
// =========================================================

async function initializeTwinkle() {
  let theme = "dark";

  try {
    theme = localStorage.getItem("twinkle-theme") || "dark";
  } catch {}

  Twinkle.setTheme(theme);

  // Restore welcome post interactions.

  Twinkle.renderWelcomeActions();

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

  Twinkle.navigate("hub", {
    remember: false
  });
}


// =========================================================
// GLOBAL CLICK HANDLER
// =========================================================

document.addEventListener("click", async event => {
  const target = event.target;

  if (target.closest("[data-theme-toggle]")) {
    Twinkle.toggleTheme();
    return;
  }

  if (target.closest("[data-back]")) {
    Twinkle.goBack();
    return;
  }

  const nav = target.closest("[data-nav]");

  if (nav) {
    if (
      nav.dataset.nav === "create" &&
      Twinkle.currentPage === "create"
    ) return;

    Twinkle.navigate(nav.dataset.nav);
    return;
  }

  if (target.closest("[data-cancel-create]")) {
    Twinkle.goBack();
    return;
  }

  if (target.closest("[data-publish]")) {
    await Twinkle.publishPost();
    return;
  }

  if (target.closest("[data-pick-image]")) {
    document.querySelector("[data-image-input]")?.click();
    return;
  }

  if (target.closest("[data-pick-camera]")) {
    document.querySelector("[data-camera-input]")?.click();
    return;
  }

  if (target.closest("[data-pick-video]")) {
    document.querySelector("[data-video-input]")?.click();
    return;
  }

  if (target.closest("[data-add-emoji]")) {
    const ta = document.querySelector("[data-post-text]");

    if (!ta) return;

    ta.setRangeText(
      " ✨ ",
      ta.selectionStart,
      ta.selectionEnd,
      "end"
    );

    ta.focus();
    Twinkle.updateComposer();

    return;
  }

  if (target.closest("[data-remove-media]")) {
    Twinkle.clearAttachment();
    return;
  }

  // POST MENU

  const menuBtn = target.closest("[data-post-menu]");

  if (menuBtn) {
    const menu = menuBtn
      .closest(".post-card")
      .querySelector(".post-menu");

    menu.hidden = !menu.hidden;
    return;
  }

  // EDIT POST

  const edit = target.closest("[data-edit-post]");

  if (edit) {
    Twinkle.editPost(edit.dataset.editPost);
    return;
  }

  // DELETE POST

  const del = target.closest("[data-delete-post]");

  if (del) {
    await Twinkle.deletePost(del.dataset.deletePost);
    return;
  }

  // SAVE POST

  const save = target.closest("[data-save-post]");

  if (save) {
    await Twinkle.toggleSaved(save.dataset.savePost);
    return;
  }

  // WELCOME POST STAR

  if (target.closest("[data-demo-star]")) {
    Twinkle.toggleWelcomeStar();
    return;
  }

  // WELCOME POST COMMENT

  if (target.closest("[data-demo-comment]")) {
    await Twinkle.commentOnWelcomePost();
    return;
  }

  // WELCOME POST REPOST

  if (target.closest("[data-demo-repost]")) {
    Twinkle.toggleWelcomeRepost();
    return;
  }

  // WELCOME POST BOOKMARK

  if (target.closest("[data-demo-save]")) {
    Twinkle.toggleWelcomeSave();
    return;
  }

  // WELCOME POST SHARE

  if (target.closest("[data-demo-share]")) {
    await Twinkle.shareWelcomePost();
    return;
  }
});


// =========================================================
// TEXT INPUT
// =========================================================

document.addEventListener("input", event => {
  if (event.target.matches("[data-post-text]")) {
    Twinkle.updateComposer();
  }
});


// =========================================================
// FILE UPLOAD
// =========================================================

document.addEventListener("change", event => {
  if (
    event.target.matches(
      "[data-image-input],[data-camera-input],[data-video-input]"
    )
  ) {
    const file = event.target.files?.[0];

    if (file) {
      Twinkle.attachFile(file);
    }
  }
});


// =========================================================
// COMMENT FORM
// =========================================================

document.addEventListener("submit", async event => {
  if (event.target.matches("[data-comment-form]")) {
    event.preventDefault();

    const input = document.querySelector("[data-comment-input]");

    if (!input) return;

    const value = input.value;

    await Twinkle.addComment(
      Twinkle.currentPostId,
      value
    );

    input.value = "";

    const post = Twinkle.posts.find(
      p => p.id === Twinkle.currentPostId
    );

    if (post) {
      Twinkle.renderComments(post);
    }
  }
});


// =========================================================
// KEYBOARD NAVIGATION
// =========================================================

window.addEventListener("keydown", event => {
  if (
    event.key === "Escape" &&
    ["post-detail", "create"].includes(Twinkle.currentPage)
  ) {
    Twinkle.goBack();
  }

  if (
    event.key === "Backspace" &&
    event.target === document.body &&
    Twinkle.currentPage === "post-detail"
  ) {
    Twinkle.goBack();
  }
});


// =========================================================
// FEED SCROLL LISTENER
// =========================================================

const mainScroll = document.querySelector("[data-scroll-area]");

if (mainScroll) {
  mainScroll.addEventListener(
    "scroll",
    () => Twinkle.handleFeedScroll(),
    { passive: true }
  );
}


// =========================================================
// START TWINKLE
// =========================================================

initializeTwinkle();
