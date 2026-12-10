
"use strict";

document.addEventListener("DOMContentLoaded", () => {
  const $ = id => document.getElementById(id);

  const els = {
    themeToggle: $("themeToggle"),
    destinationForm: $("destinationForm"),
    destinationInput: $("destinationInput"),
    chatMessages: $("chatMessages"),
    tripForm: $("tripForm"),
    tripFormSection: $("tripFormSection"),
    destinationName: $("destinationName"),
    editDestination: $("editDestination"),
    emptyWorkspace: $("emptyWorkspace"),
    loadingPanel: $("loadingPanel"),
    loadingText: $("loadingText"),
    results: $("results"),
    resultTitle: $("resultTitle"),
    resultSubtitle: $("resultSubtitle"),
    tripOverview: $("tripOverview"),
    routeResults: $("routeResults"),
    dayResults: $("dayResults"),
    stayResults: $("stayResults"),
    budgetResults: $("budgetResults"),
    budgetNote: $("budgetNote"),
    travelTips: $("travelTips"),
    resetButton: $("resetButton"),
    downloadButton: $("downloadButton")
  };

  const required = [
    "destinationForm", "destinationInput", "chatMessages", "tripForm",
    "tripFormSection", "destinationName", "emptyWorkspace", "loadingPanel",
    "loadingText", "results", "tripOverview", "routeResults", "dayResults",
    "stayResults", "budgetResults", "budgetNote", "travelTips"
  ];
  const missing = required.filter(key => !els[key]);
  if (missing.length) {
    console.error("TripEase is missing HTML elements:", missing);
    alert("TripEase could not start. Please check that you uploaded the matching index.html file.");
    return;
  }

  let route = { origin: "", destination: "" };
  let destinationLocation = null;
  let originLocation = null;
  let foundPlaces = [];
  let latestPlan = null;
  const cache = new Map();

  const currencySymbols = {
    PHP: "₱", USD: "$", EUR: "€", GBP: "£", JPY: "¥",
    SGD: "S$", AUD: "A$", CAD: "C$", INR: "₹", THB: "฿"
  };

  const currencyRates = {
    PHP: 1, USD: 0.018, EUR: 0.0165, GBP: 0.014,
    JPY: 2.75, SGD: 0.024, AUD: 0.027, CAD: 0.025,
    INR: 1.50, THB: 0.65
  };

  const escapeHTML = value => String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);

  function money(amount, currency = "PHP") {
    const symbol = currencySymbols[currency] || "₱";
    const converted = Math.round((Number(amount) || 0) * (currencyRates[currency] || 1));
    return `${symbol}${converted.toLocaleString("en-PH")}`;
  }

  function addMessage(message, sender = "assistant") {
    const wrapper = document.createElement("div");
    wrapper.className = `message ${sender === "user" ? "user-message" : "assistant-message"}`;
    const avatar = document.createElement("div");
    avatar.className = "message-avatar";
    avatar.textContent = sender === "user" ? "You" : "✦";
    const content = document.createElement("div");
    content.className = "message-content";
    const paragraph = document.createElement("p");
    paragraph.textContent = message;
    content.appendChild(paragraph);
    wrapper.append(avatar, content);
    els.chatMessages.appendChild(wrapper);
    els.chatMessages.scrollTop = els.chatMessages.scrollHeight;
  }

  function setLoading(message) {
    els.loadingText.textContent = message;
  }

  function showLoading() {
    els.tripFormSection.classList.add("hidden");
    els.emptyWorkspace.classList.add("hidden");
    els.results.classList.add("hidden");
    els.loadingPanel.classList.remove("hidden");
  }

  function showTripForm() {
    els.emptyWorkspace.classList.add("hidden");
    els.loadingPanel.classList.add("hidden");
    els.tripFormSection.classList.remove("hidden");
  }

  function showEmpty() {
    els.tripFormSection.classList.add("hidden");
    els.loadingPanel.classList.add("hidden");
    els.results.classList.add("hidden");
    els.emptyWorkspace.classList.remove("hidden");
  }

  async function fetchJSON(url, timeout = 18000) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeout);
    try {
      const response = await fetch(url, {
        signal: controller.signal,
        headers: { "Accept": "application/json" }
      });
      if (!response.ok) throw new Error(`Request failed (${response.status})`);
      return await response.json();
    } finally {
      clearTimeout(timer);
    }
  }

  function splitRoute(input) {
    const text = input.trim();
    const separators = [/\s*→\s*/, /\s*➜\s*/, /\s+to\s+/i, /\s+->\s*/];
    for (const separator of separators) {
      const parts = text.split(separator);
      if (parts.length >= 2 && parts[0].trim() && parts.slice(1).join(" ").trim()) {
        return {
          origin: parts[0].trim(),
          destination: parts.slice(1).join(" ").trim()
        };
      }
    }
    return { origin: "", destination: text };
  }

  async function geocode(place) {
    const key = `geo:${place.toLowerCase()}`;
    if (cache.has(key)) return cache.get(key);

    const url = new URL("https://nominatim.openstreetmap.org/search");
    url.search = new URLSearchParams({
      q: place,
      format: "jsonv2",
      addressdetails: "1",
      limit: "5",
      countrycodes: "ph"
    }).toString();

    const results = await fetchJSON(url.toString());
    if (!Array.isArray(results) || !results.length) {
      throw new Error(`I couldn't locate "${place}". Please check the spelling or add its city and province.`);
    }

    const best = results[0];
    const location = {
      name: best.name || place,
      displayName: best.display_name || place,
      lat: Number(best.lat),
      lon: Number(best.lon),
      address: best.address || {}
    };
    cache.set(key, location);
    return location;
  }

  function distanceKm(a, b) {
    const rad = degrees => degrees * Math.PI / 180;
    const dLat = rad(b.lat - a.lat);
    const dLon = rad(b.lon - a.lon);
    const x = Math.sin(dLat / 2) ** 2 +
      Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) *
      Math.sin(dLon / 2) ** 2;
    return 6371 * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
  }

  function overpassQuery(location, radius) {
    const lat = location.lat;
    const lon = location.lon;
    return `[out:json][timeout:20];
(
 node(around:${radius},${lat},${lon})[name][tourism~"attraction|museum|viewpoint|artwork|zoo|theme_park|gallery|hotel|hostel|guest_house"];
 way(around:${radius},${lat},${lon})[name][tourism~"attraction|museum|viewpoint|artwork|zoo|theme_park|gallery|hotel|hostel|guest_house"];
 relation(around:${radius},${lat},${lon})[name][tourism~"attraction|museum|viewpoint|artwork|zoo|theme_park|gallery|hotel|hostel|guest_house"];
 node(around:${radius},${lat},${lon})[name][amenity~"restaurant|cafe|fast_food|food_court"];
 way(around:${radius},${lat},${lon})[name][amenity~"restaurant|cafe|fast_food|food_court"];
 node(around:${radius},${lat},${lon})[name][historic];
 way(around:${radius},${lat},${lon})[name][historic];
 node(around:${radius},${lat},${lon})[name][leisure~"park|garden|nature_reserve|beach_resort"];
 way(around:${radius},${lat},${lon})[name][leisure~"park|garden|nature_reserve|beach_resort"];
);
out center tags;`;
  }

  async function searchPlaces(location) {
    const key = `places:${location.lat.toFixed(3)}:${location.lon.toFixed(3)}`;
    if (cache.has(key)) return cache.get(key);

    const endpoints = [
      "https://overpass-api.de/api/interpreter",
      "https://overpass.kumi.systems/api/interpreter"
    ];
    const query = overpassQuery(location, 18000);
    let lastError;

    for (const endpoint of endpoints) {
      try {
        const response = await fetch(endpoint, {
          method: "POST",
          body: "data=" + encodeURIComponent(query),
          headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8" }
        });
        if (!response.ok) throw new Error(`Map search failed (${response.status})`);
        const data = await response.json();
        const places = (data.elements || []).map(item => {
          const tags = item.tags || {};
          const center = item.center || item;
          const lat = Number(center.lat);
          const lon = Number(center.lon);
          if (!tags.name || !Number.isFinite(lat) || !Number.isFinite(lon)) return null;
          return {
            name: tags.name,
            lat,
            lon,
            tags,
            type: classify(tags),
            distance: distanceKm(location, { lat, lon })
          };
        }).filter(Boolean);

        const unique = [...new Map(places.map(place => [place.name.toLowerCase(), place])).values()]
          .sort((a, b) => a.distance - b.distance);
        cache.set(key, unique);
        return unique;
      } catch (error) {
        lastError = error;
      }
    }
    throw lastError || new Error("The public place-search service is temporarily unavailable.");
  }

  function classify(tags) {
    if (tags.tourism && /hotel|hostel|guest_house|motel|apartment/.test(tags.tourism)) return "stay";
    if (tags.amenity && /restaurant|cafe|fast_food|food_court/.test(tags.amenity)) return "food";
    if (tags.historic) return "heritage";
    if (tags.natural || tags.leisure === "nature_reserve") return "nature";
    if (tags.leisure) return "leisure";
    if (tags.tourism) return "attraction";
    return "attraction";
  }

  function placeDescription(place) {
    if (!place) return "Use this time for a nearby locally recommended stop.";
    const tag = place.tags || {};
    if (place.type === "heritage") {
      return `${place.name} is listed as a heritage or historic place. Take time to look at its visible features, learn about its local significance, and follow any visitor rules displayed on site.`;
    }
    if (place.type === "nature") {
      return `${place.name} is listed as a natural or green-space destination. Enjoy the scenery, take photographs from permitted areas, and bring drinking water.`;
    }
    if (place.type === "food") {
      return `${place.name} appears in the public map as a food establishment. It is a possible meal stop; check its current opening hours, menu, and prices before visiting.`;
    }
    if (place.type === "stay") {
      return `${place.name} appears in the public map as an accommodation property. Contact the property directly to confirm that it is operating, its room rates, and availability.`;
    }
    if (tag.tourism === "museum") {
      return `${place.name} is mapped as a museum. Allow time to explore its exhibits and check admission rules and opening hours before your visit.`;
    }
    if (tag.tourism === "viewpoint") {
      return `${place.name} is mapped as a viewpoint. Enjoy the scenery, take photographs from safe areas, and check local access conditions.`;
    }
    if (tag.tourism === "attraction") {
      return `${place.name} is mapped as a visitor attraction. Explore the site at a comfortable pace and follow the posted visitor instructions.`;
    }
    return `${place.name} is a named place listed in OpenStreetMap. Explore respectfully and confirm visitor access and current operating information locally.`;
  }

  function getInterests() {
    return [...document.querySelectorAll('input[name="interest"]:checked')].map(input => input.value);
  }

  function choosePlaces(places, type, count, used = new Set()) {
    const matches = places.filter(place => place.type === type && !used.has(place.name));
    const selected = matches.slice(0, count);
    selected.forEach(place => used.add(place.name));
    return selected;
  }

  function buildPlan(places, days, interests) {
    const used = new Set();
    const attractions = places.filter(p => ["attraction", "heritage", "nature", "leisure"].includes(p.type));
    const restaurants = places.filter(p => p.type === "food");
    const stays = places.filter(p => p.type === "stay").slice(0, 6);

    const sortedAttractions = [...attractions].sort((a, b) => {
      const preference = place => {
        const tags = place.tags || {};
        let score = 0;
        if (interests.includes("nature") && (place.type === "nature" || tags.natural)) score += 5;
        if (interests.includes("culture") && place.type === "heritage") score += 5;
        if (interests.includes("adventure") && /beach|viewpoint|park|waterfall/i.test(place.name)) score += 3;
        if (interests.includes("relaxation") && /beach|garden|park|viewpoint/i.test(place.name)) score += 3;
        return score;
      };
      return preference(b) - preference(a) || a.distance - b.distance;
    });

    const schedules = [];
    let attractionIndex = 0;
    let restaurantIndex = 0;

    for (let day = 1; day <= days; day++) {
      const morning = sortedAttractions[attractionIndex++] || null;
      const afternoon = sortedAttractions[attractionIndex++] || null;
      const lunch = restaurants.length ? restaurants[restaurantIndex++ % restaurants.length] : null;
      const dinner = restaurants.length ? restaurants[restaurantIndex++ % restaurants.length] : null;
      [morning, afternoon, lunch, dinner].filter(Boolean).forEach(place => used.add(place.name));

      schedules.push({ day, morning, afternoon, lunch, dinner });
    }
    return { schedules, stays };
  }

  function mapsLink(place) {
    if (!place) return "";
    return `https://www.google.com/maps/search/?api=1&query=${place.lat},${place.lon}`;
  }

  function directionsLink(origin, destination) {
    return `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(origin)}&destination=${encodeURIComponent(destination)}`;
  }

  function transportAdvice(place, previous) {
    if (!place) return "Ask your accommodation or the local tourism desk for the nearest verified transport stop.";
    if (!previous) {
      if (place.distance < 0.8) return `Walk approximately ${(place.distance * 1000).toFixed(0)} m from the town-center reference point. Follow the pedestrian route and confirm the actual starting point.`;
      if (place.distance < 5) return `Take a local tricycle or jeepney toward the area, then walk the final distance if the road is pedestrian-safe. Confirm the fare before boarding.`;
      return "Use a locally licensed tricycle, taxi, or pre-arranged tour vehicle. Confirm the exact fare and drop-off point before departure.";
    }
    const km = distanceKm(previous, place);
    if (km < 0.7) return `Walk approximately ${(km * 1000).toFixed(0)} m to the next stop if a safe pedestrian path is available.`;
    if (km < 4) return "Take a local tricycle or jeepney if available, or walk only if the route is safe and practical. Ask the driver to confirm the destination and fare.";
    return "Use a local tricycle, taxi, or pre-arranged vehicle. Confirm the fare and travel time with the driver before leaving.";
  }

  function costFor(type, travelers) {
    const perPerson = {
      breakfast: 160, lunch: 230, dinner: 260, attraction: 180,
      localRide: 180, free: 0, arrival: 250, miscellaneous: 120
    };
    return perPerson[type] * travelers;
  }

  function activityRow(time, activity, introduction, transport, cost, link = "", free = false) {
    return `<tr class="${free ? "free-time-row" : ""}">
      <td>${escapeHTML(time)}</td>
      <td>${escapeHTML(activity)}${link ? `<br><a class="place-link" target="_blank" rel="noopener" href="${link}">View place on map ↗</a>` : ""}</td>
      <td>${escapeHTML(introduction)}</td>
      <td>${escapeHTML(transport)}</td>
      <td>${escapeHTML(cost)}</td>
    </tr>`;
  }

  function renderDay(schedule, data) {
    const people = data.travelers;
    const morning = schedule.morning;
    const afternoon = schedule.afternoon;
    const lunch = schedule.lunch;
    const dinner = schedule.dinner;

    const rows = [];
    rows.push(activityRow(
      "7:00–8:00 AM", "Breakfast and preparation",
      "Have breakfast near your accommodation. Refill water, bring sun protection, cash for small local rides, and any booking confirmations.",
      "Walk to a nearby breakfast place. If none is known, ask your accommodation for a nearby open eatery.",
      money(costFor("breakfast", people), data.currency)
    ));
    rows.push(activityRow(
      "8:00–8:45 AM", "Travel to the first attraction",
      morning ? `Your first stop is ${morning.name}. Check the map pin and ask the driver to drop you at the public entrance.` : "No named attraction was returned by the public place search for this time slot. Ask the local tourism desk for a currently open attraction.",
      transportAdvice(morning, null),
      money(costFor("localRide", people), data.currency)
    ));
    rows.push(activityRow(
      "8:45–11:30 AM", morning ? morning.name : "Local sightseeing",
      morning ? placeDescription(morning) + " Suggested visit: around 2 hours, with time for photographs and a short rest." : "Keep this time flexible for a locally confirmed visitor site. Do not travel to an unverified location.",
      morning ? transportAdvice(morning, null) : "Ask the local tourism desk or accommodation for a verified nearby option.",
      money(costFor("attraction", people), data.currency),
      mapsLink(morning)
    ));
    rows.push(activityRow(
      "11:30 AM–12:00 PM", "Transfer to lunch",
      lunch ? `Proceed to ${lunch.name}. Check that the restaurant is open before setting out.` : "Choose a well-reviewed restaurant near your current location and confirm it is open.",
      lunch ? transportAdvice(lunch, morning) : "Walk if nearby; otherwise use a local tricycle and agree on the fare first.",
      money(costFor("localRide", people), data.currency),
      mapsLink(lunch)
    ));
    rows.push(activityRow(
      "12:00–1:00 PM", lunch ? `Lunch at ${lunch.name}` : "Lunch break",
      lunch ? placeDescription(lunch) + " Ask about serving sizes and prices before ordering." : "Enjoy lunch at a locally recommended restaurant. Ask about prices before ordering.",
      "Stay at the restaurant for lunch. Keep belongings with you.",
      money(costFor("lunch", people), data.currency),
      mapsLink(lunch)
    ));
    rows.push(activityRow(
      "1:00–1:45 PM", "Rest and travel to the next stop",
      "Take a short break after lunch. Bring drinking water and check the next map pin before leaving.",
      transportAdvice(afternoon, lunch),
      money(costFor("localRide", people), data.currency)
    ));
    rows.push(activityRow(
      "1:45–4:00 PM", afternoon ? afternoon.name : "Afternoon at your own pace",
      afternoon ? placeDescription(afternoon) + " Suggested visit: 1.5–2 hours. Enjoy the site without rushing and observe local visitor rules." : "If no second named attraction was found, use this time to rest or explore a nearby public area recommended by local tourism staff.",
      afternoon ? transportAdvice(afternoon, lunch) : "Remain near the town center or return to your accommodation.",
      money(costFor("attraction", people), data.currency),
      mapsLink(afternoon)
    ));
    rows.push(activityRow(
      "4:00–5:30 PM", "Free time and refresh",
      "This is your unstructured time. Return to your accommodation, rest, swim if the property has a permitted pool, shop nearby, or enjoy a quiet break. No attraction is scheduled here so you can recover your energy.",
      "Walk only on safe, well-lit pedestrian routes. Otherwise arrange a local tricycle or property transfer.",
      money(costFor("free", people), data.currency),
      "", true
    ));
    rows.push(activityRow(
      "5:30–6:00 PM", "Travel to dinner",
      dinner ? `Head to ${dinner.name}. Check its current opening hours and confirm it is accepting customers.` : "Choose a restaurant close to your accommodation or ask staff for a nearby local dining recommendation.",
      dinner ? transportAdvice(dinner, afternoon) : "Walk if nearby; otherwise use a local tricycle with the fare agreed before boarding.",
      money(costFor("localRide", people), data.currency),
      mapsLink(dinner)
    ));
    rows.push(activityRow(
      "6:00–7:15 PM", dinner ? `Dinner at ${dinner.name}` : "Dinner break",
      dinner ? placeDescription(dinner) + " Try a local dish if available and check the menu prices before ordering." : "Enjoy dinner at a locally recommended restaurant. Keep your receipt to track spending.",
      "Remain at the restaurant for dinner.",
      money(costFor("dinner", people), data.currency),
      mapsLink(dinner)
    ));
    rows.push(activityRow(
      "7:15–9:00 PM", "Evening free time",
      "Enjoy a relaxed evening. You may take a short walk in a busy, well-lit public area, buy essentials, or return to your accommodation. Rest early if you have an excursion the next day.",
      "Walk only in safe, populated areas. Use a registered/local ride for the return if needed.",
      money(costFor("free", people), data.currency),
      "", true
    ));

    return `<article class="day-card">
      <div class="day-heading">
        <div><h4>Day ${schedule.day} · ${schedule.day === 1 ? "Arrival and first discoveries" : schedule.day === data.days ? "Final explorations and departure preparation" : "Explore the destination"}</h4>
        <p>${schedule.day === 1 ? "Settle in, get oriented, and enjoy your first stops." : "A balanced day with sightseeing, meals, and time to rest."}</p></div>
        <span class="day-badge">DAY ${schedule.day}</span>
      </div>
      <div class="table-scroll">
        <table class="itinerary-table">
          <thead><tr><th>Time</th><th>Place / activity</th><th>Tour guide instructions and introduction</th><th>How to get there</th><th>Estimated cost · group</th></tr></thead>
          <tbody>${rows.join("")}</tbody>
        </table>
      </div>
    </article>`;
  }

  function renderOverview(data) {
    const items = [
      ["Place of origin", route.origin || "Not provided"],
      ["Destination", route.destination],
      ["Duration", `${data.days} days`],
      ["Travelers", `${data.travelers} people`],
      ["Travel interests", data.interests.length ? data.interests.join(", ") : "General sightseeing"],
      ["Travel date", data.date || "Flexible dates"],
      ["Budget entered", data.enteredBudget ? money(data.enteredBudget, data.currency) : "TripEase estimate"]
    ];
    els.tripOverview.innerHTML = items.map(([label, value]) =>
      `<div class="overview-item"><small>${escapeHTML(label)}</small><strong>${escapeHTML(value)}</strong></div>`
    ).join("");
  }

  function renderRoute(data) {
    const originText = route.origin || "Origin not provided";
    const routeUrl = route.origin ? directionsLink(route.origin, route.destination) :
      `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(route.destination)}`;
    const originDistance = originLocation && destinationLocation ? distanceKm(originLocation, destinationLocation) : null;
    const distanceNote = originDistance === null ? "" :
      `The straight-line map distance is approximately ${Math.round(originDistance)} km. Actual road, sea, or air travel distance will differ.`;

    els.routeResults.innerHTML = `
      <div class="route-card">
        <h4>${escapeHTML(originText)} → ${escapeHTML(route.destination)}</h4>
        <p><strong>Before leaving:</strong> Confirm the correct terminal, pier, airport, bus station, or pickup point for your selected transport. Long-distance travel between islands or provinces may require a combination of bus, ferry, and/or flight. TripEase does not have live ticket inventory, so this route must be confirmed with the transport operator.</p>
        <p><strong>At the destination:</strong> Use the local transport guidance in each daily table. For short distances, walk only when the pedestrian route is safe. For longer local transfers, ask a registered tricycle, jeepney, taxi, or tour-vehicle operator for the fare before boarding.</p>
        ${distanceNote ? `<p>${escapeHTML(distanceNote)}</p>` : ""}
        <a class="route-link" target="_blank" rel="noopener" href="${routeUrl}">Open route map ↗</a>
        <a class="route-link" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(route.destination + " bus terminal ferry port airport") }">Find transport terminals near destination ↗</a>
        <div class="disclaimer">Important: the map link is a navigation aid, not a confirmed public-transport itinerary. Check actual bus, ferry, and flight operators for schedules, fares, baggage rules, and booking requirements. Include the return ticket in your final travel budget.</div>
      </div>`;
  }

  function renderStays(stays, data) {
    if (!stays.length) {
      els.stayResults.innerHTML = `<div class="disclaimer">No named accommodation listings were returned by the public map search near this destination. TripEase will not invent hotel recommendations. Ask the local tourism office for registered accommodation providers, then compare location, guest reviews, room type, cancellation rules, and transport access before booking.</div>`;
      return;
    }

    els.stayResults.innerHTML = `
      <div class="accommodation-grid">
        ${stays.slice(0, 6).map((stay, index) => `
          <article class="stay-card">
            <span class="day-badge">OPTION ${index + 1}</span>
            <h4>${escapeHTML(stay.name)}</h4>
            <p>${escapeHTML(placeDescription(stay))}</p>
            <p><strong>Location:</strong> about ${stay.distance.toFixed(1)} km from the destination map reference point.</p>
            <p class="stay-rate">Rate: request a current quotation directly</p>
            <p><strong>Before booking:</strong> Confirm room availability, total price including taxes, check-in/check-out times, amenities, cancellation policy, and distance from your planned attractions.</p>
            <a target="_blank" rel="noopener" href="${mapsLink(stay)}">View property location ↗</a>
          </article>`).join("")}
      </div>
      <div class="disclaimer">These are accommodation listings found in OpenStreetMap, not verified hotel endorsements or live booking results. The public map listing does not confirm that the property is open, accepting guests, or offering rooms at a particular price. Contact the property before making payment.</div>`;
  }

  function calculateBudget(data) {
    const people = data.travelers;
    const days = data.days;
    const nights = Math.max(0, days - 1);

    // Planning allowances only; these are not live quotes.
    const food = people * days * 650;
    const localTransport = people * days * 450;
    const activities = people * days * 450;
    const accommodation = Math.ceil(people / 2) * nights * 1800;
    const other = people * days * 180;
    const intercity = 0; // No ticket price is fabricated without a selected operator and route.
    const total = food + localTransport + activities + accommodation + other + intercity;
    const entered = data.enteredBudget || 0;
    const planningTotal = entered > 0 ? entered : total;

    return {
      food, localTransport, activities, accommodation, other, intercity,
      total: planningTotal,
      estimateWithoutIntercity: total,
      perPerson: planningTotal / people,
      nights
    };
  }

  function renderBudget(data) {
    const b = calculateBudget(data);
    const rows = [
      ["Long-distance transport (bus / ferry / flight)", b.intercity, "Not priced: depends on exact operator, date, and route. Add confirmed round-trip tickets."],
      ["Local transportation", b.localTransport, "Planning allowance for local rides and short transfers."],
      ["Accommodation", b.accommodation, `${b.nights} night(s), assuming shared rooms and a sample planning allowance of ₱1,800 per room/night.`],
      ["Food and drinks", b.food, "Sample allowance of ₱650 per person/day."],
      ["Attractions and activities", b.activities, "Sample allowance of ₱450 per person/day; actual entrance fees and tour prices vary."],
      ["Other expenses / contingency", b.other, "Sample allowance for drinking water, small purchases, and incidental expenses."]
    ];
    els.budgetResults.innerHTML = `
      <div class="budget-summary">
        <div class="budget-chip"><small>ESTIMATED GROUP TOTAL</small><strong>${money(b.total, data.currency)}</strong></div>
        <div class="budget-chip"><small>ESTIMATED PER PERSON</small><strong>${money(b.perPerson, data.currency)}</strong></div>
        <div class="budget-chip"><small>ACCOMMODATION NIGHTS</small><strong>${b.nights}</strong></div>
      </div>
      <div class="table-scroll">
        <table class="cost-table">
          <thead><tr><th>Expense category</th><th>Estimated group cost</th><th>How this estimate is calculated</th></tr></thead>
          <tbody>
            ${rows.map(row => `<tr><td>${escapeHTML(row[0])}</td><td>${money(row[1], data.currency)}</td><td>${escapeHTML(row[2])}</td></tr>`).join("")}
            <tr><td><strong>Estimated planning allowance before long-distance tickets</strong></td><td><strong>${money(b.estimateWithoutIntercity, data.currency)}</strong></td><td>Sample local trip allowance for the selected number of travelers and days.</td></tr>
            <tr><td><strong>GRAND TOTAL / BUDGET TO PLAN FOR</strong></td><td><strong>${money(b.total, data.currency)}</strong></td><td>${data.enteredBudget ? "Your entered total trip budget. Check whether it is enough for the sample expense categories above." : "Suggested planning allowance. Add confirmed round-trip intercity transport tickets before treating this as your final trip total."}</td></tr>
          </tbody>
        </table>
      </div>`;
    els.budgetNote.textContent =
      "All figures are sample planning allowances in Philippine pesos converted using fixed approximate display rates. They are not supplier quotations or live prices. The long-distance transport line is intentionally ₱0 until the traveler selects and verifies the actual bus, ferry, or flight. Confirm accommodation rates, entrance fees, tours, meals, and transport fares before departure.";
  }

  function renderTips(data) {
    const tips = [
      ["Confirm your transport", "Book round-trip long-distance transport with the actual operator. Confirm terminal, departure time, baggage allowance, and refund rules."],
      ["Confirm accommodation", "Contact the property directly. Ask for the full room price, taxes, check-in time, amenities, and cancellation conditions."],
      ["Check opening hours", "Attractions and restaurants may close, change hours, or require reservations. Verify before travelling."],
      ["Prepare local cash", "Some tricycle rides, small eateries, and entrance booths may not accept cards or e-wallets."],
      ["Keep free time flexible", "Weather, traffic, and queues can change the schedule. Do not sacrifice rest to squeeze in another stop."],
      ["Travel safely", "Use safe pedestrian routes, licensed transport where available, and follow local guidance at beaches, trails, and heritage sites."],
      ["Respect local communities", "Follow site rules, avoid littering, ask before photographing people, and support local businesses responsibly."],
      ["Keep a contingency fund", "Set aside extra money for price changes, unexpected transfers, weather delays, and emergencies."]
    ];
    els.travelTips.innerHTML = tips.map(([title, description]) =>
      `<article class="tip-card"><strong>${escapeHTML(title)}</strong><p>${escapeHTML(description)}</p></article>`
    ).join("");
  }

  function readForm() {
    const currency = $("currency").value;
    const days = Math.max(1, Math.min(14, Number($("days").value) || 1));
    const travelers = Math.max(1, Math.min(20, Number($("travelers").value) || 1));
    const enteredBudget = Number($("budget").value) || 0;
    return {
      currency, days, travelers, enteredBudget,
      interests: getInterests(),
      accessibility: $("accessibility").value,
      date: $("travelDates").value
    };
  }

  async function generateItinerary() {
    const data = readForm();
    showLoading();
    setLoading("Locating your destination...");
    try {
      destinationLocation = await geocode(route.destination);
      if (route.origin) {
        setLoading("Locating your place of origin...");
        try { originLocation = await geocode(route.origin); }
        catch (error) {
          originLocation = null;
          console.warn("Origin could not be located:", error);
        }
      } else {
        originLocation = null;
      }

      setLoading("Researching named attractions, restaurants, and accommodation listings...");
      foundPlaces = await searchPlaces(destinationLocation);

      setLoading("Organizing your daily tour schedule...");
      const plan = buildPlan(foundPlaces, data.days, data.interests);
      latestPlan = { ...plan, data };

      els.resultTitle.textContent = `${route.destination}: Your Travel Itinerary`;
      els.resultSubtitle.textContent =
        `${data.days} days · ${data.travelers} traveler(s) · A step-by-step guide from ${route.origin || "your starting point"} to ${route.destination}.`;
      renderOverview(data);
      renderRoute(data);
      els.dayResults.innerHTML = plan.schedules.map(schedule => renderDay(schedule, data)).join("");
      renderStays(plan.stays, data);
      renderBudget(data);
      renderTips(data);

      els.loadingPanel.classList.add("hidden");
      els.results.classList.remove("hidden");
      els.results.scrollIntoView({ behavior: "smooth", block: "start" });

      const namedCount = foundPlaces.length;
      addMessage(
        `Your ${data.days}-day itinerary for ${route.destination} is ready. I found ${namedCount} named public map listings to help build your schedule. Please review the transport and price verification notes before travelling.`
      );
    } catch (error) {
      console.error("TripEase itinerary error:", error);
      els.loadingPanel.classList.add("hidden");
      els.tripFormSection.classList.remove("hidden");
      addMessage(`I couldn't complete the online place search: ${error.message}. Please try again in a moment, or check the spelling of your destination.`);
      alert(`TripEase could not finish the itinerary.\n\n${error.message}\n\nPlease check your internet connection and try again.`);
    }
  }

  // Light/dark mode
  function applyTheme(theme) {
    document.body.classList.toggle("light", theme === "light");
    if (els.themeToggle) {
      els.themeToggle.textContent = theme === "light" ? "☾ Dark mode" : "☀ Light mode";
    }
    try { localStorage.setItem("tripease-theme", theme); } catch (_) {}
  }
  let savedTheme = "dark";
  try { savedTheme = localStorage.getItem("tripease-theme") || "dark"; } catch (_) {}
  applyTheme(savedTheme);
  els.themeToggle?.addEventListener("click", () => {
    applyTheme(document.body.classList.contains("light") ? "dark" : "light");
  });

  // Step 1: origin and destination
  els.destinationForm.addEventListener("submit", event => {
    event.preventDefault();
    const entered = els.destinationInput.value.trim();
    if (!entered) return;

    route = splitRoute(entered);
    if (!route.destination) {
      addMessage("Please enter a destination.", "assistant");
      return;
    }

    addMessage(entered, "user");
    els.destinationName.textContent = route.origin
      ? `${route.origin} → ${route.destination}`
      : route.destination;
    els.destinationInput.value = "";
    showTripForm();
    els.tripFormSection.scrollIntoView({ behavior: "smooth", block: "start" });
    addMessage("Great! Now tell me your trip duration, number of travelers, budget, and preferred experiences. I'll use those details to organize your itinerary.");
  });

  // Step 2: create itinerary
  els.tripForm.addEventListener("submit", event => {
    event.preventDefault();
    generateItinerary();
  });

  // Change route
  els.editDestination?.addEventListener("click", () => {
    showEmpty();
    els.destinationInput.focus();
  });

  // Start a new trip
  els.resetButton?.addEventListener("click", () => {
    route = { origin: "", destination: "" };
    originLocation = null;
    destinationLocation = null;
    foundPlaces = [];
    latestPlan = null;
    els.tripForm.reset();
    els.chatMessages.innerHTML = "";
    addMessage("Hello, traveler! Where will your journey begin, and where would you like to go?");
    showEmpty();
    els.destinationInput.focus();
  });

  // Browser print dialog can save the itinerary as a PDF.
  els.downloadButton?.addEventListener("click", () => {
    if (!latestPlan) {
      alert("Please create an itinerary first.");
      return;
    }
    window.print();
  });
});
