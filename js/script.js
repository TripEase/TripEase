
"use strict";

const $ = id => document.getElementById(id);

const fmt = amount =>
  "₱" + Math.round(amount).toLocaleString("en-PH");

const esc = value =>
  String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[char]));

/* LIGHT / DARK MODE */

$("themeToggle").addEventListener("click", () => {
  document.documentElement.classList.toggle("light");

  const light = document.documentElement.classList.contains("light");

  $("themeToggle").textContent =
    light ? "☾ Dark mode" : "☼ Light mode";
});

/* PRINT / SAVE AS PDF */

$("print").addEventListener("click", () => {
  window.print();
});

/* DESTINATION GEOCODING */

async function geocode(place) {
  const url =
    "https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q=" +
    encodeURIComponent(place);

  const response = await fetch(url);

  if (!response.ok) {
    throw new Error("Location search service is unavailable.");
  }

  const data = await response.json();

  if (!data.length) return null;

  return {
    lat: Number(data[0].lat),
    lon: Number(data[0].lon),
    name: data[0].display_name
  };
}

/* LOOK UP NAMED PLACES AROUND DESTINATION */

async function nearbyPlaces(location) {
  const query = `
    [out:json][timeout:20];
    (
      node(around:16000,${location.lat},${location.lon})
        [tourism~"attraction|museum|viewpoint|zoo|hotel|hostel|guest_house"];

      node(around:16000,${location.lat},${location.lon})
        [historic];

      node(around:16000,${location.lat},${location.lon})
        [amenity~"restaurant|cafe"];

      node(around:16000,${location.lat},${location.lon})
        [leisure~"park|nature_reserve"];
    );
    out center tags;
  `;

  const endpoints = [
    "https://overpass-api.de/api/interpreter",
    "https://overpass.kumi.systems/api/interpreter"
  ];

  for (const endpoint of endpoints) {
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded"
        },
        body: "data=" + encodeURIComponent(query)
      });

      if (!response.ok) continue;

      const data = await response.json();
      const seen = new Set();

      return (data.elements || [])
        .map(element => ({
          name: element.tags?.name,
          type:
            element.tags?.tourism ||
            element.tags?.historic ||
            element.tags?.amenity ||
            element.tags?.leisure ||
            "place",
          lat: element.lat,
          lon: element.lon,
          tags: element.tags || {}
        }))
        .filter(place => {
          if (!place.name || seen.has(place.name)) return false;
          seen.add(place.name);
          return true;
        });

    } catch (error) {
      console.warn("Map endpoint failed:", endpoint);
    }
  }

  return [];
}

/* PLACE CATEGORY */

function placeCategory(place) {
  const type = place.type;

  if (/restaurant|cafe/.test(type)) return "Meal stop";
  if (/hotel|hostel|guest_house/.test(type)) return "Accommodation";
  if (/museum|historic/.test(type)) return "Culture / heritage";
  if (/park|nature/.test(type)) return "Nature / free time";

  return "Attraction";
}

/* DAILY SCHEDULE TABLE */

