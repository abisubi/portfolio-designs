"use strict";

const EMAIL_ADDRESS = "sriabimanyu08@gmail.com";
const THEME_STORAGE_KEY = "user-preferred-theme";
const GOOGLE_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbxSOGPSDAC78yIjfGg9eNaHcdfpRdYpIlcHJtglOqY4abHUFXsEwtNJ3MkCkJzpXWC5/exec";

const page = document.documentElement;
const themeToggle = document.querySelector("#themeToggle");
const themeIcon = document.querySelector("#themeIcon");
const themeLabel = document.querySelector("#themeLabel");
const toast = document.querySelector("#toast");

let toastTimeout;

/**
 * Updates the page theme and saves the user's choice.
 */
function setTheme(theme) {
  const isLightTheme = theme === "light";

  page.dataset.theme = theme;
  localStorage.setItem(THEME_STORAGE_KEY, theme);

  themeIcon.textContent = isLightTheme ? "🌙" : "☀️";
  themeLabel.textContent = isLightTheme ? "Dark" : "Light";
  themeToggle.setAttribute(
    "aria-label",
    `Switch to ${isLightTheme ? "dark" : "light"} theme`
  );
}

/**
 * Gets the user's saved theme or falls back to the system preference.
 */
function getInitialTheme() {
  const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);

  if (savedTheme === "light" || savedTheme === "dark") {
    return savedTheme;
  }

  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

/**
 * Displays a temporary toast message.
 */
function showToast(message) {
  clearTimeout(toastTimeout);

  toast.textContent = message;
  toast.classList.add("visible");

  toastTimeout = setTimeout(() => {
    toast.classList.remove("visible");
  }, 2600);
}

/**
 * Copies text using the modern Clipboard API.
 * Falls back to a temporary input for older browsers.
 */
async function copyText(text) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
    } else {
      copyTextWithFallback(text);
    }

    showToast(`Copied ${text} to clipboard!`);
  } catch {
    showToast(`Unable to copy automatically. Please copy: ${text}`);
  }
}

function copyTextWithFallback(text) {
  const temporaryInput = document.createElement("input");

  temporaryInput.value = text;
  document.body.appendChild(temporaryInput);
  temporaryInput.select();

  const copied = document.execCommand("copy");

  temporaryInput.remove();

  if (!copied) {
    throw new Error("Copy command failed");
  }
}

function initializePage() {
  document.querySelector("#currentYear").textContent = new Date()
    .getFullYear();

  setTheme(getInitialTheme());

  themeToggle?.addEventListener("click", () => {
    const nextTheme = page.dataset.theme === "dark" ? "light" : "dark";
    setTheme(nextTheme);
  });

  document.querySelector("#copyEmail")?.addEventListener("click", () => {
    copyText(EMAIL_ADDRESS);
  });

  initializeContactForm();
}

/**
 * Sends contact form submissions to the Google Apps Script web app.
 *
 * IMPORTANT: A 401 response is a Google Apps Script deployment/access issue.
 * It cannot be fixed by frontend JavaScript. Deploy the script as a Web app,
 * execute as the owner, and allow access to Anyone.
 */
function initializeContactForm() {
  const contactForm = document.querySelector("#contactForm");
  const submitButton = document.querySelector("#contactSubmit");

  if (!contactForm || !submitButton) return;

  contactForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const formData = new FormData(contactForm);
    const subject = String(formData.get("subject") || "").trim();
    const message = String(formData.get("body") || "").trim();

    if (!subject || !message) {
      showToast("Please enter a subject and message.");
      return;
    }

    if (subject.length > 200 || message.length > 5000) {
      showToast("Your subject or message is too long.");
      return;
    }

    submitButton.disabled = true;
    const originalButtonText = submitButton.textContent;
    submitButton.textContent = "Sending...";

    try {
      // URLSearchParams creates a simple form-encoded request. Using no-cors
      // avoids browser CORS blocking, but the response cannot be inspected.
      await fetch(GOOGLE_SCRIPT_URL, {
        method: "POST",
        mode: "no-cors",
        redirect: "follow",
        body: new URLSearchParams({ subject, body: message })
      });

      // no-cors responses are opaque. Tell the visitor to allow time for
      // delivery, but do not claim that Google confirmed the spreadsheet write.
      contactForm.reset();
      showToast("Submitted. Please allow a moment for delivery.");
    } catch (error) {
      console.error("Contact form submission failed:", error);
      showToast("Could not send. Please email me directly.");
    } finally {
      submitButton.disabled = false;
      submitButton.textContent = originalButtonText;
    }
  });
}

initializePage();
