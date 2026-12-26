async toggleStar(id) {
  const post = this.posts.find(p => p.id === id);

  if (!post) return;

  const starred = !post.starred;

  post.starred = starred;
  post.starCount = Math.max(
    0,
    (post.starCount || 0) + (starred ? 1 : -1)
  );

  try {
    // Save without re-rendering or removing the post.
    await this.saveToDatabase(post);

    // Update only the clicked post's star button.
    document.querySelectorAll(
      `.post-card[data-post-id="${CSS.escape(id)}"]`
    ).forEach(card => {
      const star = card.querySelector(".star-action");
      const icon = card.querySelector(".star-icon");
      const count = card.querySelector(".star-count");

      if (star) {
        star.classList.toggle("starred", starred);
        star.setAttribute("aria-pressed", String(starred));

        star.setAttribute(
          "aria-label",
          starred ? "Remove star" : "Star this post"
        );
      }

      if (icon) {
        icon.textContent = starred ? "💫" : "⭐️";
      }

      if (count) {
        count.textContent = post.starCount;
      }
    });

  } catch (error) {
    // Restore the previous state if saving fails.
    post.starred = !starred;
    post.starCount = Math.max(
      0,
      post.starCount + (starred ? -1 : 1)
    );

    console.error("Unable to update star:", error);
  }
},
