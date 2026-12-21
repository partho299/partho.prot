
import { db } from "./firebase.js";

import {
  collection,
  query,
  orderBy,
  onSnapshot
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

(() => {
  const grid = document.querySelector("#personal-gallery-grid");
  const status = document.querySelector("#personal-gallery-status");
  const loadMoreBtn = document.querySelector("#gallery-load-more");
  const previousBtn = document.querySelector("#gallery-previous");

  if (!grid) return;

  const PAGE_SIZE = 6;

  let photos = [];
  let page = 0;
  let isAnimating = false;
  let unsubscribe = null;

  function updateButtons() {
    const start = page * PAGE_SIZE;
    const end = Math.min(start + PAGE_SIZE, photos.length);

    if (status) {
      status.textContent =
        `SHOWING ${photos.length ? start + 1 : 0}–${end} OF ${photos.length} PHOTOS`;
    }

    if (loadMoreBtn) {
      loadMoreBtn.hidden = end >= photos.length;
      loadMoreBtn.disabled = isAnimating;
    }

    if (previousBtn) {
      previousBtn.hidden = page === 0;
      previousBtn.disabled = isAnimating;
    }
  }

  function renderGallery(animate = false, direction = "right") {
    const start = page * PAGE_SIZE;
    const currentPhotos = photos.slice(start, start + PAGE_SIZE);

    if (!currentPhotos.length) {
      grid.innerHTML = `<p class="gallery-empty">No photographs available yet.</p>`;
      updateButtons();
      return;
    }

    grid.innerHTML = currentPhotos.map((photo, index) => `
      <button
        class="personal-gallery-item ${animate ? "gallery-enter" : ""}"
        type="button"
        data-photo-index="${index}"
        style="--gallery-delay:${index * 100}ms"
        aria-label="View photograph ${index + 1}"
      >
        <img
          src="${photo.imageUrl}"
          alt="${photo.title || "Personal photograph"}"
          loading="lazy"
          decoding="async"
        >
        <span class="gallery-image-overlay">VIEW PHOTO ↗</span>
      </button>
    `).join("");

    grid.querySelectorAll(".personal-gallery-item").forEach(button => {
      button.addEventListener("click", () => {
        const photo = currentPhotos[Number(button.dataset.photoIndex)];
        if (photo) openPhoto(photo);
      });
    });

    if (animate) {
      grid.querySelectorAll(".gallery-enter").forEach((item, index) => {
        item.style.animationName =
          index < 3
            ? direction === "right" ? "galleryFromRight" : "galleryFromLeft"
            : direction === "right" ? "galleryFromLeft" : "galleryFromRight";

        item.addEventListener("animationend", () => {
          item.classList.remove("gallery-enter");
        }, { once: true });
      });
    }

    updateButtons();
  }

  function changePage(direction) {
    if (isAnimating) return;

    const nextPage = page + direction;

    if (
      nextPage < 0 ||
      nextPage * PAGE_SIZE >= photos.length
    ) return;

    isAnimating = true;
    updateButtons();

    const oldItems = grid.querySelectorAll(".personal-gallery-item");

    oldItems.forEach((item, index) => {
      const exitRight = direction > 0
        ? index < 3
        : index >= 3;

      item.classList.add(
        exitRight ? "gallery-exit-right" : "gallery-exit-left"
      );
    });

    setTimeout(() => {
      page = nextPage;

      renderGallery(true, direction > 0 ? "right" : "left");

      isAnimating = false;
      updateButtons();

    }, 450);
  }

  function openPhoto(photo) {
    const dialog = document.createElement("dialog");
    dialog.className = "personal-photo-dialog";

    const image = document.createElement("img");
    image.src = photo.imageUrl;
    image.alt = photo.title || "Personal photograph";

    const close = document.createElement("button");
    close.type = "button";
    close.className = "personal-photo-close";
    close.textContent = "×";

    close.addEventListener("click", () => dialog.close());

    dialog.append(close, image);
    document.body.appendChild(dialog);

    dialog.addEventListener("click", event => {
      if (event.target === dialog) dialog.close();
    });

    dialog.addEventListener("close", () => dialog.remove());

    dialog.showModal();
  }

  loadMoreBtn?.addEventListener("click", () => changePage(1));
  previousBtn?.addEventListener("click", () => changePage(-1));

  grid.innerHTML = `<p class="gallery-loading">Loading photographs...</p>`;

  const galleryQuery = query(
    collection(db, "gallery"),
    orderBy("createdAt", "desc")
  );

  unsubscribe = onSnapshot(
    galleryQuery,
    snapshot => {
      photos = snapshot.docs
        .map(document => ({
          id: document.id,
          ...document.data()
        }))
        .filter(photo => photo.imageUrl);

      page = Math.min(
        page,
        Math.max(0, Math.ceil(photos.length / PAGE_SIZE) - 1)
      );

      renderGallery(false);
    },
    error => {
      console.error("Personal gallery error:", error);
      grid.innerHTML = `<p class="gallery-error">Unable to load photographs.</p>`;
      if (status) status.textContent = "Gallery unavailable";
    }
  );

  window.addEventListener("pagehide", () => {
    unsubscribe?.();
  }, { once: true });

})();
