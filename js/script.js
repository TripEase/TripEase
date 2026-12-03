
"use strict";

/*
  IMPORTANT:
  Replace this with your deployed Vercel API URL.
  Example:
  https://tripease-api.vercel.app/api/plan
*/

const API_URL = "https://YOUR-VERCEL-PROJECT.vercel.app/api/plan";

const CURRENCY_OPTIONS = [
  "PHP", "USD", "EUR", "GBP", "JPY",
  "SGD", "THB", "MYR", "IDR", "KRW"
];

const INTERESTS = [
  "Relaxation and leisure",
  "Adventure and outdoor activities",
  "Food and cultural exploration",
  "Nature and sightseeing",
  "Shopping and entertainment",
  "Romantic getaway",
  "Family-friendly activities",
  "Budget travel"
];

const conversation = document.getElementById("conversation");
const welcome = document.getElementById("welcome");
const chatMessages = document.getElementById("chatMessages");
const destinationForm = document.getElementById("destinationForm");
const destinationInput = document.getElementById("destinationInput");
const sendButton = document.getElementById("sendButton");
const newTripButton = document.getElementById("newTripButton");
const recentChats = document.getElementById("recentChats");
const mobileMenuButton = document.getElementById("mobileMenuButton");
const sidebar = document.getElementById("sidebar");
const toast = document.getElementById("toast");

let currentDestination = "";
let currentPreferences = null;
let currentTripId = Date.now();
let tripHistory = [];
let isBusy = false;
let toastTimeout = null;

const STORAGE_KEY = "tripease_recent_chats_v1";

/* ---------------------------
   BASIC UTILITIES
---------------------------- */

function escapeHTML(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");

  clearTimeout(toastTimeout);

  toastTimeout = setTimeout(() => {
    toast.classList.remove("show");
  }, 3500);
}

function scrollToBottom() {
  requestAnimationFrame(() => {
    conversation.scrollTop = conversation.scrollHeight;
  });
}

function setBusy(busy) {
  isBusy = busy;
  sendButton.disabled = busy;
  destinationInput.disabled = busy;

  sendButton.setAttribute(
    "aria-label",
    busy ? "TripEase is working" : "Send message"
  );
}

function hideWelcome() {
  welcome.style.display = "none";
}

function showWelcome() {
  welcome.style.display = "";
}

function createMessage(role, text) {
  const message = document.createElement("div");
  message.className = `message ${role}`;
  message.textContent = text;

  chatMessages.appendChild(message);
  scrollToBottom();

  return message;
}

function createHTMLMessage(role, html) {
  const message = document.createElement("div");
  message.className = `message ${role}`;
  message.innerHTML = html;

  chatMessages.appendChild(message);
  scrollToBottom();

  return message;
}

/* ---------------------------
   SAFE MARKDOWN RENDERER
---------------------------- */

