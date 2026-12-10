
/* =====================================
   TWINKLE ✨ — APPLICATION ENGINE
===================================== */

const Twinkle = {
  currentPage: "hub",
  previousPage: "hub",
  selectedFile: null,

  setTheme(theme) {
    document.documentElement.dataset.theme = theme;

    try {
      localStorage.setItem("twinkle-theme", theme);
    } catch (error) {
      console.warn("Theme preference could not be saved.");
    }

    document.querySelectorAll("[data-theme-toggle]").forEach(button => {
      button.textContent = theme === "dark" ? "🌙" : "✨";
      button.setAttribute(
        "aria-label",
        theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
      );
    });
  },

  toggleTheme() {
    const current =
      document.documentElement.dataset.theme || "dark";

    this.setTheme(current === "dark" ? "light" : "dark");
  },

  navigate(page) {
    if (page === "create") {
      this.previousPage =
        this.currentPage === "create" ? this.previousPage : this.currentPage;
      this.resetComposer();
    }

    this.currentPage = page;

    document.querySelectorAll("[data-page]").forEach(section => {
      section.hidden = section.dataset.page !== page;
    });

    document.querySelectorAll("[data-nav]").forEach(button => {
      const active = button.dataset.nav === page;
      button.classList.toggle("active", active);
      button.setAttribute("aria-current", active ? "page" : "false");
    });

    document.body.classList.toggle("is-composing", page === "create");
    window.scrollTo({ top: 0, behavior: "instant" });
  },

  resetComposer() {
    const textarea = document.querySelector("[data-post-text]");
    if (textarea) textarea.value = "";

    this.clearAttachment();
    this.updateComposer();
  },

  clearAttachment() {
    this.selectedFile = null;

    const preview = document.querySelector("[data-media-preview]");
    const content = document.querySelector("[data-preview-content]");

    if (preview) preview.hidden = true;
    if (content) content.replaceChildren();

    document.querySelectorAll(".file-input").forEach(input => {
      input.value = "";
    });

    this.updateComposer();
  },

  updateComposer() {
    const textarea = document.querySelector("[data-post-text]");
    const count = document.querySelector("[data-char-count]");
    const publish = document.querySelector("[data-publish]");

    const length = textarea ? textarea.value.trim().length : 0;

    if (count) count.textContent = String(textarea.value.length);

    if (publish) {
      publish.disabled = length === 0 && !this.selectedFile;
    }
  },

  attachFile(file) {
    if (!file) return;

    const isImage = file.type.startsWith("image/");
    const isVideo = file.type.startsWith("video/");

    if (!isImage && !isVideo) {
      alert("Please choose an image or video file.");
      return;
    }

    this.selectedFile = file;

    const preview = document.querySelector("[data-media-preview]");
    const content = document.querySelector("[data-preview-content]");

    content.replaceChildren();

    const url = URL.createObjectURL(file);
    const media = document.createElement(isVideo ? "video" : "img");

    media.src = url;

    if (isVideo) {
      media.controls = true;
      media.playsInline = true;
    } else {
      media.alt = "Selected post attachment";
    }

    content.append(media);
    preview.hidden = false;

    this.updateComposer();
  },

  publishPost() {
    const textarea = document.querySelector("[data-post-text]");
    const text = textarea.value.trim();

    if (!text && !this.selectedFile) return;

    const card = document.createElement("article");
    card.className = "post-card new-post";

    const author = document.createElement("div");
    author.className = "post-author";
    author.innerHTML =
      '<div class="avatar">✦</div><div><strong>Your TWINKLE post</strong><p>@you · Just now</p></div>';

    card.append(author);

    if (text) {
      const body = document.createElement("div");
      body.className = "post-content";

      const paragraph = document.createElement("p");
      paragraph.textContent = text;

      body.append(paragraph);
      card.append(body);
    }

    if (this.selectedFile) {
      const mediaWrap = document.createElement("div");
      mediaWrap.className = "published-media";

      const url = URL.createObjectURL(this.selectedFile);

      const media = document.createElement(
        this.selectedFile.type.startsWith("video/") ? "video" : "img"
      );

      media.src = url;

      if (media.tagName === "VIDEO") {
        media.controls = true;
        media.playsInline = true;
      } else {
        media.alt = "Post attachment";
      }

      mediaWrap.append(media);
      card.append(mediaWrap);
    }

    
const actions = document.createElement("div");
actions.className = "post-actions";

actions.innerHTML = `
  <button
    data-star-button
    data-starred="false"
    aria-pressed="false"
  >
    💫 <span data-star-count>0</span>
  </button>

  <span>♡ 0</span>

  <button
    data-favorite-button
    data-saved="false"
    aria-pressed="false"
  >
    ☆ Save
  </button>
`;

card.append(actions);


    const feed = document.querySelector("[data-feed]");
    feed.prepend(card);

    this.resetComposer();
    this.navigate("hub");
  }
};

// Restore saved theme
let savedTheme = "dark";

try {
  savedTheme = localStorage.getItem("twinkle-theme") || "dark";
} catch (error) {
  console.warn("Using default theme.");
}

Twinkle.setTheme(savedTheme);

// Application interactions
document.addEventListener("click", event => {
  const target = event.target;

  if (target.closest("[data-theme-toggle]")) {
    Twinkle.toggleTheme();
    return;
  }

  const nav = target.closest("[data-nav]");

  if (nav) {
    const page = nav.dataset.nav;

    if (page === "create" && Twinkle.currentPage === "create") return;

    Twinkle.navigate(page);
    return;
  }

  if (target.closest("[data-cancel-create]")) {
    Twinkle.resetComposer();
    Twinkle.navigate(Twinkle.previousPage || "hub");
    return;
  }

  if (target.closest("[data-publish]")) {
    Twinkle.publishPost();
    return;
  }

  if (target.closest("[data-pick-image]")) {
    document.querySelector("[data-image-input]").click();
  }

  if (target.closest("[data-pick-camera]")) {
    document.querySelector("[data-camera-input]").click();
  }

  if (target.closest("[data-pick-video]")) {
    document.querySelector("[data-video-input]").click();
  }

  if (target.closest("[data-add-emoji]")) {
    const textarea = document.querySelector("[data-post-text]");
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;

    textarea.setRangeText(" ✨ ", start, end, "end");
    textarea.focus();

    Twinkle.updateComposer();
  }

  if (target.closest("[data-remove-media]")) {
    Twinkle.clearAttachment();
  }

  const star = target.closest("[data-star-button]");

  if (star) {
    const starred = star.dataset.starred !== "true";

    star.dataset.starred = String(starred);
    star.classList.toggle("starred", starred);
    star.setAttribute("aria-pressed", String(starred));

    const count = star.querySelector("[data-star-count]");

    if (count) {
      count.textContent = String(
        Math.max(0, (Number(count.textContent) || 0) + (starred ? 1 : -1))
      );
    }

    return;
  }

  const favorite = target.closest("[data-favorite-button]");

  if (favorite) {
    const saved = favorite.dataset.saved !== "true";

    favorite.dataset.saved = String(saved);
    favorite.classList.toggle("saved", saved);
    favorite.setAttribute("aria-pressed", String(saved));
  }
});

document.addEventListener("input", event => {
  if (event.target.matches("[data-post-text]")) {
    Twinkle.updateComposer();
  }
});

document.addEventListener("change", event => {
  if (
    event.target.matches(
      "[data-image-input], [data-camera-input], [data-video-input]"
    )
  ) {
    Twinkle.attachFile(event.target.files && event.target.files[0]);
  }
});

console.log("TWINKLE ✨ application engine initialized.");
