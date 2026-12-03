
document.addEventListener("DOMContentLoaded", () => {
  const chatForm = document.getElementById("chatForm");
  const chatInput = document.getElementById("chatInput");
  const chatMessages = document.getElementById("chatMessages");
  const welcomeSection = document.getElementById("welcomeSection");
  const newTripButton = document.getElementById("newTripButton");
  const progressSteps = document.querySelectorAll(".progress-step");
  const destinationChips = document.querySelectorAll(".destination-chip");

  const interests = [
    "Relaxation and leisure",
    "Adventure and outdoor activities",
    "Food and cultural exploration",
    "Nature and sightseeing",
    "Shopping and entertainment",
    "Romantic getaway",
    "Family-friendly activities",
    "A combination of experiences"
  ];

  const state = {
    stage: "destination",
    destination: "",
    budget: null,
    days: null,
    selectedInterests: [],
    currency: "PHP"
  };

  function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, character => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    }[character]));
  }

  function addMessage(content, sender = "assistant") {
    const message = document.createElement("div");
    message.className = `message ${sender}`;
    message.innerHTML = content;
    chatMessages.appendChild(message);
    message.scrollIntoView({ behavior: "smooth", block: "nearest" });
    return message;
  }

  function updateProgress(stage) {
    const activeIndex = {
      destination: 0,
      preferences: 1,
      budget: 1,
      itinerary: 2
    }[stage] ?? 0;

    progressSteps.forEach((step, index) => {
      step.classList.toggle("active", index <= activeIndex);
    });
  }

  function assistantText(text) {
    addMessage(text, "assistant");
  }

  function showDestinationQuestions() {
    state.stage = "preferences";
    updateProgress("preferences");

    assistantText(`
      Great choice! You're planning a trip to
      <strong>${escapeHTML(state.destination)}</strong> ✨
      <br><br>
      To personalize your itinerary, please tell me these three things
      together:
      <br><br>
      <strong>1. Estimated budget</strong><br>
      What is your total budget for the entire trip?
      If you're unsure, type <strong>Suggest a budget</strong>.
      <br><br>
      <strong>2. Duration</strong><br>
      How many days will you be staying?
      <br><br>
      <strong>3. Travel preferences</strong><br>
      Choose one or more experiences below. Then submit your budget
      and duration in one message, for example:
      <br><br>
      <em>₱10,000, 3 days</em>
    `);

    const optionMessage = addMessage("", "assistant");

    const optionGrid = document.createElement("div");
    optionGrid.className = "interest-options";

    interests.forEach((interest, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "interest-option";
      button.innerHTML = `
        ${escapeHTML(interest)}
        <small>Tap to select</small>
      `;

      button.addEventListener("click", () => {
        if (state.selectedInterests.includes(interest)) {
          state.selectedInterests =
            state.selectedInterests.filter(item => item !== interest);
          button.classList.remove("selected");
        } else {
          state.selectedInterests.push(interest);
          button.classList.add("selected");
        }

        button.classList.toggle(
          "selected",
          state.selectedInterests.includes(interest)
        );

        button.querySelector("small").textContent =
          state.selectedInterests.includes(interest)
            ? "Selected ✓"
            : "Tap to select";
      });

      optionGrid.appendChild(button);
    });

    optionMessage.appendChild(optionGrid);

    const hint = document.createElement("p");
    hint.innerHTML = `
      <small>
        You can select multiple interests. When finished, enter
        your budget and number of days in the message box.
      </small>
    `;
    optionMessage.appendChild(hint);

    chatInput.placeholder = "Example: ₱12,000, 4 days";
    chatInput.focus();
  }

  function parseBudgetAndDuration(text) {
    const normalized = text.toLowerCase();

    const dayMatch = normalized.match(/(\d+)\s*(days?|nights?)/i);
    const days = dayMatch ? Number(dayMatch[1]) : null;

    let currency = "PHP";
    let multiplier = 1;

    if (text.includes("$")) {
      currency = "USD";
    } else if (text.includes("€")) {
      currency = "EUR";
    } else if (text.includes("£")) {
      currency = "GBP";
    } else if (text.includes("¥")) {
      currency = "JPY";
    }

    const budgetMatch = text.match(
      /(?:₱|PHP|P|USD|\$|EUR|€|GBP|£|JPY|¥)?\s*([\d,]+(?:\.\d{1,2})?)/i
    );

    let budget = budgetMatch
      ? Number(budgetMatch[1].replace(/,/g, ""))
      : null;

    if (
      normalized.includes("suggest") ||
      normalized.includes("unsure") ||
      normalized.includes("don't know") ||
      normalized.includes("dont know")
    ) {
      budget = null;
    }

    return { budget, days, currency };
  }

  function suggestBudget(days) {
    // Illustrative default per person/day, not live destination pricing.
    const dailyEstimate = 2500;
    return Math.max(days, 1) * dailyEstimate;
  }

  function showBudgetSuggestion(days) {
    const suggestion = suggestBudget(days);

    state.days = days;
    state.budget = suggestion;
    state.currency = "PHP";
    state.stage = "budget-confirm";

    assistantText(`
      No problem! Based on a simple budget-conscious planning estimate,
      I suggest around <strong>${formatMoney(suggestion, "PHP")}</strong>
      for ${days} day(s), per person.
      <br><br>
      This is only a starting estimate. Actual costs vary by destination,
      season, transport, and accommodation.
      <br><br>
      Would you like to use this suggested budget or adjust it?
    `);

    const choices = addMessage("", "assistant");
    const wrapper = document.createElement("div");
    wrapper.className = "budget-choice";

    const accept = document.createElement("button");
    accept.textContent = "Use suggested budget";
    accept.addEventListener("click", () => {
      addMessage("I'll use the suggested budget.", "user");
      state.budget = suggestion;
      generateItinerary();
    });

    const adjust = document.createElement("button");
    adjust.textContent = "I'll enter my own budget";
    adjust.addEventListener("click", () => {
      addMessage("I want to adjust my budget.", "user");
      state.stage = "budget-adjust";
      assistantText("Please enter your preferred total budget, such as ₱15,000.");
      chatInput.placeholder = "Enter your total budget...";
      chatInput.focus();
    });

    wrapper.append(accept, adjust);
    choices.appendChild(wrapper);
  }

  function formatMoney(amount, currency = "PHP") {
    try {
      return new Intl.NumberFormat("en-PH", {
        style: "currency",
        currency,
        maximumFractionDigits: 0
      }).format(amount);
    } catch {
      return `${currency} ${Math.round(amount).toLocaleString()}`;
    }
  }

  function processPreferences(text) {
    const parsed = parseBudgetAndDuration(text);

    if (!parsed.days || parsed.days < 1 || parsed.days > 30) {
      assistantText(
        "Please include the trip duration in your message, such as " +
        "<strong>₱10,000, 3 days</strong>. You can plan up to 30 days here."
      );
      return;
    }

    state.days = parsed.days;
    state.currency = parsed.currency;

    if (state.selectedInterests.length === 0) {
      state.selectedInterests = ["A combination of experiences"];
    }

    if (parsed.budget === null || !Number.isFinite(parsed.budget)) {
      showBudgetSuggestion(parsed.days);
      return;
    }

    if (parsed.budget <= 0) {
      assistantText("Please enter a budget greater than zero.");
      return;
    }

    state.budget = parsed.budget;
    assistantText("Perfect! I have your budget, trip duration, and interests. Let me organize your itinerary.");
    generateItinerary();
  }

  function getInterestDescription() {
    return state.selectedInterests.join(", ");
  }

  function buildActivitySuggestions() {
    const selected = state.selectedInterests.join(" ").toLowerCase();

    const activities = [];

    if (selected.includes("relax")) {
      activities.push({
        title: "Relaxation and leisure",
        description: "Enjoy a relaxed morning, scenic downtime, and a comfortable local experience."
      });
    }

    if (selected.includes("adventure")) {
      activities.push({
        title: "Adventure and outdoor activities",
        description: "Explore an outdoor attraction or guided adventure suitable for local conditions."
      });
    }

    if (selected.includes("food") || selected.includes("cultural")) {
      activities.push({
        title: "Food and cultural exploration",
        description: "Visit a cultural area, sample regional cuisine, and explore local traditions."
      });
    }

    if (selected.includes("nature") || selected.includes("sightseeing")) {
      activities.push({
        title: "Nature and sightseeing",
        description: "Discover scenic viewpoints, parks, nature areas, or notable landmarks."
      });
    }

    if (selected.includes("shopping") || selected.includes("entertainment")) {
      activities.push({
        title: "Shopping and entertainment",
        description: "Explore a local market, shopping district, or entertainment area."
      });
    }

    if (selected.includes("romantic")) {
      activities.push({
        title: "Romantic experience",
        description: "Plan a scenic moment, relaxing dinner, or memorable couple activity."
      });
    }

    if (selected.includes("family")) {
      activities.push({
        title: "Family-friendly activity",
        description: "Choose an accessible attraction with manageable pacing for families."
      });
    }

    if (activities.length === 0) {
      activities.push({
        title: "Explore local highlights",
        description: "Discover popular attractions, local food, and scenic areas."
      });
    }

    return activities;
  }

  function generateItinerary() {
    state.stage = "itinerary";
    updateProgress("itinerary");

    const budget = state.budget;
    const days = state.days;
    const currency = state.currency;

    const transport = budget * 0.20;
    const accommodation = budget * 0.30;
    const food = budget * 0.25;
    const activitiesBudget = budget * 0.18;
    const other = budget * 0.07;

    const activitySuggestions = buildActivitySuggestions();

    const dayPlans = [];

    for (let day = 1; day <= days; day++) {
      const activity = activitySuggestions[(day - 1) % activitySuggestions.length];

      dayPlans.push(`
        <div class="itinerary-day">
          <h3>Day ${day}</h3>

          <div class="itinerary-item">
            <strong>9:00 AM — Morning</strong>
            <p>${escapeHTML(activity.title)}: ${escapeHTML(activity.description)}</p>
          </div>

          <div class="itinerary-item">
            <strong>12:00 PM — Lunch</strong>
            <p>
              Try a well-reviewed local restaurant or regional food specialty.
              Estimated meal allowance: ${formatMoney(food / days / 3, currency)}.
            </p>
          </div>

          <div class="itinerary-item">
            <strong>2:00 PM — Afternoon</strong>
            <p>
              Continue exploring a nearby attraction. Group places by area
              to reduce unnecessary travel and transportation expenses.
            </p>
          </div>

          <div class="itinerary-item">
            <strong>6:00 PM — Evening</strong>
            <p>
              Enjoy dinner, a local evening activity, or rest.
              Keep the evening flexible according to your energy and interests.
            </p>
          </div>
        </div>
      `);
    }

    const itinerary = `
      <div class="itinerary">
        <span class="eyebrow">YOUR PERSONALIZED TRIP PLAN</span>
        <h2>${escapeHTML(state.destination)}</h2>

        <p>
          <strong>${days} day(s)</strong> ·
          ${formatMoney(budget, currency)} total planning budget
        </p>

        <p>
          <strong>Your interests:</strong>
          ${escapeHTML(getInterestDescription())}
        </p>

        <h3>Day-by-day itinerary</h3>
        ${dayPlans.join("")}

        <h3>Estimated budget breakdown</h3>
        <table class="budget-table">
          <tr><td>Transportation</td><td>${formatMoney(transport, currency)}</td></tr>
          <tr><td>Accommodation</td><td>${formatMoney(accommodation, currency)}</td></tr>
          <tr><td>Food and dining</td><td>${formatMoney(food, currency)}</td></tr>
          <tr><td>Activities and entrance fees</td><td>${formatMoney(activitiesBudget, currency)}</td></tr>
          <tr><td>Other expenses</td><td>${formatMoney(other, currency)}</td></tr>
          <tr>
            <td><strong>Total estimated cost</strong></td>
            <td class="budget-total">${formatMoney(budget, currency)}</td>
          </tr>
        </table>

        <h3>Travel tips</h3>
        <ul>
          <li>Check attraction schedules and booking requirements before departure.</li>
          <li>Compare public transport, ride-hailing, and private transfers.</li>
          <li>Choose accommodation close to your main activities when practical.</li>
          <li>Keep some budget for emergencies and unexpected expenses.</li>
          <li>Check weather, local customs, and accessibility information.</li>
          <li>Ask about dietary requirements and accessibility before booking.</li>
        </ul>

        <p>
          <strong>Important:</strong> This is an illustrative itinerary,
          not a verified live travel plan. Specific attractions, restaurant
          names, routes, opening hours, accommodation availability, and
          real-time prices have not been checked. Costs are estimates and
          may change by season, availability, and personal choices.
        </p>
      </div>
    `;

    addMessage(itinerary, "assistant");

    assistantText(`
      Your sample itinerary is ready! You can start a new trip anytime
      using the <strong>Plan a New Trip</strong> button.
    `);

    chatInput.placeholder = "Start another trip or ask a follow-up...";
  }

  function handleUserMessage(text) {
    if (state.stage === "destination") {
      state.destination = text.trim();
      addMessage(escapeHTML(text), "user");
      welcomeSection.style.display = "none";
      showDestinationQuestions();
      return;
    }

    if (state.stage === "preferences") {
      addMessage(escapeHTML(text), "user");
      processPreferences(text);
      return;
    }

    if (state.stage === "budget-adjust") {
      addMessage(escapeHTML(text), "user");

      const parsed = parseBudgetAndDuration(text);
      if (!parsed.budget || parsed.budget <= 0) {
        assistantText("Please enter a valid budget, for example ₱15,000.");
        return;
      }

      state.budget = parsed.budget;
      state.currency = parsed.currency;
      generateItinerary();
      return;
    }

    if (state.stage === "itinerary") {
      addMessage(escapeHTML(text), "user");
      assistantText(
        "I can help refine your trip. This prototype currently creates " +
        "sample itineraries and does not verify live attractions, routes, " +
        "availability, or prices. For a fresh plan, click Plan a New Trip."
      );
    }
  }

  chatForm.addEventListener("submit", event => {
    event.preventDefault();

    const text = chatInput.value.trim();
    if (!text) return;

    chatInput.value = "";
    chatInput.style.height = "auto";
    handleUserMessage(text);
  });

  chatInput.addEventListener("input", () => {
    chatInput.style.height = "auto";
    chatInput.style.height = Math.min(chatInput.scrollHeight, 130) + "px";
  });

  chatInput.addEventListener("keydown", event => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      chatForm.requestSubmit();
    }
  });

  destinationChips.forEach(chip => {
    chip.addEventListener("click", () => {
      handleUserMessage(chip.dataset.destination);
    });
  });

  newTripButton.addEventListener("click", () => {
    state.stage = "destination";
    state.destination = "";
    state.budget = null;
    state.days = null;
    state.selectedInterests = [];
    state.currency = "PHP";

    chatMessages.innerHTML = "";
    welcomeSection.style.display = "";
    chatInput.value = "";
    chatInput.placeholder = "Enter your destination...";
    updateProgress("destination");
    chatInput.focus();
  });
});