function renderMarkdown(markdown) {
  let text = escapeHTML(markdown);

  // Protect code blocks
  const codeBlocks = [];

  text = text.replace(/```([\s\S]*?)```/g, (_, code) => {
    const index = codeBlocks.length;
    codeBlocks.push(`<pre><code>${code.trim()}</code></pre>`);
    return `@@CODEBLOCK${index}@@`;
  });

  // Links
  text = text.replace(
    /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,
    (_, label, url) => {
      const safeURL = url.replaceAll("&amp;", "&");

      return `<a href="${safeURL}" target="_blank" rel="noopener noreferrer">${label}</a>`;
    }
  );

  // Headings
  text = text.replace(/^### (.+)$/gm, "<h3>$1</h3>");
  text = text.replace(/^## (.+)$/gm, "<h2>$1</h2>");
  text = text.replace(/^# (.+)$/gm, "<h1>$1</h1>");

  // Bold and italic
  text = text.replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>");
  text = text.replace(/\*(.*?)\*/g, "<em>$1</em>");

  // Horizontal rule
  text = text.replace(/^---$/gm, "<hr>");

  // Blockquotes
  text = text.replace(/^&gt; (.+)$/gm, "<blockquote>$1</blockquote>");

  // Unordered lists
  text = text.replace(/^\s*[-*] (.+)$/gm, "<li>$1</li>");
  text = text.replace(/(<li>.*<\/li>\n?)+/g, match => {
    return `<ul>${match}</ul>`;
  });

  // Ordered lists
  text = text.replace(/^\s*\d+\.\s+(.+)$/gm, "<li>$1</li>");

  // Paragraphs
  text = text
    .split(/\n{2,}/)
    .map(block => {
      block = block.trim();

      if (!block) return "";

      if (
        block.startsWith("<h") ||
        block.startsWith("<ul") ||
        block.startsWith("<ol") ||
        block.startsWith("<pre") ||
        block.startsWith("<blockquote") ||
        block.startsWith("<hr")
      ) {
        return block;
      }

      return `<p>${block.replace(/\n/g, "<br>")}</p>`;
    })
    .join("");

  // Restore code blocks
  codeBlocks.forEach((block, index) => {
    text = text.replace(`@@CODEBLOCK${index}@@`, block);
  });

  return text;
}

/* ---------------------------
   CHAT HISTORY
---------------------------- */

function loadHistory() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    tripHistory = saved ? JSON.parse(saved) : [];

    if (!Array.isArray(tripHistory)) {
      tripHistory = [];
    }
  } catch {
    tripHistory = [];
  }

  renderHistory();
}

function saveHistory() {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(tripHistory.slice(0, 12))
    );
  } catch {
    // Storage may be unavailable; app remains usable.
  }
}

function updateCurrentHistory() {
  const existingIndex = tripHistory.findIndex(
    item => item.id === currentTripId
  );

  const entry = {
    id: currentTripId,
    title: currentDestination || "New trip",
    messages: chatMessages.innerHTML,
    welcomeVisible: welcome.style.display !== "none"
  };

  if (existingIndex >= 0) {
    tripHistory[existingIndex] = entry;
  } else if (chatMessages.children.length > 0) {
    tripHistory.unshift(entry);
  }

  tripHistory = tripHistory.slice(0, 12);

  saveHistory();
  renderHistory();
}

function renderHistory() {
  recentChats.innerHTML = "";

  if (!tripHistory.length) {
    recentChats.innerHTML =
      '<p class="empty-history">No chats yet</p>';
    return;
  }

  tripHistory.forEach(item => {
    const button = document.createElement("button");
    button.className = "history-item";
    button.textContent = item.title;
    button.title = item.title;

    button.addEventListener("click", () => {
      if (isBusy) return;

      currentTripId = item.id;
      currentDestination = item.title;
      chatMessages.innerHTML = item.messages || "";
      welcome.style.display = item.welcomeVisible ? "" : "none";

      scrollToBottom();
      sidebar.classList.remove("open");
    });

    recentChats.appendChild(button);
  });
}

/* ---------------------------
   DESTINATION SUBMISSION
---------------------------- */

destinationForm.addEventListener("submit", event => {
  event.preventDefault();

  if (isBusy) return;

  const destination = destinationInput.value.trim();

  if (!destination) {
    showToast("Please enter a destination first.");
    destinationInput.focus();
    return;
  }

  if (destination.length > 160) {
    showToast("Please keep your destination under 160 characters.");
    return;
  }

  destinationInput.value = "";

  startDestinationFlow(destination);
});

function startDestinationFlow(destination) {
  currentDestination = destination;
  currentPreferences = null;

  hideWelcome();

  createMessage("user", destination);

  createHTMLMessage(
    "assistant",
    `<p>Wonderful choice! ✈️ Let's plan your trip to <strong>${escapeHTML(destination)}</strong>.</p>
     <p>Tell me your budget, trip duration, and travel interests below. You can select multiple interests. If you are unsure about your budget, I'll help estimate one.</p>`
  );

  showPreferencesForm(destination);
  updateCurrentHistory();
}

