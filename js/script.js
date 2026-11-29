
document.addEventListener("DOMContentLoaded", function () {

    const tripForm = document.getElementById("tripForm");
    const resultArea = document.getElementById("itineraryResult");
    const destinationInput = document.getElementById("destination");

    // Set the earliest selectable departure date to today.
    const today = new Date();
    const todayString = [
        today.getFullYear(),
        String(today.getMonth() + 1).padStart(2, "0"),
        String(today.getDate()).padStart(2, "0")
    ].join("-");

    const startDateInput = document.getElementById("startDate");
    const endDateInput = document.getElementById("endDate");

    startDateInput.min = todayString;
    endDateInput.min = todayString;

    startDateInput.addEventListener("change", function () {
        endDateInput.min = startDateInput.value;

        if (endDateInput.value && endDateInput.value < startDateInput.value) {
            endDateInput.value = startDateInput.value;
        }
    });

    // Destination cards automatically fill in the planner.
    document.querySelectorAll("[data-destination]").forEach(function (link) {
        link.addEventListener("click", function () {
            destinationInput.value = this.dataset.destination;
        });
    });

    // Sample activities for the demonstration itinerary.
    function getActivities(destination, style, interests) {
        const place = destination.toLowerCase();
        const interestText = interests.toLowerCase();

        let activities;

        if (place.includes("palawan")) {
            activities = [
                ["Morning", "Explore a beautiful island or beach"],
                ["Afternoon", "Enjoy a scenic island-hopping experience"],
                ["Evening", "Try local seafood and enjoy the sunset"]
            ];
        } else if (place.includes("boracay")) {
            activities = [
                ["Morning", "Relax on White Beach"],
                ["Afternoon", "Enjoy water activities and beach exploration"],
                ["Evening", "Experience the island's sunset and local dining"]
            ];
        } else if (place.includes("cebu")) {
            activities = [
                ["Morning", "Discover a local attraction or heritage site"],
                ["Afternoon", "Explore a scenic natural destination"],
                ["Evening", "Enjoy Cebuano food and local culture"]
            ];
        } else if (place.includes("bohol")) {
            activities = [
                ["Morning", "Visit the famous Chocolate Hills"],
                ["Afternoon", "Explore a nature or river attraction"],
                ["Evening", "Enjoy local food and a relaxing evening"]
            ];
        } else if (place.includes("siargao")) {
            activities = [
                ["Morning", "Explore the island's natural scenery"],
                ["Afternoon", "Enjoy a beach or lagoon adventure"],
                ["Evening", "Discover local restaurants and island life"]
            ];
        } else {
            activities = [
                ["Morning", "Explore a popular local attraction"],
                ["Afternoon", "Discover nearby activities and experiences"],
                ["Evening", "Enjoy local food and the destination's atmosphere"]
            ];
        }

        if (style === "Relaxation") {
            activities[0][1] = "Enjoy a relaxed morning at a scenic spot";
            activities[1][1] = "Spend the afternoon resting and exploring at your own pace";
        }

        if (style === "Adventure") {
            activities[0][1] = "Start the day with an outdoor adventure";
            activities[1][1] = "Explore an exciting nature or adventure activity";
        }

        if (style === "Cultural") {
            activities[0][1] = "Visit a local heritage or cultural attraction";
            activities[1][1] = "Discover local traditions, crafts, and history";
        }

        if (style === "Family") {
            activities[0][1] = "Enjoy a family-friendly local attraction";
            activities[1][1] = "Explore a relaxing activity suitable for your group";
        }

        if (interestText.includes("food")) {
            activities[2][1] = "Discover local restaurants and try regional specialties";
        }

        if (interestText.includes("beach")) {
            activities[1][1] = "Enjoy a beach visit and seaside activities";
        }

        if (interestText.includes("history")) {
            activities[0][1] = "Discover historical landmarks and local heritage";
        }

        if (interestText.includes("nature")) {
            activities[1][1] = "Explore natural attractions and scenic landscapes";
        }

        return activities;
    }

    function formatDate(dateString) {
        return new Date(dateString + "T00:00:00").toLocaleDateString(
            "en-PH",
            {
                month: "long",
                day: "numeric",
                year: "numeric"
            }
        );
    }

    function escapeHTML(value) {
        return String(value).replace(/[&<>"']/g, function (character) {
            return {
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#039;"
            }[character];
        });
    }

    tripForm.addEventListener("submit", function (event) {
        event.preventDefault();

        const destination = destinationInput.value.trim();
        const startDate = startDateInput.value;
        const endDate = endDateInput.value;
        const budget = Number(document.getElementById("budget").value);
        const currency = document.getElementById("currency").value;
        const travelers = Number(document.getElementById("travelers").value);
        const style = document.getElementById("travelStyle").value;
        const interests = document.getElementById("interests").value.trim();

        if (!destination || !startDate || !endDate || budget <= 0) {
            resultArea.innerHTML = "<p>Please complete all required fields with valid details.</p>";
            return;
        }

        if (new Date(endDate) < new Date(startDate)) {
            resultArea.innerHTML = "<p>Your return date must be on or after your departure date.</p>";
            return;
        }

        const start = new Date(startDate + "T00:00:00");
        const end = new Date(endDate + "T00:00:00");

        const days = Math.round((end - start) / 86400000) + 1;
        const activities = getActivities(destination, style, interests);

        // Demonstration estimate only; not live travel prices.
        const dailyPerPerson = currency === "PHP" ? 1500 :
            currency === "USD" ? 30 :
            currency === "EUR" ? 28 :
            currency === "JPY" ? 4500 : 40;

        const estimatedTotal = dailyPerPerson * travelers * days;
        const remaining = budget - estimatedTotal;
        const withinBudget = remaining >= 0;

        let itineraryHTML = "";

        for (let day = 1; day <= days; day++) {
            const currentDate = new Date(start);
            currentDate.setDate(start.getDate() + day - 1);

            itineraryHTML += `
                <article class="itinerary-day">
                    <h4>Day ${day} — ${formatDate(
                        currentDate.getFullYear() + "-" +
                        String(currentDate.getMonth() + 1).padStart(2, "0") + "-" +
                        String(currentDate.getDate()).padStart(2, "0")
                    )}</h4>
                    <ul>
                        ${activities.map(function (activity) {
                            return `<li><strong>${activity[0]}:</strong> ${escapeHTML(activity[1])}</li>`;
                        }).join("")}
                    </ul>
                </article>
            `;
        }

        resultArea.innerHTML = `
            <div class="itinerary-result">
                <div class="result-header">
                    <span class="eyebrow">YOUR TRIP PLAN</span>
                    <h2>Your ${escapeHTML(destination)} adventure</h2>
                    <p>${formatDate(startDate)} – ${formatDate(endDate)}</p>
                </div>

                <div class="result-summary">
                    <div>
                        <span>TRIP DURATION</span>
                        <strong>${days} ${days === 1 ? "day" : "days"}</strong>
                    </div>
                    <div>
                        <span>TRAVELERS</span>
                        <strong>${travelers}</strong>
                    </div>
                    <div>
                        <span>TRAVEL STYLE</span>
                        <strong>${escapeHTML(style)}</strong>
                    </div>
                </div>

                <h3 class="result-section-title">Your suggested itinerary</h3>
                ${itineraryHTML}

                <div class="budget-result">
                    <span class="eyebrow">ESTIMATED TRIP EXPENSE</span>
                    <h3>${currency} ${estimatedTotal.toLocaleString()}</h3>
                    <p>Estimated for ${travelers} traveler(s) over ${days} day(s).</p>
                    <p>Your budget: ${currency} ${budget.toLocaleString()}</p>
                    <strong class="${withinBudget ? "budget-good" : "budget-warning"}">
                        ${withinBudget
                            ? "✓ Your estimated expenses are within your budget."
                            : "⚠ Your estimated expenses exceed your budget by " +
                                currency + " " + Math.abs(remaining).toLocaleString() + "."}
                    </strong>
                </div>

                <p class="demo-note">
                    Note: This is a sample itinerary and illustrative expense estimate.
                    It does not use live prices, real-time availability, or an AI service.
                    Confirm actual attraction details and costs before traveling.
                </p>
            </div>
        `;

        resultArea.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });
    });

});
