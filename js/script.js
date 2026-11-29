
// ==============================
// TRIPEASE TRIP PLANNER
// Front-end demonstration
// ==============================

const tripForm = document.getElementById("tripForm");
const itineraryResult = document.getElementById("itineraryResult");

const startDateInput = document.getElementById("startDate");
const endDateInput = document.getElementById("endDate");

// Prevent selecting dates in the past.
const today = new Date();
const localToday = new Date(
    today.getTime() - today.getTimezoneOffset() * 60000
).toISOString().split("T")[0];

startDateInput.min = localToday;
endDateInput.min = localToday;

// Keep the end date on or after the start date.
startDateInput.addEventListener("change", () => {
    endDateInput.min = startDateInput.value;

    if (
        endDateInput.value &&
        endDateInput.value < startDateInput.value
    ) {
        endDateInput.value = "";
    }
});

// Handle trip form submission.
tripForm.addEventListener("submit", (event) => {
    event.preventDefault();

    const destination = document
        .getElementById("destination")
        .value.trim();

    const startDate = startDateInput.value;
    const endDate = endDateInput.value;

    const budget = Number(
        document.getElementById("budget").value
    );

    const interests = document.getElementById("interests").value;

    if (!destination || !startDate || !endDate || !interests) {
        showMessage("Please complete all the required fields.");
        return;
    }

    if (new Date(endDate) < new Date(startDate)) {
        showMessage("Your end date must be on or after your start date.");
        return;
    }

    if (!Number.isFinite(budget) || budget <= 0) {
        showMessage("Please enter a valid budget greater than zero.");
        return;
    }

    const numberOfDays =
        Math.round(
            (new Date(endDate + "T00:00:00") -
             new Date(startDate + "T00:00:00")) /
             (1000 * 60 * 60 * 24)
        ) + 1;

    createItinerary(
        destination,
        startDate,
        endDate,
        budget,
        interests,
        numberOfDays
    );
});

// Display a simple message.
function showMessage(message) {
    itineraryResult.hidden = false;
    itineraryResult.innerHTML = "";

    const heading = document.createElement("h3");
    heading.textContent = "Let's check your trip";

    const paragraph = document.createElement("p");
    paragraph.textContent = message;

    itineraryResult.append(heading, paragraph);
    itineraryResult.scrollIntoView({
        behavior: "smooth",
        block: "center"
    });
}

// Create a sample itinerary preview.
function createItinerary(
    destination,
    startDate,
    endDate,
    budget,
    interests,
    numberOfDays
) {
    const dailyBudget = budget / numberOfDays;

    const formattedBudget = new Intl.NumberFormat("en-PH", {
        style: "currency",
        currency: "PHP",
        maximumFractionDigits: 0
    }).format(budget);

    const formattedDailyBudget = new Intl.NumberFormat("en-PH", {
        style: "currency",
        currency: "PHP",
        maximumFractionDigits: 0
    }).format(dailyBudget);

    itineraryResult.hidden = false;
    itineraryResult.innerHTML = "";

    const heading = document.createElement("h3");
    heading.textContent = "Your trip overview is ready! ✦";

    const destinationText = document.createElement("p");
    destinationText.textContent = "Destination: " + destination;

    const dateText = document.createElement("p");
    dateText.textContent =
        "Travel dates: " + startDate + " to " + endDate;

    const daysText = document.createElement("p");
    daysText.textContent =
        "Duration: " + numberOfDays +
        (numberOfDays === 1 ? " day" : " days");

    const budgetText = document.createElement("p");
    budgetText.textContent = "Total budget: " + formattedBudget;

    const dailyText = document.createElement("p");
    dailyText.textContent =
        "Suggested daily budget: " + formattedDailyBudget;

    const interestText = document.createElement("p");
    interestText.textContent = "Your interest: " + interests;

    const notice = document.createElement("p");
    notice.className = "result-notice";
    notice.textContent =
        "This is a TripEase planning preview. Actual attractions, " +
        "routes, schedules, and local prices are not yet connected. " +
        "The live AI itinerary and verified cost recommendations " +
        "will require a future AI and travel-data integration.";

    itineraryResult.append(
        heading,
        destinationText,
        dateText,
        daysText,
        budgetText,
        dailyText,
        interestText,
        notice
    );

    itineraryResult.scrollIntoView({
        behavior: "smooth",
        block: "center"
    });
}
