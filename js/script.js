
"use strict";

document.addEventListener("DOMContentLoaded", () => {
  const $ = id => document.getElementById(id);

  const destinationForm = $("destinationForm");
  const destinationInput = $("destinationInput");
  const tripForm = $("tripForm");
  const tripFormSection = $("tripFormSection");
  const emptyWorkspace = $("emptyWorkspace");
  const loadingPanel = $("loadingPanel");
  const results = $("results");

  let origin = "";
  let destination = "";
  let destinationLocation = null;
  let lastTrip = null;
  let requestNumber = 0;

  const currencySymbols = {
    PHP: "₱", USD: "$", EUR: "€", GBP: "£", JPY: "¥",
    SGD: "S$", AUD: "A$", CAD: "C$", INR: "₹", THB: "฿"
  };

  const dailyRates = {
    PHP: 2500, USD: 50, EUR: 46, GBP: 40, JPY: 7500,
    SGD: 67, AUD: 78, CAD: 69, INR: 4200, THB: 1750
  };

  const categoryLabels = {
    attraction: "Attraction",
    museum: "Museum",
    heritage: "Heritage site",
    nature: "Nature destination",
    restaurant: "Restaurant",
    cafe: "Cafe",
    accommodation: "Accommodation",
    shopping: "Shopping area"
  };

  // ---------------- THEME ----------------

  const themeToggle = $("themeToggle");

  function setTheme(theme) {
    document.body.dataset.theme = theme;
    themeToggle.textContent = theme === "dark" ? "☀ Light mode" : "☾ Dark mode";
    themeToggle.setAttribute(
      "aria-label",
      theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
    );

    try {
      localStorage.setItem("tripease-theme", theme);
    } catch {}
  }

  let savedTheme = "dark";

  try {
    savedTheme = localStorage.getItem("tripease-theme") || "dark";
  } catch {}

  setTheme(savedTheme === "light" ? "light" : "dark");

  themeToggle.addEventListener("click", () => {
    setTheme(document.body.dataset.theme === "dark" ? "light" : "dark");
  });

  // ---------------- CHAT ----------------

  function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    })[character]);
  }

  function addMessage(message, sender = "assistant") {
    const wrapper = document.createElement("div");
    wrapper.className = sender === "user"
      ? "message user-message"
      : "message assistant-message";

    if (sender === "assistant") {
      wrapper.innerHTML = `
        <div class="message-avatar">✦</div>
        <div class="message-content">${message}</div>
      `;
    } else {
      wrapper.innerHTML = `
        <div class="message-content"><p>${escapeHTML(message)}</p></div>
      `;
    }

    $("chatMessages").appendChild(wrapper);
    $("chatMessages").scrollTop = $("chatMessages").scrollHeight;
  }

  function parseRoute(value) {
    const cleaned = value.trim();
    const separators = [
      /\s*→\s*/,
      /\s*->\s*/,
      /\s+to\s+/i,
      /\s+-\s+/
    ];

    for (const separator of separators) {
      const parts = cleaned.split(separator);
      if (parts.length >= 2) {
        return {
          origin: parts[0].trim(),
          destination: parts.slice(1).join(" ").trim()
        };
      }
    }

    return null;
  }

  destinationForm.addEventListener("submit", event => {
    event.preventDefault();

    const route = parseRoute(destinationInput.value);

    if (!route || !route.origin || !route.destination) {
      addMessage("Please enter both your place of origin and destination. Example: Quezon City → Puerto Princesa, Palawan.");
      return;
    }

    origin = route.origin;
    destination = route.destination;

    addMessage(`${origin} → ${destination}`, "user");

    $("destinationName").textContent = destination;
    tripFormSection.classList.remove("hidden");
    emptyWorkspace.classList.add("hidden");

    addMessage(
      `<p>Wonderful choice! Your journey will begin in <strong>${escapeHTML(origin)}</strong> and end in <strong>${escapeHTML(destination)}</strong>.</p>
       <p>Before I prepare your itinerary, please enter your travel duration, number of travelers, budget, and preferred experiences in the trip workspace.</p>`
    );

    destinationInput.value = "";
  });

  $("editDestination").addEventListener("click", () => {
    tripFormSection.classList.add("hidden");
    emptyWorkspace.classList.remove("hidden");
    destinationInput.focus();
  });

  // ---------------- HELPERS ----------------

  function money(value, currency) {
    const symbol = currencySymbols[currency] || "";
    return `${symbol}${Math.round(value).toLocaleString("en-US")}`;
  }

  function safeMapLink(place) {
    if (!place || !Number.isFinite(Number(place.lat)) || !Number.isFinite(Number(place.lon))) {
      return "";
    }

    return `https://www.openstreetmap.org/?mlat=${encodeURIComponent(place.lat)}&mlon=${encodeURIComponent(place.lon)}#map=16/${encodeURIComponent(place.lat)}/${encodeURIComponent(place.lon)}`;
  }

  function googleDirections(from, to, mode = "driving") {
    return `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(from)}&destination=${encodeURIComponent(to)}&travelmode=${encodeURIComponent(mode)}`;
  }

  function distanceKm(a, b) {
    const rad = value => value * Math.PI / 180;
    const dLat = rad(b.lat - a.lat);
    const dLon = rad(b.lon - a.lon);
    const lat1 = rad(a.lat);
    const lat2 = rad(b.lat);

    const h = Math.sin(dLat / 2) ** 2 +
      Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;

    return 6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
  }

  function formatDistance(km) {
    if (km < 1) return `${Math.round(km * 1000)} m`;
    return `${km.toFixed(1)} km`;
  }

  function showLoading(message) {
    loadingPanel.classList.remove("hidden");
    $("loadingText").textContent = message;
    tripFormSection.classList.add("hidden");
    emptyWorkspace.classList.add("hidden");
    results.classList.add("hidden");
  }

  function updateLoading(message) {
    $("loadingText").textContent = message;
  }

  function readForm() {
    const currency = $("currency").value;
    const days = Math.max(1, Math.min(21, Number($("days").value) || 1));
    const travelers = Math.max(1, Math.min(20, Number($("travelers").value) || 1));
    const budget = Number($("budget").value) || 0;
    const interests = [...document.querySelectorAll('input[name="interest"]:checked')]
      .map(input => input.value);

    return {
      currency,
      days,
      travelers,
      budget,
      interests,
      accessibility: $("accessibility").value
    };
  }

  // ---------------- PUBLIC PLACE SEARCH ----------------

  async function geocodePlace(query) {
    const url = new URL("https://nominatim.openstreetmap.org/search");
    url.searchParams.set("q", query);
    url.searchParams.set("format", "jsonv2");
    url.searchParams.set("addressdetails", "1");
    url.searchParams.set("limit", "1");

    const response = await fetch(url.toString(), {
      headers: { "Accept": "application/json" }
    });

    if (!response.ok) throw new Error("The location search service is unavailable.");

    const data = await response.json();

    if (!data.length) {
      throw new Error(`I could not locate "${query}". Please check the spelling and try again.`);
    }

    return {
      lat: Number(data[0].lat),
      lon: Number(data[0].lon),
      displayName: data[0].display_name,
      address: data[0].address || {}
    };
  }

  async function searchNearbyPlaces(location) {
    const query = `
      [out:json][timeout:25];
      (
        node["tourism"~"attraction|museum|viewpoint|zoo|theme_park"](around:12000,${location.lat},${location.lon});
        way["tourism"~"attraction|museum|viewpoint|zoo|theme_park"](around:12000,${location.lat},${location.lon});
        relation["tourism"~"attraction|museum|viewpoint|zoo|theme_park"](around:12000,${location.lat},${location.lon});

        node["historic"](around:12000,${location.lat},${location.lon});
        way["historic"](around:12000,${location.lat},${location.lon});

        node["leisure"~"park|garden|nature_reserve"](around:12000,${location.lat},${location.lon});
        way["leisure"~"park|garden|nature_reserve"](around:12000,${location.lat},${location.lon});

        node["amenity"~"restaurant|cafe|fast_food"](around:12000,${location.lat},${location.lon});
        way["amenity"~"restaurant|cafe|fast_food"](around:12000,${location.lat},${location.lon});

        node["tourism"~"hotel|guest_house|hostel|motel|resort"](around:12000,${location.lat},${location.lon});
        way["tourism"~"hotel|guest_house|hostel|motel|resort"](around:12000,${location.lat},${location.lon});

        node["shop"~"mall|department_store|supermarket"](around:12000,${location.lat},${location.lon});
        way["shop"~"mall|department_store|supermarket"](around:12000,${location.lat},${location.lon});
      );
      out center tags;
    `;

    const endpoints = [
      "https://overpass-api.de/api/interpreter",
      "https://overpass.kumi.systems/api/interpreter"
    ];

    let response;

    for (const endpoint of endpoints) {
      try {
        response = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "text/plain;charset=UTF-8" },
          body: query
        });

        if (response.ok) break;
      } catch {}
    }

    if (!response || !response.ok) {
      throw new Error("The public place directory is temporarily unavailable. Please try again later.");
    }

    const data = await response.json();
    const found = [];

    for (const item of data.elements || []) {
      const tags = item.tags || {};
      const name = tags.name || tags["name:en"];

      if (!name) continue;

      const point = item.center || item;

      if (!Number.isFinite(Number(point.lat)) || !Number.isFinite(Number(point.lon))) continue;

      let type = "attraction";

      if (tags.amenity === "restaurant" || tags.amenity === "fast_food") type = "restaurant";
      else if (tags.amenity === "cafe") type = "cafe";
      else if (tags.tourism === "hotel" || tags.tourism === "guest_house" ||
               tags.tourism === "hostel" || tags.tourism === "motel" ||
               tags.tourism === "resort") type = "accommodation";
      else if (tags.tourism === "museum") type = "museum";
      else if (tags.historic) type = "heritage";
      else if (tags.leisure || tags.natural) type = "nature";
      else if (tags.shop) type = "shopping";

      found.push({
        name,
        type,
        lat: Number(point.lat),
        lon: Number(point.lon),
        address: [
          tags["addr:street"],
          tags["addr:suburb"],
          tags["addr:city"]
        ].filter(Boolean).join(", "),
        website: tags.website || tags["contact:website"] || "",
        phone: tags.phone || tags["contact:phone"] || "",
        cuisine: tags.cuisine || ""
      });
    }

    const unique = new Map();

    found.forEach(place => {
      const key = `${place.name.toLowerCase()}-${place.type}`;
      if (!unique.has(key)) unique.set(key, place);
    });

    return [...unique.values()];
  }

  // ---------------- SELECT PLACES ----------------

  function rankPlaces(places, interests) {
    const attractions = places.filter(place =>
      ["attraction", "museum", "heritage", "nature", "shopping"].includes(place.type)
    );

    function score(place) {
      let points = 0;

      if (interests.includes("nature") && place.type === "nature") points += 6;
      if (interests.includes("culture") && ["heritage", "museum"].includes(place.type)) points += 6;
      if (interests.includes("adventure") && ["nature", "attraction"].includes(place.type)) points += 4;
      if (interests.includes("shopping") && place.type === "shopping") points += 6;
      if (interests.includes("relaxation") && place.type === "nature") points += 3;
      if (interests.includes("family") && ["nature", "attraction", "museum"].includes(place.type)) points += 3;
      if (interests.includes("romantic") && ["nature", "attraction"].includes(place.type)) points += 3;

      return points;
    }

    return attractions.sort((a, b) => score(b) - score(a));
  }

  function nearestPlace(pool, from) {
    if (!pool.length) return null;

    let bestIndex = 0;
    let bestDistance = Infinity;

    pool.forEach((place, index) => {
      const distance = distanceKm(from, place);

      if (distance < bestDistance) {
        bestDistance = distance;
        bestIndex = index;
      }
    });

    return pool.splice(bestIndex, 1)[0];
  }

  function placeDescription(place) {
    const descriptions = {
      attraction: "Explore this named attraction, take photographs, and allow time to enjoy the surroundings. Follow the venue's visitor rules.",
      museum: "Visit the exhibits and learn about the destination's history, culture, and local stories.",
      heritage: "Discover the site's historical or cultural significance. Be respectful of the site and follow visitor guidelines.",
      nature: "Enjoy the natural surroundings, scenery, and fresh air. Follow local safety and environmental instructions.",
      shopping: "Explore the shops and look for local products, souvenirs, and useful travel items.",
      restaurant: "Enjoy a meal at this named food establishment. Check its current menu, opening hours, and prices before ordering.",
      cafe: "Take a break at this named cafe. Check its current menu and operating hours."
    };

    return descriptions[place.type] || "Visit this named local place and confirm visitor information before travelling.";
  }

  function createSchedule(data, places) {
    const attractionPool = rankPlaces(places, data.interests);
    const foodPlaces = places.filter(place => ["restaurant", "cafe"].includes(place.type));
    const stays = places.filter(place => place.type === "accommodation");

    const remaining = [...attractionPool];
    const days = [];

    for (let index = 0; index < data.days; index++) {
      const first = nearestPlace(remaining, destinationLocation);
      const second = nearestPlace(remaining, first || destinationLocation);

      const lunch = foodPlaces[index % Math.max(foodPlaces.length, 1)] || null;
      const dinner = foodPlaces[(index + 1) % Math.max(foodPlaces.length, 1)] || null;

      days.push({
        number: index + 1,
        first,
        second,
        lunch,
        dinner
      });
    }

    return { days, stays };
  }

  // ---------------- TRANSPORT AND ESTIMATES ----------------

  function localTransport(from, to) {
    if (!from || !to) {
      return "Ask your accommodation or local tourism desk for the safest available local transport. Confirm the fare before boarding.";
    }

    const distance = distanceKm(from, to);

    if (distance <= 1) {
      return `Walk approximately ${formatDistance(distance)}. Use the pedestrian route shown on the map and avoid unsafe roads.`;
    }

    if (distance <= 4) {
      return `Take a local tricycle or walk if comfortable. Approximate distance: ${formatDistance(distance)}. Confirm the fare with the driver before boarding.`;
    }

    return `Use a local tricycle, jeepney, taxi, or app-based ride if available. Approximate distance: ${formatDistance(distance)}. Confirm the route and fare before departure.`;
  }

  function estimateAdmission(place) {
    if (!place) return 0;

    const estimates = {
      attraction: 200,
      museum: 150,
      heritage: 100,
      nature: 150,
      shopping: 0
    };

    return estimates[place.type] ?? 150;
  }

  function estimateFood(place, meal) {
    if (!place) return meal === "breakfast" ? 180 : 280;
    return place.type === "cafe" ? 220 : 300;
  }

  function getTransportBudget(data) {
    // This is a planning allowance, not a live fare quotation.
    const perTraveler = Math.max(500, data.days * 350);
    return perTraveler * data.travelers;
  }

  function getAccommodationBudget(data) {
    // Basic-to-midrange planning allowance per room per night.
    const nights = Math.max(0, data.days - 1);
    const rooms = Math.ceil(data.travelers / 2);
    return nights * rooms * 1800;
  }

  function getFlightOrLongDistanceBudget(data) {
    const isPhilippines = /philippines|palawan|cebu|bohol|boracay|siargao|puerto princesa/i.test(destination);
    if (!isPhilippines) return 0;

    const isMetroManila = /quezon city|manila|caloocan|makati|pasig|taguig|parañaque|paranaque/i.test(origin);

    // General allowance for a domestic return flight from Metro Manila.
    // This is deliberately labeled as an estimate, not an available fare.
    if (isMetroManila) return 7000 * data.travelers;

    return 5000 * data.travelers;
  }

  function getFoodBudget(data, schedule) {
    let total = 0;

    schedule.forEach(day => {
      total += estimateFood(day.lunch, "lunch");
      total += estimateFood(day.dinner, "dinner");
      total += 180;
    });

    return total * data.travelers;
  }

  function getActivityBudget(data, schedule) {
    let total = 0;

    schedule.forEach(day => {
      total += estimateAdmission(day.first);
      total += estimateAdmission(day.second);
    });

    return total * data.travelers;
  }

  // ---------------- ITINERARY TABLE ----------------

  function activityRow(time, title, description, transport, cost, place = null, free = false) {
    const link = place
      ? `<br><a href="${safeMapLink(place)}" target="_blank" rel="noopener noreferrer">View map location ↗</a>`
      : "";

    return `
      <tr class="${free ? "free-time-row" : ""}">
        <td>${escapeHTML(time)}</td>
        <td>
          <strong>${escapeHTML(title)}</strong>
          <br>${escapeHTML(description)}
          ${link}
        </td>
        <td>${escapeHTML(transport)}</td>
        <td>${escapeHTML(cost)}</td>
      </tr>
    `;
  }

  function renderDay(day, data) {
    const first = day.first;
    const second = day.second;
    const lunch = day.lunch;
    const dinner = day.dinner;

    const firstName = first ? first.name : "Flexible local sightseeing";
    const secondName = second ? second.name : "Free time and local exploration";

    const rows = [];

    if (day.number === 1) {
      rows.push(activityRow(
        "Before departure",
        "Prepare for your journey",
        `Check your tickets, identification, booking confirmations, luggage, and departure terminal before leaving ${origin}.`,
        "Travel from your home to the departure terminal. Use a verified taxi, app-based ride, or public transport. Check the route before leaving.",
        "Fare depends on origin"
      ));

      rows.push(activityRow(
        "Travel period",
        `Journey from ${origin} to ${destination}`,
        "Follow the confirmed transport itinerary. If your trip requires a flight, ferry, or bus connection, verify the operator, terminal, departure time, baggage rules, and ticket details.",
        "Use the actual airline, bus, ferry, or other operator shown on your confirmed ticket. TripEase does not book or verify seats.",
        "Ticket not included unless quoted"
      ));

      rows.push(activityRow(
        "Arrival + 1 hour",
        "Arrive and transfer to your accommodation",
        "Collect your belongings, check your arrival point, and contact your accommodation to confirm check-in arrangements.",
        "Use the property's recommended airport, seaport, or bus-terminal transfer. Confirm the fare before boarding.",
        "₱200–₱600 estimated"
      ));

      rows.push(activityRow(
        "Check-in period",
        "Check in and settle into your room",
        "Present your booking confirmation and identification. Store valuables safely, unpack essentials, and take a short rest.",
        "Walk inside the property.",
        "Accommodation budgeted separately"
      ));
    } else {
      rows.push(activityRow(
        "7:00–8:00 AM",
        "Breakfast and preparation",
        "Have breakfast, refill your water, apply sunscreen, check the weather, and bring cash, identification, and any required tickets.",
        "Walk from your accommodation to a nearby breakfast place. Ask reception for a safe walking route.",
        "₱150–₱250 per person"
      ));
    }

    if (first) {
      rows.push(activityRow(
        "8:00–8:45 AM",
        `Travel to ${first.name}`,
        `Leave enough time for traffic and locating the entrance. Approximate straight-line distance from the destination center: ${formatDistance(distanceKm(destinationLocation, first))}.`,
        localTransport(destinationLocation, first),
        "₱50–₱250 estimated"
      ));

      rows.push(activityRow(
        "8:45–11:00 AM",
        first.name,
        `${placeDescription(first)} Allow around 2 hours for your visit, photographs, and a short rest. Check admission requirements before entering.`,
        "Stay at the venue. Follow staff directions and marked visitor paths.",
        `${money(estimateAdmission(first), data.currency)} estimated entrance`,
        first
      ));
    } else {
      rows.push(activityRow(
        "8:00–11:00 AM",
        "Morning exploration",
        "Choose a visitor attraction confirmed by the local tourism office or your accommodation. TripEase did not find a named attraction listing for this time slot.",
        "Ask for a verified local route. Do not travel to an unconfirmed location.",
        "Confirm locally"
      ));
    }

    rows.push(activityRow(
      "11:00 AM–12:30 PM",
      lunch ? `Lunch at ${lunch.name}` : "Lunch break",
      lunch
        ? `${placeDescription(lunch)} Check the current menu, serving hours, and prices.`
        : "Choose a well-reviewed restaurant near your current location and confirm it is open.",
      lunch ? localTransport(first || destinationLocation, lunch) : "Walk only if the restaurant is nearby and the pedestrian route is safe.",
      `${money(estimateFood(lunch, "lunch"), data.currency)} per person`,
      lunch
    ));

    if (second) {
      rows.push(activityRow(
        "12:30–1:15 PM",
        `Travel to ${second.name}`,
        "Allow time for traffic, parking, or waiting for a local ride. Keep drinking water with you.",
        localTransport(lunch || first || destinationLocation, second),
        "₱50–₱250 estimated"
      ));

      rows.push(activityRow(
        "1:15–3:30 PM",
        second.name,
        `${placeDescription(second)} Spend time exploring at a comfortable pace. Take breaks and follow all local visitor instructions.`,
        "Stay within the attraction and use marked visitor paths.",
        `${money(estimateAdmission(second), data.currency)} estimated entrance`,
        second
      ));
    } else {
      rows.push(activityRow(
        "12:30–3:30 PM",
        "Afternoon at your own pace",
        "Use this period for a nearby attraction, local shopping, a scenic stop, or a longer rest. Confirm any new place before travelling.",
        "Walk only if the route is safe and nearby. Otherwise arrange local transport.",
        "Depends on chosen activity",
        null,
        true
      ));
    }

    rows.push(activityRow(
      "3:30–5:00 PM",
      "Free time and personal break",
      "Return to your accommodation, rest, take a shower, swim if your property has a pool, or enjoy some quiet time. This period is intentionally left open so you do not have to rush.",
      "Walk back if nearby and safe. Otherwise take a local tricycle, taxi, or other verified transport.",
      "₱0–₱200 estimated",
      null,
      true
    ));

    rows.push(activityRow(
      "5:00–6:00 PM",
      "Freshen up and prepare for the evening",
      "Change clothes, charge your phone, check the weather, and decide whether you want to go out for dinner or stay near your accommodation.",
      "Walk inside your accommodation.",
      "₱0",
      null,
      true
    ));

    rows.push(activityRow(
      "6:00–7:30 PM",
      dinner ? `Dinner at ${dinner.name}` : "Dinner near your accommodation",
      dinner
        ? `${placeDescription(dinner)} Enjoy a relaxed meal and check the restaurant's current menu and prices.`
        : "Choose a restaurant close to your accommodation. Ask staff for a recommended, safe option.",
      dinner ? localTransport(second || destinationLocation, dinner) : "Walk if nearby or use a local ride.",
      `${money(estimateFood(dinner, "dinner"), data.currency)} per person`,
      dinner
    ));

    rows.push(activityRow(
      "7:30–9:00 PM",
      "Evening free time",
      "Enjoy a short walk in a well-lit public area, browse local shops, buy essentials, or return to your accommodation early. Keep your belongings secure.",
      "Walk only in safe, populated areas. Use verified transport if travelling farther.",
      "₱0–₱200 estimated",
      null,
      true
    ));

    if (day.number === data.days) {
      rows.push(activityRow(
        "Before check-out",
        "Pack and prepare for your return journey",
        "Check your room carefully, settle any outstanding charges, confirm your transport pickup, and keep your travel documents accessible.",
        "Follow your confirmed transfer arrangement to the departure terminal.",
        "Transfer fare estimated separately"
      ));

      rows.push(activityRow(
        "Return journey",
        `Travel from ${destination} back to ${origin}`,
        "Follow your confirmed return ticket and allow extra time for check-in, terminal procedures, traffic, and connections.",
        "Use the operator and transport mode on your actual return ticket.",
        "Return ticket allowance included in transport estimate"
      ));
    }

    return `
      <article class="day-card">
        <div class="day-heading">
          <div class="day-badge">${String(day.number).padStart(2, "0")}</div>
          <div>
            <h4>Day ${day.number}</h4>
            <p>${day.number === 1 ? "Departure, arrival, and first discoveries" : day.number === data.days ? "Final exploration and return journey" : "Explore, experience, and enjoy your destination"}</p>
          </div>
          <div class="day-theme">GUIDED DAILY PLAN</div>
        </div>

        <div class="itinerary-table-wrap">
          <table class="itinerary-table">
            <thead>
              <tr>
                <th>Time</th>
                <th>Activity / specific place and guide</th>
                <th>Transportation / walking instructions</th>
                <th>Estimated cost</th>
              </tr>
            </thead>
            <tbody>${rows.join("")}</tbody>
          </table>
        </div>

        <p class="route-note">
          Places are based on public geographic listings. Distances shown are approximate
          straight-line distances, not walking or road distances. Open the map link and
          check the actual route before travelling. Costs are estimates.
        </p>
      </article>
    `;
  }

  // ---------------- ACCOMMODATION ----------------

  function renderAccommodation(stays, data) {
    const container = $("stayResults");

    if (!stays.length) {
      container.innerHTML = `
        <article class="tip-card">
          <h4>No named accommodation listing found</h4>
          <p>
            TripEase could not find a named hotel or guest house in its public
            map search. Search for accommodation near the town center or main
            transport terminal. Compare guest reviews, room facilities, safety,
            cancellation rules, and distance to your planned attractions.
          </p>
          <p class="accommodation-rate">Planning allowance: ₱1,200–₱3,000 per room per night. Not a live quote.</p>
          <a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent("hotels in " + destination)}" target="_blank" rel="noopener noreferrer">Search nearby accommodation ↗</a>
        </article>
      `;
      return;
    }

    const selected = stays.slice(0, 6);

    container.innerHTML = selected.map((place, index) => {
      const nightly = index === 0 ? 1800 : index === 1 ? 2200 : 2600;
      const nights = Math.max(0, data.days - 1);
      const rooms = Math.ceil(data.travelers / 2);

      return `
        <article class="tip-card">
          <h4>${index === 0 ? "Suggested option" : "Alternative option"}: ${escapeHTML(place.name)}</h4>
          <p>
            This property appears as an accommodation listing in the public map directory.
            Contact the property directly to confirm its exact address, room type,
            facilities, check-in policy, availability, and current rate.
          </p>
          ${place.address ? `<p><strong>Listed address:</strong> ${escapeHTML(place.address)}</p>` : ""}
          <p class="accommodation-rate">
            Planning allowance: ${money(nightly, data.currency)} / room / night.
            Estimated ${nights}-night stay for ${rooms} room(s):
            ${money(nightly * nights * rooms, data.currency)}.
          </p>
          <a href="${safeMapLink(place)}" target="_blank" rel="noopener noreferrer">View property location ↗</a>
          ${place.website ? `<br><a href="${escapeHTML(place.website)}" target="_blank" rel="noopener noreferrer">Property website ↗</a>` : ""}
          ${place.phone ? `<p>Listed phone: ${escapeHTML(place.phone)}</p>` : ""}
        </article>
      `;
    }).join("");
  }

  // ---------------- BUDGET ----------------

  function renderBudget(data, schedule) {
    const nights = Math.max(0, data.days - 1);

    const flight = getFlightOrLongDistanceBudget(data);
    const localTransportCost = getTransportBudget(data);
    const accommodation = getAccommodationBudget(data);
    const food = getFoodBudget(data, schedule);
    const activities = getActivityBudget(data, schedule);
    const extras = Math.round((flight + localTransportCost + accommodation + food + activities) * .08);

    const items = [
      ["Long-distance transport / flight allowance", flight],
      ["Local transportation", localTransportCost],
      [`Accommodation (${nights} nights)`, accommodation],
      ["Food and dining", food],
      ["Attractions and entrance-fee allowance", activities],
      ["Emergency buffer and miscellaneous expenses", extras]
    ];

    const total = items.reduce((sum, item) => sum + item[1], 0);
    const currency = data.currency;

    $("budgetResults").innerHTML = items.map(([label, amount]) => `
      <div class="budget-item">
        <span>${escapeHTML(label)}</span>
        <strong>${money(amount, currency)}</strong>
      </div>
    `).join("") + `
      <div class="budget-item total">
        <span>Estimated total for ${data.travelers} traveler(s) · ${data.days} days</span>
        <strong>${money(total, currency)}</strong>
      </div>
      <div class="budget-item">
        <span>Estimated amount per traveler</span>
        <strong>${money(total / data.travelers, currency)}</strong>
      </div>
    `;

    const enteredBudget = data.budget;
    let comparison = "";

    if (enteredBudget > 0) {
      const difference = enteredBudget - total;

      comparison = difference >= 0
        ? ` Your entered budget is approximately ${money(difference, currency)} above this estimate.`
        : ` Your entered budget is approximately ${money(Math.abs(difference), currency)} below this estimate. Consider adjusting accommodation, transport, or activities.`;
    }

    $("budgetNote").textContent =
      `These are planning allowances, not confirmed quotations. Flight prices, accommodation rates, entrance fees, food prices, and local transport fares can change by date, season, availability, and operator.${comparison} Keep an additional emergency amount if possible.`;

    return total;
  }

  // ---------------- OVERVIEW AND TIPS ----------------

  function renderOverview(data, total) {
    const items = [
      ["Place of origin", origin],
      ["Destination", destination],
      ["Duration", `${data.days} days / ${Math.max(0, data.days - 1)} nights`],
      ["Travelers", `${data.travelers} person(s)`],
      ["Estimated total", money(total, data.currency)]
    ];

    $("tripOverview").innerHTML = items.map(([label, value]) => `
      <div class="overview-item">
        <small>${escapeHTML(label)}</small>
        <strong>${escapeHTML(value)}</strong>
      </div>
    `).join("") + `
      <p class="route-note" style="grid-column:1/-1">
        <a href="${googleDirections(origin, destination)}" target="_blank" rel="noopener noreferrer">
          Open the origin-to-destination route in Google Maps ↗
        </a>
        Check the actual travel mode, terminals, route, traffic, and fare before departure.
      </p>
    `;
  }

  function renderTips(data) {
    const tips = [
      [
        "Confirm your transport tickets",
        "Book and confirm your flight, bus, ferry, or other long-distance transport separately. Check the exact operator, terminal, departure time, baggage rules, and cancellation policy."
      ],
      [
        "Confirm your accommodation",
        "Contact the property directly to confirm the booking, room rate, check-in time, location, and facilities. A public map listing does not mean a room is available."
      ],
      [
        "Check attraction details",
        "Confirm opening hours, admission fees, tour schedules, weather conditions, and visitor requirements before leaving your accommodation."
      ],
      [
        "Prepare a transport buffer",
        "Keep extra money for local rides, traffic delays, terminal transfers, and unexpected changes. Ask the driver to confirm the fare before boarding."
      ],
      [
        "Keep free time in your schedule",
        "Do not try to visit too many places in one day. Use the free-time periods to rest, enjoy the destination, or adjust your plans."
      ],
      [
        "Your additional travel needs",
        accessibilityTip(data.accessibility)
      ]
    ];

    $("travelTips").innerHTML = tips.map(([title, description]) => `
      <article class="tip-card">
        <h4>${escapeHTML(title)}</h4>
        <p>${escapeHTML(description)}</p>
      </article>
    `).join("");
  }

  function accessibilityTip(value) {
    const messages = {
      wheelchair: "Contact each venue about step-free access, accessible toilets, surfaces, slopes, and accessible transport before visiting.",
      senior: "Allow more rest breaks and confirm walking distances, slopes, seating, and transport access.",
      halal: "Confirm Halal certification or food preparation practices directly with restaurants before dining.",
      dietary: "Contact restaurants in advance about ingredients, allergies, and food preparation.",
      family: "Check age restrictions, child facilities, travel time, and family-friendly arrangements.",
      none: "Check any personal requirements directly with attractions, restaurants, and accommodation providers."
    };

    return messages[value] || messages.none;
  }

  // ---------------- BUILD THE TRIP ----------------

  async function buildTrip(data, thisRequest) {
    showLoading("Locating your destination...");

    try {
      destinationLocation = await geocodePlace(destination);

      if (thisRequest !== requestNumber) return;

      updateLoading("Searching for named attractions, restaurants, and accommodation...");

      const places = await searchNearbyPlaces(destinationLocation);

      if (thisRequest !== requestNumber) return;

      if (!places.length) {
        throw new Error(
          "The public map directory did not return named places for this destination. Try adding the city or province to your destination."
        );
      }

      updateLoading("Organizing your activities and daily schedule...");

      const plan = createSchedule(data, places);
      const total = renderBudget(data, plan.days);

      lastTrip = { data, plan, total };

      $("resultTitle").textContent = `${destination} Travel Itinerary`;
      $("resultSubtitle").textContent =
        `${origin} → ${destination} · ${data.days} days · ${data.travelers} traveler(s)`;

      renderOverview(data, total);

      $("dayResults").innerHTML = plan.days
        .map(day => renderDay(day, data))
        .join("");

      renderAccommodation(plan.stays, data);
      renderTips(data);

      loadingPanel.classList.add("hidden");
      results.classList.remove("hidden");

      addMessage(
        `<p>Your itinerary for <strong>${escapeHTML(destination)}</strong> is ready.</p>
         <p>I prepared a day-by-day schedule with named places found in the public map directory, meal stops where listings are available, transportation guidance, free time, accommodation suggestions, and an estimated budget.</p>
         <p>Open the itinerary below and review the travel notes before making reservations.</p>`
      );

      results.scrollIntoView({ behavior: "smooth", block: "start" });

    } catch (error) {
      loadingPanel.classList.add("hidden");
      tripFormSection.classList.remove("hidden");

      addMessage(
        `<p>I couldn't complete the place search.</p><p>${escapeHTML(error.message || "Please try again.")}</p><p>Check your destination spelling or try again in a moment.</p>`
      );
    }
  }

  tripForm.addEventListener("submit", event => {
    event.preventDefault();

    const data = readForm();

    if (!origin || !destination) {
      addMessage("Please enter your place of origin and destination first.");
      return;
    }

    if (data.days < 1 || data.travelers < 1) {
      addMessage("Please enter a valid trip duration and number of travelers.");
      return;
    }

    requestNumber++;
    buildTrip(data, requestNumber);
  });

  // ---------------- PRINT / PDF ----------------

  $("downloadButton").addEventListener("click", () => {
    if (!lastTrip) {
      addMessage("Please create an itinerary first.");
      return;
    }

    window.print();
  });

  // ---------------- RESET ----------------

  function resetTrip() {
    requestNumber++;
    origin = "";
    destination = "";
    destinationLocation = null;
    lastTrip = null;

    destinationInput.value = "";
    tripForm.reset();

    results.classList.add("hidden");
    tripFormSection.classList.add("hidden");
    loadingPanel.classList.add("hidden");
    emptyWorkspace.classList.remove("hidden");

    $("chatMessages").innerHTML = `
      <div class="message assistant-message">
        <div class="message-avatar">✦</div>
        <div class="message-content">
          <p>Welcome back, traveler!</p>
          <p>Where does your journey begin, and where would you like to go?</p>
          <p>Example: Quezon City → Puerto Princesa, Palawan</p>
        </div>
      </div>
    `;
  }

  $("resetButton").addEventListener("click", resetTrip);
  $("newPlanButton").addEventListener("click", resetTrip);
});
