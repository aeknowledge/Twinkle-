/* =====================================
   TWINKLE ✨ — APPLICATION ENGINE
===================================== */

const Twinkle = {
  // Theme management
  setTheme(theme) {
    document.documentElement.dataset.theme = theme;

    try {
      localStorage.setItem("twinkle-theme", theme);
    } catch (error) {
      console.warn("Theme preference could not be saved.");
    }

    document.querySelectorAll("[data-theme-toggle]").forEach(button => {
      button.textContent = theme === "dark" ? "☀️" : "✨";
      button.setAttribute("aria-label",
        theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
      );
    });
  },

  toggleTheme() {
    const current =
      document.documentElement.dataset.theme || "dark";

    this.setTheme(current === "dark" ? "light" : "dark");
  },

  // Navigation management
  navigate(page) {
    document.querySelectorAll("[data-page]").forEach(section => {
      section.hidden = section.dataset.page !== page;
    });

    document.querySelectorAll("[data-nav]").forEach(button => {
      const active = button.dataset.nav === page;
      button.classList.toggle("active", active);
      button.setAttribute("aria-current", active ? "page" : "false");
    });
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

// Handle application interactions
document.addEventListener("click", event => {
  const themeButton = event.target.closest("[data-theme-toggle]");

  if (themeButton) {
    Twinkle.toggleTheme();
    return;
  }

  const navButton = event.target.closest("[data-nav]");

  if (navButton) {
    Twinkle.navigate(navButton.dataset.nav);
    return;
  }

  // Star interaction
  const starButton = event.target.closest("[data-star-button]");

  if (starButton) {
    const starred = starButton.dataset.starred !== "true";
    starButton.dataset.starred = String(starred);
    starButton.classList.toggle("starred", starred);
    starButton.setAttribute("aria-pressed", String(starred));

    const count = starButton.querySelector("[data-star-count]");

    if (count) {
      const current = Number(count.textContent) || 0;
      count.textContent = Math.max(0, current + (starred ? 1 : -1));
    }

    return;
  }

  // Favorite interaction
  const favoriteButton = event.target.closest("[data-favorite-button]");

  if (favoriteButton) {
    const saved = favoriteButton.dataset.saved !== "true";
    favoriteButton.dataset.saved = String(saved);
    favoriteButton.classList.toggle("saved", saved);
    favoriteButton.setAttribute("aria-pressed", String(saved));
  }
});

console.log("TWINKLE ✨ application engine initialized.");
