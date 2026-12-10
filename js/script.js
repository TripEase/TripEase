
"use strict";

document.addEventListener("DOMContentLoaded", () => {
  const $ = id => document.getElementById(id);

  const elements = {
    themeToggle: $("themeToggle"),
    destinationForm: $("destinationForm"),
    destinationInput: $("destinationInput"),
    tripForm: $("tripForm"),
    tripFormSection: $("tripFormSection"),
    emptyWorkspace: $("emptyWorkspace"),
    loadingPanel: $("loadingPanel"),
    loadingText: $("loadingText"),
    results: $("results"),
    chatMessages: $("chatMessages")
  };

  let origin = "";
  let destination = "";
  let destinationLocation = null;
  let discoveredPlaces = [];
  let lastTrip = null;
  let requestId = 0;

  const cache = new Map();

  const currencySymbols = {
    PHP: "₱", USD: "$", EUR: "€", GBP: "£", JPY: "¥", SGD: "S$"
  };

  const rates = {
    PHP: 1, USD: 0.017, EUR: 0.016, GBP: 0.013,
    JPY: 2.65, SGD: 0.023
  };

  const phpDailyGuide = 1800;

  function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;",
      '"': "&quot;", "'": "&#039;"
    })[char]);
  }

  function money(amount, currency = "PHP") {
    const converted = amount * (rates[currency] || 1);
    const symbol = currencySymbols[currency] || "";
    return `${symbol}${Math.round(converted).toLocaleString("en-US")} ${currency}`;
  }

  function addMessage(message, sender = "assistant") {
    const wrapper = document.createElement("div");
    wrapper.className = sender === "user"
      ? "message user-message"
      : "message assistant-message";

    const avatar = document.createElement("div");
    avatar.className = "message-avatar";
    avatar.textContent = sender === "user" ? "●" : "✦";

    const content = document.createElement("div");
    content.className = "message-content";

    const paragraph = document.createElement("p");
    paragraph.textContent = message;
    content.appendChild(paragraph);

    wrapper.append(avatar, content);
    elements.chatMessages.appendChild(wrapper);
    elements.chatMessages.scrollTop = elements.chatMessages.scrollHeight;
  }

  function applyTheme(theme) {
    document.body.dataset.theme = theme;
    elements.themeToggle.textContent =
      theme === "dark" ? "☀ Light mode" : "☾ Dark mode";

    elements.themeToggle.setAttribute(
      "aria-label",
      theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
    );

    try {
      localStorage.setItem("tripease-theme", theme);
    } catch (_) {}
  }

  let savedTheme = "dark";
  try {
    savedTheme = localStorage.getItem("tripease-theme") || "dark";
  } catch (_) {}

  applyTheme(savedTheme === "light" ? "light" : "dark");

  elements.themeToggle.addEventListener("click", () => {
    applyTheme(document.body.dataset.theme === "dark" ? "light" : "dark");
  });

  function parseRoute(value) {
    const separators = [
      /\s+to\s+/i,
      /\s+→\s+/,
      /\s+->\s+/,
      /\s+—\s+/,
      /\s+–\s+/
    ];

    for (const separator of separators) {
      const parts = value.split(separator);
      if (parts.length >= 2) {
        return {
          origin: parts[0].trim(),
          destination: parts.slice(1).join(" to ").trim()
        };
      }
    }

    return null;
  }

  elements.destinationForm.addEventListener("submit", event => {
    event.preventDefault();

    const route = parseRoute(elements.destinationInput.value.trim());

    if (!route || !route.origin || !route.destination) {
      addMessage(
        "Please enter both places in this format: Quezon City to Puerto Princesa, Palawan."
      );
      return;
    }

    origin = route.origin;
    destination = route.destination;

    addMessage(`${origin} → ${destination}`, "user");

    $("destinationName").textContent = `${origin} → ${destination}`;
    elements.tripFormSection.classList.remove("hidden");
    elements.emptyWorkspace.classList.add("hidden");
    elements.results.classList.add("hidden");

    $("days").focus();
  });

  $("editDestination").addEventListener("click", () => {
    elements.tripFormSection.classList.add("hidden");
    elements.emptyWorkspace.classList.remove("hidden");
    elements.destinationInput.focus();
  });

  function setLoading(message) {
    elements.loadingText.textContent = message;
    elements.loadingPanel.classList.remove("hidden");
    elements.emptyWorkspace.classList.add("hidden");
    elements.tripFormSection.classList.add("hidden");
    elements.results.classList.add("hidden");
  }

  function hideLoading() {
    elements.loadingPanel.classList.add("hidden");
  }

  async function fetchJSON(url, timeout = 14000) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeout);

    try {
      const response = await fetch(url, {
        signal: controller.signal,
        headers: { "Accept": "application/json" }
      });

      if (!response.ok) throw new Error(`Request failed: ${response.status}`);
      return await response.json();
    } finally {
      clearTimeout(timer);
    }
  }

  async function geocode(query) {
    const key = `geo:${query.toLowerCase()}`;
    if (cache.has(key)) return cache.get(key);

    const url = new URL("https://nominatim.openstreetmap.org/search");
    url.searchParams.set("q", query);
    url.searchParams.set("format", "jsonv2");
    url.searchParams.set("addressdetails", "1");
    url.searchParams.set("limit", "1");

    const results = await fetchJSON(url.toString());

    if (!results.length) {
      throw new Error(`I couldn't locate "${query}". Please check the spelling or add the province/country.`);
    }

    const location = {
      lat: Number(results[0].lat),
      lon: Number(results[0].lon),
      name: results[0].display_name,
      address: results[0].address || {}
    };

    cache.set(key, location);
    return location;
  }

  function overpassQuery(location, radius) {
    return `
      [out:json][timeout:25];
      (
        node(around:${radius},${location.lat},${location.lon})["tourism"~"attraction|museum|viewpoint|zoo|aquarium"];
        way(around:${radius},${location.lat},${location.lon})["tourism"~"attraction|museum|viewpoint|zoo|aquarium"];
        relation(around:${radius},${location.lat},${location.lon})["tourism"~"attraction|museum|viewpoint|zoo|aquarium"];

        node(around:${radius},${location.lat},${location.lon})["historic"];
        way(around:${radius},${location.lat},${location.lon})["historic"];

        node(around:${radius},${location.lat},${location.lon})["leisure"~"park|garden|nature_reserve"];
        way(around:${radius},${location.lat},${location.lon})["leisure"~"park|garden|nature_reserve"];

        node(around:${radius},${location.lat},${location.lon})["amenity"~"restaurant|cafe|fast_food"];
        way(around:${radius},${location.lat},${location.lon})["amenity"~"restaurant|cafe|fast_food"];

        node(around:${radius},${location.lat},${location.lon})["tourism"~"hotel|guest_house|hostel|motel"];
        way(around:${radius},${location.lat},${location.lon})["tourism"~"hotel|guest_house|hostel|motel"];
      );
      out center tags;
    `;
  }

  function classifyPlace(tags) {
    if (tags.amenity === "restaurant" || tags.amenity === "fast_food") return "restaurant";
    if (tags.amenity === "cafe") return "cafe";
    if (tags.tourism === "hotel" || tags.tourism === "guest_house" ||
        tags.tourism === "hostel" || tags.tourism === "motel") return "accommodation";
    if (tags.historic) return "heritage";
    if (tags.leisure === "park" || tags.leisure === "garden" ||
        tags.leisure === "nature_reserve") return "nature";
    if (tags.tourism === "museum") return "museum";
    if (tags.tourism === "viewpoint") return "viewpoint";
    return "attraction";
  }

  function normalizePlaces(data) {
    const unique = new Map();

    for (const item of data.elements || []) {
      const tags = item.tags || {};
      const name = tags.name || tags["name:en"];

      if (!name) continue;

      const lat = item.lat ?? item.center?.lat;
      const lon = item.lon ?? item.center?.lon;

      if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;

      const type = classifyPlace(tags);
      const key = `${name.toLowerCase()}-${type}`;

      if (!unique.has(key)) {
        unique.set(key, {
          name,
          type,
          lat,
          lon,
          address: [
            tags["addr:street"],
            tags["addr:suburb"],
            tags["addr:city"]
          ].filter(Boolean).join(", "),
          website: tags.website || tags["contact:website"] || "",
          phone: tags.phone || tags["contact:phone"] || ""
        });
      }
    }

    return [...unique.values()];
  }

  async function discoverPlaces(location) {
    const key = `places:${location.lat.toFixed(3)}:${location.lon.toFixed(3)}`;
    if (cache.has(key)) return cache.get(key);

    const endpoints = [
      "https://overpass-api.de/api/interpreter",
      "https://overpass.kumi.systems/api/interpreter"
    ];

    const radii = [9000, 22000, 40000];
    let places = [];

    for (const radius of radii) {
      for (const endpoint of endpoints) {
        try {
          const response = await fetch(endpoint, {
            method: "POST",
            headers: { "Content-Type": "application/x-www-form-urlencoded" },
            body: "data=" + encodeURIComponent(overpassQuery(location, radius))
          });

          if (!response.ok) continue;

          const data = await response.json();
          places = normalizePlaces(data);

          if (places.length) {
            cache.set(key, places);
            return places;
          }
        } catch (_) {
          // Try the next public Overpass endpoint.
        }
      }
    }

    cache.set(key, places);
    return places;
  }

  function distanceKm(a, b) {
    const rad = value => value * Math.PI / 180;
    const dLat = rad(b.lat - a.lat);
    const dLon = rad(b.lon - a.lon);

    const h = Math.sin(dLat / 2) ** 2 +
      Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) *
      Math.sin(dLon / 2) ** 2;

    return 6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
  }

  function mapURL(place) {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
      `${place.lat},${place.lon}`
    )}`;
  }

  function directionsURL(from, to) {
    return `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(from)}&destination=${encodeURIComponent(to)}`;
  }

  function selectPlaces(places, interests) {
    const attractions = places.filter(place =>
      !["restaurant", "cafe", "accommodation"].includes(place.type)
    );

    const restaurants = places.filter(place =>
      ["restaurant", "cafe"].includes(place.type)
    );

    const stays = places.filter(place => place.type === "accommodation");

    const preference = place => {
      let score = 0;
      const type = place.type;

      if (interests.includes("nature") && type === "nature") score += 6;
      if (interests.includes("culture") && ["heritage", "museum"].includes(type)) score += 6;
      if (interests.includes("adventure") && ["attraction", "viewpoint", "nature"].includes(type)) score += 5;
      if (interests.includes("family") && ["attraction", "nature", "museum"].includes(type)) score += 3;
      if (interests.includes("relaxation") && ["nature", "viewpoint"].includes(type)) score += 4;
      if (interests.includes("shopping") && /market|mall|shopping/i.test(place.name)) score += 6;
      if (interests.includes("romantic") && ["viewpoint", "nature"].includes(type)) score += 3;

      return score;
    };

    attractions.sort((a, b) => preference(b) - preference(a));

    return { attractions, restaurants, stays };
  }

  function orderNearby(places, start) {
    const remaining = [...places];
    const ordered = [];
    let current = start;

    while (remaining.length) {
      let nearestIndex = 0;
      let nearestDistance = Infinity;

      remaining.forEach((place, index) => {
        const distance = distanceKm(current, place);
        if (distance < nearestDistance) {
          nearestDistance = distance;
          nearestIndex = index;
        }
      });

      const next = remaining.splice(nearestIndex, 1)[0];
      ordered.push(next);
      current = next;
    }

    return ordered;
  }

  function chooseTransport(place, previous) {
    if (!place) return "Ask your accommodation to arrange a safe local ride.";

    if (previous && distanceKm(previous, place) <= 1.1) {
      return `Walk approximately ${Math.max(5, Math.round(distanceKm(previous, place) * 12))}–${Math.max(10, Math.round(distanceKm(previous, place) * 18))} minutes. Check the pedestrian route and use safe, public streets.`;
    }

    return "Take a local tricycle, jeepney, taxi, or app-based ride where available. Confirm the destination and fare before boarding. Use the map link to check the route.";
  }

  function activityDescription(place) {
    const descriptions = {
      attraction: "Explore this named attraction, follow visitor instructions, take photographs where permitted, and allow time to enjoy the site.",
      museum: "Visit the exhibits, read the displays, and learn about the destination's history and culture. Check the museum's visitor rules.",
      heritage: "Discover the site's historical or cultural significance. Respect local customs and any restricted areas.",
      nature: "Enjoy the natural surroundings, viewpoints, trails, or green spaces. Bring water and follow environmental and safety guidelines.",
      viewpoint: "Spend time enjoying the view and taking photographs. Check weather conditions and stay within marked visitor areas."
    };

    return descriptions[place.type] || "Explore this local place and check its visitor information before arriving.";
  }

  function typeLabel(type) {
    const labels = {
      attraction: "Attraction",
      museum: "Museum",
      heritage: "Heritage site",
      nature: "Nature spot",
      viewpoint: "Viewpoint",
      restaurant: "Restaurant",
      cafe: "Cafe",
      accommodation: "Accommodation"
    };

    return labels[type] || "Local place";
  }

  function getPlaceCost(place) {
    if (!place) return 0;

    const estimates = {
      attraction: 250,
      museum: 180,
      heritage: 100,
      nature: 150,
      viewpoint: 100
    };

    return estimates[place.type] || 100;
  }

  function createSchedule(data, selected) {
    const { attractions, restaurants } = selected;
    const ordered = orderNearby(attractions, destinationLocation);

    const schedules = [];
    let attractionIndex = 0;

    for (let day = 1; day <= data.days; day++) {
      const first = ordered[attractionIndex++] || null;
      const second = ordered[attractionIndex++] || null;

      const lunch = restaurants.length
        ? restaurants[(day * 2 - 2) % restaurants.length]
        : null;

      const dinner = restaurants.length
        ? restaurants[(day * 2 - 1) % restaurants.length]
        : null;

      schedules.push({
        day,
        first,
        second,
        lunch,
        dinner
      });
    }

    return schedules;
  }

  function row(time, title, description, transport, cost, place = null, free = false) {
    const link = place
      ? `<br><a href="${mapURL(place)}" target="_blank" rel="noopener noreferrer">View ${escapeHTML(place.name)} on map ↗</a>`
      : "";

    return `
      <tr class="${free ? "free-time-row" : ""}">
        <td>${escapeHTML(time)}</td>
        <td>
          <strong>${escapeHTML(title)}</strong>
          <p>${escapeHTML(description)}</p>
          ${link}
        </td>
        <td>${escapeHTML(transport)}</td>
        <td>${escapeHTML(cost)}</td>
      </tr>
    `;
  }

  function renderDay(schedule, data) {
    const first = schedule.first;
    const second = schedule.second;
    const lunch = schedule.lunch;
    const dinner = schedule.dinner;

    const firstName = first?.name || "Explore a nearby local attraction";
    const secondName = second?.name || "Flexible sightseeing and local discovery";

    const firstDistance = first
      ? distanceKm(destinationLocation, first).toFixed(1)
      : null;

    const rows = [];

    if (schedule.day === 1) {
      rows.push(row(
        "Before departure",
        `Travel from ${origin} to ${destination}`,
        "Start from your stated origin. Check your actual departure terminal, ticket, baggage allowance, check-in time, and route. For flights or long-distance journeys, book and confirm your transport in advance.",
        "Use the Google Maps route reference below to check available road routes. For flights, buses, ferries, or transfers, confirm the correct operator and terminal separately.",
        "See transport budget"
      ));
      rows.push(row(
        "Arrival",
        "Arrive and transfer to your accommodation",
        "Collect your luggage, confirm your pickup point, and travel to your accommodation. Ask the property about check-in and luggage storage.",
        "Use a licensed airport transfer, official taxi queue, hotel pickup, or confirmed local transport.",
        "₱200–₱600 allowance"
      ));
    } else {
      rows.push(row(
        "7:00–8:00 AM",
        "Breakfast and preparation",
        "Have breakfast, refill your water bottle, apply sunscreen, bring cash and identification, and check the day's weather.",
        "Walk from your accommodation if breakfast is nearby. Otherwise ask reception to arrange a local ride.",
        "₱150–₱250"
      ));
    }

    rows.push(row(
      "8:00–8:45 AM",
      `Travel to ${firstName}`,
      first
        ? `Head to ${first.name}. It is approximately ${firstDistance} km from the destination's mapped center. Check the actual route and allow extra time.`
        : "Choose a confirmed attraction close to your accommodation. TripEase did not find enough named attraction listings for this time slot.",
      chooseTransport(first, null),
      "₱50–₱250",
      first
    ));

    rows.push(row(
      "8:45–11:15 AM",
      first ? first.name : "Morning sightseeing",
      first
        ? `${activityDescription(first)} Allow around 2 to 2.5 hours for the visit, photos, and a short rest.`
        : "Use this time for a locally confirmed attraction, guided activity, or relaxed exploration. Check the venue before setting out.",
      first ? "Explore the site on foot. Follow the venue's marked paths and visitor instructions." : "Ask your accommodation or local tourism office for a verified nearby attraction.",
      first ? `${money(getPlaceCost(first), data.currency)} estimated` : "Confirm locally",
      first
    ));

    rows.push(row(
      "11:15 AM–12:45 PM",
      lunch ? `Lunch at ${lunch.name}` : "Lunch break",
      lunch
        ? `Have lunch at this mapped ${typeLabel(lunch).toLowerCase()}. Check the current menu, operating hours, and prices before ordering.`
        : "Choose a well-reviewed restaurant near your current location. Confirm it is open before walking there.",
      chooseTransport(lunch, first),
      "₱200–₱350",
      lunch
    ));

    rows.push(row(
      "12:45–1:30 PM",
      "Transfer and refresh",
      "Use the restroom, drink water, and travel to the next stop. If you feel tired, take a longer break instead of rushing.",
      chooseTransport(second, lunch),
      "₱50–₱200"
    ));

    rows.push(row(
      "1:30–3:45 PM",
      second ? second.name : "Afternoon at your own pace",
      second
        ? `${activityDescription(second)} Spend around 2 hours here. Leave enough time for the return journey.`
        : "Keep the afternoon flexible for nearby sightseeing, shopping, a cafe visit, or rest.",
      second ? chooseTransport(second, lunch) : "Walk around a safe, public area or use a local ride.",
      second ? `${money(getPlaceCost(second), data.currency)} estimated` : "₱0–₱200",
      second,
      !second
    ));

    rows.push(row(
      "3:45–5:30 PM",
      "Free time and personal break",
      "Return to your accommodation, rest, swim if facilities are available, take a shower, or enjoy time without a fixed activity. This period is intentionally left open.",
      "Walk if the accommodation is nearby and the route is safe. Otherwise arrange a local ride.",
      "₱0–₱150",
      null,
      true
    ));

    rows.push(row(
      "5:30–7:00 PM",
      dinner ? `Dinner at ${dinner.name}` : "Dinner near your accommodation",
      dinner
        ? `Enjoy dinner at this mapped restaurant. Ask about local specialties and check the menu prices before ordering.`
        : "Choose a restaurant near your accommodation. Ask your host or hotel for a current recommendation.",
      chooseTransport(dinner, second),
      "₱250–₱450",
      dinner
    ));

    rows.push(row(
      "7:00–9:00 PM",
      "Evening walk or personal time",
      "Enjoy a relaxed evening. You may visit a nearby public area, buy essentials, enjoy a dessert, or return to your accommodation early.",
      "Walk only in well-lit public areas. Use a safe local ride if the distance is too far.",
      "₱0–₱200",
      null,
      true
    ));

    if (schedule.day === data.days) {
      rows.push(row(
        "Departure day",
        "Check out and return to your place of origin",
        "Pack your belongings, check the room, settle any outstanding charges, and leave enough time to reach your departure terminal. Confirm your return ticket and transport.",
        "Use a confirmed hotel transfer, official taxi, or local transport. Check the actual return route and departure terminal.",
        "See return transport budget"
      ));
    }

    return `
      <article class="day-card">
        <div class="day-heading">
          <div class="day-badge">${String(schedule.day).padStart(2, "0")}</div>
          <div>
            <h4>Day ${schedule.day}</h4>
            <p>${schedule.day === 1 ? "Arrival and first discoveries" :
              schedule.day === data.days ? "Last discoveries and journey home" :
              "Explore, experience, and enjoy your destination"}</p>
          </div>
          <div class="day-theme">TOUR GUIDE SCHEDULE</div>
        </div>

        <div class="itinerary-table-wrap">
          <table class="itinerary-table">
            <thead>
              <tr>
                <th>Time</th>
                <th>Activity, specific place, and what to do</th>
                <th>Transportation / walking instructions</th>
                <th>Estimated cost</th>
              </tr>
            </thead>
            <tbody>${rows.join("")}</tbody>
          </table>
        </div>
        <p class="route-note">
          The schedule is a suggested sequence, not a confirmed booking. Actual journey times,
          walking routes, entrance fees, and opening hours must be checked before the trip.
        </p>
      </article>
    `;
  }

  function renderOverview(data) {
    const items = [
      ["Place of origin", origin],
      ["Destination", destination],
      ["Duration", `${data.days} days / ${Math.max(0, data.days - 1)} nights`],
      ["Travelers", `${data.travelers} people`],
      ["Travel pace", data.pace],
      ["Estimated group budget", money(data.budget, data.currency)]
    ];

    $("tripOverview").innerHTML = items.map(([label, value]) => `
      <div class="overview-item">
        <small>${escapeHTML(label)}</small>
        <strong>${escapeHTML(value)}</strong>
      </div>
    `).join("") + `
      <p class="route-note" style="grid-column:1/-1">
        <a href="${directionsURL(origin, destination)}" target="_blank" rel="noopener noreferrer">
          Open the origin-to-destination route in Google Maps ↗
        </a>
        <br>Use this link to check current route options. It does not confirm flights, ferry schedules, bus tickets, or fares.
      </p>
    `;
  }

  function renderDays(data) {
    $("dayResults").innerHTML = data.schedules
      .map(schedule => renderDay(schedule, data))
      .join("");
  }

  function renderStays(data) {
    const stays = data.accommodations.slice(0, 5);
    const container = $("stayResults");

    if (!stays.length) {
      container.innerHTML = `
        <article class="tip-card">
          <h4>No named accommodation listing found</h4>
          <p>
            The public map search did not return a named hotel or guest house.
            Search for accommodation near ${escapeHTML(destination)} and confirm
            the property, room type, total price, and availability before booking.
          </p>
          <a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent("hotels near " + destination)}" target="_blank" rel="noopener noreferrer">
            Search accommodation on Google Maps ↗
          </a>
        </article>
      `;
      return;
    }

    container.innerHTML = stays.map((place, index) => `
      <article class="tip-card">
        <h4>${index === 0 ? "Suggested option: " : "Option " + (index + 1) + ": "}${escapeHTML(place.name)}</h4>
        <p>
          This accommodation appears in a public map listing near your destination.
          Check recent guest reviews, room facilities, location, cancellation terms,
          and whether breakfast or taxes are included.
        </p>
        <span class="accommodation-rate">Planning allowance: ₱1,200–₱3,000 per room per night</span>
        <p>Estimated stay allowance: ${money(1800 * Math.max(0, data.days - 1), data.currency)} per room for ${Math.max(0, data.days - 1)} nights.</p>
        <a href="${mapURL(place)}" target="_blank" rel="noopener noreferrer">View location ↗</a>
        ${place.website ? `<br><a href="${escapeHTML(place.website)}" target="_blank" rel="noopener noreferrer">Property website ↗</a>` : ""}
        ${place.phone ? `<p>Listed phone: ${escapeHTML(place.phone)}</p>` : ""}
      </article>
    `).join("");
  }

  function calculateBudget(data) {
    const nights = Math.max(0, data.days - 1);
    const people = data.travelers;

    const rooms = Math.max(1, Math.ceil(people / 2));
    const accommodation = 1800 * nights * rooms;
    const food = 750 * data.days * people;
    const localTransport = 350 * data.days * people;
    const activities = 350 * data.days * people;
    const outboundReturn = 5000 * people;
    const airportTransfers = 800 * people;
    const contingency = Math.round(
      (accommodation + food + localTransport + activities +
       outboundReturn + airportTransfers) * 0.10
    );

    const items = [
      ["Long-distance transportation (round trip allowance)", outboundReturn],
      ["Airport / terminal transfers", airportTransfers],
      [`Accommodation (${rooms} room(s) × ${nights} night(s))`, accommodation],
      ["Meals and drinking water", food],
      ["Local transportation", localTransport],
      ["Activities and entrance-fee allowance", activities],
      ["Emergency and miscellaneous buffer", contingency]
    ];

    const total = items.reduce((sum, item) => sum + item[1], 0);

    return { items, total };
  }

  function renderBudget(data) {
    const budget = calculateBudget(data);
    data.costBreakdown = budget.items;
    data.budget = budget.total;

    $("budgetResults").innerHTML = budget.items.map(([label, amount]) => `
      <div class="budget-item">
        <span>${escapeHTML(label)}</span>
        <strong>${money(amount, data.currency)}</strong>
      </div>
    `).join("") + `
      <div class="budget-item total">
        <span>GRAND TOTAL · ${data.travelers} traveler(s) · ${data.days} days</span>
        <strong>${money(budget.total, data.currency)}</strong>
      </div>
      <div class="budget-item">
        <span>Suggested additional safety allowance</span>
        <strong>${money(budget.total * 0.10, data.currency)}</strong>
      </div>
    `;

    $("budgetNote").textContent =
      "These are general planning allowances, not live quotes. The long-distance transport allowance is a placeholder and may be too low or too high depending on your origin, destination, dates, airline, bus or ferry operator, and booking time. Accommodation assumes two people per room. Get actual quotes before relying on this total.";
  }

  function renderTips(data) {
    const tips = [
      [
        "Confirm your transportation",
        "Check the exact departure terminal, operator, ticket, luggage rules, transfer point, and return journey before travelling."
      ],
      [
        "Confirm accommodation",
        "Contact the property directly to verify room availability, nightly rate, taxes, check-in time, and cancellation rules."
      ],
      [
        "Check every attraction",
        "Confirm opening hours, admission fees, weather restrictions, tour availability, and visitor requirements."
      ],
      [
        "Keep a cash allowance",
        "Some local transport operators, small restaurants, and community attractions may not accept cards."
      ],
      [
        "Use safe walking routes",
        "Walk only where there are safe pedestrian routes. Avoid isolated areas and use a trusted local ride when needed."
      ],
      [
        "Leave room for rest",
        "Do not feel pressured to complete every activity. Use free-time periods to rest, eat, or adjust for delays."
      ]
    ];

    $("travelTips").innerHTML = tips.map(([title, description]) => `
      <article class="tip-card">
        <h4>${escapeHTML(title)}</h4>
        <p>${escapeHTML(description)}</p>
      </article>
    `).join("");
  }

  function getInterests() {
    return [...document.querySelectorAll('input[name="interest"]:checked')]
      .map(input => input.value);
  }

  elements.tripForm.addEventListener("submit", async event => {
    event.preventDefault();

    const data = {
      days: Math.min(21, Math.max(1, Number($("days").value) || 1)),
      travelers: Math.min(20, Math.max(1, Number($("travelers").value) || 1)),
      requestedBudget: Number($("budget").value) || 0,
      currency: $("currency").value,
      interests: getInterests(),
      pace: $("pace").selectedOptions[0].textContent
    };

    const currentRequest = ++requestId;

    try {
      setLoading("Locating your destination...");
      destinationLocation = await geocode(destination);

      if (currentRequest !== requestId) return;

      setLoading("Searching for named attractions, restaurants, and accommodation...");
      discoveredPlaces = await discoverPlaces(destinationLocation);

      if (currentRequest !== requestId) return;

      const selected = selectPlaces(discoveredPlaces, data.interests);
      const schedules = createSchedule(data, selected);

      const finalData = {
        ...data,
        schedules,
        accommodations: selected.stays
      };

      if (!selected.attractions.length) {
        addMessage(
          "I found the destination, but the public map search returned no named attractions. The itinerary will include flexible sightseeing periods. Please check with the local tourism office for verified places."
        );
      }

      renderOverview(finalData);
      renderDays(finalData);
      renderStays(finalData);
      renderBudget(finalData);
      renderTips(finalData);

      $("resultTitle").textContent = `${destination} Travel Itinerary`;
      $("resultSubtitle").textContent =
        `${origin} → ${destination} · ${data.days} days · ${data.travelers} traveler(s)`;

      lastTrip = finalData;

      hideLoading();
      elements.results.classList.remove("hidden");

      elements.results.scrollIntoView({
        behavior: "smooth",
        block: "start"
      });

      addMessage(
        `Your ${data.days}-day travel plan for ${destination} is ready. I have organized the schedule, named places found in public listings, accommodation suggestions, free time, and estimated expenses. Please review the estimates before booking.`
      );

    } catch (error) {
      hideLoading();
      elements.tripFormSection.classList.remove("hidden");
      addMessage(
        error.message || "I couldn't complete the destination search. Please try again in a moment."
      );
    }
  });

  $("downloadButton").addEventListener("click", () => {
    window.print();
  });

  function resetTrip() {
    requestId++;
    origin = "";
    destination = "";
    destinationLocation = null;
    discoveredPlaces = [];
    lastTrip = null;

    elements.destinationInput.value = "";
    elements.tripForm.reset();
    $("days").value = 4;
    $("travelers").value = 1;

    elements.tripFormSection.classList.add("hidden");
    elements.loadingPanel.classList.add("hidden");
    elements.results.classList.add("hidden");
    elements.emptyWorkspace.classList.remove("hidden");

    addMessage("Let's plan another trip! Where are you coming from, and where would you like to go?");
    elements.destinationInput.focus();
  }

  $("resetButton").addEventListener("click", resetTrip);
  $("newPlanButton").addEventListener("click", resetTrip);
});