function createDayRows(day, places, origin, destination) {
  const attractions = places.filter(place =>
    !/hotel|hostel|guest_house/.test(place.type)
  );

  const firstPlace =
    attractions[(day * 2 - 2) % Math.max(attractions.length, 1)];

  const secondPlace =
    attractions[(day * 2 - 1) % Math.max(attractions.length, 1)];

  const firstName =
    firstPlace?.name || "Local landmark / visitor attraction";

  const secondName =
    secondPlace?.name || "Afternoon sightseeing / guided activity";

  const firstDescription = firstPlace
    ? `Suggested named place: ${firstPlace.name}. Confirm visitor hours, entrance fee, weather and accessibility before travelling.`
    : "Select a verified attraction from the destination tourism office. Map search did not return a named attraction.";

  const secondDescription = secondPlace
    ? `Suggested named place: ${secondPlace.name}. Verify opening hours and activity availability for your travel date.`
    : "Choose a locally verified activity. Do not assume availability or operating hours.";

  return [
    [
      "07:00–08:00",
      "Wake up, prepare and have breakfast",
      "Eat before departure. Check weather, reservations, tickets and belongings.",
      "Walk / hotel breakfast",
      "₱180–350"
    ],
    [
      "08:00–10:00",
      day === 1 ? `Depart from ${origin}` : "Travel to morning destination",
      day === 1
        ? `Leave ${origin}. Allow traffic buffer and confirm your assigned terminal, airport or station.`
        : "Travel to the first stop. Confirm its address and route in a navigation app.",
      day === 1
        ? "Pre-booked transfer / ride-hailing / public transport"
        : "Taxi, tricycle, jeepney or local shuttle where available",
      "₱250–900"
    ],
    [
      "10:00–12:00",
      firstName,
      firstDescription,
      "Local ride and walking; actual distance depends on route",
      "₱0–500"
    ],
    [
      "12:00–13:00",
      "Lunch at a local restaurant",
      "Choose a restaurant near the morning stop to reduce backtracking. Check menu prices before ordering.",
      "Walk if nearby; otherwise short local ride",
      "₱250–450"
    ],
    [
      "13:00–15:00",
      secondName,
      secondDescription,
      "Local transport; allow time for parking, queues and walking",
      "₱0–800"
    ],
    [
      "15:00–16:30",
      "Coffee, rest and personal free time",
      "Unscheduled time to relax, return to lodging, recharge devices or explore nearby shops.",
      "Walk / short ride",
      "₱150–350"
    ],
    [
      "16:30–18:00",
      "Return, freshen up and leisure",
      "Keep this flexible for traffic, rain, queues or fatigue. Check safe access if visiting a sunset location.",
      "Walk / local ride",
      "₱150–400"
    ],
    [
      "18:00–19:30",
      "Dinner at a nearby restaurant",
      "Choose a suitable restaurant close to your accommodation. Check current menu, hours and dietary options.",
      "Walk / short ride",
      "₱300–600"
    ],
    [
      "19:30–21:00",
      "Free time / optional evening stroll",
      "No activity is required. Stay in populated, well-lit areas and return to accommodation safely.",
      "Walk nearby only if safe; otherwise ride",
      "₱0–250"
    ],
    [
      "21:00 onward",
      day === Number($("days").value)
        ? "Prepare for return journey"
        : "Return to accommodation and rest",
      "Confirm tomorrow's pickup, weather, reservations and transportation.",
      "Return to lodging",
      "Included / variable"
    ]
  ];
}

/* GENERATE ITINERARY */

