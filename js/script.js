
/* ==========================================
   TRIPEASE AI
   Interactive travel planner prototype
========================================== */

const tripForm = document.getElementById("tripForm");
const resultsSection = document.getElementById("results");

const startDateInput = document.getElementById("startDate");
const endDateInput = document.getElementById("endDate");

const currencyInput = document.getElementById("currency");

// Set the earliest departure date to today.
const today = new Date();
const localToday = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0")
].join("-");

startDateInput.min = localToday;
endDateInput.min = localToday;

// Keep the return date on or after the departure date.
startDateInput.addEventListener("change", function () {
    endDateInput.min = startDateInput.value;

    if (
        endDateInput.value &&
        endDateInput.value < startDateInput.value
    ) {
        endDateInput.value = "";
    }
});

// Collect checked options.
function getSelectedOptions(groupName) {
    return Array.from(
        document.querySelectorAll(
            `input[name="${groupName}"]:checked`
        )
    ).map(input => input.value);
}

// Format the budget using the selected currency.
function formatMoney(amount, currency) {
    try {
        return new Intl.NumberFormat("en", {
            style: "currency",
            currency: currency,
            maximumFractionDigits: 2
        }).format(amount);
    } catch (error) {
        return `${currency} ${amount.toFixed(2)}`;
    }
}

// Calculate the number of travel days.
function calculateDays(start, end) {
    const startDate = new Date(`${start}T12:00:00`);
    const endDate = new Date(`${end}T12:00:00`);

    const difference = endDate - startDate;

    return Math.floor(difference / (1000 * 60 * 60 * 24)) + 1;
}

// Create suggested budget categories.
// These are allocations, not actual destination prices.
function createBudgetBreakdown(budget, currency) {
    const categories = [
        { name: "Accommodation", percentage: 35 },
        { name: "Food and dining", percentage: 25 },
        { name: "Transportation", percentage: 20 },
        { name: "Activities and attractions", percentage: 15 },
        { name: "Emergency and extra expenses", percentage: 5 }
    ];

    const container = document.getElementById("budgetBreakdown");

    container.replaceChildren();

    categories.forEach(category => {
        const amount = budget * category.percentage / 100;

        const row = document.createElement("div");
        row.className = "budget-row";

        const label = document.createElement("div");
        label.className = "budget-label";

        const name = document.createElement("span");
        name.textContent = `${category.name} (${category.percentage}%)`;

        const value = document.createElement("strong");
        value.textContent = formatMoney(amount, currency);

        label.append(name, value);

        const track = document.createElement("div");
        track.className = "budget-track";

        const fill = document.createElement("div");
        fill.className = "budget-fill";
        fill.style.width = `${category.percentage}%`;

        track.appendChild(fill);
        row.append(label, track);

        container.appendChild(row);
    });
}

// Generate a basic sample daily itinerary.
// This uses templates, not live AI recommendations.
function createItinerary(destination, days, interests) {
    const container = document.getElementById("itineraryList");

    container.replaceChildren();

    const activityOptions = {
        Nature: {
            morning: "Explore a nature attraction or scenic viewpoint.",
            afternoon: "Enjoy an outdoor activity or nature experience."
        },
        Adventure: {
            morning: "Consider an adventure activity suitable for your group.",
            afternoon: "Explore another outdoor or recreational experience."
        },
        Culture: {
            morning: "Visit a cultural landmark, museum, or heritage area.",
            afternoon: "Discover local traditions, crafts, or cultural experiences."
        },
        Food: {
            morning: "Explore local breakfast and food specialties.",
            afternoon: "Discover locally owned restaurants or food experiences."
        },
        Shopping: {
            morning: "Explore local markets and shopping areas.",
            afternoon: "Visit local shops and artisan stores."
        },
        Relaxation: {
            morning: "Enjoy a relaxed morning at a scenic or peaceful location.",
            afternoon: "Set aside time for leisure and relaxation."
        }
    };

    const chosen = interests.length
        ? interests
        : ["Nature", "Culture", "Food"];

    const defaultActivities = [
        "Explore a nearby attraction.",
        "Discover local food and dining.",
        "Enjoy a relaxed activity or scenic stop."
    ];

    for (let day = 1; day <= days; day++) {
        const selected = chosen[(day - 1) % chosen.length];
        const activities = activityOptions[selected];

        const card = document.createElement("article");
        card.className = "day-card";

        const heading = document.createElement("h4");
        heading.textContent = `Day ${day} — ${destination}`;

        const morning = document.createElement("p");
        morning.textContent =
            `Morning: ${activities?.morning || defaultActivities[0]}`;

        const afternoon = document.createElement("p");
        afternoon.textContent =
            `Afternoon: ${activities?.afternoon || defaultActivities[1]}`;

        const evening = document.createElement("p");
        evening.textContent =
            `Evening: Enjoy local dining and prepare for the next day.`;

        card.append(heading, morning, afternoon, evening);
        container.appendChild(card);
    }
}

