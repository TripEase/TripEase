
"use strict";

document.addEventListener("DOMContentLoaded", () => {
  const $ = id => document.getElementById(id);

  // ==========================================
  // ELEMENTS
  // ==========================================

  const destinationForm = $("destinationForm");
  const destinationInput = $("destinationInput");
  const tripForm = $("tripForm");
  const tripFormSection = $("tripFormSection");
  const emptyWorkspace = $("emptyWorkspace");
  const loadingPanel = $("loadingPanel");
  const results = $("results");

  let destination = "";
  let destinationLocation = null;
  let discoveredPlaces = [];
  let lastTrip = null;
  let requestNumber = 0;

  const cache = new Map();

  // ==========================================
  // CURRENCY
  // ==========================================

  const currencySymbols = {
    PHP: "₱",
    USD: "$",
    EUR: "€",
    GBP: "£",
    JPY: "¥",
    SGD: "S$",
    AUD: "A$",
    CAD: "C$",
    INR: "₹",
    THB: "฿"
  };

  const dailyPlanningRates = {
    PHP: 2500,
    USD: 50,
    EUR: 46,
    GBP: 40,
    JPY: 7500,
    SGD: 67,
    AUD: 78,
    CAD: 69,
    INR: 4200,
    THB: 1750
  };

  const categoryLabels = {
    attraction: "Attraction",
    museum: "Museum",
    heritage: "Heritage",
    nature: "Nature",
    restaurant: "Restaurant",
    cafe: "Cafe",
    accommodation: "Accommodation",
    shopping: "Shopping",
    other: "Local place"
  };

  // ==========================================
  // HELPERS
  // ==========================================

  function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    })[character]);
  }

  function safeURL(value) {
    try {
      const url = new URL(value);
      return ["https:", "http:"].includes(url.protocol)
        ? url.href
        : "";
    } catch {
      return "";
    }
  }

  function money(value, currency) {
    const symbol = currencySymbols[currency] || "";

    return `${symbol}${Math.round(value).toLocaleString("en-US")} ${currency}`;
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

    $("chatMessages").appendChild(wrapper);

    $("chatMessages").scrollTop =
      $("chatMessages").scrollHeight;
  }

  function setLoading(message) {
    $("loadingText").textContent = message;
  }

  function showLoading() {
    tripFormSection.classList.add("hidden");
    emptyWorkspace.classList.add("hidden");
    loadingPanel.classList.remove("hidden");
    results.classList.add("hidden");
  }

  function showTripForm() {
    emptyWorkspace.classList.add("hidden");
    loadingPanel.classList.add("hidden");
    tripFormSection.classList.remove("hidden");
  }

  function showEmptyWorkspace() {
    tripFormSection.classList.add("hidden");
    loadingPanel.classList.add("hidden");
    emptyWorkspace.classList.remove("hidden");
    results.classList.add("hidden");
  }

  // ==========================================
  // NETWORK REQUEST WITH TIME LIMIT
  // ==========================================

  async function fetchJSON(url, options = {}, timeout = 6000) {
    const controller = new AbortController();

    const timer = setTimeout(() => {
      controller.abort();
    }, timeout);

    try {
      const response = await fetch(url, {
        ...options,
        signal: controller.signal
      });

      if (!response.ok) {
        throw new Error(`Online service returned ${response.status}.`);
      }

      return await response.json();

    } finally {
      clearTimeout(timer);
    }
  }

  // ==========================================
  // DESTINATION SEARCH
  // ==========================================

  async function geocodeDestination(place) {
    const cacheKey = `geo:${place.toLowerCase().trim()}`;

    if (cache.has(cacheKey)) {
      return cache.get(cacheKey);
    }

    const url = new URL(
      "https://nominatim.openstreetmap.org/search"
    );

    url.searchParams.set("q", `${place}, Philippines`);
    url.searchParams.set("format", "jsonv2");
    url.searchParams.set("limit", "1");
    url.searchParams.set("addressdetails", "1");
    url.searchParams.set("countrycodes", "ph");

    const data = await fetchJSON(url.toString(), {}, 6000);

    if (!data.length) {
      throw new Error("Destination not found.");
    }

    const location = {
      lat: Number(data[0].lat),
      lon: Number(data[0].lon),
      displayName: data[0].display_name,
      address: data[0].address || {}
    };

    if (
      !Number.isFinite(location.lat) ||
      !Number.isFinite(location.lon)
    ) {
      throw new Error("Invalid destination coordinates.");
    }

    cache.set(cacheKey, location);

    return location;
  }

  // ==========================================
  // PLACE CLASSIFICATION
  // ==========================================

  function getPlaceName(tags) {
    return (
      tags.name ||
      tags["name:en"] ||
      tags["name:tl"] ||
      tags.official_name ||
      tags.short_name ||
      ""
    );
  }

  function classifyPlace(tags) {
    if (
      ["hotel", "hostel", "guest_house", "motel", "apartment"]
        .includes(tags.tourism)
    ) {
      return "accommodation";
    }

    if (
      ["restaurant", "fast_food", "food_court", "pub"]
        .includes(tags.amenity)
    ) {
      return "restaurant";
    }

    if (
      ["cafe", "ice_cream", "tea"]
        .includes(tags.amenity)
    ) {
      return "cafe";
    }

    if (tags.shop) return "shopping";

    if (tags.historic || tags.heritage) return "heritage";

    if (
      tags.leisure === "park" ||
      tags.leisure === "nature_reserve" ||
      tags.leisure === "garden" ||
      tags.natural ||
      tags.waterway === "waterfall"
    ) {
      return "nature";
    }

    if (tags.tourism === "museum") return "museum";

    if (
      [
        "attraction",
        "viewpoint",
        "artwork",
        "zoo",
        "theme_park",
        "gallery"
      ].includes(tags.tourism)
    ) {
      return "attraction";
    }

    return "other";
  }

  function convertMapElements(elements) {
    return (elements || []).map(element => {
      const tags = element.tags || {};

      const lat = element.lat ?? element.center?.lat;
      const lon = element.lon ?? element.center?.lon;
      const name = getPlaceName(tags);

      if (
        !name ||
        !Number.isFinite(Number(lat)) ||
        !Number.isFinite(Number(lon))
      ) {
        return null;
      }

      return {
        id: `${element.type}-${element.id}`,
        name,
        lat: Number(lat),
        lon: Number(lon),
        type: classifyPlace(tags),
        tags,
        address: [
          tags["addr:street"],
          tags["addr:city"] ||
          tags["addr:town"] ||
          tags["addr:village"] ||
          tags["addr:province"]
        ].filter(Boolean).join(", "),
        website: safeURL(
          tags.website || tags["contact:website"] || ""
        ),
        openingHours: tags.opening_hours || "",
        fee: tags.fee || ""
      };
    }).filter(Boolean);
  }

  // ==========================================
  // OPENSTREETMAP SEARCH
  // ==========================================

  function makeOverpassQuery(location) {
    return `
      [out:json][timeout:10];
      (
        nwr(around:20000,${location.lat},${location.lon})
          ["tourism"~"attraction|museum|viewpoint|artwork|zoo|theme_park|gallery|hotel|hostel|guest_house"];

        nwr(around:20000,${location.lat},${location.lon})
          ["historic"];

        nwr(around:20000,${location.lat},${location.lon})
          ["heritage"];

        nwr(around:20000,${location.lat},${location.lon})
          ["leisure"~"park|nature_reserve|garden|beach_resort"];

        nwr(around:20000,${location.lat},${location.lon})
          ["natural"~"beach|waterfall|cave_entrance|hot_spring|peak|wood"];

        nwr(around:20000,${location.lat},${location.lon})
          ["amenity"~"restaurant|cafe|fast_food|food_court|pub"];

        nwr(around:20000,${location.lat},${location.lon})
          ["shop"];
      );
      out center tags;
    `;
  }

  async function searchOverpass(endpoint, query) {
    const data = await fetchJSON(
      endpoint,
      {
        method: "POST",
        headers: {
          "Content-Type":
            "application/x-www-form-urlencoded;charset=UTF-8"
        },
        body: "data=" + encodeURIComponent(query)
      },
      8000
    );

    return convertMapElements(data.elements);
  }

  function uniquePlaces(places) {
    const seen = new Set();

    return places.filter(place => {
      const key = place.name.toLowerCase().trim();

      if (seen.has(key)) return false;

      seen.add(key);
      return true;
    });
  }

  async function discoverPlaces(location) {
    const cacheKey =
      `places:${location.lat.toFixed(3)}:${location.lon.toFixed(3)}`;

    if (cache.has(cacheKey)) {
      return cache.get(cacheKey);
    }

    const query = makeOverpassQuery(location);

    const endpoints = [
      "https://overpass-api.de/api/interpreter",
      "https://overpass.kumi.systems/api/interpreter"
    ];

    try {
      const places = await Promise.any(
        endpoints.map(endpoint => searchOverpass(endpoint, query))
      );

      const unique = uniquePlaces(places);

      cache.set(cacheKey, unique);

      return unique;

    } catch (error) {
      console.warn("Online place search unavailable:", error);

      cache.set(cacheKey, []);

      return [];
    }
  }

  // ==========================================
  // INTERESTS AND DISTANCES
  // ==========================================

  function getInterests() {
    return Array.from(
      document.querySelectorAll(
        'input[name="interest"]:checked'
      )
    ).map(input => input.value);
  }

  function distanceKm(a, b) {
    if (!a || !b) return Infinity;

    const radians = degree => degree * Math.PI / 180;

    const dLat = radians(b.lat - a.lat);
    const dLon = radians(b.lon - a.lon);
    const lat1 = radians(a.lat);
    const lat2 = radians(b.lat);

    const value =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(lat1) * Math.cos(lat2) *
      Math.sin(dLon / 2) ** 2;

    return 6371 * 2 *
      Math.atan2(Math.sqrt(value), Math.sqrt(1 - value));
  }

  function sortPlacesForInterests(places, interests) {
    const activities = places.filter(place =>
      [
        "attraction",
        "museum",
        "heritage",
        "nature",
        "shopping"
      ].includes(place.type)
    );

    function score(place) {
      let value = 0;

      if (
        interests.includes("nature") &&
        place.type === "nature"
      ) value += 5;

      if (
        interests.includes("culture") &&
        ["heritage", "museum"].includes(place.type)
      ) value += 5;

      if (
        interests.includes("adventure") &&
        ["nature", "attraction"].includes(place.type)
      ) value += 4;

      if (
        interests.includes("family") &&
        ["attraction", "nature", "museum"].includes(place.type)
      ) value += 3;

      if (
        interests.includes("relaxation") &&
        place.type === "nature"
      ) value += 3;

      if (
        interests.includes("shopping") &&
        place.type === "shopping"
      ) value += 5;

      if (
        interests.includes("romantic") &&
        ["nature", "attraction"].includes(place.type)
      ) value += 3;

      return value;
    }

    return activities.sort((a, b) => score(b) - score(a));
  }

  function pickNearest(available, origin) {
    if (!available.length) return null;

    if (!origin) return available.shift();

    let bestIndex = 0;
    let bestDistance = Infinity;

    available.forEach((place, index) => {
      const distance = distanceKm(origin, place);

      if (distance < bestDistance) {
        bestDistance = distance;
        bestIndex = index;
      }
    });

    return available.splice(bestIndex, 1)[0];
  }

  // ==========================================
  // DAILY PLAN
  // ==========================================

  function getDayTheme(morning, afternoon, interests, dayNumber) {
    if (morning && afternoon) {
      if (
        morning.type === "nature" ||
        afternoon.type === "nature"
      ) {
        return "Nature and discovery";
      }

      if (
        morning.type === "heritage" ||
        afternoon.type === "museum"
      ) {
        return "Culture and local discovery";
      }

      return "Explore and experience";
    }

    if (interests.includes("relaxation")) {
      return "Leisure and relaxation";
    }

    if (interests.includes("food")) {
      return "Local food and discovery";
    }

    if (interests.includes("adventure")) {
      return "Adventure and exploration";
    }

    return dayNumber === 1
      ? "Arrival and first discoveries"
      : "Local exploration";
  }

  function makeDailyPlan(places, days, interests) {
    const activityPool = sortPlacesForInterests(
      places,
      interests
    );

    const foodPool = places.filter(place =>
      ["restaurant", "cafe"].includes(place.type)
    );

    const stayPool = places.filter(place =>
      place.type === "accommodation"
    );

    const remainingActivities = [...activityPool];
    const schedules = [];

    for (let index = 0; index < days; index++) {
      const dayNumber = index + 1;

      const morning = pickNearest(
        remainingActivities,
        destinationLocation
      );

      const afternoon = pickNearest(
        remainingActivities,
        morning || destinationLocation
      );

      const lunch = foodPool.length
        ? foodPool[index % foodPool.length]
        : null;

      const dinner = foodPool.length
        ? foodPool[(index + 1) % foodPool.length]
        : null;

      schedules.push({
        dayNumber,
        morning,
        afternoon,
        lunch,
        dinner,
        theme: getDayTheme(
          morning,
          afternoon,
          interests,
          dayNumber
        )
      });
    }

    return {
      schedules,
      accommodations: stayPool
    };
  }

  // ==========================================
  // MAP LINKS AND ACTIVITY DETAILS
  // ==========================================

  function mapLink(place) {
    return (
      "https://www.openstreetmap.org/?mlat=" +
      encodeURIComponent(place.lat) +
      "&mlon=" +
      encodeURIComponent(place.lon) +
      "#map=17/" +
      encodeURIComponent(place.lat) +
      "/" +
      encodeURIComponent(place.lon)
    );
  }

  function placeDescription(place) {
    const descriptions = {
      attraction:
        "Visit this mapped attraction. Allow time to explore, take photos, and enjoy the surrounding area.",

      museum:
        "Explore the exhibits and learn more about the destination's history and local stories.",

      heritage:
        "Discover the area's heritage. Follow visitor rules and respect the site.",

      nature:
        "Enjoy the natural surroundings. Follow local safety instructions and environmental guidelines.",

      shopping:
        "Explore local shops and look for locally made products and souvenirs.",

      restaurant:
        "Stop for a meal at this mapped establishment. Check its current menu, operating hours, and availability.",

      cafe:
        "Take a break at this mapped cafe. Confirm its current operating hours and menu."
    };

    return descriptions[place.type] ||
      "Explore this mapped local place and check visitor information before going.";
  }

  function makeActivity({
    time,
    title,
    description,
    place = null,
    tag = ""
  }) {
    const link = place
      ? `<a href="${mapLink(place)}" target="_blank" rel="noopener noreferrer">View location ↗</a>`
      : "";

    const category = place
      ? categoryLabels[place.type] || "Local place"
      : tag;

    return `
      <div class="day-activity">
        <div class="activity-time">${escapeHTML(time)}</div>

        <div class="activity-info">
          <h5>${escapeHTML(title)}</h5>
          <p>${escapeHTML(description)}</p>

          ${category
            ? `<span class="activity-tag">${escapeHTML(category)}</span>`
            : ""}

          ${link}
        </div>
      </div>
    `;
  }

  // ==========================================
  // DAY-BY-DAY ITINERARY
  // ==========================================

  function renderDay(schedule) {
    const activities = [];

    if (schedule.morning) {
      activities.push(makeActivity({
        time: "8:00 AM",
        title: schedule.morning.name,
        description: placeDescription(schedule.morning),
        place: schedule.morning
      }));
    } else {
      activities.push(makeActivity({
        time: "8:00 AM",
        title: "Breakfast and morning preparation",
        description:
          "Have breakfast, prepare your belongings, and check the day's local transport and attraction schedules.",
        tag: "Morning"
      }));
    }

    if (schedule.lunch) {
      activities.push(makeActivity({
        time: "12:00 PM",
        title: `Lunch at ${schedule.lunch.name}`,
        description: placeDescription(schedule.lunch),
        place: schedule.lunch
      }));
    } else {
      activities.push(makeActivity({
        time: "12:00 PM",
        title: "Lunch break",
        description:
          "Choose a local restaurant near your activity. Check the menu, food options, and prices before ordering.",
        tag: "Meal break"
      }));
    }

    if (schedule.afternoon) {
      activities.push(makeActivity({
        time: "2:00 PM",
        title: schedule.afternoon.name,
        description: placeDescription(schedule.afternoon),
        place: schedule.afternoon
      }));
    } else {
      activities.push(makeActivity({
        time: "2:00 PM",
        title: "Afternoon exploration or relaxation",
        description:
          "Use this time to explore nearby areas, shop for souvenirs, rest, or enjoy a locally confirmed activity.",
        tag: "Flexible activity"
      }));
    }

    activities.push(makeActivity({
      time: "4:30 PM",
      title: "Free time",
      description:
        "Take a break, return to your accommodation, enjoy the surrounding area, or make time for personal activities.",
      tag: "Free time"
    }));

    if (schedule.dinner) {
      activities.push(makeActivity({
        time: "6:30 PM",
        title: `Dinner at ${schedule.dinner.name}`,
        description: placeDescription(schedule.dinner),
        place: schedule.dinner
      }));
    } else {
      activities.push(makeActivity({
        time: "6:30 PM",
        title: "Dinner and evening rest",
        description:
          "Enjoy dinner near your accommodation. Confirm restaurant hours and arrange your return transport.",
        tag: "Evening"
      }));
    }

    return `
      <article class="day-card">
        <div class="day-heading">
          <div class="day-badge">
            ${String(schedule.dayNumber).padStart(2, "0")}
          </div>

          <div>
            <h4>Day ${schedule.dayNumber}</h4>
            <p>${escapeHTML(schedule.theme)}</p>
          </div>

          <div class="day-theme">YOUR TRIP PLAN</div>
        </div>

        <div class="day-activities">
          ${activities.join("")}
        </div>
      </article>
    `;
  }

  // ==========================================
  // OVERVIEW
  // ==========================================

  function renderOverview(data) {
    const items = [
      ["Destination", destination],
      ["Duration", `${data.days} days`],
      ["Travelers", `${data.travelers} people`],
      ["Trip budget", money(data.budget, data.currency)]
    ];

    $("tripOverview").innerHTML = items.map(([label, value]) => `
      <div class="overview-item">
        <small>${escapeHTML(label)}</small>
        <strong>${escapeHTML(value)}</strong>
      </div>
    `).join("");
  }

  // ==========================================
  // ITINERARY RESULTS
  // ==========================================

  function renderDays(data) {
    $("dayResults").innerHTML = data.schedules
      .map(renderDay)
      .join("");
  }

  // ==========================================
  // BUDGET
  // ==========================================

  function getBudget(data) {
    const suggested =
      (dailyPlanningRates[data.currency] || dailyPlanningRates.PHP) *
      data.days *
      data.travelers;

    return data.budget > 0 ? data.budget : suggested;
  }

  function renderBudget(data) {
    const total = data.budget;

    const categories = [
      ["Transportation", 0.20],
      ["Accommodation", 0.30],
      ["Food and dining", 0.25],
      ["Activities and entrance fees", 0.18],
      ["Other expenses and buffer", 0.07]
    ];

    $("budgetResults").innerHTML = `
      ${categories.map(([label, percentage]) => `
        <div class="budget-item">
          <span>${label} · ${Math.round(percentage * 100)}%</span>
          <strong>${money(total * percentage, data.currency)}</strong>
        </div>
      `).join("")}

      <div class="budget-item total">
        <span>
          Total estimated trip budget · ${data.days} days · ${data.travelers} travelers
        </span>
        <strong>${money(total, data.currency)}</strong>
      </div>
    `;

    $("budgetNote").textContent =
      "This is a planning estimate, not a confirmed quotation. Actual expenses depend on travel dates, accommodation, transport choices, activities, and current local prices.";
  }

  // ==========================================
  // ACCOMMODATION AND TRAVEL INFORMATION
  // ==========================================

  function renderStay(data) {
    const accommodation = data.accommodations.slice(0, 4);
    const cards = [];

    if (accommodation.length) {
      accommodation.forEach(place => {
        cards.push(`
          <article class="tip-card">
            <h4>${escapeHTML(place.name)}</h4>

            <p>
              Mapped accommodation listing. Contact the property directly
              to confirm room availability, rates, location, and facilities.
            </p>

            <a href="${mapLink(place)}"
              target="_blank"
              rel="noopener noreferrer">
              View location ↗
            </a>
          </article>
        `);
      });
    } else {
      cards.push(`
        <article class="tip-card">
          <h4>Choose a convenient place to stay</h4>
          <p>
            Look for accommodation near the town center or your main
            planned activities. Compare guest reviews, transport access,
            safety, and cancellation conditions before booking.
          </p>
        </article>
      `);
    }

    cards.push(`
      <article class="tip-card">
        <h4>Getting around</h4>
        <p>
          Check local transport options for each stop. Road conditions,
          island transfers, boat schedules, and journey times can vary.
          Confirm routes with local operators before departure.
        </p>
      </article>
    `);

    cards.push(`
      <article class="tip-card">
        <h4>Plan your arrival</h4>
        <p>
          Confirm your arrival terminal, transfer arrangements,
          check-in time, and the distance between your accommodation
          and your first planned activity.
        </p>
      </article>
    `);

    $("stayResults").innerHTML = cards.join("");
  }

  // ==========================================
  // TRAVEL TIPS
  // ==========================================

  function accessibilityTip(value) {
    const messages = {
      wheelchair:
        "Contact each venue about step-free access, accessible toilets, surfaces, and transport before visiting.",

      senior:
        "Allow rest breaks and confirm walking distances, slopes, seating, and transport access.",

      halal:
        "Confirm Halal certification or food preparation practices directly with restaurants.",

      dietary:
        "Contact restaurants in advance about ingredients, allergies, and food preparation.",

      family:
        "Check age restrictions, child facilities, travel time, and family-friendly arrangements.",

      none:
        "Check any personal requirements directly with attractions, restaurants, and accommodation providers."
    };

    return messages[value] || messages.none;
  }

  function renderTips(data) {
    const tips = [
      [
        "Confirm opening hours",
        "Check current operating hours, admission rules, and availability before visiting."
      ],
      [
        "Check actual routes",
        "Map locations are not live directions. Check road, walking, ferry, and boat routes before travelling."
      ],
      [
        "Keep a budget buffer",
        "Set aside extra funds for unexpected expenses, price changes, and transport adjustments."
      ],
      [
        "Support local communities",
        "Consider locally owned restaurants, guides, accommodations, and community-based experiences."
      ],
      [
        "Travel responsibly",
        "Respect local customs, residents, heritage sites, wildlife, and environmental guidelines."
      ],
      [
        "Your additional needs",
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

  // ==========================================
  // BUILD THE COMPLETE TRIP
  // ==========================================

  async function buildTrip(data, currentRequest) {
    showLoading();

    // Reset previous research.
    destinationLocation = null;
    discoveredPlaces = [];

    try {
      // Start with a usable itinerary location fallback.
      setLoading("Preparing your destination...");

      let location = null;

      // Geocoding is optional. It must never block the itinerary.
      try {
        location = await geocodeDestination(destination);
      } catch (error) {
        console.warn("Destination lookup unavailable:", error);
      }

      if (currentRequest !== requestNumber) return;

      destinationLocation = location;

      // Search for mapped places only if coordinates were found.
      if (location) {
        setLoading("Searching for local attractions and restaurants...");

        try {
          discoveredPlaces = await discoverPlaces(location);
        } catch (error) {
          console.warn("Place search unavailable:", error);
          discoveredPlaces = [];
        }
      }

      if (currentRequest !== requestNumber) return;

      // Generate the itinerary regardless of online search results.
      setLoading("Building your personalized itinerary...");

      const plan = makeDailyPlan(
        discoveredPlaces,
        data.days,
        data.interests
      );

      const finalData = {
        ...data,
        budget: getBudget(data),
        schedules: plan.schedules,
        accommodations: plan.accommodations
      };

      lastTrip = finalData;

      // Display the results.
      $("resultTitle").textContent =
        `${destination} Travel Itinerary`;

      $("resultSubtitle").textContent =
        `${data.days} days · ${data.travelers} traveler` +
        `${data.travelers === 1 ? "" : "s"} · ` +
        (
          data.interests.length
            ? data.interests.join(", ")
            : "Balanced experiences"
        );

      renderOverview(finalData);
      renderDays(finalData);
      renderBudget(finalData);
      renderStay(finalData);
      renderTips(finalData);

      if (currentRequest !== requestNumber) return;

      // Show results and stop loading.
      loadingPanel.classList.add("hidden");
      results.classList.remove("hidden");

      results.scrollIntoView({
        behavior: "smooth",
        block: "start"
      });

      const namedActivities = plan.schedules.reduce(
        (total, day) =>
          total +
          Number(Boolean(day.morning)) +
          Number(Boolean(day.afternoon)),
        0
      );

      if (discoveredPlaces.length) {
        addMessage(
          `Your ${destination} itinerary is ready! ` +
          `I found ${discoveredPlaces.length} named mapped places ` +
          `and organized ${namedActivities} activities into your ` +
          `${data.days}-day plan. Your estimated group budget is ` +
          `${money(finalData.budget, data.currency)}.`
        );
      } else {
        addMessage(
          `Your ${destination} itinerary is ready! ` +
          `The online map search did not return named places, ` +
          `so I prepared a flexible schedule and estimated budget ` +
          `instead of inventing attractions.`
        );
      }

    } catch (error) {
      console.error("TripEase generation error:", error);

      if (currentRequest !== requestNumber) return;

      loadingPanel.classList.add("hidden");
      showTripForm();

      addMessage(
        "Something went wrong while preparing your itinerary. " +
        "Your trip details are still available. Please try again."
      );
    }
  }

  // ==========================================
  // DESTINATION SUBMISSION
  // ==========================================

  destinationForm.addEventListener("submit", event => {
    event.preventDefault();

    const value = destinationInput.value.trim();

    if (!value) return;

    destination = value;
    destinationLocation = null;
    discoveredPlaces = [];
    lastTrip = null;

    $("destinationName").textContent = destination;

    addMessage(destination, "user");

    addMessage(
      `Great choice! Let's plan your trip to ${destination}. ` +
      "Enter your budget, trip duration, number of travelers, and preferred experiences."
    );

    showTripForm();

    $("budget").focus();
    destinationInput.value = "";
  });

  // ==========================================
  // CHANGE DESTINATION
  // ==========================================

  $("editDestination").addEventListener("click", () => {
    requestNumber++;

    destination = "";
    destinationLocation = null;
    discoveredPlaces = [];
    lastTrip = null;

    showEmptyWorkspace();
    destinationInput.focus();

    addMessage("Where would you like to travel next?");
  });

  // ==========================================
  // CREATE ITINERARY
  // ==========================================

  tripForm.addEventListener("submit", async event => {
    event.preventDefault();

    const days = Number($("days").value);
    const travelers = Number($("travelers").value);
    const budgetInput = $("budget").value.trim();
    const currency = $("currency").value;

    if (!Number.isInteger(days) || days < 1 || days > 21) {
      addMessage("Please enter a trip duration between 1 and 21 days.");
      $("days").focus();
      return;
    }

    if (
      !Number.isInteger(travelers) ||
      travelers < 1 ||
      travelers > 20
    ) {
      addMessage("Please enter between 1 and 20 travelers.");
      $("travelers").focus();
      return;
    }

    if (
      budgetInput &&
      (
        !Number.isFinite(Number(budgetInput)) ||
        Number(budgetInput) <= 0
      )
    ) {
      addMessage("Please enter a valid budget or leave it blank.");
      $("budget").focus();
      return;
    }

    const data = {
      days,
      travelers,
      currency,
      budget: budgetInput ? Number(budgetInput) : 0,
      interests: getInterests(),
      accessibility: $("accessibility").value
    };

    requestNumber++;

    const button = tripForm.querySelector('button[type="submit"]');

    if (button) {
      button.disabled = true;
      button.textContent = "Generating...";
    }

    try {
      await buildTrip(data, requestNumber);
    } finally {
      if (button) {
        button.disabled = false;
        button.innerHTML =
          'Create my travel itinerary <span>✦</span>';
      }
    }
  });

  // ==========================================
  // RESET
  // ==========================================

  function resetPlanner() {
    requestNumber++;

    destination = "";
    destinationLocation = null;
    discoveredPlaces = [];
    lastTrip = null;

    tripForm.reset();
    destinationInput.value = "";

    showEmptyWorkspace();

    addMessage(
      "Let's plan another trip! Enter any destination to begin."
    );

    destinationInput.focus();
  }

  $("resetButton").addEventListener("click", resetPlanner);
  $("newPlanButton").addEventListener("click", resetPlanner);

  // ==========================================
  // PDF LIBRARY
  // ==========================================

  async function loadPDFLibrary() {
    if (window.html2pdf) return;

    await new Promise((resolve, reject) => {
      const script = document.createElement("script");

      script.src =
        "https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js";

      script.onload = resolve;
      script.onerror = () => reject(
        new Error("The PDF library could not be loaded.")
      );

      document.head.appendChild(script);
    });
  }

  // ==========================================
  // PDF DOCUMENT
  // ==========================================

  function createPDFDocument() {
    const exportRoot = document.createElement("div");

    exportRoot.className = "tripease-pdf";

    exportRoot.innerHTML = `
      <div class="pdf-cover">
        <div class="pdf-brand">
          TRIP<span>EASE</span>
        </div>

        <div class="pdf-kicker">
          YOUR PERSONAL TRAVEL PLAN
        </div>

        <h1>${escapeHTML(destination)}</h1>

        <p>Discover more. Travel smarter.</p>

        <div class="pdf-cover-details">
          <span>${lastTrip.days} DAYS</span>
          <span>${lastTrip.travelers} TRAVELERS</span>
          <span>${escapeHTML(money(lastTrip.budget, lastTrip.currency))}</span>
        </div>
      </div>
    `;

    const content = $("results").cloneNode(true);

    content.querySelector(".download-button")?.remove();
    content.querySelector(".results-actions")?.remove();

    content.querySelectorAll("a").forEach(link => {
      link.removeAttribute("href");
      link.removeAttribute("target");
    });

    content.classList.remove("hidden");

    content.style.width = "100%";
    content.style.margin = "0";
    content.style.color = "#293548";
    content.style.background = "#f8f5ee";

    exportRoot.appendChild(content);

    const footer = document.createElement("div");

    footer.className = "pdf-footer";

    footer.textContent =
      "TRIPEASE · YOUR SMART TRAVEL PLANNING PARTNER · " +
      "Please verify local schedules, prices, and travel arrangements.";

    exportRoot.appendChild(footer);

    exportRoot.style.cssText = `
      width: 780px;
      padding: 28px;
      background: #f8f5ee;
      color: #293548;
      font-family: Arial, sans-serif;
      box-sizing: border-box;
    `;

    const style = document.createElement("style");

    style.textContent = `
      .tripease-pdf .pdf-cover {
        padding: 42px 35px;
        margin-bottom: 22px;
        background: #e9dfcd;
        border: 1px solid #d7c9b1;
        color: #344054;
      }

      .tripease-pdf .pdf-brand {
        font-size: 17px;
        font-weight: 800;
        letter-spacing: 3px;
      }

      .tripease-pdf .pdf-brand span {
        color: #568e89;
      }

      .tripease-pdf .pdf-kicker {
        margin-top: 55px;
        color: #77715f;
        font-size: 10px;
        letter-spacing: 3px;
        font-weight: 700;
      }

      .tripease-pdf .pdf-cover h1 {
        margin: 8px 0;
        font-family: Georgia, serif;
        font-size: 43px;
        font-weight: 500;
      }

      .tripease-pdf .pdf-cover p {
        color: #6e6a60;
        font-family: Georgia, serif;
        font-style: italic;
      }

      .tripease-pdf .pdf-cover-details {
        display: flex;
        gap: 20px;
        flex-wrap: wrap;
        margin-top: 28px;
        padding-top: 15px;
        border-top: 1px solid #c9bda8;
        font-size: 10px;
        font-weight: 700;
        letter-spacing: 1px;
      }

      .tripease-pdf .results-title {
        margin: 15px 0;
      }

      .tripease-pdf .results-title h2 {
        color: #26364b;
        font-family: Georgia, serif;
        font-size: 25px;
      }

      .tripease-pdf .results-title p,
      .tripease-pdf .block-description {
        color: #6c7480;
      }

      .tripease-pdf .eyebrow {
        color: #628b84;
      }

      .tripease-pdf .trip-overview {
        display: grid;
        grid-template-columns: repeat(4, 1fr);
        gap: 8px;
      }

      .tripease-pdf .overview-item,
      .tripease-pdf .result-block,
      .tripease-pdf .budget-item,
      .tripease-pdf .tip-card {
        color: #293548;
        background: #fffdf8 !important;
        border: 1px solid #ded8cc;
        box-shadow: none;
      }

      .tripease-pdf .overview-item small,
      .tripease-pdf .budget-item span,
      .tripease-pdf .activity-info p,
      .tripease-pdf .tip-card p {
        color: #68717d;
      }

      .tripease-pdf .overview-item strong,
      .tripease-pdf .block-heading h3,
      .tripease-pdf .activity-info h5 {
        color: #293548;
      }

      .tripease-pdf .result-block {
        padding: 17px;
        margin: 12px 0;
      }

      .tripease-pdf .block-number {
        color: #4e817a;
        background: #e8f0e9;
      }

      .tripease-pdf .day-card {
        border: 1px solid #ded8cc;
        background: #fffdf8;
        break-inside: avoid;
      }

      .tripease-pdf .day-heading {
        color: #293548;
        background: #e9dfcd !important;
      }

      .tripease-pdf .day-badge {
        color: #4e817a;
        background: #f8f5ee;
      }

      .tripease-pdf .day-heading h4 {
        color: #293548;
      }

      .tripease-pdf .day-heading p,
      .tripease-pdf .day-theme {
        color: #6c7480;
      }

      .tripease-pdf .activity-time {
        color: #587b9e;
      }

      .tripease-pdf .activity-info h5 {
        color: #293548;
      }

      .tripease-pdf .activity-info a {
        display: none;
      }

      .tripease-pdf .activity-tag {
        color: #4e817a;
        background: #e8f0e9;
      }

      .tripease-pdf .budget-item.total {
        background: #e8f0e9 !important;
        border-color: #9cbdb2;
      }

      .tripease-pdf .budget-item.total strong {
        color: #356d63;
      }

      .tripease-pdf .tip-card h4 {
        color: #477d73;
      }

      .tripease-pdf .estimate-note,
      .tripease-pdf .source-note {
        color: #74716b;
      }

      .tripease-pdf .pdf-footer {
        margin-top: 25px;
        padding-top: 12px;
        border-top: 1px solid #d7cfc1;
        color: #77766f;
        font-size: 9px;
        text-align: center;
      }

      .tripease-pdf .results-actions {
        display: none;
      }
    `;

    exportRoot.prepend(style);

    return exportRoot;
  }

  // ==========================================
  // DOWNLOAD PDF
  // ==========================================

  async function downloadPDF() {
    if (!lastTrip) {
      addMessage("Please create your itinerary before downloading a PDF.");
      return;
    }

    const button = $("downloadButton");
    const originalText = button.innerHTML;

    button.disabled = true;
    button.textContent = "Preparing PDF...";

    let exportRoot = null;

    try {
      await loadPDFLibrary();

      exportRoot = createPDFDocument();

      exportRoot.style.position = "fixed";
      exportRoot.style.left = "-10000px";
      exportRoot.style.top = "0";

      document.body.appendChild(exportRoot);

      const safeName = destination
        .replace(/[^a-z0-9]+/gi, "-")
        .replace(/^-|-$/g, "")
        .toLowerCase();

      await window.html2pdf()
        .set({
          margin: [8, 8, 8, 8],

          filename:
            `${safeName || "trip"}-TripEase-Itinerary.pdf`,

          image: {
            type: "jpeg",
            quality: 0.95
          },

          html2canvas: {
            scale: 1.5,
            useCORS: true,
            backgroundColor: "#f8f5ee",
            logging: false
          },

          jsPDF: {
            unit: "mm",
            format: "a4",
            orientation: "portrait"
          },

          pagebreak: {
            mode: ["css", "legacy"],
            avoid: [".day-card", ".tip-card", ".budget-item"]
          }
        })
        .from(exportRoot)
        .save();

      addMessage("Your TripEase itinerary PDF is ready.");

    } catch (error) {
      console.error("PDF error:", error);

      addMessage(
        "The PDF service could not load. Use your browser's Print option and choose Save as PDF instead."
      );

      window.print();

    } finally {
      if (exportRoot) exportRoot.remove();

      button.disabled = false;
      button.innerHTML = originalText;
    }
  }

  $("downloadButton").addEventListener("click", downloadPDF);

});
