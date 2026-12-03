
document.addEventListener("DOMContentLoaded", () => {
  "use strict";

  /*
   * IMPORTANT:
   * This is the frontend.
   *
   * To generate verified, complete AI itineraries, connect this
   * application to a secure backend endpoint.
   *
   * Never put private API keys in this JavaScript file.
   */

  const API_ENDPOINT = "/api/plan";

  const chatMessages = document.getElementById("chatMessages");
  const chatForm = document.getElementById("chatForm");
  const chatInput = document.getElementById("chatInput");
  const sendButton = document.getElementById("sendButton");
  const welcomeSection = document.getElementById("welcomeSection");

  const newTripButton = document.getElementById("newTripButton");
  const progressFill = document.getElementById("progressFill");
  const stepCounter = document.getElementById("stepCounter");
  const progressSteps = document.querySelectorAll(".progress-step");

  const mobileMenuButton = document.getElementById("mobileMenuButton");
  const sidebar = document.getElementById("sidebar");

  const aboutLink = document.getElementById("aboutLink");
  const aboutModal = document.getElementById("aboutModal");
  const closeAboutModal = document.getElementById("closeAboutModal");

  const state = {
    phase: "destination",
    destination: "",
    budget: null,
    budgetType: "PHP",
    duration: null,
    interests: [],
    preferences: {},
    awaitingBudgetConfirmation: false,
    tripComplete: false
  };

  const interestOptions = [
    "Relaxation and leisure",
    "Adventure and outdoor activities",
    "Food and cultural exploration",
    "Nature and sightseeing",
    "Shopping and entertainment",
    "Romantic getaway",
    "Family-friendly activities",
    "Heritage and local culture",
    "Sustainable and eco-friendly experiences"
  ];

  const currencyOptions = [
    "PHP",
    "USD",
    "EUR",
    "GBP",
    "JPY",
    "SGD",
    "AUD",
    "CAD"
  ];

  // --------------------------------------------------
  // BASIC HELPERS
  // --------------------------------------------------

  function escapeHTML(value) {
    return String(value)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  function scrollToLatest() {
    chatMessages.scrollIntoView({
      behavior: "smooth",
      block: "end"
    });
  }

  function hideWelcome() {
    welcomeSection.style.display = "none";
  }

  function showWelcome() {
    welcomeSection.style.display = "";
  }

  function setLoading(isLoading) {
    sendButton.disabled = isLoading;
    chatInput.disabled = isLoading;

    sendButton.querySelector("span:first-child").textContent =
      isLoading ? "Planning..." : "Send";
  }

  function addMessage(text, sender = "assistant") {
    const row = document.createElement("div");
    row.className = `message-row ${sender === "user" ? "user-message" : ""}`;

    const avatar = document.createElement("div");
    avatar.className = "message-avatar";
    avatar.setAttribute("aria-hidden", "true");
    avatar.textContent = sender === "user" ? "☺" : "✦";

    const content = document.createElement("div");
    content.className = "message-content";

    const author = document.createElement("div");
    author.className = "message-author";
    author.textContent = sender === "user" ? "You" : "TripEase AI";

    const bubble = document.createElement("div");
    bubble.className = "message-bubble";

    // Text is inserted safely. Never inject user text as HTML.
    bubble.textContent = text;

    content.append(author, bubble);
    row.append(avatar, content);
    chatMessages.appendChild(row);

    scrollToLatest();

    return {
      row,
      content,
      bubble
    };
  }

  function addHTMLMessage(html) {
    const row = document.createElement("div");
    row.className = "message-row";

    const avatar = document.createElement("div");
    avatar.className = "message-avatar";
    avatar.textContent = "✦";
    avatar.setAttribute("aria-hidden", "true");

    const content = document.createElement("div");
    content.className = "message-content";

    const author = document.createElement("div");
    author.className = "message-author";
    author.textContent = "TripEase AI";

    const bubble = document.createElement("div");
    bubble.className = "message-bubble";

    // Only use this helper with internally generated,
    // escaped and validated HTML.
    bubble.innerHTML = html;

    content.append(author, bubble);
    row.append(avatar, content);
    chatMessages.appendChild(row);

    scrollToLatest();

    return bubble;
  }

  function addTypingIndicator() {
    const message = addMessage("", "assistant");

    const indicator = document.createElement("div");
    indicator.className = "typing-indicator";
    indicator.setAttribute("aria-label", "TripEase is thinking");

    indicator.innerHTML = "<span></span><span></span><span></span>";

    message.bubble.appendChild(indicator);

    return message.row;
  }

  function removeTypingIndicator(element) {
    if (element && element.parentNode) {
      element.remove();
    }
  }

  function updateProgress() {
    const completed = [
      Boolean(state.destination),
      state.budget !== null,
      state.duration !== null,
      state.interests.length > 0
    ];

    const count = completed.filter(Boolean).length;

    stepCounter.textContent = `${count} / 4`;
    progressFill.style.width = `${count * 25}%`;

    progressSteps.forEach((step) => {
      const key = step.dataset.step;

      const isComplete =
        (key === "destination" && completed[0]) ||
        (key === "budget" && completed[1]) ||
        (key === "duration" && completed[2]) ||
        (key === "interests" && completed[3]);

      step.classList.toggle("completed", Boolean(isComplete));
      step.classList.toggle("active", key === state.phase);
    });
  }

  function formatMoney(amount, currency = state.budgetType) {
    if (!Number.isFinite(Number(amount))) {
      return "Not available";
    }

    try {
      return new Intl.NumberFormat(undefined, {
        style: "currency",
        currency,
        maximumFractionDigits: 2
      }).format(Number(amount));
    } catch {
      return `${currency} ${Number(amount).toLocaleString()}`;
    }
  }

  function setPhase(phase) {
    state.phase = phase;
    updateProgress();
  }

  // --------------------------------------------------
  // STARTING A TRIP
  // --------------------------------------------------

  function startNewTrip() {
    Object.assign(state, {
      phase: "destination",
      destination: "",
      budget: null,
      budgetType: "PHP",
      duration: null,
      interests: [],
      preferences: {},
      awaitingBudgetConfirmation: false,
      tripComplete: false
    });

    chatMessages.innerHTML = "";
    showWelcome();
    updateProgress();

    chatInput.value = "";
    chatInput.placeholder = "Tell me where you want to go...";
    chatInput.focus();

    if (sidebar) {
      sidebar.classList.remove("open");
    }

    addMessage(
      "Hi! I'm TripEase, your smart travel planning partner. Where would you like to explore? Tell me a city, province, island, or country."
    );
  }

  // --------------------------------------------------
  // DESTINATION
  // --------------------------------------------------

  function askTripDetails(destination) {
    state.destination = destination.trim();

    setPhase("budget");

    addMessage(
      `Wonderful choice! You're interested in visiting ${state.destination}. Let's personalize your trip.`
    );

    addHTMLMessage(`
      <p><strong>Tell me these three things together:</strong></p>
      <ol>
        <li><strong>Estimated budget:</strong> Your total budget for the trip, including transportation, accommodation, food, and activities. You can say "suggest a budget" if you're unsure.</li>
        <li><strong>Duration:</strong> How many days will you stay?</li>
        <li><strong>Travel preferences:</strong> Choose as many experiences as you like below.</li>
      </ol>
      <p>You can also mention your travel dates, starting location, number of travelers, currency, accessibility needs, or dietary preferences in your next message.</p>
    `);

    showInterestPicker();
  }

  // --------------------------------------------------
  // INTEREST PICKER
  // --------------------------------------------------

  function showInterestPicker() {
    const bubble = addHTMLMessage(`
      <p><strong>What kind of experiences would you enjoy?</strong></p>
      <p>Select multiple options, then press "Continue".</p>
    `);

    const group = document.createElement("div");
    group.className = "choice-group";

    const selected = new Set(state.interests);

    interestOptions.forEach((interest) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "choice-button";
      button.textContent = interest;

      button.setAttribute("aria-pressed", "false");

      button.addEventListener("click", () => {
        if (selected.has(interest)) {
          selected.delete(interest);
          button.classList.remove("selected");
          button.setAttribute("aria-pressed", "false");
        } else {
          selected.add(interest);
          button.classList.add("selected");
          button.setAttribute("aria-pressed", "true");
        }
      });

      group.appendChild(button);
    });

    const submit = document.createElement("button");
    submit.type = "button";
    submit.className = "choice-submit";
    submit.textContent = "Continue with my preferences →";

    submit.addEventListener("click", () => {
      if (selected.size === 0) {
        addMessage("Please select at least one travel preference.");
        return;
      }

      state.interests = [...selected];

      addMessage(state.interests.join(", "), "user");

      updateProgress();

      addMessage(
        "Great! Now enter your estimated total budget and trip duration together. For example: “₱15,000 for 4 days, 3 nights. I will be traveling from Manila with 2 people.” If you're unsure about your budget, simply write “suggest a budget” and include how many days you want to travel."
      );

      setPhase("budget");
    });

    bubble.append(group, submit);
    scrollToLatest();
  }

  // --------------------------------------------------
  // PARSE USER DETAILS
  // --------------------------------------------------

  function detectCurrency(text) {
    const upper = text.toUpperCase();

    const symbols = [
      { symbol: "₱", currency: "PHP" },
      { symbol: "$", currency: "USD" },
      { symbol: "€", currency: "EUR" },
      { symbol: "£", currency: "GBP" },
      { symbol: "¥", currency: "JPY" }
    ];

    for (const item of symbols) {
      if (text.includes(item.symbol)) {
        return item.currency;
      }
    }

    for (const currency of currencyOptions) {
      if (upper.includes(currency)) {
        return currency;
      }
    }

    return "PHP";
  }

  function parseBudget(text) {
    const lower = text.toLowerCase();

    if (
      lower.includes("suggest a budget") ||
      lower.includes("suggest budget") ||
      lower.includes("no budget") ||
      lower.includes("not sure") ||
      lower.includes("unsure") ||
      lower.includes("recommend a budget")
    ) {
      return {
        type: "suggest"
      };
    }

    const matches = text.match(/(?:₱|\$|€|£|¥)?\s?\d[\d,]*(?:\.\d{1,2})?/);

    if (!matches) {
      return null;
    }

    const amount = Number(matches[0].replace(/[₱$€£¥,\s]/g, ""));

    if (!Number.isFinite(amount) || amount <= 0) {
      return null;
    }

    return {
      type: "fixed",
      amount,
      currency: detectCurrency(text)
    };
  }

  function parseDuration(text) {
    const lower = text.toLowerCase();

    const patterns = [
      /(\d+)\s*(?:days?|d)\b/,
      /(\d+)\s*(?:nights?)\b/
    ];

    for (const pattern of patterns) {
      const match = lower.match(pattern);

      if (match) {
        return Number(match[1]);
      }
    }

    const standalone = lower.match(/\b(\d+)\s*(?:day|night)\b/);

    return standalone ? Number(standalone[1]) : null;
  }

  function parseTravelerCount(text) {
    const match = text.match(/(\d+)\s*(?:people|persons|travelers|travellers|adults|pax)/i);

    return match ? Number(match[1]) : null;
  }

  function parseTravelDates(text) {
    // The model/backend should validate actual dates.
    // This is intentionally not a full natural-language date parser.
    return text;
  }

  // --------------------------------------------------
  // BUDGET ASSISTANCE
  // --------------------------------------------------

  async function handleBudgetAndDuration(text) {
    const parsedBudget = parseBudget(text);
    const duration = parseDuration(text);

    if (!parsedBudget && !state.awaitingBudgetConfirmation) {
      addMessage(
        "I couldn't identify your budget. Please enter an amount such as ₱15,000, or write “suggest a budget” if you'd like help estimating one."
      );
      return;
    }

    if (!duration && !state.duration) {
      addMessage(
        "How many days will your trip last? For example, 3 days or 5 days and 4 nights."
      );
      return;
    }

    if (duration && duration > 60) {
      addMessage(
        "For a more manageable plan, please enter a trip duration of 60 days or fewer."
      );
      return;
    }

    if (parsedBudget && parsedBudget.type === "fixed") {
      state.budget = parsedBudget.amount;
      state.budgetType = parsedBudget.currency;
    }

    if (duration) {
      state.duration = duration;
    }

    const travelerCount = parseTravelerCount(text);

    if (travelerCount && travelerCount <= 100) {
      state.preferences.travelers = travelerCount;
    }

    state.preferences.userDetails = parseTravelDates(text);

    updateProgress();

    if (parsedBudget && parsedBudget.type === "suggest") {
      state.budget = null;
      state.awaitingBudgetConfirmation = true;

      setPhase("budget");

      addMessage(
        "I can help estimate a reasonable budget, but I need to compare destination-specific accommodation, transportation, food, and attraction costs. A connected travel-data service or AI backend is needed to calculate a reliable estimate. Please connect the TripEase planning API before relying on a suggested price. You can still enter a budget amount to continue."
      );

      return;
    }

    if (state.budget !== null && state.duration !== null) {
      await generateItinerary();
    }
  }

  // --------------------------------------------------
  // BACKEND AI CONNECTION
  // --------------------------------------------------

  async function generateItinerary() {
    if (!state.destination || !state.duration || !state.interests.length) {
      addMessage(
        "I still need your destination, trip duration, and at least one travel preference."
      );
      return;
    }

    if (state.budget === null) {
      addMessage(
        "Please enter a budget amount before I can create a budget-conscious itinerary."
      );
      return;
    }

    setPhase("interests");
    setLoading(true);

    const typing = addTypingIndicator();

    const requestPayload = {
      destination: state.destination,
      budget: state.budget,
      currency: state.budgetType,
      durationDays: state.duration,
      interests: state.interests,
      travelers: state.preferences.travelers || 1,
      additionalDetails: state.preferences.userDetails || "",
      requirements: {
        realisticRoutes: true,
        verifiedAttractions: true,
        verifiedOpeningHours: true,
        currentPriceEstimates: true,
        restaurantSuggestions: true,
        accommodations: true,
        accessibility: true,
        sustainableTravel: true,
        localBusinesses: true,
        heritageAndCulture: true,
        dailyBudgetBreakdown: true
      }
    };

    try {
      const response = await fetch(API_ENDPOINT, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(requestPayload)
      });

      if (!response.ok) {
        throw new Error(`Planning service returned ${response.status}`);
      }

      const data = await response.json();

      removeTypingIndicator(typing);

      if (!data || !data.itinerary) {
        throw new Error("The planning service returned an incomplete itinerary.");
      }

      renderItinerary(data);
      state.tripComplete = true;

      setPhase("interests");

      addMessage(
        "Your itinerary has been prepared. Please verify attraction schedules, transportation, accommodation availability, and prices directly with official providers before booking."
      );

    } catch (error) {
      removeTypingIndicator(typing);

      console.error("TripEase planning error:", error);

      addMessage(
        "The TripEase AI planning service is not connected or is currently unavailable. I don't want to invent attractions, routes, opening hours, or prices and present them as real. Your trip details are ready, but a secure backend connected to an AI model and reliable travel-data sources is required to generate a verified itinerary. Please configure the /api/plan service."
      );

    } finally {
      setLoading(false);
      updateProgress();
    }
  }

  // --------------------------------------------------
  // RENDER BACKEND ITINERARY
  // --------------------------------------------------

  function renderItinerary(data) {
    const itinerary = data.itinerary;

    const safeDestination = escapeHTML(
      itinerary.destination || state.destination
    );

    let html = `
      <div class="itinerary-card">
        <h3>✦ Your ${state.duration}-Day Trip to ${safeDestination}</h3>
        <div class="itinerary-meta">
          <span class="meta-pill">${state.duration} days</span>
          <span class="meta-pill">${escapeHTML(state.budgetType)}</span>
          <span class="meta-pill">${escapeHTML(state.interests.join(", "))}</span>
        </div>
    `;

    if (Array.isArray(itinerary.days)) {
      itinerary.days.forEach((day, index) => {
        html += `
          <div class="itinerary-day">
            <h4>Day ${escapeHTML(day.day || index + 1)} — ${escapeHTML(day.title || "Travel experiences")}</h4>
        `;

        if (Array.isArray(day.activities)) {
          day.activities.forEach((activity) => {
            html += `
              <p>
                <strong>${escapeHTML(activity.time || "Suggested time")}</strong><br>
                ${escapeHTML(activity.name || "Activity")}<br>
                ${escapeHTML(activity.location || "")}<br>
                ${escapeHTML(activity.description || "")}<br>
                <span class="meta-pill">
                  Estimated cost: ${escapeHTML(formatMoney(activity.cost))}
                </span>
                <span class="meta-pill">
                  Travel time: ${escapeHTML(activity.travelTime || "Not verified")}
                </span>
              </p>
            `;
          });
        }

        if (day.transportation) {
          html += `<p><strong>Transportation:</strong> ${escapeHTML(day.transportation)}</p>`;
        }

        if (day.dailyEstimatedCost !== undefined) {
          html += `<p><strong>Estimated day total:</strong> ${escapeHTML(formatMoney(day.dailyEstimatedCost))}</p>`;
        }

        html += "</div>";
      });
    }

    html += `
      <div class="itinerary-day">
        <h4>Estimated Budget Summary</h4>
        <table class="budget-table">
    `;

    const budget = itinerary.budgetBreakdown || {};

    const budgetRows = [
      ["Transportation", budget.transportation],
      ["Accommodation", budget.accommodation],
      ["Food and dining", budget.food],
      ["Activities and entrance fees", budget.activities],
      ["Other expenses", budget.other]
    ];

    budgetRows.forEach(([label, value]) => {
      html += `
        <tr>
          <td>${escapeHTML(label)}</td>
          <td>${escapeHTML(formatMoney(value))}</td>
        </tr>
      `;
    });

    html += `
        <tr>
          <td>Total estimated trip cost</td>
          <td>${escapeHTML(formatMoney(budget.total))}</td>
        </tr>
        </table>
      </div>
    `;

    if (Array.isArray(itinerary.accommodations) && itinerary.accommodations.length) {
      html += `<div class="itinerary-day"><h4>Accommodation Suggestions</h4>`;

      itinerary.accommodations.forEach((place) => {
        html += `
          <p>
            <strong>${escapeHTML(place.name)}</strong><br>
            ${escapeHTML(place.location || "")}<br>
            ${escapeHTML(place.priceEstimate || "Price not verified")}<br>
            ${escapeHTML(place.notes || "")}
          </p>
        `;
      });

      html += "</div>";
    }

    if (Array.isArray(itinerary.travelTips) && itinerary.travelTips.length) {
      html += `<div class="itinerary-day"><h4>Practical Travel Tips</h4><ul>`;

      itinerary.travelTips.forEach((tip) => {
        html += `<li>${escapeHTML(tip)}</li>`;
      });

      html += "</ul></div>";
    }

    html += `
      <p>
        <strong>Data verification:</strong>
        ${escapeHTML(itinerary.verificationStatus || "Verify all details directly with official providers.")}
      </p>
      <p>
        <strong>Price note:</strong>
        ${escapeHTML(itinerary.priceDisclaimer || "Prices are estimates and may change by season, availability, and provider.")}
      </p>
      </div>
    `;

    addHTMLMessage(html);
  }

  // --------------------------------------------------
  // CHAT FLOW
  // --------------------------------------------------

  async function handleUserMessage(text) {
    const trimmed = text.trim();

    if (!trimmed) {
      return;
    }

    addMessage(trimmed, "user");

    hideWelcome();

    if (state.phase === "destination" || !state.destination) {
      askTripDetails(trimmed);
      return;
    }

    if (
      state.phase === "budget" ||
      state.awaitingBudgetConfirmation
    ) {
      await handleBudgetAndDuration(trimmed);
      return;
    }

    if (state.tripComplete) {
      addMessage(
        "Your itinerary is already available above. You can ask for a new trip by pressing “Plan a new trip”."
      );
      return;
    }

    await handleBudgetAndDuration(trimmed);
  }

  // --------------------------------------------------
  // FORM
  // --------------------------------------------------

  chatForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const text = chatInput.value.trim();

    if (!text || sendButton.disabled) {
      return;
    }

    chatInput.value = "";
    autoResizeTextarea();

    await handleUserMessage(text);
  });

  chatInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      chatForm.requestSubmit();
    }
  });

  function autoResizeTextarea() {
    chatInput.style.height = "auto";
    chatInput.style.height = `${Math.min(chatInput.scrollHeight, 180)}px`;
  }

  chatInput.addEventListener("input", autoResizeTextarea);

  // --------------------------------------------------
  // NEW TRIP
  // --------------------------------------------------

  newTripButton.addEventListener("click", startNewTrip);

  // --------------------------------------------------
  // MOBILE MENU
  // --------------------------------------------------

  if (mobileMenuButton && sidebar) {
    mobileMenuButton.addEventListener("click", () => {
      const isOpen = sidebar.classList.toggle("open");

      mobileMenuButton.setAttribute(
        "aria-expanded",
        String(isOpen)
      );
    });
  }

  // --------------------------------------------------
  // ABOUT MODAL
  // --------------------------------------------------

  if (aboutLink && aboutModal) {
    aboutLink.addEventListener("click", (event) => {
      event.preventDefault();
      aboutModal.showModal();
    });
  }

  if (closeAboutModal && aboutModal) {
    closeAboutModal.addEventListener("click", () => {
      aboutModal.close();
    });
  }

  if (aboutModal) {
    aboutModal.addEventListener("click", (event) => {
      if (event.target === aboutModal) {
        aboutModal.close();
      }
    });
  }

  // --------------------------------------------------
  // INITIALIZE
  // --------------------------------------------------

  updateProgress();

  addMessage(
    "Welcome to TripEase! I'm here to help you plan a smarter, more enjoyable journey. Where would you like to travel?"
  );

});
