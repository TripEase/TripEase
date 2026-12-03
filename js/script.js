
"use strict";

/*
 TripEase static planner.
 No external AI account or backend required.
 It uses a curated destination catalog and estimates.
*/

const CURRENCY_PHP_VALUE = {
  PHP: 1,
  USD: 57,
  EUR: 62,
  GBP: 73,
  JPY: 0.38,
  SGD: 43,
  THB: 1.65,
  KRW: 0.042,
  AUD: 37,
  CAD: 41
};

const CURRENCIES = Object.keys(CURRENCY_PHP_VALUE);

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

/*
 Estimated average daily spending per person in PHP.
 These are broad planning estimates, not live prices.
*/

const DESTINATIONS = [
  {
    name: "Manila, Philippines",
    aliases: ["manila", "metro manila", "intramuros", "makati"],
    dailyPHP: 3000,
    area: "Manila / Makati",
    hotelArea: "Ermita, Malate, Makati or near a convenient transit station",
    transport: "LRT/MRT, jeepney, bus, taxi or app-based ride",
    food: "Filipino food, Chinatown and local eateries",
    attractions: [
      { name: "Intramuros", detail: "Explore the historic walled city and heritage streets.", fee: 300, interest: ["culture", "sightseeing", "romantic"] },
      { name: "Fort Santiago", detail: "Visit the historic fort and Rizal-related exhibits.", fee: 100, interest: ["culture", "sightseeing"] },
      { name: "Rizal Park", detail: "Walk through the national park and monument area.", fee: 0, interest: ["relaxation", "nature", "family"] },
      { name: "National Museum of Fine Arts", detail: "Discover Filipino art and cultural collections.", fee: 0, interest: ["culture", "family"] },
      { name: "Binondo", detail: "Explore the historic Chinatown food district.", fee: 0, interest: ["food", "culture"] },
      { name: "Manila Ocean Park", detail: "Explore marine exhibits and family-oriented attractions.", fee: 900, interest: ["family", "entertainment"] },
      { name: "Ayala Triangle Gardens", detail: "Enjoy a green urban space in Makati.", fee: 0, interest: ["relaxation", "nature"] },
      { name: "National Museum of Anthropology", detail: "Learn about Philippine heritage and anthropology.", fee: 0, interest: ["culture", "family"] }
    ],
    foodPlaces: ["Binondo food district", "Escolta and Chinatown eateries", "Makati local restaurants"],
    hotelOptions: ["Ermita / Malate", "Makati", "near an LRT or MRT station"]
  },
  {
    name: "Cebu City, Philippines",
    aliases: ["cebu", "cebu city"],
    dailyPHP: 3200,
    area: "Cebu City",
    hotelArea: "Cebu City center or near major transport routes",
    transport: "Jeepney, bus, taxi or app-based ride; intercity trips need additional planning",
    food: "Cebu lechon, local eateries and Filipino seafood",
    attractions: [
      { name: "Magellan's Cross", detail: "See the historic landmark near Cebu Basilica.", fee: 0, interest: ["culture", "sightseeing"] },
      { name: "Basilica Minore del Santo Niño", detail: "Visit one of Cebu's important religious heritage sites.", fee: 0, interest: ["culture"] },
      { name: "Fort San Pedro", detail: "Explore the Spanish-era fort and museum.", fee: 50, interest: ["culture", "sightseeing"] },
      { name: "Museo Sugbo", detail: "Learn about Cebu's history in a former provincial jail complex.", fee: 100, interest: ["culture"] },
      { name: "Taoist Temple", detail: "Visit the temple complex in the Beverly Hills area.", fee: 0, interest: ["culture", "sightseeing"] },
      { name: "Carbon Market", detail: "Browse a traditional market and local food stalls.", fee: 0, interest: ["food", "culture", "budget"] },
      { name: "Sirao Flower Garden", detail: "See a landscaped flower attraction outside the city center.", fee: 100, interest: ["nature", "romantic"] },
      { name: "Temple of Leah", detail: "Visit the hilltop temple-inspired structure and views.", fee: 100, interest: ["sightseeing", "romantic"] }
    ],
    foodPlaces: ["Carbon Market", "Cebu lechon restaurants", "Cebu City local eateries"],
    hotelOptions: ["Cebu City center", "near Fuente Osmeña", "near a major transport corridor"]
  },
  {
    name: "Baguio, Philippines",
    aliases: ["baguio"],
    dailyPHP: 2800,
    area: "Baguio City",
    hotelArea: "Session Road, Burnham Park area or central Baguio",
    transport: "Jeepneys, taxis and walking in central areas",
    food: "Cordilleran dishes, strawberry treats and local cafés",
    attractions: [
      { name: "Burnham Park", detail: "Walk around the central park and lake.", fee: 0, interest: ["relaxation", "family", "nature"] },
      { name: "Baguio Botanical Garden", detail: "Explore gardens and cultural displays.", fee: 100, interest: ["nature", "culture"] },
      { name: "The Mansion", detail: "View the historic official residence grounds from public areas.", fee: 0, interest: ["culture", "sightseeing"] },
      { name: "Mines View Park", detail: "Enjoy a popular viewpoint and souvenir area.", fee: 0, interest: ["nature", "sightseeing"] },
      { name: "Camp John Hay", detail: "Explore pine-lined grounds and leisure areas.", fee: 0, interest: ["nature", "relaxation"] },
      { name: "Tam-Awan Village", detail: "Discover an artists' village and Cordilleran-inspired architecture.", fee: 100, interest: ["culture", "nature"] },
      { name: "BenCab Museum", detail: "See art and cultural collections in a scenic setting.", fee: 200, interest: ["culture", "sightseeing"] },
      { name: "Baguio Public Market", detail: "Shop for local produce, crafts and regional products.", fee: 0, interest: ["food", "shopping", "budget"] }
    ],
    foodPlaces: ["Baguio Public Market", "Session Road cafés", "local Cordilleran restaurants"],
    hotelOptions: ["Session Road", "Burnham Park vicinity", "central Baguio"]
  },
  {
    name: "Boracay, Philippines",
    aliases: ["boracay"],
    dailyPHP: 4500,
    area: "Boracay Island",
    hotelArea: "Station 1, Station 2 or Station 3 depending on budget and preferred atmosphere",
    transport: "Walking, e-trikes and island transfer services",
    food: "Seafood, Filipino meals and beachfront dining",
    attractions: [
      { name: "White Beach", detail: "Spend time along Boracay's famous beach; respect local beach rules.", fee: 0, interest: ["relaxation", "romantic", "family"] },
      { name: "Diniwid Beach", detail: "Visit a smaller beach north of the main White Beach area.", fee: 0, interest: ["relaxation", "nature"] },
      { name: "Willy's Rock", detail: "See the recognizable offshore rock formation near White Beach.", fee: 0, interest: ["sightseeing", "romantic"] },
      { name: "Puka Shell Beach", detail: "Enjoy a northern beach known for its shells and shoreline.", fee: 0, interest: ["nature", "relaxation"] },
      { name: "Bulabog Beach", detail: "Explore the island's kiteboarding and watersports side.", fee: 0, interest: ["adventure", "sightseeing"] },
      { name: "Mount Luho", detail: "Visit a viewpoint overlooking parts of the island.", fee: 150, interest: ["adventure", "nature"] },
      { name: "D'Mall", detail: "Browse shops, restaurants and services in Station 2.", fee: 0, interest: ["shopping", "food"] },
      { name: "Ilig-Iligan Beach", detail: "Discover a quieter northern shoreline; check local access conditions.", fee: 0, interest: ["nature", "relaxation"] }
    ],
    foodPlaces: ["D'Mall restaurants", "Station 2 food options", "local seafood restaurants"],
    hotelOptions: ["Station 1", "Station 2", "Station 3"]
  },
  {
    name: "Puerto Princesa, Philippines",
    aliases: ["puerto princesa", "puerto princesa palawan"],
    dailyPHP: 3500,
    area: "Puerto Princesa",
    hotelArea: "Puerto Princesa city center",
    transport: "Tricycle, van tours and pre-arranged transfers for out-of-town attractions",
    food: "Palawan seafood and Filipino restaurants",
    attractions: [
      { name: "Puerto Princesa Subterranean River National Park", detail: "Plan a separate excursion; permits and transport arrangements may be required.", fee: 1500, interest: ["nature", "adventure", "sightseeing"] },
      { name: "Palawan Wildlife Rescue and Conservation Center", detail: "Visit the conservation center; check visitor access and current policies.", fee: 100, interest: ["nature", "family"] },
      { name: "Mitra's Ranch", detail: "Enjoy a hillside viewpoint and outdoor setting.", fee: 50, interest: ["nature", "sightseeing"] },
      { name: "Baker's Hill", detail: "Visit a landscaped leisure stop and bakery.", fee: 0, interest: ["family", "food"] },
      { name: "Puerto Princesa Baywalk", detail: "Take an evening stroll along the waterfront.", fee: 0, interest: ["relaxation", "romantic"] },
      { name: "Plaza Cuartel", detail: "Explore a historic site in the city center.", fee: 0, interest: ["culture", "sightseeing"] },
      { name: "Immaculate Conception Cathedral", detail: "Visit the prominent city cathedral.", fee: 0, interest: ["culture"] },
      { name: "Iwahig River", detail: "Consider a locally operated river experience; verify tours and fees in advance.", fee: 800, interest: ["nature", "adventure"] }
    ],
    foodPlaces: ["Puerto Princesa city restaurants", "Baywalk food stalls", "local seafood eateries"],
    hotelOptions: ["Puerto Princesa city center", "near the airport with confirmed transfers"]
  },
  {
    name: "Tokyo, Japan",
    aliases: ["tokyo", "japan tokyo"],
    dailyPHP: 7500,
    area: "Tokyo",
    hotelArea: "Ueno, Asakusa, Shinjuku or near a convenient rail station",
    transport: "JR and Tokyo Metro; use route planning for transfers",
    food: "Ramen shops, depachika food halls and neighborhood restaurants",
    attractions: [
      { name: "Senso-ji", detail: "Explore Asakusa's famous Buddhist temple and surrounding streets.", fee: 0, interest: ["culture", "sightseeing"] },
      { name: "Ueno Park", detail: "Walk through a large park with museums and seasonal scenery.", fee: 0, interest: ["nature", "culture", "family"] },
      { name: "Meiji Jingu", detail: "Visit the forested shrine grounds near Harajuku.", fee: 0, interest: ["culture", "nature"] },
      { name: "Shibuya Scramble Crossing", detail: "Experience one of Tokyo's best-known urban intersections.", fee: 0, interest: ["sightseeing", "shopping"] },
      { name: "Tokyo Metropolitan Government Building", detail: "Check whether the observation decks are open before visiting.", fee: 0, interest: ["sightseeing"] },
      { name: "Tsukiji Outer Market", detail: "Explore food stalls and market shops; individual food purchases cost extra.", fee: 0, interest: ["food", "culture"] },
      { name: "Akihabara", detail: "Browse electronics, games, anime and themed shops.", fee: 0, interest: ["shopping", "entertainment"] },
      { name: "Shinjuku Gyoen National Garden", detail: "Enjoy a landscaped garden; admission and closing days should be checked.", fee: 300, interest: ["nature", "relaxation", "romantic"] }
    ],
    foodPlaces: ["Tsukiji Outer Market", "Ueno neighborhood restaurants", "Shinjuku ramen shops"],
    hotelOptions: ["Ueno", "Asakusa", "Shinjuku", "near a major rail station"]
  },
  {
    name: "Singapore",
    aliases: ["singapore"],
    dailyPHP: 8500,
    area: "Singapore",
    hotelArea: "Bugis, Chinatown, Lavender or near an MRT station",
    transport: "MRT, buses and walking",
    food: "Hawker centres and neighborhood eateries",
    attractions: [
      { name: "Gardens by the Bay", detail: "Explore the outdoor gardens; conservatory tickets are separate.", fee: 1200, interest: ["nature", "family", "sightseeing"] },
      { name: "Merlion Park", detail: "Visit the waterfront landmark and surrounding promenade.", fee: 0, interest: ["sightseeing", "family"] },
      { name: "Singapore Botanic Gardens", detail: "Walk through the UNESCO-listed garden grounds.", fee: 0, interest: ["nature", "relaxation"] },
      { name: "Chinatown", detail: "Explore heritage streets, temples and food options.", fee: 0, interest: ["culture", "food", "shopping"] },
      { name: "Kampong Glam", detail: "Discover the district's heritage, shops and Sultan Mosque area.", fee: 0, interest: ["culture", "shopping"] },
      { name: "Marina Bay Sands waterfront", detail: "Walk the waterfront precinct; paid attractions are separate.", fee: 0, interest: ["sightseeing", "romantic"] },
      { name: "Jewel Changi Airport", detail: "See the indoor Rain Vortex and browse the complex.", fee: 0, interest: ["shopping", "family"] },
      { name: "East Coast Park", detail: "Enjoy a coastal park with walking and cycling areas.", fee: 0, interest: ["nature", "adventure", "relaxation"] }
    ],
    foodPlaces: ["Maxwell Food Centre", "Lau Pa Sat", "Tekka Centre"],
    hotelOptions: ["Bugis", "Chinatown", "Lavender", "near an MRT station"]
  },
  {
    name: "Bangkok, Thailand",
    aliases: ["bangkok", "thailand bangkok"],
    dailyPHP: 4800,
    area: "Bangkok",
    hotelArea: "Sukhumvit, Silom or near BTS/MRT",
    transport: "BTS, MRT, river boats and licensed taxis",
    food: "Thai street food, markets and local restaurants",
    attractions: [
      { name: "Wat Pho", detail: "Visit the temple complex and Reclining Buddha; check dress requirements.", fee: 600, interest: ["culture", "sightseeing"] },
      { name: "Grand Palace", detail: "Explore the royal complex; verify opening hours and visitor rules.", fee: 1000, interest: ["culture", "sightseeing"] },
      { name: "Wat Arun", detail: "See the riverside temple and its distinctive architecture.", fee: 300, interest: ["culture", "romantic"] },
      { name: "Chatuchak Weekend Market", detail: "Browse a large market; its main market activity is weekend-oriented.", fee: 0, interest: ["shopping", "food"] },
      { name: "Jim Thompson House", detail: "Learn about Thai silk and the house's history through its visitor experience.", fee: 500, interest: ["culture"] },
      { name: "Lumphini Park", detail: "Take a break in a major urban park.", fee: 0, interest: ["nature", "relaxation"] },
      { name: "Chinatown (Yaowarat)", detail: "Explore Bangkok's famous food and market streets.", fee: 0, interest: ["food", "culture"] },
      { name: "ICONSIAM", detail: "Visit a large shopping and riverside complex.", fee: 0, interest: ["shopping", "family"] }
    ],
    foodPlaces: ["Yaowarat", "Or Tor Kor Market", "local Thai restaurants"],
    hotelOptions: ["Sukhumvit", "Silom", "near BTS or MRT"]
  },
  {
    name: "Seoul, South Korea",
    aliases: ["seoul", "south korea", "korea seoul"],
    dailyPHP: 6500,
    area: "Seoul",
    hotelArea: "Myeongdong, Hongdae, Insadong or near subway",
    transport: "Subway, buses and walking",
    food: "Korean markets, neighborhood restaurants and street food",
    attractions: [
      { name: "Gyeongbokgung Palace", detail: "Explore the historic royal palace; verify closure days and admission details.", fee: 500, interest: ["culture", "sightseeing"] },
      { name: "Bukchon Hanok Village", detail: "Walk respectfully through a residential heritage neighborhood.", fee: 0, interest: ["culture", "sightseeing"] },
      { name: "Myeongdong", detail: "Explore shopping streets and food stalls.", fee: 0, interest: ["shopping", "food"] },
      { name: "N Seoul Tower area", detail: "Visit the mountain viewpoint area; tower access costs extra.", fee: 0, interest: ["sightseeing", "romantic"] },
      { name: "Hongdae", detail: "Explore youth culture, shops and entertainment streets.", fee: 0, interest: ["shopping", "entertainment"] },
      { name: "Insadong", detail: "Browse traditional crafts, tea houses and cultural shops.", fee: 0, interest: ["culture", "shopping"] },
      { name: "Cheonggyecheon", detail: "Take a walk along the urban stream restoration.", fee: 0, interest: ["nature", "relaxation"] },
      { name: "Dongdaemun Design Plaza", detail: "See the distinctive design complex and surrounding district.", fee: 0, interest: ["sightseeing", "shopping"] }
    ],
    foodPlaces: ["Gwangjang Market", "Myeongdong food streets", "local Korean restaurants"],
    hotelOptions: ["Myeongdong", "Hongdae", "Insadong", "near subway"]
  },
  {
    name: "Paris, France",
    aliases: ["paris", "france paris"],
    dailyPHP: 10500,
    area: "Paris",
    hotelArea: "Choose a well-connected arrondissement near Metro",
    transport: "Metro, RER, buses and walking",
    food: "Bakeries, cafés, markets and neighborhood bistros",
    attractions: [
      { name: "Eiffel Tower", detail: "Visit the tower area; summit and lift tickets require separate planning.", fee: 0, interest: ["sightseeing", "romantic"] },
      { name: "Louvre Museum", detail: "Plan a timed visit and confirm ticket availability and opening day.", fee: 1500, interest: ["culture", "family"] },
      { name: "Notre-Dame Cathedral", detail: "Visit the cathedral area and check current visitor guidance.", fee: 0, interest: ["culture", "sightseeing"] },
      { name: "Montmartre", detail: "Explore hilltop streets and the Sacré-Cœur surroundings.", fee: 0, interest: ["culture", "romantic"] },
      { name: "Luxembourg Gardens", detail: "Enjoy a classic Paris garden and walking break.", fee: 0, interest: ["nature", "relaxation"] },
      { name: "Musée d'Orsay", detail: "Explore the museum's major art collections; tickets and hours vary.", fee: 1500, interest: ["culture"] },
      { name: "Champs-Élysées", detail: "Walk the famous avenue and browse its shops.", fee: 0, interest: ["shopping", "sightseeing"] },
      { name: "Le Marais", detail: "Explore historic streets, boutiques and cafés.", fee: 0, interest: ["food", "shopping", "culture"] }
    ],
    foodPlaces: ["Rue Cler area", "Le Marais cafés", "Paris neighborhood boulangeries"],
    hotelOptions: ["near a Metro station", "Latin Quarter", "Le Marais", "well-connected central districts"]
  }
];