// Build a readable summary of the selected preferences.
function displayPreferences(interests, needs, responsible) {
    const summary = document.getElementById("preferenceSummary");

    const groups = [
        ["Interests", interests],
        ["Accessibility and personal needs", needs],
        ["Responsible travel", responsible]
    ];

    summary.textContent = groups
        .map(([label, values]) => {
            return `${label}: ${values.length ? values.join(", ") : "No preferences selected"}`;
        })
        .join(" | ");
}

// Handle the form submission.
tripForm.addEventListener("submit", function (event) {
    event.preventDefault();

    if (!tripForm.reportValidity()) {
        return;
    }

    const destination = document
        .getElementById("destination")
        .value.trim();

    const startDate = startDateInput.value;
    const endDate = endDateInput.value;

    const travelers = Number(
        document.getElementById("travelers").value
    );

    const budget = Number(
        document.getElementById("budget").value
    );

    const currency = currencyInput.value;

    const travelType = document.getElementById("travelType").value;

    if (!destination || !startDate || !endDate) {
        return;
    }

    if (endDate < startDate) {
        alert("Your return date must be on or after your departure date.");
        endDateInput.focus();
        return;
    }

    if (budget <= 0 || !Number.isFinite(budget)) {
        alert("Please enter a valid travel budget.");
        document.getElementById("budget").focus();
        return;
    }

    if (
        !Number.isInteger(travelers) ||
        travelers < 1 ||
        travelers > 30
    ) {
        alert("Please enter between 1 and 30 travelers.");
        document.getElementById("travelers").focus();
        return;
    }

    const days = calculateDays(startDate, endDate);

    if (days < 1) {
        alert("Please select valid travel dates.");
        return;
    }

    const interests = getSelectedOptions("interests");
    const needs = getSelectedOptions("needs");
    const responsible = getSelectedOptions("responsible");

    // Display trip summary.
    document.getElementById("resultTitle").textContent =
        `Your trip to ${destination}`;

    document.getElementById("resultSummary").textContent =
        `A ${days}-day planning preview for your ${travelType.toLowerCase()} trip.`;

    document.getElementById("resultDuration").textContent =
        `${days} ${days === 1 ? "day" : "days"}`;

    document.getElementById("resultTravelers").textContent =
        `${travelers} ${travelers === 1 ? "person" : "people"}`;

    document.getElementById("resultBudget").textContent =
        formatMoney(budget, currency);

    // Display the suggested budget allocation.
    createBudgetBreakdown(budget, currency);

    // Generate the sample itinerary.
    createItinerary(destination, days, interests);

    // Display all selected preferences.
    displayPreferences(interests, needs, responsible);

    // Show results.
    resultsSection.hidden = false;

    resultsSection.scrollIntoView({
        behavior: window.matchMedia(
            "(prefers-reduced-motion: reduce)"
        ).matches ? "auto" : "smooth",
        block: "start"
    });
});

// Print or save the planning preview.
document.getElementById("printTrip").addEventListener("click", function () {
    window.print();
});
