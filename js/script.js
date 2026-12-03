
document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("destinationForm");
  const destinationInput = document.getElementById("destinationInput");
  const messages = document.getElementById("chatMessages");
  const planningArea = document.getElementById("planningArea");
  const welcome = document.getElementById("welcome");
  const newTripButton = document.getElementById("newTripButton");
  const tripStatus = document.getElementById("tripStatus");
  const chatScroll = document.getElementById("chatScroll");
  const suggestionButtons = document.querySelectorAll(".suggestion");

  let destination = "";
  let planningStarted = false;

  const interestsList = [
    "Relaxation and leisure",
    "Adventure and outdoor activities",
    "Food and cultural exploration",
    "Nature and sightseeing",
    "Shopping and entertainment",
    "Romantic getaway",
    "Family-friendly activities"
  ];

  function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, character => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    })[character]);
  }

  function scrollToBottom() {
    chatScroll.scrollTop = chatScroll.scrollHeight;
  }

  function addMessage(text, type = "assistant") {
    const message = document.createElement("div");
    message.className = `message ${type}`;
    message.textContent = text;
    messages.appendChild(message);
    scrollToBottom();
  }

  function resetTrip() {
    destination = "";
    planningStarted = false;

    messages.innerHTML = "";
    planningArea.innerHTML = "";
    welcome.style.display = "";
    destinationInput.value = "";
    destinationInput.placeholder = "Where do you want to travel?";
    tripStatus.textContent = "Ready to explore";

    destinationInput.focus();
    chatScroll.scrollTop = 0;
  }

  function startDestination(destinationText) {
    const cleanDestination = destinationText.trim();

    if (!cleanDestination || planningStarted) return;

    destination = cleanDestination;
    planningStarted = true;

    welcome.style.display = "none";
    tripStatus.textContent = destination;
    destinationInput.value = "";
    destinationInput.placeholder = "Ask about your trip or start a new trip";

    addMessage(destination, "user");

    addMessage(
      `Wonderful! Let's plan your trip to ${destination}. ` +
      "Please provide your estimated total budget, travel duration, " +
      "and preferred experiences below. You can select multiple interests. " +
      "If you're unsure about your budget, leave it blank and I'll suggest a starting estimate."
    );

    renderPlanningForm();
    scrollToBottom();
  }

  function renderPlanningForm() {
    planningArea.innerHTML = `
      <form class="plan-card" id="tripDetailsForm">
        <h3>Let's personalize your journey ✦</h3>
        <p class="subheading">
          Tell me a little about your trip. All details are collected together
          so you don't have to answer one question at a time.
        </p>

        <label class="field-label" for="currency">Preferred currency</label>
        <select id="currency" name="currency">
          <option value="PHP">PHP — Philippine Peso (₱)</option>
          <option value="USD">USD — US Dollar ($)</option>
          <option value="EUR">EUR — Euro (€)</option>
          <option value="GBP">GBP — British Pound (£)</option>
        </select>

        <label class="field-label" for="budget">
          Estimated total budget
        </label>

        <div class="budget-row">
          <select id="budgetMode" aria-label="Budget preference">
            <option value="specified">My budget</option>
            <option value="suggest">Suggest a budget</option>
          </select>
          <input
            id="budget"
            type="number"
            min="1"
            step="1"
            placeholder="Enter total budget"
            aria-describedby="budgetHelp"
          >
        </div>

        <span class="field-help" id="budgetHelp">
          Enter your total budget for the whole trip, or choose Suggest a budget.
          Estimates are per traveler.
        </span>

        <label class="field-label" for="duration">
          How many days will you be traveling?
        </label>

        <input
          id="duration"
          name="duration"
          type="number"
          min="1"
          max="14"
          value="3"
          required
        >

        <span class="field-help">For this prototype, trips can be planned for 1–14 days.</span>

        <span class="field-label">What experiences do you prefer?</span>

        <div class="interests">
          ${interestsList.map((interest, index) => `
            <label class="interest-option">
              <input
                type="checkbox"
                name="interest"
                value="${escapeHTML(interest)}"
                ${index === 0 ? "checked" : ""}
              >
              <span>${escapeHTML(interest)}</span>
            </label>
          `).join("")}
        </div>

        <button class="submit-plan" type="submit">
          Create my travel plan →
        </button>
      </form>
    `;

    const budgetMode = document.getElementById("budgetMode");
    const budgetInput = document.getElementById("budget");

    budgetMode.addEventListener("change", () => {
      const suggest = budgetMode.value === "suggest";
      budgetInput.disabled = suggest;
      budgetInput.required = !suggest;
      budgetInput.placeholder = suggest
        ? "Budget will be suggested"
        : "Enter total budget";

      if (suggest) budgetInput.value = "";
    });

    document.getElementById("tripDetailsForm").addEventListener("submit", handleTripSubmit);
  }

  function handleTripSubmit(event) {
    event.preventDefault();

    const duration = Number(document.getElementById("duration").value);
    const currency = document.getElementById("currency").value;
    const budgetMode = document.getElementById("budgetMode").value;
    const budgetInput = document.getElementById("budget");
    const enteredBudget = Number(budgetInput.value);

    const interests = [
      ...document.querySelectorAll('input[name="interest"]:checked')
    ].map(input => input.value);

    if (!Number.isInteger(duration) || duration < 1 || duration > 14) {
      alert("Please choose a trip duration between 1 and 14 days.");
      return;
    }

    if (interests.length === 0) {
      alert("Please select at least one travel interest.");
      return;
    }

    if (budgetMode === "specified" &&
        (!Number.isFinite(enteredBudget) || enteredBudget <= 0)) {
      alert("Please enter a valid budget or choose Suggest a budget.");
      budgetInput.focus();
      return;
    }

    const suggestedDailyBudget = {
      PHP: 3500,
      USD: 70,
      EUR: 65,
      GBP: 55
    };

    const suggestedTotal = suggestedDailyBudget[currency] * duration;
    const totalBudget = budgetMode === "suggest"
      ? suggestedTotal
      : enteredBudget;

    const isSuggested = budgetMode === "suggest";

    planningArea.innerHTML = "";
    addMessage(
      `${isSuggested ? "Please suggest a budget." : `My total budget is ${formatMoney(enteredBudget, currency)}.`} ` +
      `I will travel for ${duration} day(s). My interests are: ${interests.join(", ")}.`,
      "user"
    );

    addMessage(
      isSuggested
        ? `A preliminary starting budget for ${duration} day(s) is ${formatMoney(totalBudget, currency)} per traveler. This is a generic planning allowance, not a destination-specific quote.`
        : `Thanks! I'll organize a sample trip to ${destination} around your budget and interests.`
    );

    renderItinerary({
      duration,
      currency,
      totalBudget,
      interests,
      suggested: isSuggested
    });

    tripStatus.textContent = "Sample itinerary created";
    destinationInput.placeholder = "Start a new trip using the New trip button";
    destinationInput.disabled = true;
    form.querySelector("button").disabled = true;
    scrollToBottom();
  }

  function currencySymbol(currency) {
    return {
      PHP: "₱",
      USD: "$",
      EUR: "€",
      GBP: "£"
    }[currency] || currency + " ";
  }

  function formatMoney(amount, currency) {
    return currencySymbol(currency) +
      Number(amount).toLocaleString(undefined, {
        maximumFractionDigits: 0
      });
  }

  function renderItinerary({ duration, currency, totalBudget, interests, suggested }) {
    const allocations = [
      { label: "Transportation", percent: 0.20 },
      { label: "Accommodation", percent: 0.30 },
      { label: "Food and dining", percent: 0.20 },
      { label: "Activities and entrance fees", percent: 0.20 },
      { label: "Other expenses", percent: 0.10 }
    ];

    const dayBudget = totalBudget / duration;
    const interestText = interests.join(", ");

    const dayCards = Array.from({ length: duration }, (_, index) => {
      const day = index + 1;

      return `
        <section class="day-card">
          <h4>Day ${day} — ${escapeHTML(destination)}</h4>

          <div class="activity">
            <time>8:00 AM</time>
            <div>
              <strong>Morning: Explore and enjoy</strong>
              <p>
                Select a nearby landmark, scenic spot, or local attraction
                that matches ${escapeHTML(interests[0].toLowerCase())}.
                Confirm its actual location and opening hours.
              </p>
            </div>
          </div>

          <div class="activity">
            <time>12:00 PM</time>
            <div>
              <strong>Lunch and local discovery</strong>
              <p>
                Enjoy regional food or a locally owned restaurant.
                Check menus and prices before visiting.
              </p>
            </div>
          </div>

          <div class="activity">
            <time>2:00 PM</time>
            <div>
              <strong>Afternoon: Your chosen experience</strong>
              <p>
                Plan an activity inspired by ${escapeHTML(interestText)}.
                Allow time for transportation, rest, and unexpected delays.
              </p>
            </div>
          </div>

          <div class="activity">
            <time>6:00 PM</time>
            <div>
              <strong>Relax and enjoy the evening</strong>
              <p>
                Have dinner, explore a safe nearby area, or return to
                your accommodation for rest.
              </p>
            </div>
          </div>

          <p><strong>Illustrative daily allowance:</strong>
            ${formatMoney(dayBudget, currency)}
          </p>
        </section>
      `;
    }).join("");

    const allocationRows = allocations.map(item => `
      <tr>
        <td>${item.label}</td>
        <td>${formatMoney(totalBudget * item.percent, currency)}</td>
      </tr>
    `).join("");

    planningArea.innerHTML = `
      <article class="itinerary">
        <h3>Your ${duration}-day trip plan ✦</h3>
        <p class="itinerary-intro">
          A simple planning framework for ${escapeHTML(destination)},
          designed around ${escapeHTML(interestText)}.
        </p>

        <div class="estimate-notice">
          <strong>Planning estimate only.</strong>
          ${suggested
            ? "The suggested budget uses a generic daily allowance and is not based on verified local prices."
            : "Your entered budget is divided into planning categories. This does not guarantee the trip can be completed at these prices."}
          This prototype does not verify actual attractions, routes, hotels,
          restaurant availability, exchange rates, or current prices.
          Check real details before booking.
        </div>

        ${dayCards}

        <h3 style="margin-top:25px">Estimated budget breakdown</h3>

        <table class="budget-table">
          <tbody>
            ${allocationRows}
            <tr>
              <td>Total planning budget</td>
              <td>${formatMoney(totalBudget, currency)}</td>
            </tr>
          </tbody>
        </table>

        <p class="itinerary-intro">
          Suggested accommodation: look for a well-reviewed property near
          your main activities and public transportation. Compare prices,
          accessibility, cancellation policies, and location before booking.
        </p>

        <div class="estimate-notice">
          <strong>Travel tips:</strong>
          Check weather forecasts, transport schedules, attraction opening
          hours, safety guidance, accessibility, and local customs.
          Avoid scheduling too many activities in one day.
        </div>

        <div class="itinerary-actions">
          <button class="secondary-button" id="editBudgetButton">
            Adjust budget
          </button>
          <button class="primary-button" id="newPlanButton">
            Plan another trip
          </button>
        </div>
      </article>
    `;

    document.getElementById("editBudgetButton").addEventListener("click", () => {
      planningArea.innerHTML = "";
      destinationInput.disabled = false;
      form.querySelector("button").disabled = false;
      destinationInput.placeholder = "Start a new trip using the New trip button";
      renderPlanningForm();
      addMessage("You can adjust your budget and preferences below.");
      scrollToBottom();
    });

    document.getElementById("newPlanButton").addEventListener("click", resetTrip);
  }

  form.addEventListener("submit", event => {
    event.preventDefault();

    if (planningStarted) {
      addMessage(
        "To start planning another destination, please use the New trip button.",
        "assistant"
      );
      return;
    }

    startDestination(destinationInput.value);
  });

  suggestionButtons.forEach(button => {
    button.addEventListener("click", () => {
      startDestination(button.dataset.destination);
    });
  });

  newTripButton.addEventListener("click", resetTrip);

  destinationInput.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      destinationInput.value = "";
    }
  });
});
