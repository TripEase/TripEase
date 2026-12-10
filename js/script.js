
"use strict";

const $ = id => document.getElementById(id);
let latestItinerary = "";

const destinations = {
  "puerto princesa": {
    name: "Puerto Princesa City, Palawan",
    places: [
      ["Immaculate Conception Cathedral", "Historic cathedral and city landmark"],
      ["Plaza Cuartel", "Historic memorial site"],
      ["Palawan Wildlife Rescue and Conservation Center", "Wildlife conservation facility"],
      ["Mitra's Ranch", "Hilltop viewpoint"],
      ["Baker's Hill", "Garden and bakery attraction"],
      ["Puerto Princesa Underground River", "Guided underground river excursion"],
      ["Honda Bay", "Island-hopping and snorkeling area"],
      ["Puerto Princesa City Baywalk Park", "Waterfront promenade"]
    ],
    restaurants: [
      "Kinabuchs Grill and Bar",
      "KaLui Restaurant",
      "Badjao Seafront Restaurant",
      "Gerry's Grill"
    ],
    hotels: [
      ["Go Hotels Puerto Princesa", "Budget accommodation", "₱1,450–₱2,200"],
      ["Fersal Hotel Puerto Princesa", "City-center accommodation", "₱1,800–₱2,800"],
      ["Canvas Boutique Hotel", "Comfort upgrade", "₱3,000–₱4,500"],
      ["Best Western Plus The Ivywall Hotel", "Full-service hotel", "₱4,000–₱5,500"]
    ]
  },

  "cebu": {
    name: "Cebu, Philippines",
    places: [
      ["Magellan's Cross", "Historic landmark"],
      ["Basilica Minore del Santo Niño", "Historic religious site"],
      ["Fort San Pedro", "Heritage fort"],
      ["Cebu Taoist Temple", "Temple and viewpoint"],
      ["Temple of Leah", "Architectural attraction"],
      ["Sirao Flower Garden", "Flower garden"],
      ["Mactan", "Coastal area and marine activities"],
      ["Cebu Heritage Monument", "Historic city monument"]
    ],
    restaurants: ["Local Cebu lechon restaurant", "House of Lechon", "Larsian barbecue area"],
    hotels: [
      ["Budget hotel in Cebu City", "Budget accommodation", "₱1,500–₱2,500"],
      ["Midrange Cebu City hotel", "Comfort accommodation", "₱2,500–₱4,000"],
      ["Mactan resort", "Resort accommodation", "₱4,000–₱7,000"]
    ]
  },

  "bohol": {
    name: "Bohol, Philippines",
    places: [
      ["Chocolate Hills viewing area", "Landscape viewpoint"],
      ["Philippine Tarsier Sanctuary", "Wildlife conservation visit"],
      ["Loboc River", "River scenery and activities"],
      ["Baclayon Church", "Heritage church"],
      ["Panglao", "Beach and resort area"],
      ["Alona Beach", "Beachfront area"],
      ["Hinagdanan Cave", "Limestone cave"]
    ],
    restaurants: ["Loboc-area Filipino restaurant", "Panglao seafood restaurant", "Local Bohol café"],
    hotels: [
      ["Tagbilaran city hotel", "Budget accommodation", "₱1,500–₱2,500"],
      ["Panglao guesthouse", "Comfort accommodation", "₱2,000–₱3,500"],
      ["Panglao beachfront resort", "Resort accommodation", "₱4,000–₱7,000"]
    ]
  },

  "boracay": {
    name: "Boracay, Aklan",
    places: [
      ["White Beach", "Beach and sunset"],
      ["D'Mall", "Shopping and dining"],
      ["Bulabog Beach", "Watersports area"],
      ["Puka Shell Beach", "Scenic beach"],
      ["Willy's Rock", "Shoreline landmark"],
      ["Mount Luho", "Island viewpoint"],
      ["Diniwid Beach", "Quieter beach area"]
    ],
    restaurants: ["Local Filipino restaurant", "D'Talipapa seafood market", "Beachfront café"],
    hotels: [
      ["Station 2 budget accommodation", "Budget accommodation", "₱1,500–₱2,500"],
      ["Midrange White Beach hotel", "Comfort accommodation", "₱3,000–₱5,000"],
      ["Station 1 beachfront resort", "Resort accommodation", "₱5,000–₱9,000"]
    ]
  },

  "siargao": {
    name: "Siargao Island",
    places: [
      ["Cloud 9", "Surfing area and boardwalk"],
      ["General Luna", "Town center and dining"],
      ["Magpupungko Rock Pools", "Natural tidal pools; tide-dependent"],
      ["Sugba Lagoon", "Lagoon excursion"],
      ["Naked Island", "Sandbar excursion"],
      ["Daku Island", "Island excursion"],
      ["Coconut Road", "Scenic palm-lined road"]
    ],
    restaurants: ["General Luna Filipino restaurant", "Seafood restaurant", "Local Siargao café"],
    hotels: [
      ["General Luna guesthouse", "Budget accommodation", "₱1,500–₱2,500"],
      ["General Luna boutique hotel", "Comfort accommodation", "₱3,000–₱5,000"],
      ["Siargao beachfront resort", "Resort accommodation", "₱5,000–₱9,000"]
    ]
  }
};

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

