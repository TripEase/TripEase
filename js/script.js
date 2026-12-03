
"use strict";

const $ = (id) => document.getElementById(id);

const form = $("destinationForm");
const input = $("destinationInput");
const messages = $("chatMessages");
const welcome = $("welcome");
const historyBox = $("history");
const sidebar = $("sidebar");
const toast = $("toast");

let trips = [];
let busy = false;

/*
  Offline curated destination information.
  Costs are rough PHP estimates and are not live prices.
*/

const DESTINATIONS = {
  manila: {
    name: "Manila",
    country: "Philippines",
    area: "Metro Manila",
    attractions: [
      ["Intramuros", "08:30–10:30", 0, "Walk through the historic walled city."],
      ["Fort Santiago", "10:30–12:00", 75, "Explore the historic fortress."],
      ["Rizal Park", "13:00–14:00", 0, "Relax in the national park."],
      ["National Museum of Fine Arts", "14:00–16:00", 0, "Discover Philippine art and history."],
      ["Manila Ocean Park", "09:00–12:00", 700, "Explore marine exhibits."],
      ["Binondo", "12:00–14:00", 350, "Enjoy Chinatown food and heritage."],
      ["Quiapo Church", "14:00–15:00", 0, "Visit the historic church and district."],
      ["National Museum of Anthropology", "09:00–11:00", 0, "Explore Filipino culture and heritage."],
      ["Escolta", "11:00–13:00", 250, "Discover historic architecture and cafés."],
      ["SM Mall of Asia", "14:00–17:00", 500, "Shopping and waterfront leisure."]
    ],
    restaurants: [
      "Binondo food district",
      "Ristorante Delle Mitre, Intramuros area",
      "Local eateries around Ermita"
    ],
    hotelArea: "Ermita, Malate, or near a convenient transit station",
    dailyFood: 900,
    dailyTransport: 350,
    hotel: 2200,
    activity: 300
  },

  cebu: {
    name: "Cebu",
    country: "Philippines",
    area: "Cebu City",
    attractions: [
      ["Magellan's Cross", "08:30–09:30", 0, "Visit one of Cebu's historic landmarks."],
      ["Basilica Minore del Santo Niño", "09:30–10:30", 0, "Explore the important religious heritage site."],
      ["Fort San Pedro", "10:30–12:00", 30, "Visit the historic Spanish-era fort."],
      ["Museo Sugbo", "13:00–15:00", 100, "Learn about Cebu's history."],
      ["Temple of Leah", "09:00–11:00", 100, "See the hilltop architectural attraction."],
      ["Taoist Temple", "11:30–13:00", 0, "Visit the temple and enjoy city views."],
      ["TOPS Cebu", "15:00–17:00", 100, "Enjoy panoramic views of Cebu."],
      ["Sirao Garden", "09:00–11:00", 100, "Explore the flower garden."],
      ["Cebu Heritage Monument", "11:30–12:30", 0, "See Cebu's historical monument."],
      ["Carbon Market", "13:00–15:00", 250, "Explore local market culture and food."]
    ],
    restaurants: [
      "Larsian BBQ",
      "Carbon Market food stalls",
      "Cebu City local eateries"
    ],
    hotelArea: "Cebu City near major transport and dining areas",
    dailyFood: 850,
    dailyTransport: 500,
    hotel: 2000,
    activity: 500
  },

  baguio: {
    name: "Baguio",
    country: "Philippines",
    area: "Baguio City",
    attractions: [
      ["Burnham Park", "08:00–10:00", 100, "Enjoy the central park and lake."],
      ["Baguio Public Market", "10:00–12:00", 250, "Explore local produce and crafts."],
      ["Session Road", "13:00–15:00", 300, "Walk through the city's main commercial street."],
      ["Mines View Park", "09:00–11:00", 50, "Enjoy mountain scenery and viewpoints."],
      ["The Mansion", "11:00–12:00", 0, "See the historic presidential residence exterior."],
      ["Wright Park", "13:00–15:00", 100, "Enjoy the landscaped park."],
      ["BenCab Museum", "09:00–12:00", 200, "Discover contemporary and indigenous art."],
      ["Tam-Awan Village", "13:00–15:00", 100, "Explore an arts and cultural village."],
      ["Bell Church", "09:00–10:30", 0, "Visit the Chinese temple complex."],
      ["Camp John Hay", "11:00–15:00", 250, "Enjoy pine forests and leisure areas."]
    ],
    restaurants: [
      "Baguio Public Market food stalls",
      "Session Road restaurants",
      "Camp John Hay dining options"
    ],
    hotelArea: "Near Burnham Park or Session Road",
    dailyFood: 850,
    dailyTransport: 350,
    hotel: 2200,
    activity: 250
  },

  tokyo: {
    name: "Tokyo",
    country: "Japan",
    area: "Tokyo",
    attractions: [
      ["Senso-ji", "08:00–10:00", 0, "Visit the historic Buddhist temple in Asakusa."],
      ["Nakamise Shopping Street", "10:00–12:00", 500, "Browse traditional snacks and souvenirs."],
      ["Ueno Park", "13:00–15:00", 0, "Relax in the park and explore its surroundings."],
      ["Meiji Jingu", "09:00–11:00", 0, "Walk through the peaceful shrine forest."],
      ["Harajuku", "11:00–13:00", 1000, "Explore fashion, shops, and street culture."],
      ["Shibuya Crossing", "15:00–16:00", 0, "Experience the famous pedestrian crossing."],
      ["Tokyo Metropolitan Government Building", "09:00–11:00", 0, "Visit the observation area if open."],
      ["Shinjuku Gyoen", "11:00–13:00", 500, "Enjoy landscaped gardens."],
      ["Akihabara", "14:00–17:00", 1500, "Explore electronics, games, and anime culture."],
      ["Tsukiji Outer Market", "08:00–11:00", 1500, "Discover Japanese food and market culture."]
    ],
    restaurants: [
      "Asakusa local restaurants",
      "Tsukiji Outer Market food stalls",
      "Shinjuku local dining streets"
    ],
    hotelArea: "Ueno, Asakusa, or near a major train station",
    dailyFood: 2200,
    dailyTransport: 900,
    hotel: 8500,
    activity: 1000
  }
};

