"use strict";

document.addEventListener("DOMContentLoaded", () => {
  // THEME TOGGLE
  const themeToggle = document.getElementById("themeToggle");

  const savedTheme = (() => {
    try {
      return localStorage.getItem("tripease-theme");
    } catch {
      return null;
    }
  })();

  function applyTheme(theme) {
    document.body.dataset.theme = theme;

    if (themeToggle) {
      themeToggle.textContent =
        theme === "dark" ? "☀ Light mode" : "☾ Dark mode";

      themeToggle.setAttribute(
        "aria-label",
        theme === "dark"
          ? "Switch to light mode"
          : "Switch to dark mode"
      );
    }

    try {
      localStorage.setItem("tripease-theme", theme);
    } catch {}
  }

  applyTheme(savedTheme === "light" ? "light" : "dark");

  themeToggle?.addEventListener("click", () => {
    applyTheme(
      document.body.dataset.theme === "dark"
        ? "light"
        : "dark"
    );
  });

  // ELEMENT SELECTOR
  const $ = id => document.getElementById(id);

  const destinationForm = $("destinationForm");
  const destinationInput = $("destinationInput");
  const tripForm = $("tripForm");
  const tripFormSection = $("tripFormSection");
  const emptyWorkspace = $("emptyWorkspace");
  const loadingPanel = $("loadingPanel");
  const results = $("results");

  // APPLICATION STATE
  let destination = "";
  let destinationLocation = null;
  let discoveredPlaces = [];
  let lastTrip = null;
  let requestNumber = 0;

  const cache = new Map();

  // CURRENCIES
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

  // APPROXIMATE DAILY PLANNING ALLOWANCES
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

  // GENERAL HELPERS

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

  function addMessage(text, sender = "assistant") {
    const chatMessages = $("chatMessages");

    if (!chatMessages) return;

    const wrapper = document.createElement("div");

    wrapper.className = sender === "user"
      ? "message user-message"
      : "message assistant-message";

    const avatar = document.createElement("div");
    avatar.className = "message-avatar";
    avatar.textContent = sender === "user" ? "●" : "✦";

    const content = document.createElement("div");
    content.className = "message-bubble";

    const paragraph = document.createElement("p");
    paragraph.textContent = text;

    content.appendChild(paragraph);
    wrapper.append(avatar, content);
    chatMessages.appendChild(wrapper);

    chatMessages.scrollTop = chatMessages.scrollHeight;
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

  // ONLINE DATA REQUEST
  async function fetchJSON(url, options = {}, timeout = 12000) {
    const controller = new AbortController();

    const timer = setTimeout(
      () => controller.abort(),
      timeout
    );

    try {
      const response = await fetch(url, {
        ...options,
        signal: controller.signal
      });

      if (!response.ok) {
        throw new Error(
          `Online service returned ${response.status}.`
        );
      }

      return await response.json();

    } finally {
      clearTimeout(timer);
    }
  }

  // DISTANCE CALCULATION
  function distanceKm(a, b) {
    const radians = degree => degree * Math.PI / 180;

    const dLat = radians(b.lat - a.lat);
    const dLon = radians(b.lon - a.lon);

    const lat1 = radians(a.lat);
    const lat2 = radians(b.lat);

    const value =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(lat1) *
      Math.cos(lat2) *
      Math.sin(dLon / 2) ** 2;

    return 6371 * 2 *
      Math.atan2(Math.sqrt(value), Math.sqrt(1 - value));
  }

  // DESTINATION SEARCH
  // Searches Philippine locations first, then global locations.

  async function geocodeDestination(place) {
    const cacheKey = `geo:${place.toLowerCase()}`;

    if (cache.has(cacheKey)) {
      return cache.get(cacheKey);
    }

    const searches = [
      `${place}, Philippines`,
      place
    ];

    let result = null;

    for (const query of searches) {
      try {
        const url = new URL(
          "https://nominatim.openstreetmap.org/search"
        );

        url.searchParams.set("q", query);
        url.searchParams.set("format", "jsonv2");
        url.searchParams.set("limit", "1");
        url.searchParams.set("addressdetails", "1");

        const data = await fetchJSON(url.toString());

        if (!data.length) continue;

        const candidate = {
          lat: Number(data[0].lat),
          lon: Number(data[0].lon),
          displayName: data[0].display_name,
          address: data[0].address || {}
        };

        if (
          !Number.isFinite(candidate.lat) ||
          !Number.isFinite(candidate.lon)
        ) {
          continue;
        }

        result = candidate;

        if (
          candidate.address.country_code === "ph" ||
          query === place
        ) {
          break;
        }

      } catch (error) {
        // Try the next search query.
      }
    }

    if (!result) {
      throw new Error(
        "I couldn't locate that destination. Try adding its province, region, or country."
      );
    }

    cache.set(cacheKey, result);

    return result;
  }

  // PLACE INFORMATION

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

    if (tags.historic || tags.heritage) {
      return "heritage";
    }

    if (
      tags.leisure === "park" ||
      tags.leisure === "nature_reserve" ||
      tags.leisure === "garden" ||
      tags.natural ||
      tags.waterway === "waterfall"
    ) {
      return "nature";
    }

    if (tags.tourism === "museum") {
      return "museum";
    }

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
          tags.website ||
          tags["contact:website"] ||
          ""
        ),

        openingHours: tags.opening_hours || "",
        wheelchair: tags.wheelchair || "",
        fee: tags.fee || ""
      };
    }).filter(Boolean);
  }

  // SEARCH OPENSTREETMAP
  async function searchOverpass(endpoint, location, radius) {
    const query = `
      [out:json][timeout:18];
      (
        nwr(around:${radius},${location.lat},${location.lon})
          ["tourism"~"attraction|museum|viewpoint|artwork|zoo|theme_park|gallery|hotel|hostel|guest_house"];

        nwr(around:${radius},${location.lat},${location.lon})
          ["historic"];

        nwr(around:${radius},${location.lat},${location.lon})
          ["heritage"];

        nwr(around:${radius},${location.lat},${location.lon})
          ["leisure"~"park|nature_reserve|garden|beach_resort"];

        nwr(around:${radius},${location.lat},${location.lon})
          ["natural"~"beach|waterfall|cave_entrance|hot_spring|peak|wood"];

        nwr(around:${radius},${location.lat},${location.lon})
          ["amenity"~"restaurant|cafe|fast_food|food_court|pub"];

        nwr(around:${radius},${location.lat},${location.lon})
          ["shop"];
      );
      out center tags;
    `;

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
      20000
    );

    const places = convertMapElements(data.elements);

    if (!places.length) {
      throw new Error("No named places returned.");
    }

    return places;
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

    const endpoints = [
      "https://overpass-api.de/api/interpreter",
      "https://overpass.kumi.systems/api/interpreter"
    ];

    const radii = [18000, 35000];

    for (const radius of radii) {
      const attempts = endpoints.map(endpoint =>
        searchOverpass(endpoint, location, radius)
      );

      try {
        const places = await Promise.any(attempts);
        const unique = uniquePlaces(places);

        if (unique.length) {
          cache.set(cacheKey, unique);
          return unique;
        }

      } catch (error) {
        // Try a wider search radius.
      }
    }

    cache.set(cacheKey, []);

    return [];
  }

  // TRAVEL INTERESTS
  function getInterests() {
    return Array.from(
      document.querySelectorAll(
        'input[name="interest"]:checked'
      )
    ).map(input => input.value);
  }

  function sortPlacesForInterests(places, interests) {
    const attractionTypes = [
      "attraction",
      "museum",
      "heritage",
      "nature",
      "shopping"
    ];

    const activities = places.filter(place =>
      attractionTypes.includes(place.type)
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

      if (
        interests.includes("food") &&
        ["restaurant", "cafe"].includes(place.type)
      ) value += 3;

      return value;
    }

    return activities.sort(
      (a, b) => score(b) - score(a)
    );
  }

  // MAP LINKS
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

  function getDestinationArea(location) {
    const address = location.address || {};

    return (
      address.city ||
      address.town ||
      address.municipality ||
      address.county ||
      address.state ||
      address.province ||
      address.region ||
      destination
    );
  }

  function pickNearest(available, origin) {
    if (!available.length) return null;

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

  // DAILY ITINERARY CREATION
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

      const restaurantOne = foodPool.length
        ? foodPool[index % foodPool.length]
        : null;

      const restaurantTwo = foodPool.length
        ? foodPool[(index + 1) % foodPool.length]
        : null;

      const evening = interests.includes("relaxation")
        ? "Relaxed evening and personal time"
        : "Free time to enjoy the destination";

      schedules.push({
        dayNumber,
        morning,
        afternoon,
        lunch: restaurantOne,
        dinner: restaurantTwo,
        evening,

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

  function getDayTheme(
    morning,
    afternoon,
    interests,
    dayNumber
  ) {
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

  // ACTIVITY DISPLAY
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

          ${
            category
              ? `<span class="activity-tag">${escapeHTML(category)}</span>`
              : ""
          }

          ${link}
        </div>
      </div>
    `;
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
        "Stop for a meal at this mapped establishment. Check its current menu, operating hours, and availability."
    };

    return descriptions[place.type] ||
      "Explore this mapped local place and check visitor information before going.";
  }

  // DAILY SCHEDULE TABLE
  function renderDay(schedule) {
    const feeFor = place => {
      if (!place) return 0;

      const values = {
        attraction: 250,
        museum: 150,
        heritage: 100,
        nature: 150,
        shopping: 0,
        restaurant: 0,
        cafe: 0
      };

      return values[place.type] ?? 100;
    };

    const transportFor = place => {
      if (!place) {
        return "Walk within the town center; confirm the safest pedestrian route.";
      }

      return "Use a local tricycle/jeepney or walk if nearby. Open the map link and confirm the fare with the driver.";
    };

    const row = (
      time,
      activity,
      details,
      transport,
      cost,
      place = null,
      free = false
    ) => `
      <tr class="${free ? "free-time-row" : ""}">
        <td>${escapeHTML(time)}</td>

        <td>
          <strong>${escapeHTML(activity)}</strong>

          ${
            place
              ? `<br><a href="${mapLink(place)}" target="_blank" rel="noopener noreferrer">View exact map pin ↗</a>`
              : ""
          }

          <br>${escapeHTML(details)}
        </td>

        <td>${escapeHTML(transport)}</td>

        <td>${cost}</td>
      </tr>
    `;

    const morning = schedule.morning;
    const lunch = schedule.lunch;
    const afternoon = schedule.afternoon;
    const dinner = schedule.dinner;

    const rows = [
      row(
        "7:00–8:00 AM",
        "Breakfast and preparation",
        "Eat near your accommodation, refill drinking water, bring cash, sunscreen, and identification.",
        "Walk from accommodation; ask reception to arrange a tricycle if needed.",
        "₱150–₱250"
      ),

      row(
        "8:00–8:45 AM",
        "Travel to first stop",
        morning
          ? `Travel toward ${morning.name}. Check the route and allow extra time for traffic.`
          : "Choose a confirmed attraction close to the town center; avoid travelling to an unverified location.",
        transportFor(morning),
        "₱50–₱200"
      ),

      row(
        "8:45–11:30 AM",
        morning
          ? morning.name
          : "Morning sightseeing / local discovery",
        morning
          ? placeDescription(morning) + " Allow around 2–2.5 hours, including photos and rest."
          : "Keep this period flexible for a locally confirmed attraction, viewpoint, or guided activity.",
        transportFor(morning),
        `₱${feeFor(morning)} estimated`,
        morning
      ),

      row(
        "11:30 AM–1:00 PM",
        lunch ? `Lunch at ${lunch.name}` : "Lunch break",
        lunch
          ? placeDescription(lunch) + " Check the current menu and prices before ordering."
          : "Choose a well-reviewed local restaurant near the morning stop; confirm its opening hours.",
        "Walk if nearby; otherwise take a short tricycle/jeepney ride.",
        "₱200–₱350",
        lunch
      ),

      row(
        "1:00–1:45 PM",
        "Transfer and rest",
        "Allow time for the next stop, restroom break, hydration, and a short rest.",
        "Use a local tricycle/jeepney; agree on the fare before boarding.",
        "₱50–₱200"
      ),

      row(
        "1:45–4:00 PM",
        afternoon
          ? afternoon.name
          : "Afternoon at your own pace",
        afternoon
          ? placeDescription(afternoon) + " Allow around 2 hours; do not rush the visit."
          : "Use this time for nearby sightseeing, shopping, or rest. Keep the plan flexible if no named listing was found.",
        transportFor(afternoon),
        `₱${feeFor(afternoon)} estimated`,
        afternoon
      ),

      row(
        "4:00–5:30 PM",
        "Free time",
        "Return to your accommodation, relax, swim if available, freshen up, or explore nearby shops at your own pace.",
        "Walk only on safe, well-lit pedestrian routes; otherwise arrange a local ride.",
        "₱0–₱150",
        null,
        true
      ),

      row(
        "5:30–7:00 PM",
        dinner
          ? `Dinner at ${dinner.name}`
          : "Dinner near your accommodation",
        dinner
          ? placeDescription(dinner)
          : "Choose a local restaurant near your stay. Confirm current hours, menu, and prices.",
        "Walk if close; arrange a tricycle/jeepney for the return trip.",
        "₱250–₱450",
        dinner
      ),

      row(
        "7:00–9:00 PM",
        "Evening / personal time",
        "Enjoy a relaxed walk in a safe public area, buy essentials, or return to your accommodation and rest.",
        "Avoid isolated routes. Use a registered/local transport option when needed.",
        "₱0–₱200",
        null,
        true
      )
    ];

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

          <div class="day-theme">
            DETAILED DAILY PLAN
          </div>
        </div>

        <div class="itinerary-table-wrap">
          <table class="itinerary-table">

            <thead>
              <tr>
                <th>Time</th>
                <th>Activity / specific place and steps</th>
                <th>Transportation / walking</th>
                <th>Est. cost</th>
              </tr>
            </thead>

            <tbody>
              ${rows.join("")}
            </tbody>

          </table>
        </div>

        <p class="route-note">
          Costs are per person planning estimates. Confirm admission fees,
          local fares, and actual routes before travelling. Do not treat
          map pins as turn-by-turn directions.
        </p>

      </article>
    `;
  }

  // TRIP OVERVIEW
  function renderOverview(data) {
    const routeOrigin =
      window.tripEaseOrigin || "Not provided";

    const routeLabel =
      routeOrigin !== "Not provided"
        ? `${routeOrigin} → ${destination}`
        : destination;

    const routeURL = routeOrigin !== "Not provided"
      ? `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(routeOrigin)}&destination=${encodeURIComponent(destination)}`
      : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(destination)}`;

    const items = [
      ["Place of origin", routeOrigin],
      ["Destination", destination],
      ["Duration", `${data.days} days`],
      ["Travelers", `${data.travelers} people`],
      ["Trip budget", money(data.budget, data.currency)]
    ];

    $("tripOverview").innerHTML =
      items.map(([label, value]) => `
        <div class="overview-item">
          <small>${escapeHTML(label)}</small>
          <strong>${escapeHTML(value)}</strong>
        </div>
      `).join("") +

      `
        <p class="route-note" style="grid-column:1/-1">
          Route reference:
          <a href="${routeURL}" target="_blank" rel="noopener noreferrer">
            Open ${escapeHTML(routeLabel)} in Google Maps ↗
          </a>.
          Check the actual route, traffic, terminals, and fares before departure.
        </p>
      `;
  }

  function renderDays(data) {
    $("dayResults").innerHTML = data.schedules
      .map(renderDay)
      .join("");
  }

  // BUDGET BREAKDOWN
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
          <span>
            ${label} · ${Math.round(percentage * 100)}%
          </span>

          <strong>
            ${money(total * percentage, data.currency)}
          </strong>
        </div>
      `).join("")}

      <div class="budget-item total">
        <span>
          Total estimated trip budget ·
          ${data.days} days · ${data.travelers} travelers
        </span>

        <strong>
          ${money(total, data.currency)}
        </strong>
      </div>
    `;

    $("budgetNote").textContent =
      "Planning estimate for the group, not a confirmed quotation. " +
      "Actual expenses depend on your travel dates, accommodation, " +
      "transport choices, activities, and current local prices.";
  }

  // ACCOMMODATION RECOMMENDATIONS
  function renderStay(data) {
    const accommodation =
      data.accommodations.slice(0, 4);

    const cards = [];

    if (accommodation.length) {
      accommodation.forEach(place => {
        cards.push(`
          <article class="tip-card">

            <h4>${escapeHTML(place.name)}</h4>

            <p>
              Mapped accommodation listing. Contact the property
              directly to confirm room availability, rates, location,
              and facilities.
            </p>

            <span class="accommodation-rate">
              Planning allowance: ₱1,200–₱3,000 / room / night
            </span>

            <br>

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

          <h4>Choose a convenient base</h4>

          <p>
            Look for accommodation near the town center or your main
            planned activities. Compare guest reviews, transport access,
            safety, and cancellation conditions before booking.

            Budget guide: ₱1,200–₱3,000 per room per night for a
            basic-to-midrange stay; this is not a live quote.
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

  // TRAVEL TIPS
  function renderTips(data) {
    const tips = [
      [
        "Confirm opening hours",
        "Check the current operating hours, admission rules, and availability of each place before visiting."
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
        accessibilityTip(data.additionalNeeds)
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
      wheelchair:
        "Contact each venue about step-free access, accessible toilets, surfaces, and transport before visiting.",

      senior:
        "Allow rest breaks and confirm walking distances, slopes, seating, and transport access.",

      dietary:
        "Contact restaurants in advance about ingredients, allergies, and food preparation.",

      children:
        "Check age restrictions, child facilities, travel time, and family-friendly arrangements.",

      none:
        "Check any personal requirements directly with attractions, restaurants, and accommodation providers."
    };

    return messages[value] || messages.none;
  }

  // SUGGESTED BUDGET
  function getBudget(data) {
    const styleMultiplier = {
      budget: 0.8,
      balanced: 1,
      comfort: 1.35
    };

    const suggested =
      (dailyPlanningRates[data.currency] ||
        dailyPlanningRates.PHP) *
      data.days *
      data.travelers *
      (styleMultiplier[data.travelStyle] || 1);

    return data.budget > 0
      ? data.budget
      : suggested;
  }

  // MAIN ITINERARY GENERATOR
  async function buildTrip(data, currentRequest) {
    showLoading();
    results.classList.add("hidden");

    try {
      setLoading("Locating your destination...");

      destinationLocation =
        await geocodeDestination(destination);

      if (currentRequest !== requestNumber) return;

      setLoading(
        "Finding attractions, food places, and local stays..."
      );

      discoveredPlaces =
        await discoverPlaces(destinationLocation);

      if (currentRequest !== requestNumber) return;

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

      $("resultTitle").textContent =
        `${destination} Travel Itinerary`;

      $("resultSubtitle").textContent =
        `${window.tripEaseOrigin ? window.tripEaseOrigin + " → " : ""}${destination} · ${data.days} days · ${data.travelers} traveler` +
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

      loadingPanel.classList.add("hidden");
      results.classList.remove("hidden");

      results.scrollIntoView({
        behavior: "smooth",
        block: "start"
      });

      const namedActivities =
        plan.schedules.reduce(
          (total, day) =>
            total +
            Number(Boolean(day.morning)) +
            Number(Boolean(day.afternoon)),
          0
        );

      addMessage(
        `Your ${destination} itinerary is ready. ` +
        `I organized your ${data.days}-day plan around ` +
        `${namedActivities} named mapped activities. ` +
        `Your estimated group budget is ` +
        `${money(finalData.budget, data.currency)}. ` +
        `Please confirm local schedules, prices, and transport before travelling.`
      );

      if (!discoveredPlaces.length) {
        $("researchNotice")?.remove();

        addMessage(
          "I couldn't retrieve named local places from the map service this time. " +
          "I've provided a flexible trip structure rather than inventing attractions. " +
          "Try again later or use a more specific destination name."
        );
      }

    } catch (error) {
      if (currentRequest !== requestNumber) return;

      loadingPanel.classList.add("hidden");
      showTripForm();

      addMessage(
        `I couldn't complete the destination search: ${error.message} ` +
        "Your trip details are still here. Please try again."
      );
    }
  }

  // DESTINATION SUBMISSION
  destinationForm.addEventListener("submit", event => {
    event.preventDefault();

    const value = destinationInput.value.trim();

    if (!value) return;

    let routeOrigin = "";
    let routeDestination = value;

    const arrowMatch = value.match(
      /^(.+?)\s*(?:→|->|—|–| to )\s*(.+)$/i
    );

    const fromToMatch = value.match(
      /^from\s+(.+?)\s+to\s+(.+)$/i
    );

    const routeMatch = fromToMatch || arrowMatch;

    if (routeMatch) {
      routeOrigin = routeMatch[1].trim();
      routeDestination = routeMatch[2].trim();
    }

    destination = routeDestination;

    window.tripEaseOrigin = routeOrigin;

    window.tripEaseRouteLabel = routeOrigin
      ? `${routeOrigin} → ${routeDestination}`
      : routeDestination;

    destinationLocation = null;
    discoveredPlaces = [];
    lastTrip = null;

    $("destinationName").textContent =
      window.tripEaseRouteLabel || destination;

    addMessage(destination, "user");

    addMessage(
      `Great choice! I'll plan your journey ` +
      `${routeOrigin ? `from ${routeOrigin} to ` : "to "}` +
      `${destination}. ` +
      "Enter your budget, trip duration, number of travelers, and preferred experiences."
    );

    showTripForm();

    $("budget").focus();

    destinationInput.value = "";
  });

  // CHANGE DESTINATION
  $("editDestination").addEventListener("click", () => {
    requestNumber++;

    destination = "";
    destinationLocation = null;
    discoveredPlaces = [];
    lastTrip = null;

    showEmptyWorkspace();

    destinationInput.focus();

    addMessage(
      "Where would you like to travel next?"
    );
  });

  // CREATE ITINERARY
  tripForm.addEventListener("submit", async event => {
    event.preventDefault();

    const days = Number($("days").value);
    const travelers = Number($("travelers").value);

    const budgetInput =
      $("budget").value.trim();

    const currency = $("currency").value;

    if (
      !Number.isInteger(days) ||
      days < 1 ||
      days > 21
    ) {
      addMessage(
        "Please enter a trip duration between 1 and 21 days."
      );

      $("days").focus();
      return;
    }

    if (
      !Number.isInteger(travelers) ||
      travelers < 1 ||
      travelers > 20
    ) {
      addMessage(
        "Please enter between 1 and 20 travelers."
      );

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
      addMessage(
        "Please enter a valid budget or leave it blank."
      );

      $("budget").focus();
      return;
    }

    const data = {
      days,
      travelers,
      currency,

      budget: budgetInput
        ? Number(budgetInput)
        : 0,

      interests: getInterests(),

      // FIXED: these IDs match your supplied HTML.
      additionalNeeds: $("additionalNeeds").value,
      travelStyle: $("travelStyle").value
    };

    requestNumber++;

    await buildTrip(data, requestNumber);
  });

  // RESET PLANNER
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

  $("resetButton").addEventListener(
    "click",
    resetPlanner
  );

  $("newPlanButton").addEventListener(
    "click",
    resetPlanner
  );

  // PDF EXPORT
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

  function createPDFDocument() {
    const exportRoot =
      document.createElement("div");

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

          <span>
            ${lastTrip.travelers}
            TRAVELER${lastTrip.travelers === 1 ? "" : "S"}
          </span>

          <span>
            ${escapeHTML(
              money(lastTrip.budget, lastTrip.currency)
            )}
          </span>
        </div>

      </div>
    `;

    const content =
      $("results").cloneNode(true);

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
      "TRIPEASE  ·  YOUR SMART TRAVEL PLANNING PARTNER  ·  " +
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

  async function downloadPDF() {
    if (!lastTrip) {
      addMessage(
        "Please create your itinerary before downloading a PDF."
      );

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

      await new Promise(resolve =>
        setTimeout(resolve, 300)
      );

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
            scale: 2,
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
            avoid: [
              ".day-card",
              ".tip-card",
              ".budget-item"
            ]
          }
        })
        .from(exportRoot)
        .save();

      addMessage(
        "Your TripEase itinerary PDF has been prepared."
      );

    } catch (error) {
      console.error(error);

      addMessage(
        "The PDF download service could not load. You can use your browser's Print option and choose Save as PDF instead."
      );

      window.print();

    } finally {
      if (exportRoot) {
        exportRoot.remove();
      }

      button.disabled = false;
      button.innerHTML = originalText;
    }
  }

  // PDF BUTTON
  $("downloadButton").addEventListener(
    "click",
    downloadPDF
  );

});