function findDestination(destination) {
  const normalized = destination.toLowerCase();
  const key = Object.keys(destinations).find(item => normalized.includes(item));
  return key ? destinations[key] : null;
}

function money(amount) {
  return "₱" + Math.round(amount).toLocaleString("en-PH");
}

function makeDaySchedule(day, places, restaurants) {
  const first = places[(day - 1) % places.length];
  const second = places[day % places.length];
  const third = places[(day + 1) % places.length];
  const restaurant = restaurants[(day - 1) % restaurants.length];

  return [
    ["7:00–8:00 AM", "Wake up and breakfast", "Eat breakfast at your hotel or a nearby café. Prepare your essentials and check the weather.", "Walking", "₱100–₱200"],
    ["8:00–9:00 AM", "Travel to the first attraction", "Use a licensed taxi, local transport or prearranged tour transfer. Confirm the fare and pickup point.", "Local transport", "Estimate; confirm locally"],
    ["9:00–11:00 AM", first[0], first[1] + ". Allow time to explore, take photographs and read visitor information. Confirm opening hours and entrance fees.", "Local transport and walking", "Verify current admission"],
    ["11:00 AM–12:00 PM", "Transfer and lunch", "Travel toward the restaurant or next activity. Allow extra time for traffic.", "Tricycle, taxi or walking", "Confirm fare"],
    ["12:00–1:00 PM", "Lunch at " + restaurant, "Enjoy a local meal. Check the menu and prices before ordering.", "Walking", "₱200–₱450"],
    ["1:00–1:30 PM", "Transfer to next stop", "Use the most practical locally available transport. Confirm your drop-off point.", "Local transport", "Confirm fare"],
    ["1:30–3:30 PM", second[0], second[1] + ". Enjoy the visit at a comfortable pace. Keep some flexibility for queues and weather.", "Local transport and walking", "Verify current admission"],
    ["3:30–5:00 PM", "Free time and rest", "Return to your hotel, take a shower, relax, swim where safe or enjoy unplanned personal time.", "Hotel or walking", "₱0"],
    ["5:00–6:30 PM", third[0], third[1] + ". Visit only if it is nearby, open and safe at this time. Otherwise enjoy the surrounding area.", "Local transport", "Confirm fare and admission"],
    ["6:30–8:00 PM", "Dinner", "Enjoy dinner at a nearby local restaurant. Ask about local specialties and check prices.", "Walking or local transport", "₱250–₱500"],
    ["8:00 PM onward", "Free time and overnight", "Return to your accommodation, prepare for the following day and rest.", "Hotel", "₱0"]
  ];
}