/* Approximate currency conversion rates.
   These are illustrative, not live exchange rates. */

const FX = {
  PHP: 1,
  USD: 0.0175,
  EUR: 0.016,
  GBP: 0.014,
  JPY: 2.65,
  SGD: 0.0235,
  THB: 0.62,
  MYR: 0.077,
  IDR: 280,
  KRW: 24
};

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[c]);
}

function money(php, currency) {
  const value = php * (FX[currency] || 1);
  return new Intl.NumberFormat("en", {
    style: "currency",
    currency,
    maximumFractionDigits: currency === "JPY" || currency === "KRW" ? 0 : 2
  }).format(value);
}

function notify(text) {
  toast.textContent = text;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 3000);
}

function addMessage(role, html) {
  const div = document.createElement("div");
  div.className = `message ${role}`;
  div.innerHTML = html;
  messages.appendChild(div);
  div.scrollIntoView({ behavior: "smooth", block: "end" });
  return div;
}

function plainMessage(role, text) {
  return addMessage(role, escapeHTML(text));
}

function resetWelcome() {
  welcome.style.display = "";
  messages.innerHTML = "";
}

function getDestination(query) {
  const key = query.toLowerCase().trim();

  return Object.values(DESTINATIONS).find(place =>
    key === place.name.toLowerCase() ||
    key.includes(place.name.toLowerCase())
  );
}

