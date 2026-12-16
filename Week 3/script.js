/* Accessible mobile navigation + form status announcements */

(function () {
  "use strict";

  const toggle = document.getElementById("menuToggle");
  const nav = document.getElementById("primaryNav");

  if (toggle && nav) {
    toggle.addEventListener("click", () => {
      const isOpen = nav.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", String(isOpen));
      toggle.setAttribute(
        "aria-label",
        isOpen ? "Close navigation menu" : "Open navigation menu"
      );
    });

    /* Close menu when a link is activated (good for SPA-ish UX) */
    nav.addEventListener("click", (e) => {
      if (e.target.tagName === "A" && nav.classList.contains("is-open")) {
        nav.classList.remove("is-open");
        toggle.setAttribute("aria-expanded", "false");
        toggle.setAttribute("aria-label", "Open navigation menu");
      }
    });

    /* Escape closes the menu and returns focus to toggle */
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && nav.classList.contains("is-open")) {
        nav.classList.remove("is-open");
        toggle.setAttribute("aria-expanded", "false");
        toggle.setAttribute("aria-label", "Open navigation menu");
        toggle.focus();
      }
    });
  }

  /* Newsletter form — accessible validation with live region */
  const form = document.getElementById("newsletterForm");
  const email = document.getElementById("email");
  const status = document.getElementById("formStatus");

  if (form && email && status) {
    form.addEventListener("submit", (e) => {
      e.preventDefault();

      const value = email.value.trim();
      const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

      if (!valid) {
        email.setAttribute("aria-invalid", "true");
        status.textContent =
          "Please enter a valid email address (for example, name@example.com).";
        email.focus();
        return;
      }

      email.removeAttribute("aria-invalid");
      status.textContent = "Thank you! You are subscribed.";
      form.reset();
    });

    /* Clear error state as soon as the user starts correcting */
    email.addEventListener("input", () => {
      if (email.getAttribute("aria-invalid") === "true") {
        email.removeAttribute("aria-invalid");
        status.textContent = "";
      }
    });
  }
})();