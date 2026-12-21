
import { db } from "./firebase.js";

import {
  collection,
  query,
  where,
  onSnapshot
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

(() => {
  const filters = document.querySelectorAll(".filter-btn");
  const grid = document.querySelector("#project-grid");
  const dialog = document.querySelector("#project-dialog");
  const closeButton = document.querySelector(".dialog-close");
  const title = document.querySelector("#dialog-title");
  const kicker = document.querySelector("#dialog-kicker");
  const description = document.querySelector("#dialog-description");

  if (!grid) return;

  let projects = [];
  let selectedFilter = "all";

  function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, c => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    })[c]);
  }

  function getCategory(category = "") {
    const value = String(category).toLowerCase();

    if (value.includes("social") || value.includes("post")) {
      return "social";
    }

    if (value.includes("banner") || value.includes("promotion")) {
      return "banner";
    }

    return "branding";
  }

  function updateCounts() {
    filters.forEach(button => {
      const selected = button.dataset.filter;

      const count = projects.filter(project =>
        selected === "all" ||
        getCategory(project.category) === selected
      ).length;

      const counter = button.querySelector("span");

      if (counter) {
        counter.textContent = String(count).padStart(2, "0");
      }
    });
  }

  function applyFilter(selected = selectedFilter) {
    selectedFilter = selected;

    grid.querySelectorAll(".project-card").forEach(card => {
      const show =
        selected === "all" ||
        card.dataset.category === selected;

      card.classList.toggle("is-hidden", !show);
    });
  }

  function showProject(project) {
    if (!dialog) return;

    kicker.textContent = "SELECTED PROJECT";
    title.textContent = project.title || "Untitled";
    description.textContent =
      project.description || "Creative design project.";

    // Add project link when available
    const oldLink = dialog.querySelector(".project-preview-link");
    oldLink?.remove();

    if (project.link) {
      const link = document.createElement("a");
      link.className = "project-preview-link";
      link.href = project.link;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = "View project ↗";
      dialog.appendChild(link);
    }

    dialog.showModal();
  }

  function renderProjects() {
    updateCounts();

    if (!projects.length) {
      grid.innerHTML = `
        <div class="work-note">
          No published projects yet. New work will appear here.
        </div>
      `;
      return;
    }

    grid.innerHTML = projects.map((project, index) => {
      const category = getCategory(project.category);
      const number = String(index + 1).padStart(2, "0");

      return `
        <article class="project-card" data-category="${category}">
          <button
            class="project-image project-visual dynamic-project"
            data-project-id="${escapeHTML(project.id)}"
            type="button"
            aria-label="Preview ${escapeHTML(project.title || "Project")}">

            ${
              project.imageUrl
                ? `
                  <img
                    class="firebase-project-image"
                    src="${escapeHTML(project.imageUrl)}"
                    alt="${escapeHTML(project.title || "Project")}"
                    loading="lazy"
                    decoding="async">
                `
                : `<span class="visual-tag">PROJECT / ${number}</span>`
            }
          </button>

          <div class="project-info">
            <div>
              <h3>${escapeHTML(project.title || "Untitled")}</h3>
              <p>${escapeHTML(project.category || "Creative Design")}</p>
            </div>
            <span>${number} / ${String(projects.length).padStart(2, "0")}</span>
          </div>
        </article>
      `;
    }).join("");

    grid.querySelectorAll(".firebase-project-image").forEach(img => {
      img.addEventListener("error", () => {
        console.error("Project image failed:", img.src);
      });
    });

    grid.querySelectorAll("[data-project-id]").forEach(button => {
      button.addEventListener("click", () => {
        const project = projects.find(
          item => item.id === button.dataset.projectId
        );

        if (project) showProject(project);
      });
    });

    applyFilter();
  }

  // Category filters
  filters.forEach(button => {
    button.addEventListener("click", () => {
      filters.forEach(item => item.classList.remove("active"));
      button.classList.add("active");
      applyFilter(button.dataset.filter);
    });
  });

  // LIVE FIRESTORE SYNC
  const projectQuery = query(
    collection(db, "projects"),
    where("published", "==", true)
  );

  const unsubscribe = onSnapshot(
    projectQuery,
    snapshot => {
      projects = snapshot.docs.map(document => ({
        id: document.id,
        ...document.data()
      }));

      projects.sort((a, b) => {
        const dateA = a.createdAt?.toMillis?.() || 0;
        const dateB = b.createdAt?.toMillis?.() || 0;
        return dateB - dateA;
      });

      renderProjects();

      console.log("Portfolio live projects updated:", projects.length);
    },
    error => {
      console.error("Firestore gallery error:", error);

      grid.innerHTML = `
        <div class="work-note">
          Unable to load projects. Please refresh the page.
        </div>
      `;
    }
  );

  // Close dialog
  closeButton?.addEventListener("click", () => dialog?.close());

  dialog?.addEventListener("click", event => {
    if (event.target === dialog) dialog.close();
  });

  // Initial loading
  grid.innerHTML = '<p class="work-note">Loading projects...</p>';

  // Cleanup if page lifecycle requires it
  window.addEventListener("pagehide", unsubscribe, { once: true });

})();
