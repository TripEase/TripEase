
"use strict";

const $ = id => document.getElementById(id);

let latestItinerary = "";

const destinationProfiles = {
  "puerto princesa": {
    name: "Puerto Princesa",
    places: [
      ["Puerto Princesa City Baywalk", "waterfront promenade and sunset"],
      ["Plaza Cuartel", "historic city landmark"],
      ["Immaculate Conception Cathedral", "historic cathedral"],
      ["Palawan Wildlife Rescue and Conservation Center", "wildlife conservation facility"],
      ["Mitra's Ranch", "hilltop viewpoint"],
      ["Baker's Hill", "local food and landscaped attraction"],
      ["Puerto Princesa Underground River", "guided subterranean river tour"],
      ["Honda Bay", "island-hopping area; tours depend on weather"]
    ],
    food: ["local Palawan seafood restaurant", "casual Filipino restaurant", "local bakery and café"],
    lodging: ["city-center guesthouse", "midrange hotel near the city center", "resort or beachfront accommodation"]
  },

  "cebu": {
    name: "Cebu",
    places: [
      ["Magellan's Cross", "historic landmark"],
      ["Basilica Minore del Santo Niño", "historic religious site"],
      ["Fort San Pedro", "heritage fort"],
      ["Cebu Taoist Temple", "temple and viewpoint"],
      ["Temple of Leah", "architectural attraction"],
      ["Sirao Flower Garden", "flower garden"],
      ["Mactan", "coastal area and marine activities"],
      ["Cebu heritage district", "historic streets and local culture"]
    ],
    food: ["Cebu lechon restaurant", "local Filipino eatery", "Cebu café"],
    lodging: ["Cebu City business-district hotel", "midrange city hotel", "Mactan resort"]
  },

  "bohol": {
    name: "Bohol",
    places: [
      ["Chocolate Hills viewing area", "landscape viewpoint"],
      ["Philippine Tarsier Sanctuary", "wildlife conservation visit"],
      ["Loboc River", "river scenery and activities"],
      ["Baclayon Church", "heritage church"],
      ["Panglao", "beach and resort area"],
      ["Alona Beach", "beachfront area"],
      ["Hinagdanan Cave", "limestone cave"]
    ],
    food: ["Loboc-area Filipino restaurant", "Panglao seafood restaurant", "local café"],
    lodging: ["Tagbilaran city hotel", "Panglao guesthouse", "Panglao beachfront resort"]
  },

  "boracay": {
    name: "Boracay",
    places: [
      ["White Beach", "beach and sunset"],
      ["D'Mall", "shopping and dining"],
      ["Bulabog Beach", "watersports area"],
      ["Puka Shell Beach", "scenic beach"],
      ["Willy's Rock", "shoreline landmark"],
      ["Mount Luho", "island viewpoint"],
      ["Diniwid Beach", "quieter beach area"]
    ],
    food: ["local Filipino restaurant", "beach-area seafood restaurant", "casual café"],
    lodging: ["Station 2 budget accommodation", "midrange hotel near White Beach", "Station 1 beachfront resort"]
  },

  "siargao": {
    name: "Siargao",
    places: [
      ["Cloud 9", "surfing area and boardwalk"],
      ["General Luna", "town center and dining"],
      ["Magpupungko Rock Pools", "natural tidal pools; tide-dependent"],
      ["Sugba Lagoon", "lagoon excursion; access and conditions vary"],
      ["Naked Island", "sandbar excursion"],
      ["Daku Island", "island excursion"],
      ["Coconut Road", "scenic palm-lined road"]
    ],
    food: ["General Luna Filipino restaurant", "seafood restaurant", "local café"],
    lodging: ["General Luna guesthouse", "midrange boutique hotel", "resort accommodation"]
  }
};

function findProfile(destination) {
  const d = destination.toLowerCase();
  return Object.keys(destinationProfiles)
    .find(key => d.includes(key)) || null;
}

function peso(value) {
  return "₱" + Math.round(value).toLocaleString("en-PH");
}