function showPreferences(destination) {
  const card = addMessage("assistant", `
    <h2>Let's personalize your adventure ✨</h2>
    <p>Destination: <strong>${escapeHTML(destination.name)}</strong></p>
    <p>Answer these together. You can choose several interests.</p>

    <form class="preferences" id="tripPreferences">
      <div class="form-group">
        <label for="budgetMode">Your budget</label>
        <select id="budgetMode">
          <option value="suggest">Suggest a reasonable budget</option>
          <option value="specified">I have a budget</option>
        </select>
      </div>

      <div class="form-group" id="budgetGroup" hidden>
        <label for="budgetAmount">Total budget</label>
        <input id="budgetAmount" type="number" min="1" placeholder="Enter total budget">
      </div>

      <div class="form-group">
        <label for="currency">Currency</label>
        <select id="currency">
          ${Object.keys(FX).map(c => `<option>${c}</option>`).join("")}
        </select>
        <small class="budget-tip">Currency conversions are approximate and use built-in sample rates.</small>
      </div>

      <div class="form-group">
        <label for="duration">How many days?</label>
        <select id="duration">
          ${Array.from({length:14},(_,i)=>
            `<option value="${i+1}" ${i===2?"selected":""}>${i+1} day${i?"s":""}</option>`
          ).join("")}
        </select>
      </div>

      <fieldset class="form-group">
        <legend>What experiences do you enjoy?</legend>
        <div class="interest-list">
          ${[
            "Relaxation and leisure",
            "Adventure and outdoor activities",
            "Food and cultural exploration",
            "Nature and sightseeing",
            "Shopping and entertainment",
            "Romantic getaway",
            "Family-friendly activities",
            "Budget travel"
          ].map((name,i)=>`
            <label>
              <input type="checkbox" name="interest" value="${escapeHTML(name)}" ${i===7?"checked":""}>
              ${escapeHTML(name)}
            </label>
          `).join("")}
        </div>
      </fieldset>

      <p class="budget-tip">Planning estimates are per traveler. Accommodation may be shared.</p>
      <button class="action-button" type="submit">✦ Build my itinerary</button>
    </form>
  `);

  const mode = card.querySelector("#budgetMode");
  const budgetGroup = card.querySelector("#budgetGroup");
  const amount = card.querySelector("#budgetAmount");

  mode.addEventListener("change", () => {
    const show = mode.value === "specified";
    budgetGroup.hidden = !show;
    amount.required = show;
  });

  card.querySelector("#tripPreferences").addEventListener("submit", event => {
    event.preventDefault();

    const interests = [...card.querySelectorAll('input[name="interest"]:checked')]
      .map(el => el.value);

    if (!interests.length) {
      notify("Please select at least one interest.");
      return;
    }

    const currency = card.querySelector("#currency").value;
    const duration = Number(card.querySelector("#duration").value);
    const customBudget = Number(amount.value);

    if (mode.value === "specified" && (!customBudget || customBudget <= 0)) {
      notify("Enter a valid budget.");
      return;
    }

    card.querySelectorAll("input,select,button").forEach(el => el.disabled = true);

    plainMessage("user",
      `${duration} days · ${currency} · ${interests.join(", ")}`
    );

    const trip = {
      destination,
      currency,
      duration,
      interests,
      budgetMode: mode.value,
      budget: customBudget
    };

    createOfflineItinerary(trip);
  });
}

function createOfflineItinerary(trip) {
  const place = trip.destination;
  const duration = trip.duration;
  const currency = trip.currency;

  const food = place.dailyFood * duration;
  const transport = place.dailyTransport * duration;
  const hotel = place.hotel * Math.max(0, duration - 1);
  const activities = place.activity * duration;

  const baseTotal = food + transport + hotel + activities;
  const contingency = Math.round(baseTotal * 0.10);
  const total = baseTotal + contingency;

  const suggested = Math.round(total * (1 + 0.18));
  const budget = trip.budgetMode === "specified" ? trip.budget : suggested;

  let output = `
    <h2>✈ Your ${escapeHTML(place.name)} itinerary</h2>
    <p><strong>${duration} days · ${escapeHTML(place.country)}</strong></p>
    <p>This is an offline itinerary built from TripEase's curated destination information.
    Costs are planning estimates, not live quotes.</p>
    <hr>
    <h2>Budget estimate</h2>
    <ul>
      <li>Accommodation: ${money(hotel,currency)}</li>
      <li>Food and dining: ${money(food,currency)}</li>
      <li>Local transportation: ${money(transport,currency)}</li>
      <li>Activities and admission allowance: ${money(activities,currency)}</li>
      <li>Contingency (10%): ${money(contingency,currency)}</li>
      <li><strong>Estimated total: ${money(total,currency)}</strong></li>
    </ul>
    <p>${trip.budgetMode === "suggest"
      ? `Suggested spending target: ${money(budget,currency)}`
      : `Your budget: ${money(budget,currency)}. ` +
        (budget < total
          ? "This budget may be insufficient for the standard estimate. Consider low-cost lodging, free attractions, and reducing paid activities."
          : "Your budget appears to cover the illustrative estimate; retain a contingency.")}</p>
    <p><strong>Accommodation area:</strong> ${escapeHTML(place.hotelArea)}</p>
    <hr>
    <h2>Day-by-day plan</h2>
  `;

  const attractions = place.attractions;

  for (let day = 0; day < duration; day++) {
    const first = attractions[(day * 2) % attractions.length];
    const second = attractions[(day * 2 + 1) % attractions.length];

    output += `
      <h3>Day ${day + 1} — ${escapeHTML(day === 0 ? "Discover the destination" : "Explore and experience")}</h3>
      <p><strong>Morning · ${escapeHTML(first[1])}</strong><br>
      <a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(first[0] + " " + place.name)}" target="_blank" rel="noopener">
      ${escapeHTML(first[0])}</a><br>
      ${escapeHTML(first[3])}<br>
      Estimated admission: ${money(first[2],currency)}</p>

      <p><strong>Lunch</strong><br>
      Explore ${escapeHTML(place.restaurants[day % place.restaurants.length])}.
      Allow 60–90 minutes; meal cost is included in the daily food estimate.</p>

      <p><strong>Afternoon · ${escapeHTML(second[1])}</strong><br>
      <a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(second[0] + " " + place.name)}" target="_blank" rel="noopener">
      ${escapeHTML(second[0])}</a><br>
      ${escapeHTML(second[3])}<br>
      Estimated admission: ${money(second[2],currency)}</p>

      <p><strong>Evening</strong><br>
      Dinner near your accommodation or in a local dining district.
      Keep the evening flexible for rest and travel time.</p>

      <p><strong>Day estimate:</strong> ${money(
        place.dailyFood + place.dailyTransport + place.activity,
        currency
      )}</p>
      <hr>
    `;
  }

  output += `
    <h2>Practical tips</h2>
    <ul>
      <li>Confirm opening hours and weekly closure days before visiting.</li>
      <li>Check transport schedules and actual travel times on the day.</li>
      <li>Book accommodation and popular attractions ahead when appropriate.</li>
      <li>Keep emergency funds separate from your planned spending.</li>
      <li>Costs are rough estimates; exchange rates and prices change.</li>
    </ul>

    <h2>Official information and maps</h2>
    <p>
      <a href="https://www.google.com/maps/search/${encodeURIComponent(place.name)}"
      target="_blank" rel="noopener">Open destination in Google Maps</a>
    </p>
    <p>
      <a href="https://www.google.com/search?q=${encodeURIComponent(place.name+" official tourism")}"
      target="_blank" rel="noopener">Find official tourism information</a>
    </p>

    <p><strong>Offline planner limitation:</strong> TripEase does not live-check
    prices, opening hours, route conditions, or reservation availability.
    Verify these details before traveling.</p>
  `;

  addMessage("assistant", output);
  saveTrip(place.name);
}