function buildItinerary(data) {
  const profile = findDestination(data.destination);

  const places = profile ? profile.places : [
    ["Destination town center", "Explore the central district and visitor information area"],
    ["Local cultural attraction", "Visit a locally recognized cultural or heritage attraction"],
    ["Nature or scenic attraction", "Visit a suitable nature or scenic attraction after confirming access"]
  ];

  const restaurants = profile ? profile.restaurants : [
    "a local Filipino restaurant",
    "a destination-center café",
    "a locally recommended restaurant"
  ];

  const hotels = profile ? profile.hotels : [
    ["Budget guesthouse near the town center", "Budget option", "Confirm rates"],
    ["Midrange hotel near transport", "Comfort option", "Confirm rates"],
    ["Licensed resort or hotel", "Upgrade option", "Confirm rates"]
  ];

  const days = data.days;
  const pax = data.pax;

  const perPersonDaily = data.budget
    ? data.budget / (days * pax)
    : 2200;

  const lodging = perPersonDaily * 0.32 * days * pax;
  const food = perPersonDaily * 0.25 * days * pax;
  const activities = perPersonDaily * 0.22 * days * pax;
  const transport = perPersonDaily * 0.12 * days * pax;
  const other = perPersonDaily * 0.09 * days * pax;
  const subtotal = lodging + food + activities + transport + other;
  const contingency = subtotal * 0.12;
  const total = subtotal + contingency;

  let html = `
    <div class="day-card">
      <h3>Trip overview</h3>
      <p><strong>${escapeHTML(data.origin)} → ${escapeHTML(data.destination)}</strong></p>
      <p><strong>${days} Days · ${days - 1} Nights</strong></p>
      <p>Origin: ${escapeHTML(data.origin)}</p>
      <p>Destination: ${escapeHTML(profile ? profile.name : data.destination)}</p>
      <p>Travelers: ${pax} ${pax === 1 ? "adult" : "travelers"}</p>
      <p>Travel style: ${escapeHTML(data.style)}</p>
      <p>Travel dates: ${escapeHTML(data.dates || "Not provided")}</p>
      <p>Preferences: ${escapeHTML(data.preferences || "General sightseeing and relaxation")}</p>
      <p><strong>Suggested total budget: ${money(total)} (planning estimate)</strong></p>
      <p>This itinerary organizes your trip from origin to destination and back, including accommodation suggestions, restaurants, attractions, transportation guidance, free time, schedules and estimated expenses.</p>
      <p>No bookings have been made. Flight schedules, accommodation rates, transport fares, tour availability and opening times require confirmation.</p>
    </div>

    <div class="day-card">
      <h3>1. Recommended accommodations</h3>
      <p>Consider staying in a convenient central area for the duration of your trip. This can reduce repeated packing and unnecessary transfers.</p>
      <div class="hotel-grid">
        ${hotels.map((hotel, i) => `
          <div class="hotel-card">
            <strong>${escapeHTML(hotel[0])}</strong>
            <p>${escapeHTML(hotel[1])}</p>
            <p>Indicative rate: ${escapeHTML(hotel[2])} per night</p>
            <p>For ${days - 1} nights: ${hotel[2].startsWith("₱") ? "Confirm total with property" : "Request a dated quote"}</p>
          </div>
        `).join("")}
      </div>
      <h4>My recommendation</h4>
      <p>Choose a well-reviewed private room close to restaurants and reliable transport. Confirm the final price, private bathroom, air-conditioning, check-in time, cancellation policy and tour pickup coverage directly with the property.</p>
    </div>

    <div class="day-card">
      <h3>2. Origin-to-destination transportation</h3>
      <table class="schedule-table">
        <thead><tr><th>Step</th><th>Travel arrangement</th><th>Important details</th></tr></thead>
        <tbody>
          <tr><td>1</td><td>Home to departure terminal</td><td>Use a licensed taxi, ride-hailing service or local transport. Confirm fare and pickup location.</td></tr>
          <tr><td>2</td><td>Departure terminal procedures</td><td>Allow sufficient time for check-in, baggage drop and security.</td></tr>
          <tr><td>3</td><td>Intercity or inter-island journey</td><td>Compare licensed airline, bus or ferry services. Select a schedule that matches your dates.</td></tr>
          <tr><td>4</td><td>Arrival terminal to accommodation</td><td>Arrange a hotel transfer or licensed local ride. Confirm pickup instructions and fare.</td></tr>
          <tr><td>5</td><td>Return journey</td><td>Allow for traffic, check-in time and possible delays when returning to your origin.</td></tr>
        </tbody>
      </table>
      <p><strong>Note:</strong> Exact operators, flight numbers, routes and current fares cannot be verified by this API-free template. Do not treat illustrative times or costs as confirmed bookings.</p>
    </div>
  `;

  for (let day = 1; day <= days; day++) {
    const schedule = makeDaySchedule(day, places, restaurants);

    html += `
      <div class="day-card">
        <h3>${day + 2}. DAY ${day} — ${escapeHTML(profile ? profile.name : data.destination)}</h3>
        <p><strong>Theme:</strong> Explore the destination, enjoy local food and leave time to relax.</p>
        <table class="schedule-table">
          <thead>
            <tr>
              <th>Time</th>
              <th>Step-by-step activity</th>
              <th>Specific transportation</th>
              <th>Estimated cost</th>
            </tr>
          </thead>
          <tbody>
            ${schedule.map(item => `
              <tr>
                <td>${escapeHTML(item[0])}</td>
                <td><strong>${escapeHTML(item[1])}</strong><br>${escapeHTML(item[2])}</td>
                <td>${escapeHTML(item[3])}</td>
                <td>${escapeHTML(item[4])}</td>
              </tr>
            `).join("")}
          </tbody>
        </table>
        <p><strong>Overnight:</strong> Your selected accommodation in ${escapeHTML(data.destination)}.</p>
      </div>
    `;
  }

  html += `
    <div class="day-card">
      <h3>Complete budget breakdown</h3>
      <p>Estimated expenses for ${pax} traveler(s), excluding unconfirmed long-distance tickets.</p>
      <table class="budget-table">
        <thead><tr><th>Category</th><th>Expense</th><th>Estimated cost</th></tr></thead>
        <tbody>
          <tr><td>Accommodation</td><td>${days - 1} nights</td><td>${money(lodging)}</td></tr>
          <tr><td>Food</td><td>Meals, snacks and drinks</td><td>${money(food)}</td></tr>
          <tr><td>Activities</td><td>Attractions and tours</td><td>${money(activities)}</td></tr>
          <tr><td>Local transportation</td><td>Local rides and transfers</td><td>${money(transport)}</td></tr>
          <tr><td>Other expenses</td><td>Miscellaneous</td><td>${money(other)}</td></tr>
          <tr><td>Contingency</td><td>12% allowance</td><td>${money(contingency)}</td></tr>
          <tr><td colspan="2"><strong>TOTAL ESTIMATED DESTINATION COST</strong></td><td><strong>${money(total)}</strong></td></tr>
          <tr><td colspan="2"><strong>Estimated cost per traveler</strong></td><td><strong>${money(total / pax)}</strong></td></tr>
        </tbody>
      </table>
      <p>Actual airfare, ferry tickets and long-distance ground transportation must be added using confirmed quotations for the selected dates.</p>
    </div>

    <div class="day-card">
      <h3>Booking checklist</h3>
      <ul>
        <li>Choose your travel dates and confirm transport tickets.</li>
        <li>Reserve your accommodation and confirm the full stay price.</li>
        <li>Check attraction opening hours, entry fees and booking requirements.</li>
        <li>Confirm tour pickup and drop-off arrangements.</li>
        <li>Check weather and local travel advisories.</li>
        <li>Keep identification, cash and booking confirmations accessible.</li>
      </ul>
    </div>

    <div class="day-card">
      <h3>Useful travel resources</h3>
      <ul>
        <li><a href="https://philippines.travel/" target="_blank" rel="noopener">Philippines Department of Tourism travel portal</a></li>
        <li><a href="https://www.google.com/search?q=${encodeURIComponent(data.destination + " official tourism website")}" target="_blank" rel="noopener">Destination tourism information</a></li>
        <li><a href="https://www.google.com/search?q=${encodeURIComponent(data.destination + " hotels official website")}" target="_blank" rel="noopener">Accommodation information</a></li>
        <li><a href="https://www.google.com/search?q=${encodeURIComponent(data.destination + " tours official operator")}" target="_blank" rel="noopener">Tour operator information</a></li>
      </ul>
      <p>These links are provided for checking provider information. They are not live research results.</p>
    </div>

    <div class="day-card">
      <h3>Final recommendation</h3>
      <p>Prepare approximately ${money(total)} for the estimated destination expenses, then add confirmed transportation tickets and any optional activities. Keep a separate emergency allowance.</p>
      <p>This plan is a starting itinerary. Confirm the actual travel arrangements before departure.</p>
    </div>
  `;

  return html;
}

