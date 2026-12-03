
"use strict";

const $ = id => document.getElementById(id);

const form = $("destinationForm");
const input = $("destinationInput");
const messages = $("chatMessages");
const welcome = $("welcome");
const historyBox = $("history");
const sidebar = $("sidebar");
const toast = $("toast");

let trips = [];
let activeDestination = null;

const DESTINATIONS = {
  manila: {
    name: "Manila",
    country: "Philippines",
    hotelArea: "Ermita, Malate, or near a convenient transit station",
    dailyFood: 900,
    dailyTransport: 350,
    hotel: 2200,
    dailyActivity: 300,
    places: [
      ["Intramuros","08:30–10:00",0,"Explore the historic walled city."],
      ["Fort Santiago","10:00–11:30",75,"Visit the historic fortress."],
      ["Binondo","12:00–14:00",350,"Enjoy Chinatown food and heritage."],
      ["Rizal Park","14:30–15:30",0,"Relax in the national park."],
      ["National Museum of Fine Arts","09:00–11:00",0,"Discover Philippine art and history."],
      ["Manila Ocean Park","13:00–16:00",700,"Explore marine exhibits; check current ticket details."],
      ["Quiapo Church","09:00–10:00",0,"Visit the historic church and district."],
      ["Escolta","10:30–12:30",250,"Discover heritage architecture and cafés."]
    ],
    food: ["Binondo food district","Intramuros dining area","Local eateries around Ermita"]
  },

  cebu: {
    name: "Cebu",
    country: "Philippines",
    hotelArea: "Cebu City near major transport and dining areas",
    dailyFood: 850,
    dailyTransport: 500,
    hotel: 2000,
    dailyActivity: 500,
    places: [
      ["Magellan's Cross","08:30–09:30",0,"Visit a famous Cebu historical landmark."],
      ["Basilica Minore del Santo Niño","09:30–10:30",0,"Explore Cebu's religious heritage."],
      ["Fort San Pedro","10:30–12:00",30,"Visit the historic Spanish-era fort."],
      ["Museo Sugbo","13:00–15:00",100,"Learn about Cebu's history."],
      ["Taoist Temple","09:00–10:30",0,"Visit the temple complex."],
      ["Temple of Leah","11:00–12:30",100,"See the hilltop architectural attraction."],
      ["TOPS Cebu","15:00–17:00",100,"Enjoy panoramic city views."],
      ["Carbon Market","09:00–11:00",250,"Explore local market culture and food."]
    ],
    food: ["Larsian BBQ area","Carbon Market food stalls","Cebu City local eateries"]
  },

  baguio: {
    name: "Baguio",
    country: "Philippines",
    hotelArea: "Near Burnham Park or Session Road",
    dailyFood: 850,
    dailyTransport: 350,
    hotel: 2200,
    dailyActivity: 250,
    places: [
      ["Burnham Park","08:00–10:00",100,"Enjoy the central park and lake."],
      ["Baguio Public Market","10:00–12:00",250,"Explore local produce and crafts."],
      ["Session Road","13:00–15:00",300,"Walk through the main commercial street."],
      ["Mines View Park","09:00–11:00",50,"Enjoy mountain scenery and viewpoints."],
      ["The Mansion","11:00–12:00",0,"See the historic presidential residence exterior."],
      ["Wright Park","13:00–15:00",100,"Enjoy the landscaped park."],
      ["BenCab Museum","09:00–12:00",200,"Discover contemporary and indigenous art."],
      ["Camp John Hay","13:00–16:00",250,"Enjoy pine forests and leisure areas."]
    ],
    food: ["Baguio Public Market food stalls","Session Road restaurants","Camp John Hay dining options"]
  },

  tokyo: {
    name: "Tokyo",
    country: "Japan",
    hotelArea: "Ueno, Asakusa, or near a major train station",
    dailyFood: 2200,
    dailyTransport: 900,
    hotel: 8500,
    dailyActivity: 1000,
    places: [
      ["Senso-ji","08:00–10:00",0,"Visit the historic Buddhist temple in Asakusa."],
      ["Nakamise Shopping Street","10:00–12:00",500,"Browse traditional snacks and souvenirs."],
      ["Ueno Park","13:00–15:00",0,"Relax in the park and explore the area."],
      ["Meiji Jingu","09:00–11:00",0,"Walk through the peaceful shrine forest."],
      ["Harajuku","11:00–13:00",1000,"Explore fashion and street culture."],
      ["Shibuya Crossing","15:00–16:00",0,"Experience the famous pedestrian crossing."],
      ["Shinjuku Gyoen","09:00–11:00",500,"Enjoy landscaped gardens."],
      ["Akihabara","14:00–17:00",1500,"Explore electronics, games, and anime culture."]
    ],
    food: ["Asakusa local restaurants","Tsukiji Outer Market food stalls","Shinjuku local dining streets"]
  }
};

