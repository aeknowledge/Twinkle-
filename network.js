
/* =====================================
   TWINKLE CONNECT & EXPLORE
   Local prototype - Stage 1
===================================== */

(function () {
  "use strict";

  const PROFILE_KEY = "twinkle_twin_profile";
  const CONNECTION_KEY = "twinkle_connections";
  const SAVED_OPPORTUNITIES_KEY = "twinkle_saved_opportunities";

  const samplePeople = [
    {
      id: "person-1",
      name: "Amara Johnson",
      title: "Product Designer",
      location: "Lagos, Nigeria",
      skills: ["UI/UX", "Product Design", "Research"],
      bio: "I enjoy designing digital products that solve meaningful problems."
    },
    {
      id: "person-2",
      name: "Daniel Mensah",
      title: "Software Developer",
      location: "Accra, Ghana",
      skills: ["JavaScript", "Web Development", "Technology"],
      bio: "Building useful technology and connecting with ambitious people."
    },
    {
      id: "person-3",
      name: "Sarah Williams",
      title: "Business Consultant",
      location: "London, United Kingdom",
      skills: ["Business", "Strategy", "Entrepreneurship"],
      bio: "Interested in partnerships, business growth and global opportunities."
    },
    {
      id: "person-4",
      name: "David Okafor",
      title: "Content Creator",
      location: "Abuja, Nigeria",
      skills: ["Writing", "Media", "Communication"],
      bio: "Creating ideas and stories that inspire people."
    }
  ];

  const opportunities = [
    {
      id: "opportunity-1",
      title: "Startup Co-Founder Collaboration",
      category: "Business",
      location: "Remote / Global",
      description: "Connect with people interested in building and growing a startup.",
      type: "Collaboration"
    },
    {
      id: "opportunity-2",
      title: "Junior Web Developer Opportunity",
      category: "Jobs",
      location: "Remote",
      description: "An example opportunity for people developing web technologies.",
      type: "Employment"
    },
    {
      id: "opportunity-3",
      title: "Scholarship Discovery",
      category: "Scholarships",
      location: "International",
      description: "Explore educational funding and scholarship opportunities.",
      type: "Education"
    },
    {
      id: "opportunity-4",
      title: "Creative Project Partnership",
      category: "Creative",
      location: "Remote / Global",
      description: "Find creative people to collaborate on new projects.",
      type: "Partnership"
    },
    {
      id: "opportunity-5",
      title: "Mentorship and Professional Growth",
      category: "Mentorship",
      location: "Online",
      description: "Connect with people willing to share professional knowledge.",
      type: "Learning"
    }
  ];

  const categories = [
    "All",
    "Jobs",
    "Business",
    "Scholarships",
    "Creative",
    "Mentorship"
  ];

  let activeCategory = "All";
  let searchTerm = "";

  function readStorage(key, fallback) {
    try {
      const value = localStorage.getItem(key);
      return value ? JSON.parse(value) : fallback;
    } catch (error) {
      console.warn("TWINKLE storage read error:", error);
      return fallback;
    }
  }

  function writeStorage(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (error) {
      console.warn("TWINKLE storage write error:", error);
      alert("Your device could not save this information.");
      return false;
    }
  }

  function escapeHTML(value) {
    return String(value || "").replace(/[&<>"']/g, function (char) {
      return {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
      }[char];
    });
  }

  function getProfile() {
    return readStorage(PROFILE_KEY, null);
  }

  function getConnections() {
    return readStorage(CONNECTION_KEY, []);
  }

  function getSavedOpportunities() {
    return readStorage(SAVED_OPPORTUNITIES_KEY, []);
  }

  function getConnectPage() {
    return document.querySelector('[data-page="connect"]');
  }

  function getExplorePage() {
    return document.querySelector('[data-page="explore"]');
  }

  function renderConnectPage() {
    const page = getConnectPage();
    if (!page) return;

    const profile = getProfile();
    const connections = getConnections();

    page.innerHTML = `
      <section class="network-section">

        <div class="network-hero">
          <div class="eyebrow">TWINKLE CONNECT</div>
          <h2>Meet people. Build connections. Create possibilities.</h2>
          <p>
            Discover people with shared interests, skills, ambitions
            and opportunities.
          </p>
          <button class="network-button" data-network-action="edit-profile">
            ${profile ? "Update My Twin Profile" : "Create My Twin Profile"}
          </button>
        </div>

        <div class="network-heading">
          <h2>My Twin Profile</h2>
        </div>

        <div id="twin-profile-display"></div>

        <div class="network-heading">
          <h2>Discover People</h2>
          <span class="network-count">${samplePeople.length} profiles</span>
        </div>

        <input
          class="network-search"
          id="people-search"
          type="search"
          placeholder="Search people, skills or locations..."
          aria-label="Search people"
        >

        <div id="people-results"></div>

        <div class="network-heading">
          <h2>My Connections</h2>
        </div>

        <div id="connection-results"></div>

        <div class="network-notice">
          This prototype uses sample discovery profiles.
          Real user discovery and connection requests will require
          a secure online backend.
        </div>

      </section>
    `;

    renderTwinProfile();
    renderPeople();
    renderConnections();
  }

  function renderTwinProfile() {
    const container = document.getElementById("twin-profile-display");
    if (!container) return;

    const profile = getProfile();

    if (!profile) {
      container.innerHTML = `
        <div class="network-empty">
          Your professional identity starts here.
          Create your Twin Profile to introduce yourself
          and describe what you can offer.
        </div>
      `;
      return;
    }

    const skills = (profile.skills || [])
      .map(skill => `<span class="network-tag">${escapeHTML(skill)}</span>`)
      .join("");

    container.innerHTML = `
      <div class="network-card">
        <div class="network-profile-top">
          <div class="network-avatar">
            ${escapeHTML((profile.name || "T").charAt(0).toUpperCase())}
          </div>
          <div>
            <h3>${escapeHTML(profile.name)}</h3>
            <p>${escapeHTML(profile.title || "Professional")}</p>
            <p>${escapeHTML(profile.location || "")}</p>
          </div>
        </div>

        <p>${escapeHTML(profile.bio || "Add a short introduction.")}</p>

        <div class="network-tags">${skills}</div>

        <div class="network-card-actions">
          <button class="primary" data-network-action="edit-profile">
            Edit Profile
          </button>
        </div>
      </div>
    `;
  }

  function renderPeople() {
    const container = document.getElementById("people-results");
    if (!container) return;

    const connections = getConnections();

    const filtered = samplePeople.filter(person => {
      const searchable = [
        person.name,
        person.title,
        person.location,
        person.bio,
        ...person.skills
      ].join(" ").toLowerCase();

      return searchable.includes(searchTerm.toLowerCase());
    });

    if (!filtered.length) {
      container.innerHTML = `
        <div class="network-empty">No matching sample profiles found.</div>
      `;
      return;
    }

    container.innerHTML = filtered.map(person => {
      const connected = connections.includes(person.id);

      return `
        <article class="network-card">
          <div class="network-profile-top">
            <div class="network-avatar">
              ${escapeHTML(person.name.charAt(0))}
            </div>
            <div>
              <h3>${escapeHTML(person.name)}</h3>
              <p>${escapeHTML(person.title)}</p>
              <p>${escapeHTML(person.location)}</p>
            </div>
          </div>

          <p>${escapeHTML(person.bio)}</p>

          <div class="network-tags">
            ${person.skills.map(skill =>
              `<span class="network-tag">${escapeHTML(skill)}</span>`
            ).join("")}
          </div>

          <div class="network-card-actions">
            <button
              class="${connected ? "" : "primary"}"
              data-network-action="connect-person"
              data-person-id="${escapeHTML(person.id)}"
            >
              ${connected ? "Connected" : "Connect"}
            </button>
          </div>
        </article>
      `;
    }).join("");
  }

  function renderConnections() {
    const container = document.getElementById("connection-results");
    if (!container) return;

    const connections = getConnections();

    const people = samplePeople.filter(person =>
      connections.includes(person.id)
    );

    if (!people.length) {
      container.innerHTML = `
        <div class="network-empty">
          You have not added any sample connections yet.
          Discover people above to get started.
        </div>
      `;
      return;
    }

    container.innerHTML = people.map(person => `
      <div class="network-card">
        <h3>${escapeHTML(person.name)}</h3>
        <p>${escapeHTML(person.title)} · ${escapeHTML(person.location)}</p>
      </div>
    `).join("");
  }

  function showProfileForm() {
    const page = getConnectPage();
    if (!page) return;

    const profile = getProfile() || {};

    page.innerHTML = `
      <section class="network-section">

        <div class="network-heading">
          <h2>Create Your Twin Profile</h2>
        </div>

        <p class="network-muted" style="margin-bottom:20px">
          Introduce yourself, your skills and what you hope to achieve.
          You can update these details later.
        </p>

        <form class="network-form" id="twin-profile-form">

          <label>
            Full name
            <input name="name" required maxlength="80"
              value="${escapeHTML(profile.name || "")}"
              placeholder="Your full name">
          </label>

          <label>
            Professional title
            <input name="title" maxlength="100"
              value="${escapeHTML(profile.title || "")}"
              placeholder="e.g. Software Developer">
          </label>

          <label>
            Country or location
            <input name="location" maxlength="100"
              value="${escapeHTML(profile.location || "")}"
              placeholder="e.g. Kano, Nigeria">
          </label>

          <label>
            Occupations
            <input name="occupations" maxlength="200"
              value="${escapeHTML(profile.occupations || "")}"
              placeholder="e.g. Designer, Entrepreneur">
          </label>

          <label>
            Skills
            <input name="skills" maxlength="300"
              value="${escapeHTML((profile.skills || []).join(", "))}"
              placeholder="e.g. Design, Writing, Programming">
          </label>

          <label>
            Education
            <input name="education" maxlength="200"
              value="${escapeHTML(profile.education || "")}"
              placeholder="Your education">
          </label>

          <label>
            Experience
            <input name="experience" maxlength="200"
              value="${escapeHTML(profile.experience || "")}"
              placeholder="Your professional experience">
          </label>

          <label>
            About me
            <textarea name="bio" maxlength="600"
              placeholder="Tell people about yourself...">${escapeHTML(profile.bio || "")}</textarea>
          </label>

          <label>
            What I can offer
            <textarea name="offering" maxlength="400"
              placeholder="Skills, services, knowledge or resources...">${escapeHTML(profile.offering || "")}</textarea>
          </label>

          <label>
            What I am looking for
            <textarea name="seeking" maxlength="400"
              placeholder="Opportunities, partnerships, mentorship...">${escapeHTML(profile.seeking || "")}</textarea>
          </label>

          <label>
            Interests and ambitions
            <textarea name="interests" maxlength="400"
              placeholder="What are you interested in achieving?">${escapeHTML(profile.interests || "")}</textarea>
          </label>

          <button class="network-button" type="submit">
            Save My Twin Profile
          </button>

          <button class="network-button secondary" type="button"
            data-network-action="cancel-profile">
            Cancel
          </button>

        </form>
      </section>
    `;
  }

  function saveProfile(form) {
    const data = new FormData(form);

    const profile = {
      name: data.get("name").trim(),
      title: data.get("title").trim(),
      location: data.get("location").trim(),
      occupations: data.get("occupations").trim(),
      skills: data.get("skills").split(",")
        .map(skill => skill.trim()).filter(Boolean),
      education: data.get("education").trim(),
      experience: data.get("experience").trim(),
      bio: data.get("bio").trim(),
      offering: data.get("offering").trim(),
      seeking: data.get("seeking").trim(),
      interests: data.get("interests").trim(),
      updatedAt: new Date().toISOString()
    };

    if (!profile.name) {
      alert("Please enter your name.");
      return;
    }

    if (writeStorage(PROFILE_KEY, profile)) {
      renderConnectPage();
      alert("Your Twin Profile has been saved on this device.");
    }
  }

  function connectPerson(personId) {
    const person = samplePeople.find(item => item.id === personId);
    if (!person) return;

    const connections = getConnections();

    if (connections.includes(personId)) {
      return;
    }

    connections.push(personId);

    if (writeStorage(CONNECTION_KEY, connections)) {
      renderPeople();
      renderConnections();
    }
  }

  function renderExplorePage() {
    const page = getExplorePage();
    if (!page) return;

    page.innerHTML = `
      <section class="network-section">

        <div class="network-hero">
          <div class="eyebrow">TWINKLE EXPLORE</div>
          <h2>Explore. Discover knowledge, opportunities and new ideas.</h2>
          <p>
            Discover opportunities, projects, learning resources
            and ideas that can help you move forward.
          </p>
          <button class="network-button" data-network-action="go-connect">
            Discover People
          </button>
        </div>

        <div class="network-heading">
          <h2>Opportunity Marketplace</h2>
        </div>

        <input
          class="network-search"
          id="opportunity-search"
          type="search"
          placeholder="Search opportunities..."
          aria-label="Search opportunities"
        >

        <div class="network-filter-row" id="opportunity-filters">
          ${categories.map(category => `
            <button
              class="network-filter ${category === activeCategory ? "active" : ""}"
              data-network-category="${escapeHTML(category)}"
            >
              ${escapeHTML(category)}
            </button>
          `).join("")}
        </div>

        <div id="opportunity-results"></div>

        <div class="network-heading">
          <h2>TWINKLE Learn</h2>
        </div>

        <div class="network-card">
          <h3>Learn. Grow. Connect.</h3>
          <p>
            A future learning space for knowledge, professional
            development, skills and shared experiences.
          </p>
          <div class="network-tags">
            <span class="network-tag">Skills</span>
            <span class="network-tag">Knowledge</span>
            <span class="network-tag">Professional Growth</span>
          </div>
        </div>

        <div class="network-heading">
          <h2>Saved Opportunities</h2>
        </div>

        <div id="saved-opportunities"></div>

        <div class="network-notice">
          The opportunities shown here are demonstration listings,
          not verified vacancies or live application offers.
        </div>

      </section>
    `;

    renderOpportunities();
    renderSavedOpportunities();
  }

  function renderOpportunities() {
    const container = document.getElementById("opportunity-results");
    if (!container) return;

    const saved = getSavedOpportunities();

    const filtered = opportunities.filter(item => {
      const matchesCategory =
        activeCategory === "All" || item.category === activeCategory;

      const searchable = [
        item.title,
        item.category,
        item.location,
        item.description,
        item.type
      ].join(" ").toLowerCase();

      return matchesCategory &&
        searchable.includes(searchTerm.toLowerCase());
    });

    if (!filtered.length) {
      container.innerHTML = `
        <div class="network-empty">No matching opportunities found.</div>
      `;
      return;
    }

    container.innerHTML = filtered.map(item => {
      const isSaved = saved.includes(item.id);

      return `
        <article class="network-card">
          <div class="network-tags">
            <span class="network-tag">${escapeHTML(item.category)}</span>
            <span class="network-tag">${escapeHTML(item.type)}</span>
          </div>

          <h3 style="margin-top:13px">
            ${escapeHTML(item.title)}
          </h3>

          <p>${escapeHTML(item.description)}</p>

          <p style="margin-top:10px">
            <strong>Location:</strong> ${escapeHTML(item.location)}
          </p>

          <div class="network-card-actions">
            <button
              class="${isSaved ? "" : "primary"}"
              data-network-action="save-opportunity"
              data-opportunity-id="${escapeHTML(item.id)}"
            >
              ${isSaved ? "Saved" : "Save Opportunity"}
            </button>

            <button data-network-action="go-connect">
              Find People
            </button>
          </div>
        </article>
      `;
    }).join("");
  }

  function renderSavedOpportunities() {
    const container = document.getElementById("saved-opportunities");
    if (!container) return;

    const saved = getSavedOpportunities();

    const items = opportunities.filter(item => saved.includes(item.id));

    if (!items.length) {
      container.innerHTML = `
        <div class="network-empty">
          Opportunities you save will appear here.
        </div>
      `;
      return;
    }

    container.innerHTML = items.map(item => `
      <div class="network-card">
        <h3>${escapeHTML(item.title)}</h3>
        <p>${escapeHTML(item.category)} · ${escapeHTML(item.location)}</p>
      </div>
    `).join("");
  }

  function saveOpportunity(id) {
    const item = opportunities.find(opportunity => opportunity.id === id);
    if (!item) return;

    const saved = getSavedOpportunities();

    if (!saved.includes(id)) {
      saved.push(id);
    } else {
      saved.splice(saved.indexOf(id), 1);
    }

    if (writeStorage(SAVED_OPPORTUNITIES_KEY, saved)) {
      renderOpportunities();
      renderSavedOpportunities();
    }
  }

  document.addEventListener("click", function (event) {
    const actionButton = event.target.closest("[data-network-action]");

    if (actionButton) {
      const action = actionButton.dataset.networkAction;

      if (action === "edit-profile") {
        showProfileForm();
      }

      if (action === "cancel-profile") {
        renderConnectPage();
      }

      if (action === "connect-person") {
        connectPerson(actionButton.dataset.personId);
      }

      if (action === "save-opportunity") {
        saveOpportunity(actionButton.dataset.opportunityId);
      }

      if (action === "go-connect") {
        const navButton = document.querySelector('[data-nav="connect"]');
        if (navButton) navButton.click();
      }
    }

    const categoryButton = event.target.closest("[data-network-category]");

    if (categoryButton) {
      activeCategory = categoryButton.dataset.networkCategory;

      document.querySelectorAll("[data-network-category]")
        .forEach(button => {
          button.classList.toggle(
            "active",
            button.dataset.networkCategory === activeCategory
          );
        });

      renderOpportunities();
    }
  });

  document.addEventListener("input", function (event) {
    if (event.target.id === "people-search") {
      searchTerm = event.target.value;
      renderPeople();
    }

    if (event.target.id === "opportunity-search") {
      searchTerm = event.target.value;
      renderOpportunities();
    }
  });

  document.addEventListener("submit", function (event) {
    if (event.target.id === "twin-profile-form") {
      event.preventDefault();
      saveProfile(event.target);
    }
  });

  function initializeNetwork() {
    renderConnectPage();
    renderExplorePage();
    console.log("TWINKLE Connect & Explore initialized.");
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initializeNetwork);
  } else {
    initializeNetwork();
  }

})();