$("themeToggle").addEventListener("click", () => {
  document.documentElement.classList.toggle("light");

  const light = document.documentElement.classList.contains("light");
  localStorage.setItem("tripease-theme", light ? "light" : "dark");
  $("themeToggle").textContent = light ? "☾ Dark mode" : "☀ Light mode";
});

if (localStorage.getItem("tripease-theme") === "light") {
  document.documentElement.classList.add("light");
  $("themeToggle").textContent = "☾ Dark mode";
}

$("tripForm").addEventListener("submit", event => {
  event.preventDefault();

  const data = {
    origin: $("origin").value.trim(),
    destination: $("destination").value.trim(),
    days: Number($("days").value),
    pax: Number($("travelers").value),
    budget: Number($("budget").value) || null,
    dates: $("dates").value.trim(),
    style: $("style").value,
    preferences: $("preferences").value.trim()
  };

  if (!data.origin || !data.destination) {
    alert("Please enter your origin and destination.");
    return;
  }

  if (!Number.isInteger(data.days) || data.days < 1 || data.days > 14 ||
      !Number.isInteger(data.pax) || data.pax < 1 || data.pax > 20) {
    alert("Please enter a valid trip duration and number of travelers.");
    return;
  }

  $("loading").classList.remove("hidden");
  $("resultPanel").classList.add("hidden");
  $("generateBtn").disabled = true;
  $("generateBtn").textContent = "Preparing itinerary...";

  try {
    const html = buildItinerary(data);

    $("itinerary").innerHTML = html;
    $("resultTitle").textContent = "TripEase Complete Travel Itinerary";
    $("resultMeta").textContent =
      `${data.origin} → ${data.destination} · ${data.days} Days · ${data.days - 1} Nights`;

    latestItinerary = $("itinerary").innerText;

    $("resultPanel").classList.remove("hidden");
  } catch (error) {
    console.error("TripEase error:", error);
    alert("Sorry, the itinerary could not be generated. Please check your trip details and try again.");
  } finally {
    $("loading").classList.add("hidden");
    $("generateBtn").disabled = false;
    $("generateBtn").innerHTML = 'Generate complete itinerary <span>↗</span>';
  }

  $("resultPanel").scrollIntoView({ behavior: "smooth" });
});

$("copyBtn").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(latestItinerary);
    $("copyBtn").textContent = "Copied ✓";
    setTimeout(() => $("copyBtn").textContent = "Copy itinerary", 1500);
  } catch {
    alert("Copy is unavailable. Please select and copy the itinerary manually.");
  }
});

$("printBtn").addEventListener("click", () => window.print());