const FX = {
  PHP:1, USD:0.0175, EUR:0.016, GBP:0.014,
  JPY:2.65, SGD:0.0235, THB:0.62,
  MYR:0.077, IDR:280, KRW:24
};

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, c => ({
    "&":"&amp;", "<":"&lt;", ">":"&gt;",
    '"':"&quot;", "'":"&#39;"
  })[c]);
}

function money(php, currency) {
  const converted = php * (FX[currency] || 1);
  try {
    return new Intl.NumberFormat("en", {
      style:"currency",
      currency,
      maximumFractionDigits:["JPY","KRW"].includes(currency) ? 0 : 2
    }).format(converted);
  } catch {
    return `${converted.toFixed(2)} ${currency}`;
  }
}

function notify(text) {
  toast.textContent = text;
  toast.classList.add("show");
  window.setTimeout(() => toast.classList.remove("show"), 3000);
}

function scrollToBottom() {
  $("conversation").scrollTop = $("conversation").scrollHeight;
}

function addMessage(role, html) {
  const node = document.createElement("div");
  node.className = `message ${role}`;
  node.innerHTML = html;
  messages.appendChild(node);
  scrollToBottom();
  return node;
}

function plainMessage(role, text) {
  return addMessage(role, escapeHTML(text));
}

function matchDestination(query) {
  const q = query.toLowerCase().trim();
  return Object.values(DESTINATIONS).find(d =>
    q === d.name.toLowerCase() ||
    q.includes(d.name.toLowerCase())
  );
}

function beginDestination(query) {
  welcome.hidden = true;
  sidebar.classList.remove("open");

  plainMessage("user", query);

  const destination = matchDestination(query);

  if (!destination) {
    addMessage("assistant", `
      <h2>Let's explore ${escapeHTML(query)} 🌍</h2>
      <p>This offline edition doesn't yet include curated itinerary data for this destination.</p>
      <p>To avoid inventing landmarks, restaurants, prices, or opening hours, I won't pretend to have verified a complete schedule.</p>
      <p>You can start researching real places here:</p>
      <ul>
        <li><a target="_blank" rel="noopener" href="https://www.google.com/maps/search/${encodeURIComponent(query)}">Explore ${escapeHTML(query)} on Google Maps</a></li>
        <li><a target="_blank" rel="noopener" href="https://www.google.com/search?q=${encodeURIComponent(query+" official tourism attractions")}">Search official tourism information</a></li>
      </ul>
      <p>Currently curated offline destinations: Manila, Cebu, Baguio, and Tokyo.</p>
    `);
    addHistory(query);
    return;
  }

  activeDestination = destination;

  addMessage("assistant", `
    <h2>Wonderful choice! ✨</h2>
    <p>Let's plan your trip to <strong>${escapeHTML(destination.name)}</strong>.</p>
    <p>Please choose your budget, duration, and travel interests below—all at once.</p>
  `);

  showPreferences(destination);
}