/* ---------------------------
   PREFERENCES FORM
---------------------------- */

function showPreferencesForm(destination) {
  const card = document.createElement("div");
  card.className = "message assistant preference-card";
  card.id = "preferencesCard";

  const interestMarkup = INTERESTS.map((interest, index) => `
    <label class="interest-option">
      <input
        type="checkbox"
        name="tripInterest"
        value="${escapeHTML(interest)}"
        ${index === 7 ? "checked" : ""}
      >
      <span>${escapeHTML(interest)}</span>
    </label>
  `).join("");

  card.innerHTML = `
    <h2>Personalize your trip</h2>
    <p>Destination: <strong>${escapeHTML(destination)}</strong></p>

    <form id="preferencesForm">

      <div class="form-section">
        <span class="form-label">Estimated total budget</span>

        <div class="budget-row">
          <select name="currency" aria-label="Currency">
            ${CURRENCY_OPTIONS.map(currency => `
              <option value="${currency}" ${currency === "PHP" ? "selected" : ""}>
                ${currency}
              </option>
            `).join("")}
          </select>

          <select name="budgetMode" id="budgetMode" aria-label="Budget preference">
            <option value="suggest">Suggest a budget for me</option>
            <option value="specified">I have a budget</option>
          </select>
        </div>

        <div id="budgetInputWrap" hidden style="margin-top:10px">
          <label for="budgetAmount" class="form-label">
            Total trip budget
          </label>
          <input
            type="number"
            name="budget"
            id="budgetAmount"
            min="1"
            step="any"
            placeholder="Enter total budget"
          >
        </div>

        <div class="budget-suggestion">
          💡 Not sure how much to spend? Choose
          <strong>Suggest a budget for me</strong>.
          TripEase will research a reasonable estimate based on your destination,
          trip length and preferences.
        </div>
      </div>

      <div class="form-section">
        <label for="tripDuration">How many days?</label>

        <select name="duration" id="tripDuration" required>
          ${Array.from({ length: 14 }, (_, i) => `
            <option value="${i + 1}" ${i === 3 ? "selected" : ""}>
              ${i + 1} ${i === 0 ? "day" : "days"}
            </option>
          `).join("")}
        </select>
      </div>

      <div class="form-section">
        <span class="form-label">
          What kind of experience are you looking for?
        </span>

        <p>Select as many as you like.</p>

        <div class="interest-grid">
          ${interestMarkup}
        </div>
      </div>

      <button type="submit" class="primary-action">
        ✦ Create my personalized itinerary
      </button>

    </form>
  `;

  chatMessages.appendChild(card);

  const budgetMode = card.querySelector("#budgetMode");
  const budgetWrap = card.querySelector("#budgetInputWrap");
  const budgetAmount = card.querySelector("#budgetAmount");
  const preferencesForm = card.querySelector("#preferencesForm");

  budgetMode.addEventListener("change", () => {
    const specified = budgetMode.value === "specified";

    budgetWrap.hidden = !specified;
    budgetAmount.required = specified;

    if (!specified) {
      budgetAmount.value = "";
    }
  });

  preferencesForm.addEventListener("submit", async event => {
    event.preventDefault();

    if (isBusy) return;

    const selectedInterests = Array.from(
      card.querySelectorAll('input[name="tripInterest"]:checked')
    ).map(input => input.value);

    if (!selectedInterests.length) {
      showToast("Please select at least one travel interest.");
      return;
    }

    const mode = budgetMode.value;
    const budgetValue = Number(budgetAmount.value);

    if (
      mode === "specified" &&
      (!Number.isFinite(budgetValue) || budgetValue <= 0)
    ) {
      showToast("Please enter a valid total trip budget.");
      budgetAmount.focus();
      return;
    }

    currentPreferences = {
      destination,
      currency: card.querySelector('[name="currency"]').value,
      budgetMode: mode,
      budget: mode === "specified" ? budgetValue : null,
      duration: Number(card.querySelector('[name="duration"]').value),
      interests: selectedInterests
    };

    card.querySelectorAll("input, select, button").forEach(control => {
      control.disabled = true;
    });

    createMessage(
      "user",
      `${currentPreferences.duration} days · ${
        mode === "specified"
          ? `${currentPreferences.budget} ${currentPreferences.currency}`
          : "Suggest my budget"
      } · ${selectedInterests.join(", ")}`
    );

    updateCurrentHistory();

    await generateItinerary(currentPreferences);
  });

  scrollToBottom();
}