function saveTrip(name) {
  trips.unshift(name);
  trips = [...new Set(trips)].slice(0,10);
  renderHistory();
}

function renderHistory() {
  historyBox.innerHTML = trips.length
    ? trips.map(name => `<button type="button" data-history="${escapeHTML(name)}">${escapeHTML(name)}</button>`).join("")
    : '<p class="muted">Your trips will appear here.</p>';

  historyBox.querySelectorAll("button").forEach(button => {
    button.addEventListener("click", () => startTrip(button.dataset.history));
  });
}

function startTrip(query) {
  welcome.style.display = "none";
  sidebar.classList.remove("open");

  plainMessage("user", query);

  const destination = getDestination(query);

  if (!destination) {
    addMessage("assistant", `
      <h2>Let's plan ${escapeHTML(query)}!</h2>
      <p>This offline version does not yet contain a curated itinerary dataset for that destination.</p>
      <p>I don't want to invent real attractions, restaurant names, or prices and present them as verified.</p>
      <p>You can explore trusted destination information here:</p>
      <ul>
        <li><a href="https://www.google.com/search?q=${encodeURIComponent(query+" official tourism attractions")}" target="_blank" rel="noopener">Official tourism and attractions search</a></li>
        <li><a href="https://www.google.com/maps/search/${encodeURIComponent(query)}" target="_blank" rel="noopener">Explore places on Google Maps</a></li>
      </ul>
      <p>Curated offline itinerary support currently includes Manila, Cebu, Baguio, and Tokyo.</p>
    `);
    return;
  }

  addMessage("assistant", `
    <p>Wonderful choice! 🌍 Let's create a trip for <strong>${escapeHTML(destination.name)}</strong>.</p>
    <p>In one step, choose your total budget, trip duration, and multiple travel interests.</p>
  `);

  showPreferences(destination);
}

form.addEventListener("submit", event => {
  event.preventDefault();

  const query = input.value.trim();
  if (!query || busy) return;

  input.value = "";
  startTrip(query);
});

document.querySelectorAll(".suggestion").forEach(button => {
  button.addEventListener("click", () => startTrip(button.dataset.destination));
});

$("newTrip").addEventListener("click", () => {
  resetWelcome();
  input.value = "";
  input.focus();
  sidebar.classList.remove("open");
});

$("menuButton").addEventListener("click", () => {
  sidebar.classList.toggle("open");
});

renderHistory();