function showPreferences(destination) {
  const card = addMessage("assistant", `
    <form class="preferences" id="tripPreferences">
      <h2>Personalize your trip</h2>

      <div class="form-group">
        <label for="budgetMode">Estimated total budget</label>
        <select id="budgetMode">
          <option value="suggest">Suggest a reasonable budget for me</option>
          <option value="specified">I have a budget</option>
        </select>
      </div>

      <div class="form-group" id="budgetGroup" hidden>
        <label for="budgetAmount">Total budget per traveler</label>
        <input id="budgetAmount" type="number" min="1" placeholder="Enter amount">
      </div>

      <div class="form-group">
        <label for="currency">Preferred currency</label>
        <select id="currency">
          ${Object.keys(FX).map(c=>`<option value="${c}" ${c==="PHP"?"selected":""}>${c}</option>`).join("")}
        </select>
        <small class="budget-tip">Conversion rates are illustrative, not live exchange rates.</small>
      </div>

      <div class="form-group">
        <label for="duration">Trip duration</label>
        <select id="duration">
          ${Array.from({length:14},(_,i)=>`<option value="${i+1}" ${i===2?"selected":""}>${i+1} day${i?"s":""}</option>`).join("")}
        </select>
      </div>

      <fieldset class="form-group">
        <legend>What experiences do you enjoy? Select multiple.</legend>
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
          ].map((interest,i)=>`
            <label>
              <input type="checkbox" name="interest" value="${escapeHTML(interest)}" ${i===7?"checked":""}>
              ${escapeHTML(interest)}
            </label>
          `).join("")}
        </div>
      </fieldset>

      <p class="budget-tip">
        Costs are estimates. Accommodation may be shared;
        the budget calculation is a rough per-traveler guide.
      </p>

      <button class="action-button" type="submit">✦ Generate my itinerary</button>
    </form>
  `);

  const prefs = card.querySelector("#tripPreferences");
  const mode = card.querySelector("#budgetMode");
  const budgetGroup = card.querySelector("#budgetGroup");
  const amount = card.querySelector("#budgetAmount");

  mode.addEventListener("change", () => {
    const specified = mode.value === "specified";
    budgetGroup.hidden = !specified;
    amount.required = specified;
  });

  prefs.addEventListener("submit", event => {
    event.preventDefault();

    const interests = [...card.querySelectorAll('input[name="interest"]:checked')]
      .map(el=>el.value);

    if (!interests.length) {
      notify("Choose at least one travel interest.");
      return;
    }

    const budget = Number(amount.value);
    if (mode.value === "specified" && (!Number.isFinite(budget) || budget <= 0)) {
      notify("Please enter a valid total budget.");
      amount.focus();
      return;
    }

    const trip = {
      destination,
      duration: Number(card.querySelector("#duration").value),
      currency: card.querySelector("#currency").value,
      budgetMode: mode.value,
      budget,
      interests
    };

    plainMessage("user",
      `${trip.duration} days · ${trip.currency} · ${interests.join(", ")}`
    );

    prefs.querySelectorAll("input,select,button").forEach(el=>el.disabled=true);
    generateOfflineItinerary(trip);
  });
}

