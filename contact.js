


import { db } from "./firebase.js";

import {
  collection,
  addDoc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

document.addEventListener("DOMContentLoaded", () => {
  const form = document.querySelector("#contact-form");
  const status = document.querySelector("#form-status");

  if (!form || !status) {
    alert("Contact form not found!");
    return;
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const button = form.querySelector('button[type="submit"]');

    button.disabled = true;
    status.textContent = "Sending message...";

    try {
      const name = document.querySelector("#name").value.trim();
      const email = document.querySelector("#email").value.trim();
      const service = document.querySelector("#service").value;
      const message = document.querySelector("#message").value.trim();

      if (!name || !email || !service || !message) {
        throw new Error("সব তথ্য পূরণ করো।");
      }

      await addDoc(collection(db, "messages"), {
        name,
        email,
        service,
        message,
        createdAt: serverTimestamp()
      });

      status.textContent = "Message sent successfully!";
      form.reset();

    } catch (error) {
      console.error(error);
      status.textContent = "Error: " + error.message;

    } finally {
      button.disabled = false;
    }
  });
});