/* DOM */

const welcome = document.getElementById("welcome");
const chatMessages = document.getElementById("chatMessages");
const destinationForm = document.getElementById("destinationForm");
const destinationInput = document.getElementById("destinationInput");
const sendButton = document.getElementById("sendButton");
const newTripButton = document.getElementById("newTripButton");
const recentChats = document.getElementById("recentChats");
const sidebar = document.getElementById("sidebar");
const mobileMenuButton = document.getElementById("mobileMenuButton");
const toast = document.getElementById("toast");

let currentDestination = null;
let currentTripId = Date.now();
let trips = [];
let busy = false;
let toastTimer;

/* Helpers */

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[character]);
}

function notify(message) {
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 3200);
}

function scrollBottom() {
  requestAnimationFrame(() => {
    document.getElementById("conversation").scrollTop =
      document.getElementById("conversation").scrollHeight;
  });
}

function addMessage(role, text) {
  const div = document.createElement("div");
  div.className = `message ${role}`;
  div.textContent = text;
  chatMessages.appendChild(div);
  scrollBottom();
  return div;
}

function addHTMLMessage(role, html) {
  const div = document.createElement("div");
  div.className = `message ${role}`;
  div.innerHTML = html;
  chatMessages.appendChild(div);
  scrollBottom();
  return div;
}

