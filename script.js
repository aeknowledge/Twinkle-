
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

    // Update every theme button
    document.querySelectorAll("[data-theme-toggle]").forEach(button => {

      // Moon appears in dark mode
      // Sparkle appears in light mode
      button.textContent =
        button.textContent = theme === "dark" ? "🌙" : "✨";

      button.setAttribute(
        "aria-label",
        selectedTheme === "dark"
          ? "Switch to light mode"
          : "Switch to dark mode"
      );

      button.setAttribute(
        "aria-pressed",
        String(selectedTheme === "dark")
      );
    });
  },

  // SWITCH BETWEEN DARK AND LIGHT MODE
  toggleTheme() {
    const current =
      document.documentElement.dataset.theme || "dark";

    this.setTheme(
      current === "dark" ? "light" : "dark"
    );
  },

  // NAVIGATION MANAGEMENT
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


// HANDLE APPLICATION INTERACTIONS
document.addEventListener("click", event => {

  // THEME SWITCH
  const themeButton = event.target.closest("[data-theme-toggle]");

  if (themeButton) {
    Twinkle.toggleTheme();
    return;
  }


  // MAIN NAVIGATION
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
  }

});


console.log("TWINKLE ✨ application engine initialized.");
