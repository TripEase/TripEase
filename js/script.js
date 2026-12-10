
"use strict";

document.addEventListener("DOMContentLoaded", () => {
  const $ = id => document.getElementById(id);

  const destinationForm = $("destinationForm");
  const destinationInput = $("destinationInput");
  const tripForm = $("tripForm");
  const results = $("results");

  let origin = "";
  let destination = "";
  let destinationLocation = null;
  let places = [];
  let lastTrip = null;
  let requestId = 0;

  const cache = new Map();

  const symbols = {
    PHP: "₱", USD: "$", EUR: "€", GBP: "£",
    JPY: "¥", SGD: "S$"
  };

  const dailyRates = {
    PHP: 2500, USD: 50, EUR: 46,
    GBP: 40, JPY: 7500, SGD: 67
  };

  const themeToggle = $("themeToggle");

  function setTheme(theme) {
    document.body.dataset.theme = theme;
    themeToggle.textContent = theme === "dark" ? "☀ Light mode" : "☾ Dark mode";
    try { localStorage.setItem("tripease-theme", theme); } catch {}
  }

  let savedTheme = "dark";
  try { savedTheme = localStorage.getItem("tripease-theme") || "dark"; } catch {}
  setTheme(savedTheme === "light" ? "light" : "dark");

  themeToggle.addEventListener("click", () => {
    setTheme(document.body.dataset.theme === "dark" ? "light" : "dark");
  });

  function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, c => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;",
      '"': "&quot;", "'": "&#039;"
    })[c]);
  }

  function money(value, currency) {
    return `${symbols[currency] || ""}${Math.round(value).toLocaleString("en-US")}`;
  }

  function addMessage(message, sender = "assistant") {
    const wrap = document.createElement("div");
    wrap.className = `message ${sender}-message`;

    const avatar = document.createElement("div");
    avatar.className = "avatar";
    avatar.textContent = sender === "user" ? "●" : "✦";

    const bubble = document.createElement("div");
    bubble.className = "bubble";

    const p = document.createElement("p");
    p.textContent = message;

    bubble.appendChild(p);
    wrap.append(avatar, bubble);
    $("chatMessages").appendChild(wrap);
    $("chatMessages").scrollTop = $("chatMessages").scrollHeight;
  }

  function showLoading(message) {
    $("emptyWorkspace").classList.add("hidden");
    $("tripFormSection").classList.add("hidden");
    $("loadingPanel").classList.remove("hidden");
    $("loadingText").textContent = message;
    results.classList.add("hidden");
  }

  function showForm() {
    $("emptyWorkspace").classList.add("hidden");
    $("loadingPanel").classList.add("hidden");
    $("tripFormSection").classList.remove("hidden");
  }

  function parseRoute(value) {
    const separators = [" → ", " -> ", " to ", " TO ", " To "];

    for (const separator of separators) {
      const index = value.indexOf(separator);
      if (index > 0) {
        return {
          origin: value.slice(0, index).trim(),
          destination: value.slice(index + separator.length).trim()
        };
      }
    }

    return { origin: "", destination: value.trim() };
  }

  destinationForm.addEventListener("submit", event => {
    event.preventDefault();

    const value = destinationInput.value.trim();
    if (!value) return;

    const route = parseRoute(value);
    origin = route.origin;
    destination = route.destination;

    if (!destination) {
      addMessage("Please enter a destination.", "assistant");
      return;
    }

    addMessage(value, "user");
    $("destinationName").textContent =
      origin ? `${origin} → ${destination}` : destination;

    addMessage(
      `Wonderful! Your destination is ${destination}. Now tell me your trip duration, number of travelers, budget, and preferred experiences.`,
      "assistant"
    );

    showForm();
    $("tripFormSection").scrollIntoView({ behavior: "smooth", block: "nearest" });
    destinationInput.value = "";
  });

  $("editDestination").addEventListener("click", () => {
    showEmpty();
    destinationInput.focus();
  });

  function showEmpty() {
    $("tripFormSection").classList.add("hidden");
    $("loadingPanel").classList.add("hidden");
    $("emptyWorkspace").classList.remove("hidden");
    results.classList.add("hidden");
  }

  $("resetButton").addEventListener("click", resetTrip);
  $("newPlanButton").addEventListener("click", resetTrip);
  $("printButton").addEventListener("click", () => window.print());

  function resetTrip() {
    requestId++;
    origin = "";
    destination = "";
    lastTrip = null;
    tripForm.reset();
    $("chatMessages").innerHTML = "";
    addMessage("Hello, traveler! Where will your journey begin, and where would you like to go?");
    showEmpty();
    destinationInput.value = "";
    destinationInput.focus();
  }

  async function fetchJSON(url, options = {}, timeout = 15000) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeout);

    try {
      const response = await fetch(url, {
        ...options,
        signal: controller.signal
      });
      if (!response.ok) throw new Error(`Online service error: ${response.status}`);
      return await response.json();
    } finally {
      clearTimeout(timer);
    }
  }

  async function geocode(query) {
    const key = `geo:${query.toLowerCase()}`;
    if (cache.has(key)) return cache.get(key);

    const searches = [
      `${query}, Philippines`,
      query
    ];

    for (const search of searches) {
      try {
        const url = new URL("https://nominatim.openstreetmap.org/search");
        url.searchParams.set("q", search);
        url.searchParams.set("format", "jsonv2");
        url.searchParams.set("limit", "1");
        url.searchParams.set("addressdetails", "1");

        const data = await fetchJSON(url.toString());

        if (!data.length) continue;

        const result = {
          lat: Number(data[0].lat),
          lon: Number(data[0].lon),
          name: data[0].display_name,
          address: data[0].address || {}
        };

        if (!Number.isFinite(result.lat) || !Number.isFinite(result.lon)) continue;

        cache.set(key, result);
        return result;
      } catch (error) {
        // Continue with the next search query.
      }
    }

    throw new Error("I couldn't locate this destination. Please include its city and province.");
  }

  function classify(tags) {
    if (["hotel", "hostel", "guest_house", "motel", "apartment"].includes(tags.tourism)) return "stay";
    if (["restaurant", "fast_food", "food_court"].includes(tags.amenity)) return "food";
    if (["cafe", "ice_cream"].includes(tags.amenity)) return "cafe";
    if (tags.historic || tags.heritage) return "heritage";
    if (tags.tourism === "museum") return "museum";
    if (tags.shop) return "shopping";
    if (tags.natural || ["park", "nature_reserve", "garden"].includes(tags.leisure)) return "nature";
    if (["attraction", "viewpoint", "zoo", "theme_park", "gallery"].includes(tags.tourism)) return "attraction";
    return "other";
  }

  function normalizePlaces(elements) {
    const seen = new Set();

    return elements.map(element => {
      const tags = element.tags || {};
      const name = tags.name || tags["name:en"] || tags.official_name;
      const lat = element.lat ?? element.center?.lat;
      const lon = element.lon ?? element.center?.lon;

      if (!name || !Number.isFinite(Number(lat)) || !Number.isFinite(Number(lon))) return null;

      return {
        id: `${element.type}-${element.id}`,
        name,
        lat: Number(lat),
        lon: Number(lon),
        type: classify(tags),
        address: [
          tags["addr:street"],
          tags["addr:suburb"],
          tags["addr:city"] || tags["addr:town"] || tags["addr:province"]
        ].filter(Boolean).join(", "),
        website: tags.website || tags["contact:website"] || "",
        hours: tags.opening_hours || ""
      };
    }).filter(place => {
      if (!place) return false;
      const key = place.name.toLowerCase().trim();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }

  async function searchPlaces(location) {
    const key = `places:${location.lat.toFixed(3)}:${location.lon.toFixed(3)}`;
    if (cache.has(key)) return cache.get(key);

    const query = `
      [out:json][timeout:20];
      (
        nwr(around:25000,${location.lat},${location.lon})["tourism"~"attraction|museum|viewpoint|zoo|theme_park|gallery|hotel|hostel|guest_house"];
        nwr(around:25000,${location.lat},${location.lon})["historic"];
        nwr(around:25000,${location.lat},${location.lon})["heritage"];
        nwr(around:25000,${location.lat},${location.lon})["leisure"~"park|nature_reserve|garden"];
        nwr(around:25000,${location.lat},${location.lon})["natural"~"beach|waterfall|cave_entrance|hot_spring"];
        nwr(around:25000,${location.lat},${location.lon})["amenity"~"restaurant|cafe|fast_food|food_court"];
        nwr(around:25000,${location.lat},${location.lon})["shop"];
      );
      out center tags;
    `;

    const endpoints = [
      "https://overpass-api.de/api/interpreter",
      "https://overpass.kumi.systems/api/interpreter"
    ];

    for (const endpoint of endpoints) {
      try {
        const data = await fetchJSON(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8" },
          body: "data=" + encodeURIComponent(query)
        }, 25000);

        const found = normalizePlaces(data.elements || []);
        if (found.length) {
          cache.set(key, found);
          return found;
        }
      } catch (error) {
        // Try the backup map data server.
      }
    }

    cache.set(key, []);
    return [];
  }

  function distance(a, b) {
    const rad = n => n * Math.PI / 180;
    const dLat = rad(b.lat - a.lat);
    const dLon = rad(b.lon - a.lon);
    const value = Math.sin(dLat / 2) ** 2 +
      Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) *
      Math.sin(dLon / 2) ** 2;
    return 6371 * 2 * Math.atan2(Math.sqrt(value), Math.sqrt(1 - value));
  }

  function mapLink(place) {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place.name + " " + destination)}`;
  }

  function directionsLink(from, to, mode = "driving") {
    const url = new URL("https://www.google.com/maps/dir/");
    url.searchParams.set("api", "1");
    url.searchParams.set("origin", from);
    url.searchParams.set("destination", to);
    url.searchParams.set("travelmode", mode);
    return url.toString();
  }

  function sortByInterest(list, interests) {
    return [...list].sort((a, b) => {
      function score(place) {
        let points = 0;
        if (interests.includes("nature") && place.type === "nature") points += 5;
        if (interests.includes("culture") && ["heritage", "museum"].includes(place.type)) points += 5;
        if (interests.includes("adventure") && ["nature", "attraction"].includes(place.type)) points += 4;
        if (interests.includes("food") && ["food", "cafe"].includes(place.type)) points += 5;
        if (interests.includes("shopping") && place.type === "shopping") points += 5;
        if (interests.includes("relaxation") && place.type === "nature") points += 3;
        if (interests.includes("family") && ["attraction", "nature", "museum"].includes(place.type)) points += 3;
        if (interests.includes("romantic") && ["nature", "attraction"].includes(place.type)) points += 3;
        return points;
      }
      return score(b) - score(a);
    });
  }

  function nearest(available, from) {
    if (!available.length) return null;
    let index = 0;
    let best = Infinity;
    available.forEach((place, i) => {
      const d = distance(from, place);
      if (d < best) { best = d; index = i; }
    });
    return available.splice(index, 1)[0];
  }

  function selectedInterests() {
    return [...document.querySelectorAll('input[name="interest"]:checked')].map(input => input.value);
  }

  function getFoodNear(place, foodPool) {
    if (!foodPool.length) return null;
    let best = foodPool[0];
    let bestDistance = Infinity;
    for (const item of foodPool) {
      const d = distance(place || destinationLocation, item);
      if (d < bestDistance) { best = item; bestDistance = d; }
    }
    return best;
  }

  function buildSchedule(days, interests, foundPlaces) {
    const activityPool = sortByInterest(
      foundPlaces.filter(p => ["attraction", "nature", "heritage", "museum", "shopping"].includes(p.type)),
      interests
    );
    const foodPool = foundPlaces.filter(p => ["food", "cafe"].includes(p.type));
    const stayPool = foundPlaces.filter(p => p.type === "stay");

    const remaining = [...activityPool];
    const schedules = [];
    let current = destinationLocation;

    for (let day = 1; day <= days; day++) {
      const first = nearest(remaining, current);
      const second = nearest(remaining, first || current);
      const lunch = getFoodNear(first || current, foodPool);
      const dinner = getFoodNear(second || current, foodPool);

      schedules.push({ day, first, second, lunch, dinner });
      if (second) current = second;
      else if (first) current = first;
    }

    return { schedules, stays: stayPool };
  }

  function costForType(type) {
    const estimates = {
      attraction: 200,
      nature: 150,
      heritage: 100,
      museum: 150,
      shopping: 0,
      food: 250,
      cafe: 150,
      other: 100
    };
    return estimates[type] ?? 100;
  }

  function activityDescription(place) {
    if (!place) return "Keep this period flexible. Ask your accommodation or local tourism office for a currently operating nearby attraction.";
    const descriptions = {
      attraction: "Explore the attraction, read its visitor information, take photographs, and allow time to enjoy the surroundings.",
      nature: "Enjoy the natural scenery. Follow local safety rules, stay on marked paths, and avoid leaving litter.",
      heritage: "Discover the local history and heritage. Respect site rules and cultural practices.",
      museum: "Explore the exhibits and learn about the destination's history, culture, and community.",
      shopping: "Explore local shops and look for locally made products and souvenirs."
    };
    return descriptions[place.type] || "Explore the place and confirm visitor information before arriving.";
  }

  function transportText(from, to) {
    if (!to) return "No mapped stop was found. Ask your accommodation for a safe local transport recommendation.";
    const km = from ? distance(from, to) : 0;
    if (km < 0.8) {
      return `Walk approximately ${Math.max(5, Math.round(km * 12))}–${Math.max(10, Math.round(km * 18))} minutes, subject to the actual pedestrian route. Check the walking map.`;
    }
    return `Suggested local tricycle or taxi. Confirm the fare before boarding. The road distance and traffic may differ from the straight-line distance of approximately ${km.toFixed(1)} km.`;
  }

  function travelLink(from, to, mode) {
    if (!to) return "";
    const start = from ? `${from.lat},${from.lon}` : destination;
    return directionsLink(start, `${to.lat},${to.lon}`, mode);
  }

  function row(time, title, details, transport, cost, place, from, free = false) {
    const link = place ? `<a target="_blank" rel="noopener" href="${mapLink(place)}">View place ↗</a>` : "";
    const route = place ? `<a target="_blank" rel="noopener" href="${travelLink(from, place, "walking")}">Walking route ↗</a>` : "";
    return `
      <tr class="${free ? "free-row" : ""}">
        <td>${escapeHTML(time)}</td>
        <td>
          <strong class="row-title">${escapeHTML(title)}</strong>
          <span class="row-description">${escapeHTML(details)}</span>
          ${link} ${route}
        </td>
        <td>${escapeHTML(transport)}</td>
        <td>${money(cost, "PHP")}</td>
      </tr>`;
  }

  function renderDay(schedule) {
    const { first, second, lunch, dinner } = schedule;
    const dayRows = [];
    let total = 0;

    function add(...args) {
      total += Number(args[4]) || 0;
      dayRows.push(row(...args));
    }

    add("7:00–8:00 AM", "Breakfast and preparation",
      "Have breakfast, refill drinking water, prepare your day bag, sunscreen, identification, and cash.",
      "Walk from your accommodation if nearby; otherwise ask reception to arrange a local ride.",
      200, null, null);

    add("8:00–8:45 AM", "Travel to your first stop",
      first ? `Proceed to ${first.name}. Check the route before leaving and allow extra time for traffic.` : "Ask your accommodation or the local tourism office for a verified attraction.",
      transportText(destinationLocation, first),
      120, first, destinationLocation);

    add("8:45–11:00 AM", first ? first.name : "Morning sightseeing",
      activityDescription(first),
      first ? "Walk around the attraction. Follow marked paths and visitor instructions." : "Use a locally confirmed transport option.",
      first ? costForType(first.type) : 0, first, first);

    add("11:00–11:30 AM", "Rest and refreshments",
      "Take a break, use the restroom, drink water, and review the next stop.",
      "Walk to a nearby refreshment stop if available.",
      100, null, first);

    add("11:30 AM–1:00 PM", lunch ? `Lunch at ${lunch.name}` : "Lunch break",
      lunch ? "Have lunch at this mapped food establishment. Check the menu, operating hours, and current prices before ordering." : "Choose a currently operating restaurant near your location.",
      lunch ? transportText(first, lunch) : "Walk to a nearby restaurant or ask locally for a recommendation.",
      300, lunch, first);

    add("1:00–1:45 PM", "Transfer to the afternoon activity",
      second ? `Travel to ${second.name}. Allow extra time for road conditions and traffic.` : "Keep this time flexible for a nearby activity or a longer rest.",
      transportText(lunch || first, second),
      120, second, lunch || first);

    add("1:45–4:00 PM", second ? second.name : "Afternoon exploration",
      activityDescription(second),
      second ? "Explore the site at your own pace. Use marked paths and follow local instructions." : "Enjoy a relaxed afternoon or ask the local tourism office for a verified option.",
      second ? costForType(second.type) : 0, second, second);

    add("4:00–5:30 PM", "Free time and personal break",
      "Return to your accommodation, relax, freshen up, enjoy the pool if available, shop nearby, or simply rest. This time is intentionally unbooked.",
      "Walk only where there is a safe pedestrian path. Otherwise arrange a local ride.",
      0, null, second, true);

    add("5:30–7:00 PM", dinner ? `Dinner at ${dinner.name}` : "Dinner near your accommodation",
      dinner ? "Enjoy dinner at this mapped establishment. Check its current menu and closing time." : "Choose a restaurant near your accommodation and confirm it is open.",
      dinner ? transportText(second, dinner) : "Walk if nearby or use a local tricycle.",
      350, dinner, second);

    add("7:00–9:00 PM", "Evening at your own pace",
      "Enjoy a safe public area, buy essentials, take a relaxed walk in a well-lit area, or return to your accommodation to rest.",
      "Use a safe walking route or arrange a return ride. Avoid isolated areas.",
      100, null, dinner, true);

    return `
      <article class="day-card">
        <div class="day-heading">
          <div class="day-number">${String(schedule.day).padStart(2, "0")}</div>
          <div><h4>Day ${schedule.day}</h4><p>${schedule.day === 1 ? "Arrival and first discoveries" : "Explore, experience, and enjoy"}</p></div>
          <span class="day-label">DAILY TOUR GUIDE PLAN</span>
        </div>
        <div class="table-wrap">
          <table class="itinerary-table">
            <thead><tr><th>Time</th><th>Activity and tour guide notes</th><th>Transportation / walking instructions</th><th>Estimated cost</th></tr></thead>
            <tbody>${dayRows.join("")}</tbody>
          </table>
        </div>
        <p class="route-note">Illustrative daily allowance: ${money(total, "PHP")} per person. Walking estimates are based on approximate straight-line distance; use the linked map to confirm the actual pedestrian route.</p>
      </article>`;
  }

  function renderStays(stays) {
    const list = stays.slice(0, 8);
    const cards = list.map(place => `
      <article class="recommendation-card">
        <h4>${escapeHTML(place.name)}</h4>
        <p>${escapeHTML(place.address || "Address not listed in map data.")}</p>
        <small>Mapped accommodation listing · Contact the property for current room rates and availability.</small><br>
        <a href="${mapLink(place)}" target="_blank" rel="noopener">View property location ↗</a>
      </article>
    `);

    if (!cards.length) {
      cards.push(`
        <article class="recommendation-card">
          <h4>No named accommodation found in map results</h4>
          <p>Search for hotels and guesthouses in the destination's town center. Compare guest reviews, exact location, cancellation terms, and transport access before booking.</p>
          <small>Suggested search allowance: PHP 1,200–3,000 per room per night. Not a live quote.</small>
          <a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent("hotel " + destination)}" target="_blank" rel="noopener">Search hotels on Google Maps ↗</a>
        </article>
      `);
    }

    $("stayResults").innerHTML = cards.join("");
  }

  function renderBudget(data) {
    const rows = [
      ["Local transportation during the trip", data.days * 240 * data.travelers],
      ["Accommodation", data.nights * 1800 * data.rooms],
      ["Food and refreshments", data.days * 850 * data.travelers],
      ["Attractions and activities", data.days * 350 * data.travelers],
      ["Other expenses", data.days * 150 * data.travelers]
    ];

    if (data.origin && data.origin.toLowerCase().includes("quezon city") &&
        data.destination.toLowerCase().includes("puerto princesa")) {
      rows.unshift(["Estimated return flights (planning allowance)", 7000 * data.travelers]);
      rows.push(["Airport and terminal transfers (allowance)", 800 * data.travelers]);
    } else {
      rows.unshift(["Origin-to-destination travel", 0]);
    }

    const subtotal = rows.reduce((sum, item) => sum + item[1], 0);
    const contingency = Math.round(subtotal * 0.10);
    const total = subtotal + contingency;

    const currency = data.currency;
    const converted = amount => {
      if (currency === "PHP") return amount;
      const rates = { USD: 0.017, EUR: 0.016, GBP: 0.014, JPY: 2.6, SGD: 0.023 };
      return amount * (rates[currency] || 1);
    };

    $("budgetResults").innerHTML = `
      <div class="table-wrap">
        <table class="cost-table">
          <thead><tr><th>Expense category</th><th>Estimated group cost</th></tr></thead>
          <tbody>
            ${rows.map(([label, amount]) => `<tr><td>${escapeHTML(label)}</td><td>${money(converted(amount), currency)}</td></tr>`).join("")}
            <tr><td>Emergency / price-change allowance (10%)</td><td>${money(converted(contingency), currency)}</td></tr>
          </tbody>
        </table>
      </div>
      <div class="cost-total"><span>ESTIMATED TOTAL FOR ${data.travelers} TRAVELER(S)</span><strong>${money(converted(total), currency)} ${currency}</strong></div>
    `;

    $("budgetNote").textContent =
      `Accommodation is estimated at PHP 1,800 per room per night, with ${data.rooms} room(s) for ${data.nights} night(s). Food, local transport, and activity costs are planning allowances, not confirmed quotes. Origin-to-destination fares are not included unless a specific route allowance is shown. Enter your actual travel dates and check provider prices before booking.`;

    data.calculatedTotal = total;
  }

  function renderOverview(data) {
    const items = [
      ["Place of origin", data.origin || "Not provided"],
      ["Destination", data.destination],
      ["Duration", `${data.days} days / ${data.nights} nights`],
      ["Travelers", `${data.travelers} person(s)`],
      ["Travel date", data.travelDate || "Not specified"],
      ["Budget entered", data.budget ? money(data.budget, data.currency) : "Suggested estimate"]
    ];

    $("tripOverview").innerHTML = items.map(([label, value]) => `
      <div class="overview-item"><small>${escapeHTML(label)}</small><strong>${escapeHTML(value)}</strong></div>
    `).join("") + `
      <p class="route-note">Route map: <a href="${directionsLink(data.origin || destination, destination, "driving")}" target="_blank" rel="noopener">Open journey in Google Maps ↗</a></p>
    `;
  }

  function renderTips(data) {
    const tips = [
      ["Before departure", "Confirm your flight, bus, ferry, or other intercity transport. Check terminal locations and arrival times."],
      ["Accommodation", "Contact the property directly to confirm room availability, check-in time, exact address, and total price."],
      ["Transportation", "Confirm tricycle, taxi, jeepney, boat, or shuttle fares before travelling. Use map links to check actual routes."],
      ["Entrance fees", "Check attraction fees, local environmental fees, permits, and tour requirements before visiting."],
      ["Budget", "Carry an emergency allowance. Prices can change according to season, demand, and availability."],
      ["Your travel needs", data.needs === "senior" ? "Allow more rest breaks and confirm walking surfaces, slopes, and seating." :
        data.needs === "wheelchair" ? "Contact venues to confirm step-free access, accessible toilets, and transport." :
        data.needs === "family" ? "Check age restrictions, child facilities, and activity safety requirements." :
        data.needs === "halal" ? "Confirm Halal certification and food preparation directly with restaurants." :
        data.needs === "dietary" ? "Contact restaurants about ingredients and food preparation before dining." :
        "Confirm any personal requirements with the attraction, restaurant, or accommodation provider."]
    ];

    $("travelTips").innerHTML = tips.map(([title, description]) => `
      <article class="recommendation-card"><h4>${escapeHTML(title)}</h4><p>${escapeHTML(description)}</p></article>
    `).join("");
  }

  tripForm.addEventListener("submit", async event => {
    event.preventDefault();

    const current = ++requestId;
    const data = {
      origin,
      destination,
      days: Math.max(1, Math.min(14, Number($("days").value) || 1)),
      nights: Math.max(0, (Number($("days").value) || 1) - 1),
      travelers: Math.max(1, Number($("travelers").value) || 1),
      budget: Number($("budget").value) || 0,
      currency: $("currency").value,
      travelDate: $("travelDate").value,
      interests: selectedInterests(),
      needs: $("travelNeeds").value
    };

    data.rooms = Math.max(1, Math.ceil(data.travelers / 2));

    showLoading("Locating your destination...");

    try {
      destinationLocation = await geocode(destination);
      if (current !== requestId) return;

      $("loadingText").textContent = "Finding named attractions, restaurants, and accommodation listings...";
      places = await searchPlaces(destinationLocation);
      if (current !== requestId) return;

      $("loadingText").textContent = "Organizing nearby stops and preparing your tour guide schedule...";
      const plan = buildSchedule(data.days, data.interests, places);

      data.schedules = plan.schedules;
      data.stays = plan.stays;
      lastTrip = data;

      $("resultTitle").textContent = `${destination} Travel Itinerary`;
      $("resultSubtitle").textContent =
        `${origin ? origin + " → " : ""}${destination} · ${data.days} days · ${data.travelers} traveler(s)`;

      renderOverview(data);
      $("dayResults").innerHTML = data.schedules.map(renderDay).join("");
      renderStays(data.stays);
      renderBudget(data);
      renderTips(data);

      $("loadingPanel").classList.add("hidden");
      results.classList.remove("hidden");

      addMessage(
        `Your ${data.days}-day itinerary for ${destination} is ready. I've organized the mapped places into a daily plan with estimated expenses, transport guidance, free time, and accommodation listings. Please review the estimates before travelling.`,
        "assistant"
      );

      results.scrollIntoView({ behavior: "smooth", block: "start" });

    } catch (error) {
      if (current !== requestId) return;
      $("loadingPanel").classList.add("hidden");
      showForm();
      addMessage(error.message || "I couldn't complete the search. Please try again.", "assistant");
    }
  });
});
