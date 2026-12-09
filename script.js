
/* =====================================
   TWINKLE ✨ — APPLICATION ENGINE
===================================== */

const Twinkle = {

  // THEME MANAGEMENT
  setTheme(theme) {
    const selectedTheme =
      theme === "light" ? "light" : "dark";

    document.documentElement.dataset.theme = selectedTheme;

    try {
      localStorage.setItem("twinkle-theme", selectedTheme);
    } catch (error) {
      console.warn("Theme preference could not be saved.");
    }

    document.querySelectorAll("[data-theme-toggle]").forEach(button => {
      button.textContent =
        selectedTheme === "dark" ? "🌙" : "✨";

      button.setAttribute(
        "aria-label",
        selectedTheme === "dark"
          ? "Switch to light mode"
          : "Switch to dark mode"
      );
    });
  },

  toggleTheme() {
    const current =
      document.documentElement.dataset.theme || "dark";

    this.setTheme(current === "dark" ? "light" : "dark");
  },

  // NAVIGATION
  navigate(page) {
    document.querySelectorAll("[data-page]").forEach(section => {
      section.hidden = section.dataset.page !== page;
    });

    document.querySelectorAll("[data-nav]").forEach(button => {
      const active = button.dataset.nav === page;

      button.classList.toggle("active", active);

      button.setAttribute(
        "aria-current",
        active ? "page" : "false"
      );
    });

    window.scrollTo({ top: 0, behavior: "smooth" });
  },

  // CREATE A NEW POST
  publishPost(content) {
    const feed = document.querySelector('[data-page="hub"]');
    const firstPost = feed?.querySelector(".post-card");

    if (!feed) return;

    const post = document.createElement("article");
    post.className = "post-card";

    const author = document.createElement("div");
    author.className = "post-author";

    const avatar = document.createElement("div");
    avatar.className = "avatar";
    avatar.textContent = "✦";

    const authorInfo = document.createElement("div");

    const name = document.createElement("strong");
    name.textContent = "You";

    const username = document.createElement("p");
    username.textContent = "@you · Just now";

    authorInfo.append(name, username);
    author.append(avatar, authorInfo);

    const postContent = document.createElement("div");
    postContent.className = "post-content";

    const paragraph = document.createElement("p");
    paragraph.textContent = content;

    postContent.appendChild(paragraph);

    const actions = document.createElement("div");
    actions.className = "post-actions";

    const starButton = document.createElement("button");
    starButton.dataset.starButton = "";
    starButton.dataset.starred = "false";
    starButton.setAttribute("aria-pressed", "false");
    starButton.innerHTML = '💫 <span data-star-count>0</span>';

    const favoriteButton = document.createElement("button");
    favoriteButton.dataset.favoriteButton = "";
    favoriteButton.dataset.saved = "false";
    favoriteButton.setAttribute("aria-pressed", "false");
    favoriteButton.textContent = "☆ Save";

    actions.append(starButton, favoriteButton);

    post.append(author, postContent, actions);

    if (firstPost) {
      feed.insertBefore(post, firstPost);
    } else {
      feed.appendChild(post);
    }
  }
};


// RESTORE SAVED THEME
let savedTheme = "dark";

try {
  const storedTheme = localStorage.getItem("twinkle-theme");

  if (storedTheme === "light" || storedTheme === "dark") {
    savedTheme = storedTheme;
  }
} catch (error) {
  console.warn("Using default theme.");
}

Twinkle.setTheme(savedTheme);


// HANDLE FORM SUBMISSION
document.addEventListener("submit", event => {
  const form = event.target.closest("[data-post-form]");

  if (!form) return;

  event.preventDefault();

  const input = form.querySelector("[data-post-input]");
  const content = input?.value.trim();

  if (!content) return;

  Twinkle.publishPost(content);

  input.value = "";

  Twinkle.navigate("hub");
});


// HANDLE APPLICATION INTERACTIONS
document.addEventListener("click", event => {

  // THEME SWITCH
  const themeButton = event.target.closest("[data-theme-toggle]");

  if (themeButton) {
    Twinkle.toggleTheme();
    return;
  }

  // NAVIGATION
  const navButton = event.target.closest("[data-nav]");

  if (navButton) {
    Twinkle.navigate(navButton.dataset.nav);
    return;
  }

  // STAR INTERACTION 💫
  const starButton = event.target.closest("[data-star-button]");

  if (starButton) {
    const starred = starButton.dataset.starred !== "true";

    starButton.dataset.starred = String(starred);
    starButton.classList.toggle("starred", starred);

    starButton.setAttribute(
      "aria-pressed",
      String(starred)
    );

    const count = starButton.querySelector("[data-star-count]");

    if (count) {
      const current = Number(count.textContent) || 0;

      count.textContent = Math.max(
        0,
        current + (starred ? 1 : -1)
      );
    }

    return;
  }

  // FAVORITES
  const favoriteButton =
    event.target.closest("[data-favorite-button]");

  if (favoriteButton) {
    const saved = favoriteButton.dataset.saved !== "true";

    favoriteButton.dataset.saved = String(saved);
    favoriteButton.classList.toggle("saved", saved);

    favoriteButton.setAttribute(
      "aria-pressed",
      String(saved)
    );

    favoriteButton.textContent =
      saved ? "★ Saved" : "☆ Save";
  }

});

console.log("TWINKLE ✨ application engine initialized.");
