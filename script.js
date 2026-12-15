/* =====================================
   TWINKLE ✨ — APPLICATION ENGINE
   MOBILE-FIRST NAVIGATION UPDATE
===================================== */

const Twinkle = {

  currentPage: "hub",
  previousPage: "hub",

  selectedFile: null,
  objectUrls: [],

  // ALL AVAILABLE APPLICATION DESTINATIONS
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
    "profile"
  ],

  // TOP CATEGORY DESTINATIONS
  topPages: [
    "hub",
    "following",
    "connect",
    "explore"
  ],

  // BOTTOM NAVIGATION DESTINATIONS
  bottomPages: [
    "ai",
    "search",
    "messages",
    "notifications",
    "profile"
  ],

  // =====================================
  // THEME
  // =====================================

  setTheme(theme) {

    document.documentElement.dataset.theme = theme;

    try {
      localStorage.setItem("twinkle-theme", theme);
    } catch (error) {
      console.warn("Theme preference could not be saved.");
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
  // NAVIGATION VISIBILITY
  // =====================================

  showNavigation() {

    document.body.classList.remove("is-nav-hidden");

  },

  hideNavigation() {

    document.body.classList.add("is-nav-hidden");

  },

  // =====================================
  // NAVIGATION CONTROLLER
  // =====================================

  navigate(page) {

    if (!this.validPages.includes(page)) {
      console.warn("Unknown TWINKLE destination:", page);
      return;
    }

    // PRESERVE PREVIOUS PAGE WHEN OPENING CREATE

    if (page === "create") {

      if (this.currentPage !== "create") {
        this.previousPage = this.currentPage;
      }

      this.resetComposer();

    }

    this.currentPage = page;

    // SHOW THE CORRECT PAGE

    document.querySelectorAll("[data-page]")
      .forEach(section => {

        section.hidden =
          section.dataset.page !== page;

      });

    // UPDATE TOP CATEGORY NAVIGATION

    document.querySelectorAll(".section-heading [data-nav]")
      .forEach(button => {

        const active =
          button.dataset.nav === page;

        button.classList.toggle("active", active);

        if (active) {

          button.setAttribute(
            "aria-current",
            "page"
          );

        } else {

          button.removeAttribute("aria-current");

        }

      });

    // UPDATE BOTTOM NAVIGATION

    document.querySelectorAll(".bottom-nav [data-nav]")
      .forEach(button => {

        const active =
          button.dataset.nav === page;

        button.classList.toggle("active", active);

        if (active) {

          button.setAttribute(
            "aria-current",
            "page"
          );

        } else {

          button.removeAttribute("aria-current");

        }

      });

    // CREATE PAGE STATE

    document.body.classList.toggle(
      "is-composing",
      page === "create"
    );

    // RESTORE NAVIGATION VISIBILITY

    this.showNavigation();

    // RESET THE INDEPENDENT MAIN SCROLL AREA

    const main = document.querySelector("[data-scroll-area]");

    if (main) {
      main.scrollTop = 0;
    }

    // RESET SCROLL TRACKING

    this.lastScrollTop = 0;

  },

  // =====================================
  // COMPOSER
  // =====================================

  resetComposer() {

    const textarea =
      document.querySelector("[data-post-text]");

    if (textarea) {
      textarea.value = "";
    }

    this.clearAttachment();

    this.updateComposer();

  },

  clearAttachment() {

    this.selectedFile = null;

    const preview =
      document.querySelector("[data-media-preview]");

    const content =
      document.querySelector("[data-preview-content]");

    if (preview) {
      preview.hidden = true;
    }

    if (content) {
      content.replaceChildren();
    }

    document.querySelectorAll(".file-input")
      .forEach(input => {
        input.value = "";
      });

    this.updateComposer();

  },

  updateComposer() {

    const textarea =
      document.querySelector("[data-post-text]");

    const count =
      document.querySelector("[data-char-count]");

    const publish =
      document.querySelector("[data-publish]");

    const length =
      textarea ? textarea.value.trim().length : 0;

    if (count && textarea) {

      count.textContent =
        String(textarea.value.length);

    }

    if (publish) {

      publish.disabled =
        length === 0 && !this.selectedFile;

    }

  },

  // =====================================
  // MEDIA ATTACHMENTS
  // =====================================

  attachFile(file) {

    if (!file) return;

    const isImage =
      file.type.startsWith("image/");

    const isVideo =
      file.type.startsWith("video/");

    if (!isImage && !isVideo) {

      alert("Please choose an image or video file.");

      return;

    }

    this.clearAttachment();

    this.selectedFile = file;

    const preview =
      document.querySelector("[data-media-preview]");

    const content =
      document.querySelector("[data-preview-content]");

    if (!preview || !content) return;

    const url = URL.createObjectURL(file);

    this.objectUrls.push(url);

    const media = document.createElement(
      isVideo ? "video" : "img"
    );

    media.src = url;

    if (isVideo) {

      media.controls = true;
      media.playsInline = true;

    } else {

      media.alt = "Selected post attachment";

    }

    content.replaceChildren(media);

    preview.hidden = false;

    this.updateComposer();

  },

  // =====================================
  // PUBLISH POSTS
  // =====================================

  publishPost() {

    const textarea =
      document.querySelector("[data-post-text]");

    const text =
      textarea ? textarea.value.trim() : "";

    if (!text && !this.selectedFile) {
      return;
    }

    const card =
      document.createElement("article");

    card.className = "post-card new-post";

    // AUTHOR

    const author =
      document.createElement("div");

    author.className = "post-author";

    const avatar =
      document.createElement("div");

    avatar.className = "avatar";
    avatar.textContent = "✦";

    const details =
      document.createElement("div");

    details.className = "author-details";

    const name =
      document.createElement("strong");

    name.textContent = "Your TWINKLE post";

    const username =
      document.createElement("p");

    username.textContent = "@you · Just now";

    details.append(name, username);

    author.append(avatar, details);

    card.append(author);

    // TEXT CONTENT

    if (text) {

      const body =
        document.createElement("div");

      body.className = "post-content";

      const paragraph =
        document.createElement("p");

      paragraph.textContent = text;

      body.append(paragraph);

      card.append(body);

    }

    // MEDIA ATTACHMENT

    if (this.selectedFile) {

      const mediaWrap =
        document.createElement("div");

      mediaWrap.className =
        "post-image published-media";

      const url =
        URL.createObjectURL(this.selectedFile);

      this.objectUrls.push(url);

      const isVideo =
        this.selectedFile.type.startsWith("video/");

      const media =
        document.createElement(
          isVideo ? "video" : "img"
        );

      media.src = url;

      if (isVideo) {

        media.controls = true;
        media.playsInline = true;

      } else {

        media.alt = "Post attachment";

      }

      mediaWrap.append(media);

      card.append(mediaWrap);

    }

    // POST INTERACTIONS

    const actions =
      document.createElement("div");

    actions.className = "post-actions";

    actions.innerHTML = `
      <button data-star-button
        data-starred="false"
        aria-pressed="false">

        <span class="gold-symbol">💫</span>
        <span data-star-count>0</span>

      </button>

      <button class="like-display"
        aria-label="0 likes">

        ♡ <span>0</span>

      </button>

      <button data-favorite-button
        data-saved="false"
        aria-pressed="false">

        ☆ <span>Save</span>

      </button>
    `;

    card.append(actions);

    // INSERT NEW POST INTO YOUR WORLD

    const feed =
      document.querySelector("[data-feed]");

    if (feed) {

      feed.prepend(card);

    }

    // RESET COMPOSER

    this.selectedFile = null;

    this.resetComposer();

    // RETURN TO YOUR WORLD

    this.navigate("hub");

  },

  // =====================================
  // FEED SCROLL DIRECTION
  // =====================================

  lastScrollTop: 0,

  handleFeedScroll() {

    const main =
      document.querySelector("[data-scroll-area]");

    if (!main) return;

    const currentScrollTop =
      Math.max(0, main.scrollTop);

    const difference =
      currentScrollTop - this.lastScrollTop;

    // IGNORE VERY SMALL MOVEMENTS

    if (Math.abs(difference) < 3) {
      return;
    }

    // USER SWIPES UP:
    // CONTENT MOVES UP.
    // HIDE TOP AND BOTTOM NAVIGATION.

    if (difference > 0) {

      if (currentScrollTop > 15) {
        this.hideNavigation();
      }

    }

    // USER SWIPES DOWN:
    // CONTENT MOVES DOWN.
    // SHOW TOP AND BOTTOM NAVIGATION.

    else if (difference < 0) {

      this.showNavigation();

    }

    // SAVE CURRENT SCROLL POSITION

    this.lastScrollTop = currentScrollTop;

  }

};


// =====================================
// RESTORE SAVED THEME
// =====================================

let savedTheme = "dark";

try {

  savedTheme =
    localStorage.getItem("twinkle-theme") || "dark";

} catch (error) {

  console.warn("Using default theme.");

}

Twinkle.setTheme(savedTheme);


// =====================================
// MAIN SCROLL LISTENER
// =====================================

const mainScroll =
  document.querySelector("[data-scroll-area]");

if (mainScroll) {

  mainScroll.addEventListener(
    "scroll",
    () => Twinkle.handleFeedScroll(),
    { passive: true }
  );

}


// =====================================
// ALL APPLICATION CLICKS
// =====================================

document.addEventListener("click", event => {

  const target = event.target;

  // THEME SWITCH

  if (target.closest("[data-theme-toggle]")) {

    Twinkle.toggleTheme();

    return;

  }

  // NAVIGATION

  const nav =
    target.closest("[data-nav]");

  if (nav) {

    const page =
      nav.dataset.nav;

    // AVOID RESETTING AN ALREADY OPEN CREATE PAGE

    if (
      page === "create" &&
      Twinkle.currentPage === "create"
    ) {

      return;

    }

    Twinkle.navigate(page);

    return;

  }

  // CANCEL CREATE

  if (target.closest("[data-cancel-create]")) {

    const returnPage =
      Twinkle.previousPage || "hub";

    Twinkle.resetComposer();

    Twinkle.navigate(
      returnPage === "create" ? "hub" : returnPage
    );

    return;

  }

  // PUBLISH POST

  if (target.closest("[data-publish]")) {

    Twinkle.publishPost();

    return;

  }

  // PICK IMAGE

  if (target.closest("[data-pick-image]")) {

    document.querySelector("[data-image-input]").click();

    return;

  }

  // OPEN CAMERA

  if (target.closest("[data-pick-camera]")) {

    document.querySelector("[data-camera-input]").click();

    return;

  }

  // PICK VIDEO

  if (target.closest("[data-pick-video]")) {

    document.querySelector("[data-video-input]").click();

    return;

  }

  // ADD EMOJI

  if (target.closest("[data-add-emoji]")) {

    const textarea =
      document.querySelector("[data-post-text]");

    if (!textarea) return;

    const start =
      textarea.selectionStart;

    const end =
      textarea.selectionEnd;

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

  // REMOVE ATTACHMENT

  if (target.closest("[data-remove-media]")) {

    Twinkle.clearAttachment();

    return;

  }

  // STAR POSTS

  const star =
    target.closest("[data-star-button]");

  if (star) {

    const starred =
      star.dataset.starred !== "true";

    star.dataset.starred =
      String(starred);

    star.classList.toggle(
      "starred",
      starred
    );

    star.setAttribute(
      "aria-pressed",
      String(starred)
    );

    const count =
      star.querySelector("[data-star-count]");

    if (count) {

      count.textContent = String(
        Math.max(
          0,
          (Number(count.textContent) || 0) +
          (starred ? 1 : -1)
        )
      );

    }

    return;

  }

  // SAVE POSTS

  const favorite =
    target.closest("[data-favorite-button]");

  if (favorite) {

    const saved =
      favorite.dataset.saved !== "true";

    favorite.dataset.saved =
      String(saved);

    favorite.classList.toggle(
      "saved",
      saved
    );

    favorite.setAttribute(
      "aria-pressed",
      String(saved)
    );

    const label =
      favorite.querySelector("span");

    if (label) {

      label.textContent =
        saved ? "Saved" : "Save";

    }

  }

});


// =====================================
// TEXTAREA INPUT
// =====================================

document.addEventListener("input", event => {

  if (
    event.target.matches("[data-post-text]")
  ) {

    Twinkle.updateComposer();

  }

});


// =====================================
// FILE INPUT
// =====================================

document.addEventListener("change", event => {

  if (
    event.target.matches(
      "[data-image-input], " +
      "[data-camera-input], " +
      "[data-video-input]"
    )
  ) {

    const file =
      event.target.files &&
      event.target.files[0];

    if (file) {

      Twinkle.attachFile(file);

    }

  }

});


// =====================================
// INITIAL APPLICATION STATE
// =====================================

Twinkle.navigate("hub");

console.log(
  "TWINKLE ✨ mobile-first navigation initialized."
);