function setBusy(value) {
  busy = value;
  sendButton.disabled = value;
  destinationInput.disabled = value;
}

function normalize(text) {
  return text.toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\w\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function findDestination(input) {
  const query = normalize(input);

  // Prefer exact aliases/name matches.
  for (const destination of DESTINATIONS) {
    const names = [destination.name, ...destination.aliases].map(normalize);
    if (names.includes(query)) return destination;
  }

  // Then match a distinctive alias/name phrase.
  for (const destination of DESTINATIONS) {
    const names = [destination.name, ...destination.aliases].map(normalize);
    if (names.some(name => query.includes(name) || name.includes(query))) {
      return destination;
    }
  }

  return null;
}

function convertPHP(amount, currency) {
  return amount / CURRENCY_PHP_VALUE[currency];
}

function money(amount, currency) {
  const converted = convertPHP(amount, currency);
  const digits = currency === "JPY" || currency === "KRW" ? 0 : 2;

  return `${currency} ${converted.toLocaleString(undefined, {
    minimumFractionDigits: 0,
    maximumFractionDigits: digits
  })}`;
}

function setWelcome(visible) {
  welcome.style.display = visible ? "" : "none";
}

/* Destination input */

destinationForm.addEventListener("submit", event => {
  event.preventDefault();
  if (busy) return;

  const value = destinationInput.value.trim();

  if (value.length < 2) {
    notify("Please enter a destination.");
    destinationInput.focus();
    return;
  }

  destinationInput.value = "";
  startTrip(value);
});

document.querySelectorAll(".suggestion-card").forEach(button => {
  button.addEventListener("click", () => {
    if (busy) return;
    startTrip(button.dataset.destination);
  });
});

function startTrip(destinationText) {
  const destination = findDestination(destinationText);

  setWelcome(false);
  addMessage("user", destinationText);

  if (!destination) {
    addHTMLMessage(
      "assistant",
      `<h3>Let's explore that destination!</h3>
       <p>I don't currently have a curated itinerary catalog for
       <strong>${escapeHTML(destinationText)}</strong>.</p>
       <p>To avoid inventing real attractions or pretending to verify
       travel information, this offline planner currently supports:</p>
       <ul>${DESTINATIONS.map(d => `<li>${escapeHTML(d.name)}</li>`).join("")}</ul>
       <p>Try one of those destinations. You can still use the website
       without signing in to an AI account.</p>`
    );
    saveTrip(destinationText);
    return;
  }

  currentDestination = destination;

  addHTMLMessage(
    "assistant",
    `<p>Great choice! 🌍 Let's plan your trip to
    <strong>${escapeHTML(destination.name)}</strong>.</p>
    <p>In one step, tell me your estimated total budget, trip length,
    and interests. You can choose several interests, or ask me to
    suggest a budget.</p>`
  );

  showPreferences(destination);
  saveTrip(destination.name);
}

/* Preferences */

function showPreferences(destination) {
  const card = document.createElement("div");
  card.className = "message assistant preference-card";

  card.innerHTML = `
    <h2>Let's personalize your journey</h2>
    <p class="intro">Destination: <strong>${escapeHTML(destination.name)}</strong></p>

    <form class="preferences-form">
      <div class="form-section">
        <label for="currency">Currency</label>
        <select id="currency" name="currency">
          ${CURRENCIES.map(c => `<option value="${c}" ${c === "PHP" ? "selected" : ""}>${c}</option>`).join("")}
        </select>
      </div>

      <div class="form-section">
        <label for="budgetMode">What's your total trip budget?</label>
        <select id="budgetMode" name="budgetMode">
          <option value="suggest">Suggest a realistic budget for me</option>
          <option value="specified">I have a budget</option>
        </select>

        <div id="budgetWrap" hidden>
          <label for="budgetAmount">Budget for the whole trip</label>
          <input id="budgetAmount" name="budget" type="number"
            min="1" step="any" placeholder="Enter total budget">
        </div>

        <div class="budget-tip">
          ✦ Budget suggestions include estimated lodging, food,
          local transport and activities. Flights to/from the destination
          are not included.
        </div>
      </div>

      <div class="form-section">
        <label for="duration">How many days will you stay?</label>
        <select id="duration" name="duration">
          ${Array.from({length:14},(_,i)=>`<option value="${i+1}" ${i===3?"selected":""}>${i+1} ${i===0?"day":"days"}</option>`).join("")}
        </select>
      </div>

      <div class="form-section">
        <span class="form-label">What experiences do you enjoy?</span>
        <p>Select multiple preferences.</p>
        <div class="interest-grid">
          ${INTERESTS.map((interest,index)=>`
            <label class="interest-option">
              <input type="checkbox" name="interest" value="${escapeHTML(interest)}" ${index===7?"checked":""}>
              <span>${escapeHTML(interest)}</span>
            </label>
          `).join("")}
        </div>
      </div>

      <button class="primary-action" type="submit">✦ Build my itinerary</button>
    </form>
  `;

  chatMessages.appendChild(card);

  const form = card.querySelector("form");
  const mode = card.querySelector("#budgetMode");
  const budgetWrap = card.querySelector("#budgetWrap");
  const budgetInput = card.querySelector("#budgetAmount");

  mode.addEventListener("change", () => {
    const specified = mode.value === "specified";
    budgetWrap.hidden = !specified;
    budgetInput.required = specified;
  });

  form.addEventListener("submit", event => {
    event.preventDefault();
    if (busy) return;

    const selected = [...card.querySelectorAll('input[name="interest"]:checked')]
      .map(input => input.value);

    if (!selected.length) {
      notify("Please select at least one interest.");
      return;
    }

    const currency = card.querySelector("#currency").value;
    const duration = Number(card.querySelector("#duration").value);
    const budgetMode = mode.value;
    const budget = Number(budgetInput.value);

    if (budgetMode === "specified" && (!budget || budget <= 0)) {
      notify("Enter a valid total budget.");
      budgetInput.focus();
      return;
    }

    const preferences = {
      currency,
      duration,
      interests: selected,
      budgetMode,
      budget: budgetMode === "specified" ? budget : null
    };

    card.querySelectorAll("input,select,button").forEach(el => el.disabled = true);

    addMessage(
      "user",
      `${duration} days · ${budgetMode === "suggest" ? "Suggest budget" : money(budget * CURRENCY_PHP_VALUE[currency], currency)} · ${selected.join(", ")}`
    );

    generateItinerary(destination, preferences);
  });

  scrollBottom();
}

/* Preference matching */

function interestKey(label) {
  const text = normalize(label);

  if (text.includes("food") || text.includes("cultural")) return "food";
  if (text.includes("culture")) return "culture";
  if (text.includes("nature")) return "nature";
  if (text.includes("sightseeing")) return "sightseeing";
  if (text.includes("adventure")) return "adventure";
  if (text.includes("shopping")) return "shopping";
  if (text.includes("entertainment")) return "entertainment";
  if (text.includes("romantic")) return "romantic";
  if (text.includes("family")) return "family";
  if (text.includes("relaxation")) return "relaxation";
  if (text.includes("budget")) return "budget";

  return text;
}

function rankAttractions(destination, interests, used) {
  const keys = interests.map(interestKey);

  const scored = destination.attractions.map((place,index) => {
    let score = 0;

    place.interest.forEach(tag => {
      if (keys.includes(tag)) score += 4;
    });

    if (place.fee === 0 && keys.includes("budget")) score += 2;
    if (used.has(place.name)) score -= 100;

    // Small deterministic variety adjustment
    score += ((index * 7) % 5) / 10;

    return { place, score, index };
  });

  scored.sort((a,b) => b.score - a.score || a.index - b.index);

  return scored.filter(item => item.score > -50).map(item => item.place);
}

/* Itinerary generation */

function generateItinerary(destination, preferences) {
  setBusy(true);

  const loading = addHTMLMessage(
    "assistant",
    `<p><span class="loading-pulse">✦</span> Organizing your ${preferences.duration}-day journey...</p>
     <p>Matching catalog locations with your selected interests and budget.</p>`
  );

  setTimeout(() => {
    loading.remove();

    const itinerary = buildItinerary(destination, preferences);

    addHTMLMessage("assistant", itinerary.html);

    setBusy(false);
    destinationInput.focus();
    scrollBottom();
    saveTrip(destination.name);
  }, 450);
}

function buildItinerary(destination, pref) {
  const keys = pref.interests.map(interestKey);
  const used = new Set();
  const ranked = rankAttractions(destination, pref.interests, used);

  const selected = [];

  for (let i = 0; i < pref.duration; i++) {
    const dayPlaces = [];

    for (let j = 0; j < 2; j++) {
      let place = ranked.find(item => !used.has(item.name));

      if (!place) {
        place = destination.attractions[(i * 2 + j) % destination.attractions.length];
      }

      used.add(place.name);
      dayPlaces.push(place);
    }

    selected.push(dayPlaces);
  }

  const dailyPHP = destination.dailyPHP;
  const totalPHP = dailyPHP * pref.duration;
  const currency = pref.currency;

  const budgetPHP = pref.budgetMode === "specified"
    ? pref.budget * CURRENCY_PHP_VALUE[currency]
    : totalPHP;

  const budgetPerDayPHP = budgetPHP / pref.duration;
  const withinBudget = budgetPHP >= totalPHP;

  let html = `
    <div class="itinerary">
      <h2>✦ Your ${pref.duration}-Day ${escapeHTML(destination.name)} Plan</h2>
      <p>Personalized for: ${escapeHTML(pref.interests.join(", "))}</p>

      <div class="estimate-note">
        <strong>Planning estimate:</strong> These are broad indicative costs,
        not live quotations. Exchange rates, opening hours, admission,
        transit and availability can change. Flights to/from the destination
        are excluded. Verify details before booking.
      </div>

      <h3>Trip snapshot</h3>
      <ul>
        <li><strong>Destination:</strong> ${escapeHTML(destination.name)}</li>
        <li><strong>Suggested base:</strong> ${escapeHTML(destination.hotelArea)}</li>
        <li><strong>Local transport:</strong> ${escapeHTML(destination.transport)}</li>
        <li><strong>Indicative daily cost:</strong> ${money(dailyPHP,currency)} per person</li>
        <li><strong>Indicative total:</strong> ${money(totalPHP,currency)} per person for ${pref.duration} days</li>
        <li><strong>Budget you entered/suggested:</strong> ${money(budgetPHP,currency)}</li>
        <li><strong>Budget fit:</strong> ${withinBudget ? "The selected budget meets this rough planning estimate." : "Your budget is below the rough estimate. Consider simpler lodging, fewer paid activities or a shorter stay."}</li>
      </ul>

      <h3>Suggested accommodation areas</h3>
      <p>${escapeHTML(destination.hotelOptions.join(", "))}</p>
      <p>Choose an actual property after checking current rates, reviews,
      cancellation rules and location. No hotel availability is checked here.</p>

      <h3>Day-by-day itinerary</h3>
  `;

  for (let day = 0; day < pref.duration; day++) {
    const places = selected[day];
    const dailyShare = totalPHP / pref.duration;

    html += `
      <div class="day-card">
        <h3>Day ${day + 1} — ${escapeHTML(destination.area)}</h3>

        <p><strong>8:30–10:30 AM · Morning</strong><br>
        ${escapeHTML(places[0].name)} — ${escapeHTML(places[0].detail)}</p>

        <p><strong>10:30–11:30 AM · Transfer / break</strong><br>
        Allow time for local transport, walking, queues and rest.
        ${escapeHTML(destination.transport)}.</p>

        <p><strong>12:00–1:00 PM · Lunch</strong><br>
        Consider ${escapeHTML(destination.foodPlaces[day % destination.foodPlaces.length])}.
        Choose a nearby restaurant after checking current opening hours.</p>

        <p><strong>1:30–3:30 PM · Afternoon</strong><br>
        ${escapeHTML(places[1].name)} — ${escapeHTML(places[1].detail)}</p>

        <p><strong>4:00–5:30 PM · Flexible time</strong><br>
        Rest, browse nearby shops, enjoy a café, or return to your accommodation.
        Avoid adding a distant attraction without checking travel time.</p>

        <p><strong>6:30 PM · Dinner</strong><br>
        Explore ${escapeHTML(destination.foodPlaces[(day + 1) % destination.foodPlaces.length])}.
        Consider local specialties and confirm prices before ordering.</p>

        <p><strong>Daily estimated allowance:</strong> ${money(dailyShare,currency)}</p>
      </div>
    `;
  }

  const transportPHP = totalPHP * 0.18;
  const accommodationPHP = totalPHP * 0.35;
  const foodPHP = totalPHP * 0.27;
  const activitiesPHP = totalPHP * 0.15;
  const miscPHP = totalPHP * 0.05;

  html += `
      <h3>Estimated budget breakdown</h3>
      <ul>
        <li>Accommodation: ${money(accommodationPHP,currency)}</li>
        <li>Food and dining: ${money(foodPHP,currency)}</li>
        <li>Local transportation: ${money(transportPHP,currency)}</li>
        <li>Activities / admission allowance: ${money(activitiesPHP,currency)}</li>
        <li>Miscellaneous: ${money(miscPHP,currency)}</li>
        <li><strong>Estimated total: ${money(totalPHP,currency)}</strong></li>
      </ul>

      <p>Budget categories are approximate allocations of a broad daily
      spending estimate. Actual ticket fees and restaurant bills may differ.
      This is not a verified quotation.</p>

      <h3>Helpful travel tips</h3>
      <ul>
        <li>Confirm attraction opening days and hours before leaving.</li>
        <li>Check local transport fares and route changes.</li>
        <li>Reserve timed-entry attractions where required.</li>
        <li>Keep some contingency money for weather or unexpected transfers.</li>
        <li>Check accessibility, stairs, walking distances and family requirements.</li>
        <li>Group nearby locations together and avoid rushing between districts.</li>
      </ul>

      <p><strong>Note:</strong> This itinerary is generated from TripEase's
      built-in destination guide. It does not browse live websites,
      confirm bookings, or verify current prices and availability.</p>
    </div>
  `;

  return { html };
}

/* Local trip history */

function saveTrip(title) {
  const record = {
    id: currentTripId,
    title,
    messages: chatMessages.innerHTML,
    welcomeVisible: welcome.style.display !== "none"
  };

  const index = trips.findIndex(item => item.id === currentTripId);

  if (index >= 0) trips[index] = record;
  else trips.unshift(record);

  trips = trips.slice(0, 10);

  try {
    localStorage.setItem("tripease-local-trips", JSON.stringify(trips));
  } catch {}

  renderTrips();
}

function renderTrips() {
  recentChats.innerHTML = "";

  if (!trips.length) {
    recentChats.innerHTML = '<p class="empty-history">Your trip history will appear here.</p>';
    return;
  }

  trips.forEach(trip => {
    const button = document.createElement("button");
    button.className = "history-item";
    button.textContent = trip.title;
    button.title = trip.title;

    button.addEventListener("click", () => {
      if (busy) return;

      currentTripId = trip.id;
      chatMessages.innerHTML = trip.messages || "";
      setWelcome(trip.welcomeVisible);
      sidebar.classList.remove("open");
      mobileMenuButton.setAttribute("aria-expanded", "false");
      scrollBottom();
    });

    recentChats.appendChild(button);
  });
}

function loadTrips() {
  try {
    trips = JSON.parse(localStorage.getItem("tripease-local-trips") || "[]");
    if (!Array.isArray(trips)) trips = [];
  } catch {
    trips = [];
  }

  renderTrips();
}

/* New trip */

newTripButton.addEventListener("click", () => {
  if (busy) {
    notify("Please wait for the current itinerary to finish.");
    return;
  }

  currentTripId = Date.now();
  currentDestination = null;
  chatMessages.innerHTML = "";
  destinationInput.value = "";
  setWelcome(true);
  sidebar.classList.remove("open");
  mobileMenuButton.setAttribute("aria-expanded", "false");
  destinationInput.focus();
});

/* Mobile navigation */

mobileMenuButton.addEventListener("click", () => {
  const opened = sidebar.classList.toggle("open");
  mobileMenuButton.setAttribute("aria-expanded", String(opened));
});

/* Start */

loadTrips();
setBusy(false);