function generateOfflineItinerary(trip) {
  const place = trip.destination;
  const days = trip.duration;
  const currency = trip.currency;

  const accommodation = place.hotel * Math.max(0,days-1);
  const food = place.dailyFood * days;
  const transport = place.dailyTransport * days;
  const activities = place.dailyActivity * days;
  const subtotal = accommodation + food + transport + activities;
  const contingency = Math.round(subtotal * 0.10);
  const estimatedTotal = subtotal + contingency;

  const suggestedBudget = Math.round(estimatedTotal * 1.15);
  const chosenBudget = trip.budgetMode === "specified" ? trip.budget : suggestedBudget;
  const estimatedInSelectedCurrency = estimatedTotal * (FX[currency] || 1);

  let html = `
    <h2>✈ ${escapeHTML(place.name)} trip plan</h2>
    <p><strong>${days} days · ${escapeHTML(place.country)}</strong></p>
    <p>Travel preferences: ${trip.interests.map(escapeHTML).join(", ")}</p>
    <p>This itinerary uses curated offline information. It is not live-verified.</p>

    <h3>Budget overview (${currency})</h3>
    <ul>
      <li>Accommodation: ${money(accommodation,currency)}</li>
      <li>Food and dining: ${money(food,currency)}</li>
      <li>Local transportation: ${money(transport,currency)}</li>
      <li>Activities allowance: ${money(activities,currency)}</li>
      <li>Contingency (10%): ${money(contingency,currency)}</li>
      <li><strong>Estimated total: ${money(estimatedTotal,currency)}</strong></li>
    </ul>

    <p>${trip.budgetMode==="suggest"
      ? `Suggested budget target: <strong>${money(suggestedBudget,currency)}</strong>`
      : `Your budget: <strong>${money(chosenBudget,currency)}</strong>. ${
          chosenBudget < estimatedInSelectedCurrency
          ? "This estimate exceeds your budget. Consider lower-cost accommodation, free attractions, and fewer paid activities."
          : "Your entered budget is above this illustrative estimate; keep an emergency reserve."
        }`
    }</p>

    <p><strong>Suggested accommodation area:</strong> ${escapeHTML(place.hotelArea)}</p>
    <hr>
    <h2>Day-by-day itinerary</h2>
  `;

  for (let day=0; day<days; day++) {
    const a = place.places[(day*2)%place.places.length];
    const b = place.places[(day*2+1)%place.places.length];
    const restaurant = place.food[day%place.food.length];

    html += `
      <h3>Day ${day+1} — ${day===0?"Discover the destination":"Explore and experience"}</h3>

      <p><strong>Morning · ${escapeHTML(a[1])}</strong><br>
      <a target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(a[0]+" "+place.name)}">${escapeHTML(a[0])}</a><br>
      ${escapeHTML(a[3])}<br>
      Listed admission allowance: ${money(a[2],currency)}</p>

      <p><strong>Lunch</strong><br>
      Explore ${escapeHTML(restaurant)}. Allow 60–90 minutes.
      Meal spending is covered in the daily food estimate.</p>

      <p><strong>Afternoon · ${escapeHTML(b[1])}</strong><br>
      <a target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(b[0]+" "+place.name)}">${escapeHTML(b[0])}</a><br>
      ${escapeHTML(b[3])}<br>
      Listed admission allowance: ${money(b[2],currency)}</p>

      <p><strong>Evening</strong><br>
      Dinner near your accommodation or a local dining district.
      Keep the evening flexible for rest and transfers.</p>

      <p><strong>Illustrative day budget:</strong>
      ${money(place.dailyFood+place.dailyTransport+place.dailyActivity,currency)}
      (excludes lodging; lodging is shown in the trip summary).</p>
      <hr>
    `;
  }

  html += `
    <h2>Practical travel tips</h2>
    <ul>
      <li>Confirm current opening hours and closure days before visiting.</li>
      <li>Check transport schedules and transfer times locally.</li>
      <li>Book popular attractions and accommodation in advance when needed.</li>
      <li>Keep emergency funds separate from planned spending.</li>
      <li>Costs, currency rates, and availability may change.</li>
    </ul>

    <h2>Explore your destination</h2>
    <p><a target="_blank" rel="noopener" href="https://www.google.com/maps/search/${encodeURIComponent(place.name)}">Open ${escapeHTML(place.name)} in Google Maps</a></p>
    <p><a target="_blank" rel="noopener" href="https://www.google.com/search?q=${encodeURIComponent(place.name+" official tourism")}">Find official tourism information</a></p>

    <p><strong>Important:</strong> This offline planner does not verify current prices,
    restaurant availability, opening times, routes, or bookings. Verify details before traveling.</p>
  `;

  addMessage("assistant",html);
  addHistory(place.name);
}

function addHistory(name) {
  trips = [name,...trips.filter(t=>t!==name)].slice(0,10);
  renderHistory();
}

function renderHistory() {
  historyBox.innerHTML = trips.length
    ? trips.map(name=>`<button type="button" data-trip="${escapeHTML(name)}">${escapeHTML(name)}</button>`).join("")
    : '<p class="muted">Your trips will appear here.</p>';

  historyBox.querySelectorAll("[data-trip]").forEach(button=>{
    button.addEventListener("click",()=>{
      startNewChat();
      beginDestination(button.dataset.trip);
    });
  });
}

function startNewChat() {
  messages.innerHTML="";
  welcome.hidden=false;
  activeDestination=null;
  input.value="";
  sidebar.classList.remove("open");
  input.focus();
}

form.addEventListener("submit",event=>{
  event.preventDefault();
  const query=input.value.trim();
  if(!query) return;
  input.value="";
  beginDestination(query);
});

document.querySelectorAll(".suggestion").forEach(button=>{
  button.addEventListener("click",()=>beginDestination(button.dataset.destination));
});

$("newTrip").addEventListener("click",startNewChat);

$("menuButton").addEventListener("click",()=>{
  sidebar.classList.toggle("open");
});

renderHistory();
