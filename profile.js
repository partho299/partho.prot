
import { db } from "./firebase.js";

import {
  doc,
  onSnapshot
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

const profileRef = doc(db, "siteContent", "profile");

const $ = selector => document.querySelector(selector);

function updateProfile(profile) {
  // Display name
  const name = profile.displayName || "Partho Chondra Mohanto";

  const frameLabel = $("#profile-frame-label");
  if (frameLabel) {
    frameLabel.textContent = `${name.toUpperCase()} / DESIGNER`;
  }

  // Headline
  const headline = $("#profile-headline");
  if (headline && profile.headline) {
    headline.textContent = profile.headline;
  }

  // Bio
  const bio = $("#profile-bio");
  if (bio && profile.bio) {
    bio.textContent = profile.bio;
  }

  // Skills
  const skillsContainer = $("#profile-skills");

  if (skillsContainer && Array.isArray(profile.skills)) {
    skillsContainer.replaceChildren();

    profile.skills.forEach(skill => {
      const item = document.createElement("span");
      item.textContent = skill;
      skillsContainer.appendChild(item);
    });
  }

  // Profile Photo
  const profileFrame = $(".profile-frame");
  const placeholder = $(".profile-placeholder");

  if (profile.photoUrl && profileFrame) {
    let image = $("#live-profile-photo");

    if (!image) {
      image = document.createElement("img");
      image.id = "live-profile-photo";
      image.alt = `${name} — Profile Photo`;

      image.style.cssText = `
        display: block;
        width: 100%;
        height: 100%;
        min-height: 350px;
        object-fit: cover;
        object-position: center;
        border-radius: inherit;
      `;

      if (placeholder) {
        placeholder.replaceWith(image);
      } else {
        profileFrame.prepend(image);
      }
    }

    if (image.src !== profile.photoUrl) {
      image.src = profile.photoUrl;
    }
  }

  console.log("Profile synchronized successfully!");
}

// Real-time Firestore synchronization
onSnapshot(
  profileRef,
  snapshot => {
    if (!snapshot.exists()) {
      console.log("Profile document not found.");
      return;
    }

    updateProfile(snapshot.data());
  },
  error => {
    console.error("Profile synchronization error:", error);
  }
);