$("planner").addEventListener("submit", async event => {
  event.preventDefault();

  const origin = $("origin").value.trim();
  const destination = $("destination").value.trim();
  const days = Number($("days").value);
  const travelers = Number($("pax").value);
  const budget = Number($("budget").value) || 0;

  const result = $("result");

  result.innerHTML = `
    <div class="empty">
      <div class="orbit">✦</div>
      <h3>Building your plan…</h3>
      <p>Searching public map data and preparing your itinerary tables.</p>
    </div>
  `;

  $("print").disabled = true;

  try {
    const [destinationLocation, originLocation] = await Promise.all([
      geocode(destination),
      geocode(origin)
    ]);

    if (!destinationLocation) {
      throw new Error(
        "Destination could not be located. Include city, province and country."
      );
    }

    const places = await nearbyPlaces(destinationLocation);

    const nights = Math.max(0, days - 1);

    /*
      Rough planning allowances only.
      These are not live travel quotes.
    */

    const accommodation = 1800 * nights * travelers;
    const meals = 1000 * days * travelers;
    const localTransport = 900 * days * travelers;
    const activities = 700 * days * travelers;
    const intercityReserve = 4000 * travelers;

    const estimatedTotal =
      accommodation +
      meals +
      localTransport +
      activities +
      intercityReserve;

    let dailyTables = "";

    for (let day = 1; day <= days; day++) {
      dailyTables += `
        <h3 class="day-title">
          Day ${day} ·
          ${day === 1
            ? "Arrival and first discovery"
            : day === days
              ? "Departure day / final exploration"
              : "Explore " + esc(destination)}
        </h3>

        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Time</th>
                <th>Activity / named stop</th>
                <th>Step-by-step notes</th>
                <th>Transportation / walking</th>
                <th>Estimated cost</th>
              </tr>
            </thead>
            <tbody>
      `;

      const rows = createDayRows(day, places, origin, destination);

      rows.forEach(row => {
        dailyTables += `
          <tr>
            <td>${esc(row[0])}</td>
            <td><strong>${esc(row[1])}</strong></td>
            <td>${esc(row[2])}</td>
            <td>${esc(row[3])}</td>
            <td>${esc(row[4])}</td>
          </tr>
        `;
      });

      dailyTables += `
            </tbody>
          </table>
        </div>
      `;
    }

    const namedPlaces = places
      .filter(place => !/hotel|hostel|guest_house/.test(place.type))
      .slice(0, 12)
      .map(place => `
        <li>
          <strong>${esc(place.name)}</strong>
          — ${esc(placeCategory(place))}
          <a
            target="_blank"
            rel="noopener"
            href="https://www.openstreetmap.org/?mlat=${place.lat}&mlon=${place.lon}">
            View map
          </a>
        </li>
      `)
      .join("");

    result.innerHTML = `
      <div class="trip-meta">
        <span class="chip">
          📍 ${esc(origin)} → ${esc(destination)}
        </span>
        <span class="chip">${days} days / ${nights} nights</span>
        <span class="chip">${travelers} traveler(s)</span>
        <span class="chip">${esc($("style").selectedOptions[0].text)}</span>
      </div>

      <div class="notice">
        <strong>Accuracy notice:</strong>
        This is a structured planning draft, not live travel-agent research.
        Public map data may not identify the best restaurants, hotels or tours.
        Air and sea fares, permits, admission, operating hours and availability
        must be verified for your actual dates. Costs are estimates, not quotes.
      </div>

      ${dailyTables}

      <section class="totals">
        <h3 class="day-title">Estimated cost breakdown · PHP</h3>

        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Expense</th>
                <th>Assumption</th>
                <th>Estimated total</th>
              </tr>
            </thead>

            <tbody>
              <tr>
                <td>Accommodation</td>
                <td>₱1,800 × ${nights} nights × ${travelers} travelers</td>
                <td>${fmt(accommodation)}</td>
              </tr>

              <tr>
                <td>Meals</td>
                <td>Approx. ₱1,000/person/day</td>
                <td>${fmt(meals)}</td>
              </tr>

              <tr>
                <td>Local transport</td>
                <td>Allowance; route-specific fares not queried</td>
                <td>${fmt(localTransport)}</td>
              </tr>

              <tr>
                <td>Activities / admission</td>
                <td>Allowance of ₱700/person/day</td>
                <td>${fmt(activities)}</td>
              </tr>

              <tr>
                <td>Intercity transport reserve</td>
                <td>Placeholder ₱4,000/person; actual fares not researched</td>
                <td>${fmt(intercityReserve)}</td>
              </tr>

              <tr class="grand">
                <td colspan="2">Estimated planning total</td>
                <td>${fmt(estimatedTotal)}</td>
              </tr>

              <tr>
                <td colspan="2">Suggested contingency (15%)</td>
                <td>${fmt(estimatedTotal * 0.15)}</td>
              </tr>

              <tr class="grand">
                <td colspan="2">Suggested amount to prepare</td>
                <td>${fmt(estimatedTotal * 1.15)}</td>
              </tr>
            </tbody>
          </table>
        </div>

        ${
          budget
            ? `<div class="notice">
                Your entered budget: ${fmt(budget)}.
                ${
                  budget >= estimatedTotal * 1.15
                    ? "It is above this rough planning estimate; verify actual prices."
                    : "It may be below the rough estimate. Recheck lodging, intercity transport and activities."
                }
              </div>`
            : ""
        }
      </section>

      <section>
        <h3 class="day-title">Named places found in public map data</h3>
        <ul>
          ${
            namedPlaces ||
            "<li>No named places returned. Check the local tourism office or map manually.</li>"
          }
        </ul>
      </section>

      <div class="stay-card">
        <strong>Accommodation recommendation</strong>
        <p>
          Search verified hotels in the destination's central area, compare
          recent guest reviews, and check rates for your dates and group size.
          This static GitHub Pages version cannot verify hotel inventory or
          current prices, so it does not fabricate a hotel quote.
        </p>

        <strong>Transportation guidance</strong>
        <p>
          ${
            originLocation
              ? "Origin location recognized: " + esc(originLocation.name) + ". "
              : ""
          }
          For long-distance travel, compare airline, ferry, bus and road options
          using live carrier information. Within town, use licensed taxi,
          ride-hailing, official tour transfers, jeepney or tricycle where
          available. Walk only short, safe and verified routes.
        </p>
      </div>
    `;

    $("subtitle").textContent =
      `Planning draft for ${destination}.`;

    $("print").disabled = false;

  } catch (error) {
    result.innerHTML = `
      <div class="notice">
        <strong>Unable to create itinerary:</strong>
        ${esc(error.message)}
        Check your internet connection or try a more specific destination.
        Public services may temporarily limit requests.
      </div>
    `;
  }
});