/* ---------------------------
   ITINERARY GENERATION
---------------------------- */

async function generateItinerary(preferences) {
  if (isBusy) return;

  setBusy(true);

  const loading = document.createElement("div");
  loading.className = "message assistant typing";
  loading.setAttribute("role", "status");
  loading.innerHTML = `
    <strong>TripEase is planning your adventure...</strong>
    <p>Researching real attractions, local places, travel routes and budget estimates.</p>
    <span>✦</span> Checking destination information...
  `;

  chatMessages.appendChild(loading);
  scrollToBottom();

  try {
    if (!API_URL || API_URL.includes("YOUR-VERCEL-PROJECT")) {
      throw new Error(
        "Please configure your Vercel API URL in js/script.js first."
      );
    }

    const response = await fetch(API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(preferences)
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(
        result.error || "The itinerary could not be generated."
      );
    }

    loading.remove();

    if (!result.itinerary) {
      throw new Error("The AI returned an empty itinerary.");
    }

    createHTMLMessage(
      "assistant",
      renderMarkdown(result.itinerary)
    );

    if (Array.isArray(result.sources) && result.sources.length) {
      const sourcesHTML = `
        <h3>Research sources</h3>
        <ul>
          ${result.sources.map(source => {
            const url = String(source.url || "");

            if (!/^https?:\/\//i.test(url)) return "";

            return `
              <li>
                <a href="${escapeHTML(url)}"
                   target="_blank"
                   rel="noopener noreferrer">
                  ${escapeHTML(source.title || url)}
                </a>
              </li>
            `;
          }).join("")}
        </ul>
      `;

      createHTMLMessage("assistant", sourcesHTML);
    }

    updateCurrentHistory();

  } catch (error) {
    loading.remove();

    createHTMLMessage(
      "assistant",
      `<p>I'm sorry, I couldn't complete your itinerary.</p>
       <p><strong>Reason:</strong> ${escapeHTML(error.message)}</p>
       <p>Please check your connection and API configuration, then start a new chat or try again.</p>`
    );

    updateCurrentHistory();

  } finally {
    setBusy(false);
    destinationInput.disabled = false;
    destinationInput.focus();
    scrollToBottom();
  }
}

/* ---------------------------
   NEW CHAT
---------------------------- */

newTripButton.addEventListener("click", () => {
  if (isBusy) {
    showToast("Please wait until the current request finishes.");
    return;
  }

  updateCurrentHistory();

  currentTripId = Date.now();
  currentDestination = "";
  currentPreferences = null;

  chatMessages.innerHTML = "";
  destinationInput.value = "";

  showWelcome();
  sidebar.classList.remove("open");

  destinationInput.focus();
});

/* ---------------------------
   SUGGESTION CARDS
---------------------------- */

document.querySelectorAll(".suggestion-card").forEach(card => {
  card.addEventListener("click", () => {
    if (isBusy) return;

    const interest = card.dataset.interest;

    destinationInput.value = "";
    destinationInput.placeholder =
      `Where would you like to go for ${interest.toLowerCase()}?`;

    destinationInput.focus();

    showToast(`Great! Tell me your destination for ${interest.toLowerCase()}.`);
  });
});

/* ---------------------------
   MOBILE SIDEBAR
---------------------------- */

mobileMenuButton.addEventListener("click", () => {
  sidebar.classList.toggle("open");
});

/* ---------------------------
   INITIALIZATION
---------------------------- */

loadHistory();
setBusy(false);
