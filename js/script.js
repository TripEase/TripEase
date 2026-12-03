
const tripForm = document.getElementById("tripForm");
const preferences = document.getElementById("preferences");
const destinationInput = document.getElementById("destination");
const generateButton = document.getElementById("generateButton");
const budgetInput = document.getElementById("budget");
const durationInput = document.getElementById("duration");
const loading = document.getElementById("loading");
const errorBox = document.getElementById("error");
const results = document.getElementById("results");

let selectedDestination = "";

tripForm.addEventListener("submit", function (event) {
  event.preventDefault();

  selectedDestination = destinationInput.value.trim();

  if (!selectedDestination) {
    showError("Please enter your destination.");
    return;
  }

  errorBox.classList.add("hidden");
  preferences.classList.remove("hidden");

  preferences.scrollIntoView({
    behavior: "smooth",
    block: "start"
  });
});

generateButton.addEventListener("click", async function () {
  const budget = Number(budgetInput.value);
  const duration = Number(durationInput.value);

  const interests = Array.from(
    document.querySelectorAll(
      '#preferences input[type="checkbox"]:checked'
    )
  ).map(function (checkbox) {
    return checkbox.value;
  });

  if (!budget || budget <= 0) {
    showError("Please enter a valid total budget.");
    budgetInput.focus();
    return;
  }

  if (interests.length === 0) {
    showError("Please select at least one travel interest.");
    return;
  }

  errorBox.classList.add("hidden");
  results.innerHTML = "";
  loading.classList.remove("hidden");

  generateButton.disabled = true;
  generateButton.textContent = "Generating...";

  try {
    const response = await fetch("/api/plan", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        destination: selectedDestination,
        budget: budget,
        currency: "PHP",
        duration: duration,
        interests: interests
      })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.error || "Unable to generate your itinerary."
      );
    }

    if (!data.itinerary) {
      throw new Error("The itinerary response was empty.");
    }

    results.innerHTML = data.itinerary;

  } catch (error) {
    showError(
      error.message ||
      "Something went wrong. Please try again."
    );

  } finally {
    loading.classList.add("hidden");
    generateButton.disabled = false;
    generateButton.textContent = "Generate My Trip ✨";
  }
});

function showError(message) {
  errorBox.textContent = message;
  errorBox.classList.remove("hidden");
}
