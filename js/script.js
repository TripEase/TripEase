
"use strict";

document.addEventListener("DOMContentLoaded", () => {
  const $ = (id) => document.getElementById(id);

  const elements = {
    destinationForm: $("destinationForm"),
    destinationInput: $("destinationInput"),
    chatMessages: $("chatMessages"),
    emptyWorkspace: $("emptyWorkspace"),
    tripFormSection: $("tripFormSection"),
    destinationName: $("destinationName"),
    editDestination: $("editDestination"),
    tripForm: $("tripForm"),
    budget: $("budget"),
    currency: $("currency"),
    days: $("days"),
    travelers: $("travelers"),
    travelStyle: $("travelStyle"),
    additionalNeeds: $("additionalNeeds"),
    formError: $("formError"),
    loadingPanel: $("loadingPanel"),
    loadingText: $("loadingText"),
    results: $("results"),
    resultTitle: $("resultTitle"),
    resultSubtitle: $("resultSubtitle"),
    tripOverview: $("tripOverview"),
    dayResults: $("dayResults"),
    stayResults: $("stayResults"),
    budgetResults: $("budgetResults"),
    budgetNote: $("budgetNote"),
    travelTips: $("travelTips"),
    themeToggle: $("themeToggle"),
    resetButton: $("resetButton"),
    newPlanButton: $("newPlanButton"),
    printButton: $("printButton")
  };

  let currentRoute = { origin: "", destination: "" };
  let currentPlan = null;
  let destinationData = null;

  const PHP_PER_CURRENCY = {
    PHP: 1,
    USD: 58,
    EUR: 63,
    GBP: 74,
    JPY: 0.39
  };

  const currencySymbols = {
    PHP: "₱",
    USD: "$",
    EUR: "€",
    GBP: "£",
    JPY: "¥"
  };

  const DEFAULT_COSTS = {
    budget: 1500,
    balanced: 2300,
    comfort: 3600
  };

  const DESTINATION_HINTS = [
    {
      match: ["puerto princesa", "puerto princesa city"],
      lat: 9.7392,
      lon: 118.7353,
      name: "Puerto Princesa City, Palawan"
    },
    {
      match: ["el nido"],
      lat: 11.1956,
      lon: 119.4020,
      name: "El Nido, Palawan"
    },
    {
      match: ["coron"],
      lat: 12.0000,
      lon: 120.2043,
      name: "Coron, Palawan"
    },
    {
      match: ["boracay"],
      lat: 11.9674,
      lon: 121.9248,
      name: "Boracay, Aklan"
    },
    {
      match: ["cebu city", "cebu"],
      lat: 10.3157,
      lon: 123.8854,
      name: "Cebu City, Cebu"
    },
    {
      match: ["bohol", "tagbilaran"],
      lat: 9.6470,
      lon: 123.8550,
      name: "Tagbilaran, Bohol"
    },
    {
      match: ["siargao", "general luna"],
      lat: 9.7842,
      lon: 126.1588,
      name: "General Luna, Siargao"
    },
    {
      match: ["baguio"],
      lat: 16.4023,
      lon: 120.5960,
      name: "Baguio City"
    },
    {
      match: ["vigan"],
      lat: 17.5747,
      lon: 120.3869,
      name: "Vigan, Ilocos Sur"
    },
    {
      match: ["davao"],
      lat: 7.1907,
      lon: 125.4553,
      name: "Davao City"
    },
    {
      match: ["iloilo"],
      lat: 10.7202,
      lon: 122.5621,
      name: "Iloilo City"
    },
    {
      match: ["dumaguete"],
      lat: 9.3068,
      lon: 123.3054,
      name: "Dumaguete City"
    },
    {
      match: ["tagaytay"],
      lat: 14.1153,
      lon: 120.9621,
      name: "Tagaytay City"
    },
    {
      match: ["manila"],
      lat: 14.5995,
      lon: 120.9842,
      name: "Manila"
    },
    {
      match: ["quezon city"],
      lat: 14.6760,
      lon: 121.0437,
      name: "Quezon City"
    }
  ];

  const DAY_SLOTS = [
    {
      time: "6:30–7:30 AM",
      title: "Wake up and prepare",
      kind: "start",
      description: "Freshen up, get dressed, prepare your day bag, drinking water, sunscreen, and personal essentials."
    },
    {
      time: "7:30–8:30 AM",
      title: "Breakfast",
      kind: "food",
      description: "Have breakfast near your accommodation. Ask the staff about the best way to reach your first stop."
    },
    {
      time: "8:30–10:30 AM",
      title: "Morning attraction",
      kind: "attraction",
      description: "Explore the first recommended attraction. Allow time for photographs, sightseeing, and reading the site's visitor information."
    },
    {
      time: "10:30–11:00 AM",
      title: "Travel to the next stop",
      kind: "transfer",
      description: "Follow the route link and confirm the available local transport before departing."
    },
    {
      time: "11:00 AM–12:00 PM",
      title: "Second discovery",
      kind: "attraction",
      description: "Visit another nearby point of interest. Keep your belongings secure and follow local visitor rules."
    },
    {
      time: "12:00–1:00 PM",
      title: "Lunch",
      kind: "food",
      description: "Stop for lunch at a restaurant or food place in the destination area."
    },
    {
      time: "1:00–1:30 PM",
      title: "Rest and refresh",
      kind: "rest",
      description: "Take a short break, drink water, use the restroom, and prepare for the afternoon."
    },
    {
      time: "1:30–3:30 PM",
      title: "Afternoon experience",
      kind: "attraction",
      description: "Continue exploring. Check admission requirements and the remaining travel time before setting out."
    },
    {
      time: "3:30–4:30 PM",
      title: "Free time",
      kind: "free",
      description: "Enjoy personal time. You may relax, take photos, browse local shops, or return to your accommodation."
    },
    {
      time: "4:30–5:30 PM",
      title: "Return and freshen up",
      kind: "rest",
      description: "Return to your accommodation, rest, and prepare for the evening."
    },
    {
      time: "5:30–7:00 PM",
      title: "Dinner",
      kind: "food",
      description: "Enjoy dinner and try a local specialty. Check menu prices before ordering."
    },
    {
      time: "7:00–8:30 PM",
      title: "Evening at your own pace",
      kind: "free",
      description: "Enjoy free time near your accommodation. Avoid unfamiliar or poorly lit areas late at night."
    }
  ];

  function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, (character) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    })[character]);
  }

  function selectedInterests() {
    return Array.from(
      document.querySelectorAll('input[name="interest"]:checked')
    ).map((input) => input.value);
  }

  function parseRoute(value) {
    const cleaned = value.trim();
    const separators = [
      /\s*(?:→|->|➜| to )\s*/i,
      /\s*—\s*/,
      /\s+–\s+/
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

    return { origin: "", destination: cleaned };
  }

  function addChatMessage(message, type = "assistant") {
    const wrapper = document.createElement("div");
    wrapper.className = `chat-message ${type}-message`;

    const avatar = document.createElement("div");
    avatar.className = "message-avatar";
    avatar.textContent = type === "assistant" ? "✦" : "●";

    const bubble = document.createElement("div");
    bubble.className = "message-bubble";
    bubble.textContent = message;

    wrapper.append(avatar, bubble);
    elements.chatMessages.appendChild(wrapper);
    elements.chatMessages.scrollTop = elements.chatMessages.scrollHeight;
  }

  function showForm() {
    elements.emptyWorkspace.classList.add("hidden");
    elements.tripFormSection.classList.remove("hidden");
    elements.loadingPanel.classList.add("hidden");
    elements.results.classList.add("hidden");
    elements.destinationName.textContent =
      `${currentRoute.origin || "Your starting point"} → ${currentRoute.destination}`;
    elements.formError.textContent = "";
    elements.tripFormSection.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  function showLoading(message) {
    elements.tripFormSection.classList.add("hidden");
    elements.emptyWorkspace.classList.add("hidden");
    elements.results.classList.add("hidden");
    elements.loadingPanel.classList.remove("hidden");
    elements.loadingText.textContent = message;
  }

  function getHint(destination) {
    const normalized = destination.toLowerCase();
    return DESTINATION_HINTS.find((hint) =>
      hint.match.some((term) => normalized.includes(term))
    );
  }

  async function geocodeDestination(destination) {
    const hint = getHint(destination);

    if (hint) {
      return {
        lat: hint.lat,
        lon: hint.lon,
        name: hint.name,
        display_name: hint.name
      };
    }

    const url = new URL("https://nominatim.openstreetmap.org/search");
    url.searchParams.set("q", `${destination}, Philippines`);
    url.searchParams.set("format", "jsonv2");
    url.searchParams.set("limit", "1");
    url.searchParams.set("countrycodes", "ph");

    const response = await fetch(url.toString(), {
      headers: { "Accept": "application/json" }
    });

    if (!response.ok) throw new Error("The destination search service is unavailable.");

    const results = await response.json();
    if (!results.length) {
      throw new Error("We couldn't locate that destination. Try adding its city, province, or country.");
    }

    return {
      lat: Number(results[0].lat),
      lon: Number(results[0].lon),
      name: results[0].display_name.split(",").slice(0, 3).join(","),
      display_name: results[0].display_name
    };
  }

  async function getNearbyPlaces(location) {
    const query = `
      [out:json][timeout:25];
      (
        node(around:10000,${location.lat},${location.lon})["tourism"~"attraction|museum|viewpoint|zoo|theme_park|gallery"];
        way(around:10000,${location.lat},${location.lon})["tourism"~"attraction|museum|viewpoint|zoo|theme_park|gallery"];
        relation(around:10000,${location.lat},${location.lon})["tourism"~"attraction|museum|viewpoint|zoo|theme_park|gallery"];
        node(around:10000,${location.lat},${location.lon})["historic"];
        way(around:10000,${location.lat},${location.lon})["historic"];
        node(around:10000,${location.lat},${location.lon})["leisure"~"park|garden|nature_reserve"];
        way(around:10000,${location.lat},${location.lon})["leisure"~"park|garden|nature_reserve"];
      );
      out center tags;
    `;

    const response = await fetch("https://overpass-api.de/api/interpreter", {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=UTF-8" },
      body: query
    });

    if (!response.ok) throw new Error("The public place directory is temporarily unavailable.");

    const data = await response.json();
    return (data.elements || [])
      .map((item) => {
        const tags = item.tags || {};
        const center = item.center || item;
        const name = tags.name || tags["name:en"] || tags.official_name;

        if (!name || !center.lat || !center.lon) return null;

        return {
          name,
          lat: Number(center.lat),
          lon: Number(center.lon),
          category: tags.tourism || tags.historic || tags.leisure || "place",
          description: describePlace(tags),
          tags
        };
      })
      .filter(Boolean)
      .filter((place, index, array) =>
        array.findIndex((item) => item.name.toLowerCase() === place.name.toLowerCase()) === index
      );
  }

  function describePlace(tags) {
    const type = tags.tourism || tags.historic || tags.leisure || "";
    const descriptions = {
      attraction: "A listed visitor attraction in the destination.",
      museum: "A museum where visitors can explore local history, culture, or collections.",
      viewpoint: "A viewpoint or scenic stop for enjoying the surrounding landscape.",
      zoo: "A zoo or animal-related visitor attraction.",
      gallery: "A gallery or exhibition space.",
      park: "A public green space for a walk or relaxing break.",
      nature_reserve: "A protected natural area. Follow local conservation rules."
    };

    return descriptions[type] || "A mapped place of local interest. Check visitor access before travelling.";
  }

  async function getNearbyBusinesses(location, type) {
    const query = `
      [out:json][timeout:25];
      (
        node(around:7000,${location.lat},${location.lon})["${type}"];
        way(around:7000,${location.lat},${location.lon})["${type}"];
      );
      out center tags;
    `;

    const response = await fetch("https://overpass-api.de/api/interpreter", {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=UTF-8" },
      body: query
    });

    if (!response.ok) return [];

    const data = await response.json();

    return (data.elements || []).map((item) => {
      const tags = item.tags || {};
      const center = item.center || item;
      const name = tags.name || tags["name:en"];

      if (!name || !center.lat || !center.lon) return null;

      return {
        name,
        lat: Number(center.lat),
        lon: Number(center.lon),
        type: tags[type] || type,
        address: [
          tags["addr:street"],
          tags["addr:city"]
        ].filter(Boolean).join(", ")
      };
    }).filter(Boolean);
  }

  function googleDirectionsUrl(from, to, mode = "driving") {
    const url = new URL("https://www.google.com/maps/dir/");
    url.searchParams.set("api", "1");
    url.searchParams.set("origin", from);
    url.searchParams.set("destination", to);
    url.searchParams.set("travelmode", mode);
    return url.toString();
  }

  function googleSearchUrl(query) {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
  }

  function formatPHP(amount) {
    return new Intl.NumberFormat("en-PH", {
      style: "currency",
      currency: "PHP",
      maximumFractionDigits: 0
    }).format(Math.round(amount));
  }

  function formatMoney(amount) {
    const currency = elements.currency.value;
    const converted = amount / (PHP_PER_CURRENCY[currency] || 1);

    return new Intl.NumberFormat("en", {
      style: "currency",
      currency,
      maximumFractionDigits: currency === "JPY" ? 0 : 2
    }).format(converted);
  }

  function getDistanceKm(a, b) {
    const toRadians = (degrees) => degrees * Math.PI / 180;
    const dLat = toRadians(b.lat - a.lat);
    const dLon = toRadians(b.lon - a.lon);
    const lat1 = toRadians(a.lat);
    const lat2 = toRadians(b.lat);

    const value =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;

    return 6371 * 2 * Math.atan2(Math.sqrt(value), Math.sqrt(1 - value));
  }

  function sortByDistance(places, start) {
    const remaining = [...places];
    const ordered = [];
    let current = start;

    while (remaining.length) {
      let nearestIndex = 0;
      let nearestDistance = Infinity;

      remaining.forEach((place, index) => {
        const distance = getDistanceKm(current, place);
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

  function getAccommodationAllowance(style) {
    if (style === "budget") return 1400;
    if (style === "comfort") return 3800;
    return 2300;
  }

  function getDailyAllowance(style) {
    return DEFAULT_COSTS[style] || DEFAULT_COSTS.balanced;
  }

  function estimateTrip(plan) {
    const nights = Math.max(0, plan.days - 1);
    const travelers = plan.travelers;
    const accommodationPerNight = getAccommodationAllowance(plan.style);
    const accommodation = accommodationPerNight * nights;

    const dailyLocalTransport = plan.style === "budget" ? 350 :
      plan.style === "comfort" ? 1000 : 600;

    const transport = dailyLocalTransport * plan.days * travelers;
    const food = (plan.style === "budget" ? 650 :
      plan.style === "comfort" ? 1500 : 950) * plan.days * travelers;

    const activities = (plan.style === "budget" ? 450 :
      plan.style === "comfort" ? 1200 : 750) * plan.days * travelers;

    const intercity = estimateIntercityTransport(plan.origin, plan.destination, travelers);
    const other = (food + transport + activities) * 0.08;

    return {
      accommodation,
      transport,
      food,
      activities,
      intercity,
      other,
      total: accommodation + transport + food + activities + intercity + other
    };
  }

  function estimateIntercityTransport(origin, destination, travelers) {
    const originText = origin.toLowerCase();
    const destinationText = destination.toLowerCase();

    const isPalawan = /palawan|puerto princesa|el nido|coron/.test(destinationText);
    const isManila = /manila|quezon city|pasay|makati|parañaque/.test(originText);

    if (isPalawan && isManila) return 7000 * travelers;
    if (isManila) return 2500 * travelers;
    return 2500 * travelers;
  }

  function chooseTransport(from, to) {
    const distance = getDistanceKm(from, to);

    if (distance < 0.6) {
      return "Walk if the route is pedestrian-accessible. Check the walking route and local conditions first.";
    }

    if (distance < 3) {
      return "A short tricycle or taxi ride may be practical. Walking may also be possible if the road has safe pedestrian access.";
    }

    if (distance < 10) {
      return "Use a licensed tricycle, taxi, jeepney, or local ride-hailing service where available. Confirm the fare before departure.";
    }

    return "Use a licensed local transfer, taxi, or tour vehicle. Confirm the pickup point and fare with the operator.";
  }

  function nearestPlace(places, point) {
    if (!places.length) return null;
    return [...places].sort(
      (a, b) => getDistanceKm(a, point) - getDistanceKm(b, point)
    )[0];
  }

  function selectPlacesForDays(places, days, location) {
    const sorted = sortByDistance(places, location);
    const needed = Math.max(3, Math.min(days * 3, 24));
    return sorted.slice(0, needed);
  }

  function getPlaceForSlot(plan, dayIndex, slotIndex) {
    const index = (dayIndex * 3 + slotIndex) % Math.max(plan.places.length, 1);
    return plan.places[index] || null;
  }

  function getBusinessForMeal(plan, point, mealIndex) {
    const list = plan.restaurants;
    if (!list.length) return null;
    const ordered = [...list].sort(
      (a, b) => getDistanceKm(a, point) - getDistanceKm(b, point)
    );
    return ordered[mealIndex % ordered.length];
  }

  function getDayRows(plan, dayIndex) {
    const dayNumber = dayIndex + 1;
    const isFirst = dayIndex === 0;
    const isLast = dayIndex === plan.days - 1;

    const attractionA = getPlaceForSlot(plan, dayIndex, 0);
    const attractionB = getPlaceForSlot(plan, dayIndex, 1);
    const attractionC = getPlaceForSlot(plan, dayIndex, 2);

    const rows = DAY_SLOTS.map((slot) => ({ ...slot }));

    rows.forEach((row) => {
      if (row.kind === "attraction") {
        if (row.title === "Morning attraction") row.place = attractionA;
        else if (row.title === "Second discovery") row.place = attractionB;
        else row.place = attractionC;
      }

      if (row.kind === "food") {
        const mealIndex = row.title === "Breakfast" ? 0 :
          row.title === "Lunch" ? 1 : 2;
        row.business = getBusinessForMeal(
          plan,
          row.place || plan.location,
          mealIndex + dayIndex
        );
      }
    });

    if (isFirst) {
      rows.unshift({
        time: "Before departure",
        title: "Travel from your place of origin",
        kind: "start",
        description: `Begin your journey from ${plan.origin || "your place of origin"}. Check your departure terminal, transport connection, luggage allowance, and travel documents. The exact route and fare depend on your travel date.`,
        cost: plan.costs.intercity / Math.max(plan.days, 1),
        routeFrom: plan.origin,
        routeTo: plan.destination,
        mode: "driving"
      });
    }

    if (isLast) {
      rows.push({
        time: "After your final activity",
        title: "Return to your place of origin",
        kind: "transfer",
        description: `Allow enough time to reach your departure terminal. Confirm your flight, ferry, bus, or other return transport directly with the operator.`,
        cost: 0,
        routeFrom: plan.destination,
        routeTo: plan.origin,
        mode: "driving"
      });
    }

    return rows;
  }

  function buildPlanRows(plan, dayIndex) {
    const rows = getDayRows(plan, dayIndex);
    let previousPoint = plan.location;

    const perPersonDaily = getDailyAllowance(plan.style);
    const attractionAllowance = perPersonDaily * 0.16;
    const mealAllowance = perPersonDaily * 0.12;
    const transferAllowance = perPersonDaily * 0.08;

    return rows.map((row) => {
      let placeName = "";
      let routeUrl = "";
      let transport = "No additional transport required.";

      if (row.place) {
        placeName = row.place.name;
        transport = chooseTransport(previousPoint, row.place);
        routeUrl = googleDirectionsUrl(
          `${previousPoint.lat},${previousPoint.lon}`,
          `${row.place.lat},${row.place.lon}`,
          "driving"
        );
        previousPoint = row.place;
        row.description = `${row.place.description} Take time to explore, photograph the site, and check visitor rules.`;
      } else if (row.business) {
        placeName = row.business.name;
        transport = chooseTransport(previousPoint, row.business);
        routeUrl = googleDirectionsUrl(
          `${previousPoint.lat},${previousPoint.lon}`,
          `${row.business.lat},${row.business.lon}`,
          "driving"
        );
        previousPoint = row.business;
        row.description = `Stop at ${row.business.name} for your meal. Check its current opening hours, menu, and prices before visiting.`;
      } else if (row.routeFrom && row.routeTo) {
        routeUrl = googleDirectionsUrl(row.routeFrom, row.routeTo);
        transport = "Check the route link for available connections. For inter-island travel, compare flights, ferries, and land transfers.";
      }

      let cost = 0;
      if (row.kind === "food") cost = mealAllowance * plan.travelers;
      if (row.kind === "attraction") cost = attractionAllowance * plan.travelers;
      if (row.kind === "transfer") cost = transferAllowance * plan.travelers;
      if (row.kind === "free") cost = 0;
      if (row.kind === "rest" || row.kind === "start") cost = 0;
      if (row.routeFrom) cost = dayIndex === 0 ? plan.costs.intercity : 0;

      return {
        time: row.time,
        title: row.title,
        placeName,
        description: row.description,
        transport,
        routeUrl,
        cost
      };
    });
  }

  function renderOverview(plan) {
    const cards = [
      ["Starting point", plan.origin || "Not specified"],
      ["Destination", plan.location.name],
      ["Duration", `${plan.days} days / ${Math.max(0, plan.days - 1)} nights`],
      ["Travelers", `${plan.travelers} ${plan.travelers === 1 ? "person" : "people"}`]
    ];

    elements.tripOverview.innerHTML = cards.map(([label, value]) => `
      <div class="overview-card">
        <span>${escapeHTML(label)}</span>
        <strong>${escapeHTML(value)}</strong>
      </div>
    `).join("");
  }

  function renderItinerary(plan) {
    const html = [];

    for (let dayIndex = 0; dayIndex < plan.days; dayIndex += 1) {
      const rows = buildPlanRows(plan, dayIndex);
      const dayTotal = rows.reduce((sum, row) => sum + row.cost, 0);

      const tableRows = rows.map((row) => `
        <tr>
          <td>${escapeHTML(row.time)}</td>
          <td>
            ${escapeHTML(row.title)}
            ${row.placeName ? `<br><strong>${escapeHTML(row.placeName)}</strong>` : ""}
          </td>
          <td>${escapeHTML(row.description)}</td>
          <td>
            ${escapeHTML(row.transport)}
            ${row.routeUrl ? `<br><a class="route-link" href="${escapeHTML(row.routeUrl)}" target="_blank" rel="noopener">Open route ↗</a>` : ""}
          </td>
          <td>${row.cost ? formatMoney(row.cost) : "Free / personal time"}</td>
        </tr>
      `).join("");

      html.push(`
        <article class="day-card">
          <header class="day-header">
            <div class="day-heading">
              <span class="day-badge">${String(dayIndex + 1).padStart(2, "0")}</span>
              <div>
                <h4>Day ${dayIndex + 1}</h4>
                <p>${dayIndex === 0 ? "Arrival and first discoveries" :
                  dayIndex === plan.days - 1 ? "Final day and return journey" :
                  "Explore, experience, and enjoy"}</p>
              </div>
            </div>
            <span class="day-total">Est. ${formatMoney(dayTotal)}</span>
          </header>

          <div class="table-wrap">
            <table class="itinerary-table">
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Activity / exact place</th>
                  <th>Tour guide instructions</th>
                  <th>Transportation / route</th>
                  <th>Estimated cost</th>
                </tr>
              </thead>
              <tbody>${tableRows}</tbody>
            </table>
          </div>

          <div class="day-guide-note">
            <strong>Tour guide's reminder:</strong>
            This is a suggested sequence, not a confirmed timetable.
            Allow extra time for queues, weather, traffic, and local conditions.
          </div>
        </article>
      `);
    }

    elements.dayResults.innerHTML = html.join("");
  }

  function renderAccommodation(plan) {
    const options = plan.hotels.slice(0, 4);
    const nightly = getAccommodationAllowance(plan.style);

    if (!options.length) {
      elements.stayResults.innerHTML = `
        <article class="recommendation-card">
          <h4>Accommodation search</h4>
          <p>No named accommodation listing was returned by the public map directory. Search for hotels or guesthouses near ${escapeHTML(plan.location.name)} and compare recent reviews, location, and cancellation policies.</p>
          <strong>Planning allowance: ${formatMoney(nightly)} per night</strong>
          <a href="${escapeHTML(googleSearchUrl("hotels near " + plan.location.name))}" target="_blank" rel="noopener">Search accommodation ↗</a>
        </article>
      `;
      return;
    }

    elements.stayResults.innerHTML = options.map((hotel, index) => `
      <article class="recommendation-card">
        <h4>${index === 0 ? "Suggested option" : "Alternative option"}: ${escapeHTML(hotel.name)}</h4>
        <p>${hotel.address ? escapeHTML(hotel.address) : "Address details were not listed in the public map record."}</p>
        <p>Check room type, guest reviews, check-in time, breakfast inclusion, and cancellation policy before booking.</p>
        <strong>Estimated allowance: ${formatMoney(nightly)} / room / night</strong>
        <a href="${escapeHTML(googleSearchUrl(hotel.name + " " + plan.location.name))}" target="_blank" rel="noopener">View property details ↗</a>
      </article>
    `).join("");
  }

  function renderBudget(plan) {
    const c = plan.costs;
    const rows = [
      ["Intercity travel (origin and return allowance)", c.intercity],
      ["Local transportation", c.transport],
      ["Accommodation", c.accommodation],
      ["Food and dining", c.food],
      ["Attractions and activities", c.activities],
      ["Other expenses / contingency", c.other]
    ];

    const total = rows.reduce((sum, item) => sum + item[1], 0);
    const perPerson = total / plan.travelers;
    const enteredBudget = plan.enteredBudget;

    const html = `
      <div class="table-wrap">
        <table class="budget-table">
          <thead><tr><th>Expense category</th><th>Estimated group cost</th></tr></thead>
          <tbody>
            ${rows.map(([label, amount]) => `
              <tr><td>${escapeHTML(label)}</td><td>${formatMoney(amount)}</td></tr>
            `).join("")}
            <tr class="grand-total"><td>ESTIMATED TOTAL</td><td>${formatMoney(total)}</td></tr>
            <tr><td>Estimated cost per traveler</td><td>${formatMoney(perPerson)}</td></tr>
          </tbody>
        </table>
      </div>
    `;

    elements.budgetResults.innerHTML = html;

    let note = `Estimated total for ${plan.travelers} traveler(s): ${formatMoney(total)}. `;
    note += `Estimated cost per person: ${formatMoney(perPerson)}. `;

    if (enteredBudget > 0) {
      const difference = enteredBudget - total;
      if (difference >= 0) {
        note += `Your entered budget is ${formatMoney(difference)} above the estimate.`;
      } else {
        note += `Your entered budget is ${formatMoney(Math.abs(difference))} below the estimate. Consider adjusting accommodation, activities, or transport.`;
      }
    } else {
      note += "This is a suggested planning estimate. Review the amounts and adjust them to your actual travel dates and choices.";
    }

    elements.budgetNote.textContent = note;
  }

  function renderTips(plan) {
    const tips = [
      ["Before departure", `Check the actual route from ${plan.origin || "your starting point"} to ${plan.destination}, including flight, ferry, or bus connections where necessary.`],
      ["Accommodation", "Contact the property directly to confirm availability, room rate, check-in rules, and cancellation terms."],
      ["Transportation", "Ask for the fare before boarding local transport. Use licensed operators and confirm the drop-off point."],
      ["Attractions", "Confirm opening hours, entrance fees, reservation requirements, and weather-related closures."],
      ["Budget", "Keep emergency money separate from your daily spending allowance. Carry some cash for small local purchases."],
      ["Pacing", "Do not rush to complete every stop. If a journey takes longer than expected, skip an optional stop rather than sacrificing safety."]
    ];

    elements.travelTips.innerHTML = tips.map(([title, body]) => `
      <div class="tip-card">
        <strong>${escapeHTML(title)}</strong>
        ${escapeHTML(body)}
      </div>
    `).join("");
  }

  function renderPlan(plan) {
    elements.resultTitle.textContent = `Explore ${plan.location.name}`;
    elements.resultSubtitle.textContent =
      `${plan.days} days · ${plan.travelers} traveler(s) · ${plan.interests.length ? plan.interests.join(", ") : "Mixed experiences"}`;

    renderOverview(plan);
    renderItinerary(plan);
    renderAccommodation(plan);
    renderBudget(plan);
    renderTips(plan);

    elements.loadingPanel.classList.add("hidden");
    elements.results.classList.remove("hidden");
    elements.results.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  async function createItinerary() {
    const days = Number(elements.days.value);
    const travelers = Number(elements.travelers.value);
    const interests = selectedInterests();
    const enteredBudget = Number(elements.budget.value || 0);

    if (!Number.isInteger(days) || days < 1 || days > 14) {
      elements.formError.textContent = "Please enter a trip duration from 1 to 14 days.";
      return;
    }

    if (!Number.isInteger(travelers) || travelers < 1 || travelers > 20) {
      elements.formError.textContent = "Please enter between 1 and 20 travelers.";
      return;
    }

    if (elements.budget.value && enteredBudget <= 0) {
      elements.formError.textContent = "Enter a budget greater than zero, or leave it blank.";
      return;
    }

    elements.formError.textContent = "";
    showLoading("Locating your destination...");

    try {
      const location = await geocodeDestination(currentRoute.destination);
      elements.loadingText.textContent = "Finding named attractions and places...";

      let places = [];
      let restaurants = [];
      let hotels = [];

      try {
        places = await getNearbyPlaces(location);
      } catch (error) {
        console.warn("Attraction search unavailable:", error);
      }

      elements.loadingText.textContent = "Looking for restaurants and accommodation...";

      try {
        [restaurants, hotels] = await Promise.all([
          getNearbyBusinesses(location, "amenity"),
          getNearbyBusinesses(location, "tourism")
        ]);
      } catch (error) {
        console.warn("Business search unavailable:", error);
      }

      restaurants = restaurants.filter((item) =>
        /restaurant|cafe|fast_food|food_court|ice_cream|pub/.test(item.type)
      );

      hotels = hotels.filter((item) =>
        /hotel|hostel|guest_house|motel|apartment|chalet/.test(item.type)
      );

      const selectedPlaces = selectPlacesForDays(places, days, location);

      if (selectedPlaces.length === 0) {
        selectedPlaces.push({
          name: location.name,
          lat: location.lat,
          lon: location.lon,
          description: "Explore the main visitor area of this destination. Search for locally recommended attractions and confirm visitor access.",
          category: "destination"
        });
      }

      elements.loadingText.textContent = "Arranging your daily tour schedule...";

      const plan = {
        origin: currentRoute.origin,
        destination: currentRoute.destination,
        location,
        days,
        travelers,
        interests,
        style: elements.travelStyle.value,
        needs: elements.additionalNeeds.value,
        enteredBudget,
        places: selectedPlaces,
        restaurants,
        hotels,
        costs: null
      };

      plan.costs = estimateTrip(plan);
      currentPlan = plan;
      destinationData = { location, places, restaurants, hotels };

      renderPlan(plan);
      addChatMessage(
        `Your ${days}-day itinerary for ${location.name} is ready. I've arranged the schedule, transport guidance, accommodation listings, free time, and estimated budget.`,
        "assistant"
      );
    } catch (error) {
      console.error(error);
      elements.loadingPanel.classList.add("hidden");
      elements.tripFormSection.classList.remove("hidden");
      elements.formError.textContent = error.message ||
        "Something went wrong while preparing your itinerary. Please try again.";
    }
  }

  function resetPlanner() {
    currentRoute = { origin: "", destination: "" };
    currentPlan = null;
    destinationData = null;

    elements.destinationForm.reset();
    elements.tripForm.reset();
    elements.chatMessages.innerHTML = `
      <div class="chat-message assistant-message">
        <div class="message-avatar">✦</div>
        <div class="message-bubble">
          <p>Hello, traveler! I'm <strong>TripEase</strong>.</p>
          <p>Where are you starting your journey, and where would you like to go?</p>
          <p class="example-message">Example: Quezon City → Puerto Princesa, Palawan</p>
          <p>I'll help organize your trip like a tour guide, with a detailed schedule and estimated expenses.</p>
        </div>
      </div>
    `;

    elements.results.classList.add("hidden");
    elements.tripFormSection.classList.add("hidden");
    elements.loadingPanel.classList.add("hidden");
    elements.emptyWorkspace.classList.remove("hidden");
    elements.formError.textContent = "";
    window.scrollTo({ top: 0, behavior: "smooth" });
    elements.destinationInput.focus({ preventScroll: true });
  }

  elements.destinationForm.addEventListener("submit", (event) => {
    event.preventDefault();

    const route = parseRoute(elements.destinationInput.value);

    if (!route.destination || route.destination.length < 2) {
      addChatMessage("Please enter a destination so I can prepare your trip.", "assistant");
      return;
    }

    currentRoute = route;
    addChatMessage(elements.destinationInput.value, "user");
    addChatMessage(
      `Great! Your destination is ${route.destination}. Please complete your trip details so I can prepare the itinerary.`,
      "assistant"
    );

    showForm();
  });

  elements.tripForm.addEventListener("submit", (event) => {
    event.preventDefault();
    createItinerary();
  });

  elements.editDestination.addEventListener("click", () => {
    elements.tripFormSection.classList.add("hidden");
    elements.emptyWorkspace.classList.remove("hidden");
    elements.destinationInput.focus();
  });

  elements.resetButton.addEventListener("click", resetPlanner);
  elements.newPlanButton.addEventListener("click", resetPlanner);

  elements.printButton.addEventListener("click", () => {
    window.print();
  });

  elements.themeToggle.addEventListener("click", () => {
    document.body.classList.toggle("dark");
    const isDark = document.body.classList.contains("dark");

    elements.themeToggle.textContent = isDark ? "☀ Light mode" : "☾ Dark mode";
    elements.themeToggle.setAttribute(
      "aria-label",
      isDark ? "Switch to light mode" : "Switch to dark mode"
    );

    try {
      localStorage.setItem("tripease-theme", isDark ? "dark" : "light");
    } catch (error) {
      console.warn("Theme preference could not be saved.");
    }
  });

  try {
    const savedTheme = localStorage.getItem("tripease-theme");
    if (savedTheme === "dark") {
      document.body.classList.add("dark");
      elements.themeToggle.textContent = "☀ Light mode";
    } else {
      elements.themeToggle.textContent = "☾ Dark mode";
    }
  } catch (error) {
    elements.themeToggle.textContent = "☾ Dark mode";
  }
});
