
/* TWINKLE — Post Actions
   Frontend-only demo. No backend or database required.
*/

document.addEventListener("DOMContentLoaded", () => {
  const post = document.querySelector("[data-welcome-post]");

  if (!post) {
    console.warn("TWINKLE: Welcome post was not found.");
    return;
  }

  const starButton = post.querySelector("[data-demo-star]");
  const starIcon = starButton?.querySelector(".star-icon");
  const starCount = post.querySelector("[data-demo-star-count]");
  const commentButton = post.querySelector("[data-demo-comment]");
  const repostButton = post.querySelector("[data-demo-repost]");
  const saveButton = post.querySelector("[data-demo-save]");
  const shareButton = post.querySelector("[data-demo-share]");

  let starred = starButton?.getAttribute("aria-pressed") === "true";
  let reposted = false;
  let saved = false;

  let currentStarCount = Number(starCount?.textContent) || 0;

  // Small status message for local feedback.
  function showMessage(message) {
    let notice = post.querySelector(".twinkle-action-notice");

    if (!notice) {
      notice = document.createElement("p");
      notice.className = "twinkle-action-notice";
      notice.setAttribute("role", "status");
      notice.style.margin = "8px 0";
      notice.style.fontSize = "13px";
      notice.style.textAlign = "center";
      post.appendChild(notice);
    }

    notice.textContent = message;

    clearTimeout(notice.hideTimer);
    notice.hideTimer = setTimeout(() => {
      notice.textContent = "";
    }, 2500);
  }

  // STAR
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
      starIcon.animate(
        [
          { transform: "scale(1)" },
          { transform: "scale(1.35)" },
          { transform: "scale(1)" }
        ],
        { duration: 280, easing: "ease-out" }
      );
    }

    if (starCount) {
      starCount.textContent = currentStarCount;
    }
  });

  // COMMENT
  commentButton?.addEventListener("click", () => {
    let comments = post.querySelector(".twinkle-demo-comments");

    if (!comments) {
      comments = document.createElement("div");
      comments.className = "twinkle-demo-comments";
      comments.style.marginTop = "12px";

      const heading = document.createElement("strong");
      heading.textContent = "Comments";

      const form = document.createElement("form");
      form.style.display = "flex";
      form.style.gap = "8px";
      form.style.marginTop = "8px";

      const input = document.createElement("input");
      input.type = "text";
      input.placeholder = "Write a comment...";
      input.setAttribute("aria-label", "Write a comment");
      input.style.flex = "1";
      input.style.minWidth = "0";

      const submit = document.createElement("button");
      submit.type = "submit";
      submit.textContent = "Send";

      const list = document.createElement("div");
      list.className = "twinkle-demo-comment-list";
      list.style.marginTop = "10px";

      form.append(input, submit);
      comments.append(heading, form, list);
      post.appendChild(comments);

      form.addEventListener("submit", (event) => {
        event.preventDefault();

        const message = input.value.trim();
        if (!message) return;

        const item = document.createElement("p");
        item.textContent = message;
        item.style.margin = "8px 0";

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

  // REPOST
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

  // BOOKMARK
  saveButton?.addEventListener("click", () => {
    saved = !saved;

    saveButton.setAttribute("aria-pressed", String(saved));
    saveButton.classList.toggle("saved", saved);
    saveButton.setAttribute(
      "aria-label",
      saved ? "Remove bookmark" : "Save post"
    );

    showMessage(
      saved ? "Post saved locally." : "Post removed from saved items."
    );
  });

  // SHARE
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
        showMessage("Sharing is not available in this browser.");
      }
    } catch (error) {
      if (error.name !== "AbortError") {
        showMessage("Unable to share this post.");
        console.error("TWINKLE share error:", error);
      }
    }
  });
});