function safeText(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function estimateCosts(days, pax, budget, destination) {
  const isIsland = /boracay|siargao|palawan|bohol/i.test(destination);

  const dailyPerPerson = budget
    ? budget / days / pax
    : (isIsland ? 2800 : 2200);

  return {
    lodging: Math.round(dailyPerPerson * .32 * days * pax),
    food: Math.round(dailyPerPerson * .25 * days * pax),
    activities: Math.round(dailyPerPerson * .22 * days * pax),
    localTransport: Math.round(dailyPerPerson * .12 * days * pax),
    extras: Math.round(dailyPerPerson * .09 * days * pax)
  };
}

function makeSchedule(day, places, food, style) {
  const selected = places.length
    ? places[(day - 1) % places.length]
    : ["Local attraction", "Visit a locally known attraction"];

  const next = places.length
    ? places[day % places.length]
    : ["Nearby point of interest", "Explore a nearby area"];

  return [
    {
      time: "7:30 AM – 8:30 AM",
      title: "Breakfast",
      detail: "Have breakfast at your accommodation or a nearby local café. Allow time to prepare and check the day's weather."
    },
    {
      time: "8:30 AM – 9:15 AM",
      title: "Travel to the first stop",
      detail: "Use a locally available licensed taxi, ride-hailing service, public transport or pre-arranged tour transfer. Confirm the route and fare with the provider before departure."
    },
    {
      time: "9:15 AM – 11:30 AM",
      title: selected[0],
      detail: selected[1] + ". Allow time for admission, exploration, photographs and breaks. Confirm opening hours and entrance fees before visiting."
    },
    {
      time: "11:30 AM – 12:15 PM",
      title: "Transfer and lunch preparation",
      detail: "Travel toward the next dining area. Ask your accommodation or licensed local transport provider for the safest practical route and current fare."
    },
    {
      time: "12:15 PM – 1:30 PM",
      title: "Lunch",
      detail: "Try " + food[(day - 1) % food.length] + ". Choose a restaurant near the next activity to avoid unnecessary backtracking."
    },
    {
      time: "1:30 PM – 3:30 PM",
      title: next[0],
      detail: next[1] + ". Keep the afternoon flexible for weather, queues, travel delays and changing conditions."
    },
    {
      time: "3:30 PM – 5:00 PM",
      title: "Free time and rest",
      detail: "Return to your accommodation, relax, swim where safe, browse nearby shops or enjoy an unplanned activity. This period is intentionally left unscheduled."
    },
    {
      time: "5:00 PM – 6:30 PM",
      title: "Sunset and leisurely exploration",
      detail: "Enjoy a nearby public waterfront, viewpoint or town center if accessible and safe. Do not travel to remote areas after dark without reliable transport."
    },
    {
      time: "6:30 PM – 8:00 PM",
      title: "Dinner",
      detail: "Enjoy local cuisine at " + food[(day + 1) % food.length] + ". Check menu prices before ordering."
    },
    {
      time: "8:00 PM onward",
      title: "Personal time",
      detail: "Return to your lodging, prepare for tomorrow and rest. No activity is scheduled so you can enjoy the evening at your own pace."
    }
  ];
}

function createItinerary(data) {
  const profileKey = findProfile(data.destination);
  const profile = profileKey ? destinationProfiles[profileKey] : null;

  const places = profile ? profile.places : [
    ["Destination town center", "Explore the central district and visitor information area"],
    ["A locally recognized attraction", "Choose an established attraction after confirming access and operating details"],
    ["A cultural or nature site", "Visit a suitable local cultural, historical or nature attraction"]
  ];

  const food = profile ? profile.food : [
    "local Filipino restaurant",
    "well-reviewed casual restaurant in the destination center",
    "local café"
  ];

  const lodging = profile ? profile.lodging : [
    "budget guesthouse near the destination center",
    "midrange hotel close to transport and dining",
    "licensed accommodation suited to your travel party"
  ];

  const costs = estimateCosts(
    data.days,
    data.pax,
    data.budget,
    data.destination
  );

  const total = Object.values(costs).reduce((a, b) => a + b, 0);
  const arrivalAllowance = Math.round(total * .12);
  const estimatedTotal = total + arrivalAllowance;

  let html = `
    <div class="day-card">
      <h3>Trip overview</h3>
      <p><strong>From:</strong> ${safeText(data.origin)}</p>
      <p><strong>To:</strong> ${safeText(data.destination)}</p>
      <p><strong>Dates:</strong> ${safeText(data.dates || "Flexible")}</p>
      <p><strong>Travelers:</strong> ${data.pax}</p>
      <p><strong>Travel style:</strong> ${safeText(data.style)}</p>
      <p><strong>Preferences:</strong> ${safeText(data.preferences || "General sightseeing and relaxation")}</p>
      <p><strong>Planning approach:</strong> Balanced pacing, meal breaks, downtime and practical transfer buffers.</p>
    </div>

    <div class="day-card">
      <h3>Getting from your origin to the destination</h3>
      <p><strong>Departure:</strong> ${safeText(data.origin)}</p>
      <p><strong>Arrival:</strong> ${safeText(data.destination)}</p>
      <p>For inter-island or long-distance Philippine journeys, compare licensed bus, ferry and airline services according to your actual origin and destination. Select the appropriate terminal or airport, allow check-in and transfer buffers, and confirm the operator's current timetable and baggage rules.</p>
      <p>For the final transfer, arrange an accredited airport/port transfer, licensed taxi, ride-hailing service where available, or hotel transfer. Confirm the fare and pickup point before boarding.</p>
      <p><em>Exact route, operator, live fare and schedule are not automatically verified in this API-free version.</em></p>
    </div>

    <div class="day-card">
      <h3>Accommodation suggestions</h3>
      <p>Choose and compare the following accommodation types in the destination:</p>
      <ul>
        ${lodging.map(x => `<li>${safeText(x)}</li>`).join("")}
      </ul>
      <p>Prioritize verified reviews, cancellation policy, location, safety, air-conditioning, accessibility, included breakfast and transport access.</p>
      <p>Accommodation costs are included as an estimate in the budget below, not as confirmed live hotel quotes.</p>
    </div>
  `;

  for (let day = 1; day <= data.days; day++) {
    const schedule = makeSchedule(day, places, food, data.style);

    html += `
      <div class="day-card">
        <h3>Day ${day} – ${day === 1 ? "Arrival and exploration" : day === data.days ? "Leisure and departure preparation" : "Explore and enjoy"}</h3>
        ${schedule.map(item => `
          <div class="schedule-item">
            <div class="schedule-time">${safeText(item.time)}</div>
            <strong>${safeText(item.title)}</strong>
            <div class="schedule-detail">${safeText(item.detail)}</div>
          </div>
        `).join("")}
      </div>
    `;
  }

  html += `
    <div class="day-card">
      <h3>Estimated budget for ${data.pax} traveler(s)</h3>
      <p>These are planning estimates only. They are not current supplier quotes and do not include confirmed intercity tickets.</p>
      <table class="budget-table">
        <tbody>
          <tr><td>Accommodation</td><td>${peso(costs.lodging)}</td></tr>
          <tr><td>Food and drinks</td><td>${peso(costs.food)}</td></tr>
          <tr><td>Activities and entrance estimates</td><td>${peso(costs.activities)}</td></tr>
          <tr><td>Local transportation</td><td>${peso(costs.localTransport)}</td></tr>
          <tr><td>Miscellaneous</td><td>${peso(costs.extras)}</td></tr>
          <tr><td>Contingency allowance (12%)</td><td>${peso(arrivalAllowance)}</td></tr>
          <tr><td><strong>Estimated destination expenses</strong></td><td><strong>${peso(estimatedTotal)}</strong></td></tr>
          <tr><td>Estimated per traveler</td><td>${peso(estimatedTotal / data.pax)}</td></tr>
        </tbody>
      </table>
      <p>Intercity airfare, ferry or long-distance bus costs are excluded because the actual origin, travel dates and available schedules determine the fare. Add confirmed tickets to your total trip budget.</p>
    </div>

    <div class="day-card">
      <h3>Practical travel checklist</h3>
      <ul>
        <li>Confirm transport departure times, terminal details and ticket conditions.</li>
        <li>Check accommodation address, cancellation terms and check-in time.</li>
        <li>Verify attraction opening hours, entry fees and reservation requirements.</li>
        <li>Check weather advisories, sea conditions and tour cancellations.</li>
        <li>Bring valid identification, cash for small transactions and emergency contacts.</li>
        <li>Use licensed transport and agree on fares before travel.</li>
        <li>Keep the free-time blocks flexible instead of rushing between attractions.</li>
      </ul>
    </div>

    <div class="day-card">
      <h3>Useful destination research links</h3>
      <ul>
        <li><a target="_blank" rel="noopener" href="https://philippines.travel/">Philippines Department of Tourism travel portal</a></li>
        <li><a target="_blank" rel="noopener" href="https://www.google.com/search?q=${encodeURIComponent(data.destination + " official tourism attractions") }">Destination tourism information search</a></li>
        <li><a target="_blank" rel="noopener" href="https://www.google.com/search?q=${encodeURIComponent(data.destination + " official accommodation transport fares") }">Accommodation and transport provider information</a></li>
      </ul>
      <p>These are reference links for provider verification; TripEase does not claim it has fetched or validated their current content.</p>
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
    alert("Please enter both your origin and destination.");
    return;
  }

  if (data.days < 1 || data.days > 14 || data.pax < 1 || data.pax > 20) {
    alert("Please enter a valid trip duration and traveler count.");
    return;
  }

  $("loading").classList.remove("hidden");
  $("resultPanel").classList.add("hidden");
  $("generateBtn").disabled = true;
  $("generateBtn").textContent = "Creating your plan...";

  setTimeout(() => {
    const result = createItinerary(data);

    $("itinerary").innerHTML = result;
    $("resultTitle").textContent = data.destination + " Travel Itinerary";
    $("resultMeta").textContent =
      `${data.days} days · ${data.pax} traveler(s) · ${data.dates || "Flexible dates"}`;

    latestItinerary = $("itinerary").innerText;

    $("loading").classList.add("hidden");
    $("resultPanel").classList.remove("hidden");
    $("generateBtn").disabled = false;
    $("generateBtn").innerHTML = 'Create my itinerary <span>↗</span>';

    $("resultPanel").scrollIntoView({ behavior: "smooth" });
  }, 450);
});

$("copyBtn").addEventListener("click", async () => {
  if (!latestItinerary) return;

  try {
    await navigator.clipboard.writeText(latestItinerary);
    $("copyBtn").textContent = "Copied ✓";
    setTimeout(() => $("copyBtn").textContent = "Copy itinerary", 1400);
  } catch {
    alert("Copy is not supported in this browser. You can select and copy the itinerary manually.");
  }
});

$("printBtn").addEventListener("click", () => window.print());
