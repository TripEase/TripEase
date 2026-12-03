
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
  const chatMessages = $("chatMessages");

  let destination = "";
  let destinationLocation = null;
  let discoveredPlaces = [];
  let lastTrip = null;

  const symbols = {
    PHP: "₱", USD: "$", EUR: "€", GBP: "£", JPY: "¥",
    SGD: "S$", AUD: "A$", CAD: "C$", INR: "₹", THB: "฿"
  };

  const dailyPlanningRates = {
    PHP: 2500, USD: 50, EUR: 46, GBP: 40, JPY: 7500,
    SGD: 67, AUD: 78, CAD: 69, INR: 4200, THB: 1750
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

  const cache = new Map();

  function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    })[character]);
  }

  function cleanText(value) {
    return String(value || "")
      .replace(/<[^>]*>/g, "")
      .replace(/&amp;/g, "&")
      .replace(/&quot;/g, '"')
      .replace(/&#039;/g, "'")
      .trim();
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
    const symbol = symbols[currency] || "";
    return `${symbol}${Math.round(value).toLocaleString("en-US")} ${currency}`;
  }

  function addMessage(text, sender = "assistant") {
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

  // Prevent requests from hanging indefinitely.
  async function fetchJSON(url, options = {}, timeout = 14000) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeout);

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

  function classifyPlace(tags) {
    if (
      ["hotel", "hostel", "guest_house", "motel"].includes(tags.tourism)
    ) {
      return "accommodation";
    }

    if (
      ["restaurant", "fast_food", "food_court"].includes(tags.amenity)
    ) {
      return "restaurant";
    }

    if (["cafe", "bar", "ice_cream"].includes(tags.amenity)) {
      return "cafe";
    }

    if (tags.shop) return "shopping";

    if (tags.historic || tags.heritage) return "heritage";

    if (
      tags.leisure === "park" ||
      tags.leisure === "nature_reserve" ||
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

  // Philippines is checked first for ambiguous destination names.
  // If the destination is outside the Philippines, use the global search.
  async function geocodeDestination(place) {
    const cacheKey = `geo:${place.toLowerCase()}`;

    if (cache.has(cacheKey)) return cache.get(cacheKey);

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
          name: data[0].display_name,
          address: data[0].address || {}
        };

        if (
          Number.isFinite(candidate.lat) &&
          Number.isFinite(candidate.lon)
        ) {
          result = candidate;

          // Accept a Philippines-first result immediately.
          if (
            candidate.address.country_code === "ph" ||
            query === place
          ) {
            break;
          }
        }
      } catch (error) {
        // Continue to the next search attempt.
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
        fee: tags.fee || "",
        wheelchair: tags.wheelchair || ""
      };
    }).filter(Boolean);
  }

  // Search a wider area and include more tourism-related categories.
  async function searchOverpassEndpoint(endpoint, location, radius) {
    const query = `
      [out:json][timeout:20];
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
          ["amenity"~"restaurant|cafe|fast_food|food_court"];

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
      16000
    );

    const places = convertMapElements(data.elements);

    if (!places.length) {
      throw new Error("No named places returned by this map server.");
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

  // The first successful server response wins.
  // A second radius is used if the first search finds no named places.
  async function discoverPlaces(location) {
    const cacheKey =
      `places:${location.lat.toFixed(3)}:${location.lon.toFixed(3)}`;

    if (cache.has(cacheKey)) return cache.get(cacheKey);

    const endpoints = [
      "https://overpass-api.de/api/interpreter",
      "https://overpass.kumi.systems/api/interpreter"
    ];

    const radii = [25000, 40000];

    for (const radius of radii) {
      const attempts = endpoints.map(endpoint =>
        searchOverpassEndpoint(endpoint, location, radius)
      );

      try {
        const places = await Promise.any(attempts);
        const unique = uniquePlaces(places);

        if (unique.length) {
          cache.set(cacheKey, unique);
          return unique;
        }
      } catch (error) {
        // Try the larger search radius.
      }
    }

    cache.set(cacheKey, []);
    return [];
  }

  async function searchWikipedia(place) {
    const url = new URL("https://en.wikipedia.org/w/api.php");

    url.searchParams.set("action", "query");
    url.searchParams.set("list", "search");
    url.searchParams.set(
      "srsearch",
      `${place} Philippines attractions landmarks tourism`
    );
    url.searchParams.set("format", "json");
    url.searchParams.set("origin", "*");
    url.searchParams.set("srlimit", "5");

    const data = await fetchJSON(url.toString());

    return (data.query?.search || []).map(item => ({
      title: item.title,
      snippet: cleanText(item.snippet),
      source: "Wikipedia",
      url:
        "https://en.wikipedia.org/wiki/" +
        encodeURIComponent(item.title.replace(/ /g, "_"))
    }));
  }

  async function searchWikivoyage(place) {
    const url = new URL("https://en.wikivoyage.org/w/api.php");

    url.searchParams.set("action", "query");
    url.searchParams.set("list", "search");
    url.searchParams.set(
      "srsearch",
      `${place} travel attractions things to do`
    );
    url.searchParams.set("format", "json");
    url.searchParams.set("origin", "*");
    url.searchParams.set("srlimit", "5");

    const data = await fetchJSON(url.toString());

    return (data.query?.search || []).map(item => ({
      title: item.title,
      snippet: cleanText(item.snippet),
      source: "Wikivoyage",
      url:
        "https://en.wikivoyage.org/wiki/" +
        encodeURIComponent(item.title.replace(/ /g, "_"))
    }));
  }

  // These links direct travelers to destination-specific searches.
  // They are not represented as pages that TripEase has automatically read.
  function getPhilippineSources(place, location) {
    if (location?.address?.country_code !== "ph") return [];

    const query = encodeURIComponent(place);
    const search = text =>
      "https://www.google.com/search?q=" +
      encodeURIComponent(text);

    return [
      {
        title: "Philippine eTourism",
        description:
          "Government tourism listings for nature, heritage, faith, food, parks, museums, and festivals.",
        url: "https://etourism.e.gov.ph/",
        searchURL: search(`site:etourism.e.gov.ph ${place}`)
      },
      {
        title: "Department of Tourism",
        description:
          "Official Philippine destination information and regional tourism resources.",
        url: "https://www.tourism.gov.ph/",
        searchURL: search(`site:tourism.gov.ph ${place}`)
      },
      {
        title: "Travel Philippines",
        description:
          "Destination guides and travel information from the Philippine tourism promotion network.",
        url: "https://thephilippines.online/",
        searchURL: search(`site:thephilippines.online ${place}`)
      },
      {
        title: "Visit My Philippines",
        description:
          "Philippine tourism information and regional tourism contacts.",
        url: "https://www.visitmyphilippines.com/",
        searchURL: search(`site:visitmyphilippines.com ${place}`)
      },
      {
        title: "Local government tourism websites",
        description:
          "Search local government websites for attractions, festivals, and tourism announcements.",
        url: "https://www.gov.ph/",
        searchURL: search(`site:gov.ph "${place}" tourism attractions`)
      },
      {
        title: "DOT Regional Offices",
        description:
          "Find the Department of Tourism office responsible for the destination's region.",
        url:
          "https://www.tourism.gov.ph/dot/directory/local-regional-offices/",
        searchURL:
          "https://www.tourism.gov.ph/dot/directory/local-regional-offices/"
      }
    ];
  }

  function distanceKm(a, b) {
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

  function selectPlaces(places, interests) {
    const selected = uniquePlaces(places);

    const attractionTypes = [
      "attraction", "museum", "heritage", "nature"
    ];

    const restaurants = selected.filter(place =>
      ["restaurant", "cafe"].includes(place.type)
    );

    const accommodations = selected.filter(place =>
      place.type === "accommodation"
    );

    const attractions = selected.filter(place =>
      attractionTypes.includes(place.type)
    );

    const shopping = selected.filter(place =>
      place.type === "shopping"
    );

    const preferred = [];

    if (interests.includes("food")) preferred.push(...restaurants);
    if (interests.includes("shopping")) preferred.push(...shopping);
    if (interests.includes("nature")) {
      preferred.push(...selected.filter(p => p.type === "nature"));
    }
    if (interests.includes("culture")) {
      preferred.push(
        ...selected.filter(p =>
          ["heritage", "museum"].includes(p.type)
        )
      );
    }
    if (interests.includes("adventure")) {
      preferred.push(...attractions);
    }
    if (interests.includes("relaxation")) {
      preferred.push(
        ...selected.filter(p =>
          ["nature", "attraction"].includes(p.type)
        )
      );
    }
    if (interests.includes("romantic")) {
      preferred.push(...restaurants);
    }
    if (interests.includes("family")) {
      preferred.push(...attractions);
    }

    const ordered = uniquePlaces([
      ...preferred,
      ...attractions,
      ...restaurants,
      ...shopping,
      ...selected
    ]);

    return {
      activities: ordered.filter(place =>
        !["accommodation", "restaurant", "cafe"].includes(place.type)
      ),
      restaurants,
      accommodations
    };
  }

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

  function placeCard(place) {
    const type = categoryLabels[place.type] || "Local place";

    const extra = [
      place.address,
      place.openingHours
        ? `Hours listed: ${place.openingHours}`
        : "",
      place.wheelchair
        ? `Wheelchair access: ${place.wheelchair}`
        : ""
    ].filter(Boolean).join(" · ");

    return `
      <article class="place-card">
        <div class="place-type">${escapeHTML(type)}</div>
        <h4>${escapeHTML(place.name)}</h4>
        <p>${escapeHTML(
          extra ||
          "Location listed in OpenStreetMap. Confirm details before visiting."
        )}</p>
        <a href="${mapLink(place)}"
           target="_blank"
           rel="noopener noreferrer">
          View map location ↗
        </a>
        ${
          place.website
            ? `<br><a href="${escapeHTML(place.website)}"
                 target="_blank"
                 rel="noopener noreferrer">Website ↗</a>`
            : ""
        }
      </article>
    `;
  }

  function officialSourceCard(source) {
    return `
      <article class="wiki-card">
        <small>PHILIPPINE TOURISM SOURCE</small>
        <h4>${escapeHTML(source.title)}</h4>
        <p>${escapeHTML(source.description)}</p>
        <a href="${escapeHTML(source.searchURL)}"
           target="_blank"
           rel="noopener noreferrer">
          Search for this destination ↗
        </a>
        <br>
        <a href="${escapeHTML(source.url)}"
           target="_blank"
           rel="noopener noreferrer">
          Open website ↗
        </a>
      </article>
    `;
  }

  function articleCard(article) {
    return `
      <article class="wiki-card">
        <small>${escapeHTML(article.source)}</small>
        <h4>${escapeHTML(article.title)}</h4>
        <p>${escapeHTML(article.snippet)}</p>
        <a href="${escapeHTML(article.url)}"
           target="_blank"
           rel="noopener noreferrer">
          Read article ↗
        </a>
      </article>
    `;
  }

  function renderResearch(places, articles, officialSources) {
    $("placeCount").textContent = `${places.length} places found`;

    $("placeResults").innerHTML = places.length
      ? places.slice(0, 30).map(placeCard).join("")
      : `
        <div class="empty-data">
          No named places were returned by the map search.
          This does not mean the destination has no attractions.
          Use the official tourism research links below to find local listings.
        </div>
      `;

    const officialHTML = officialSources
      .map(officialSourceCard)
      .join("");

    const articleHTML = articles.length
      ? articles.map(articleCard).join("")
      : `
        <div class="empty-data">
          No travel-guide articles were returned for this search.
        </div>
      `;

    $("wikiResults").innerHTML = officialHTML + articleHTML;

    const sourceNote = document.querySelector(".source-note");

    if (sourceNote) {
      sourceNote.textContent =
        "Research sources include OpenStreetMap, Wikivoyage, Wikipedia, " +
        "and links to Philippine tourism and local government websites. " +
        "Official website search links are provided for verification; " +
        "TripEase does not claim to have automatically read every linked page.";
    }
  }

  function chooseDailyPlaces(places, days, interests) {
    const usable = places.filter(place =>
      [
        "attraction",
        "museum",
        "heritage",
        "nature",
        "shopping"
      ].includes(place.type)
    );

    const food = places.filter(place =>
      ["restaurant", "cafe"].includes(place.type)
    );

    const remaining = [...usable];
    const result = [];

    for (let day = 0; day < days; day++) {
      const dayPlaces = [];
      let current = destinationLocation;

      for (let stop = 0; stop < 2 && remaining.length; stop++) {
        let bestIndex = 0;
        let bestScore = Infinity;

        remaining.forEach((place, index) => {
          const distance = distanceKm(current, place);

          const typeBonus =
            interests.includes("nature") &&
            place.type === "nature"
              ? 2
              : 0;

          const score = distance - typeBonus;

          if (score < bestScore) {
            bestScore = score;
            bestIndex = index;
          }
        });

        const next = remaining.splice(bestIndex, 1)[0];

        dayPlaces.push(next);
        current = next;
      }

      const restaurant =
        food[day % Math.max(food.length, 1)] || null;

      result.push({
        places: dayPlaces,
        restaurant
      });
    }

    return result;
  }

  function activityDescription(place, previous) {
    const distance = previous
      ? distanceKm(previous, place)
      : null;

    const distanceText = distance === null
      ? "Start from your accommodation or destination center."
      : `Approximate straight-line distance from the previous stop: ${distance.toFixed(1)} km.`;

    const descriptions = {
      attraction:
        "Explore this listed attraction and allow time for photos and sightseeing.",
      museum:
        "Explore the exhibits and learn about the destination's history and culture.",
      heritage:
        "Discover local history and heritage. Respect the site's visitor rules.",
      nature:
        "Enjoy the natural surroundings and follow local conservation guidelines.",
      shopping:
        "Explore local shops and look for locally made products.",
      restaurant:
        "Enjoy a meal at this listed food establishment. Check its menu and hours."
    };

    return `${
      descriptions[place.type] || "Explore this local place."
    } ${distanceText}`;
  }

  function renderDays(data) {
    const {
      days,
      currency,
      perDay,
      selections
    } = data;

    const container = $("dayResults");

    container.innerHTML = selections.map((day, index) => {
      const items = [];

      day.places.forEach((place, placeIndex) => {
        items.push({
          time: placeIndex === 0 ? "9:00 AM" : "1:30 PM",
          place,
          previous:
            placeIndex === 0
              ? null
              : day.places[placeIndex - 1],
          cost: perDay * (placeIndex === 0 ? .12 : .10)
        });
      });

      if (day.restaurant) {
        items.push({
          time: "6:00 PM",
          place: day.restaurant,
          previous: day.places[day.places.length - 1] || null,
          cost: perDay * .15
        });
      }

      const activityMarkup = items.length
        ? items.map(item => `
            <div class="day-activity">
              <div class="activity-time">${item.time}</div>
              <div class="activity-info">
                <h5>${escapeHTML(item.place.name)}</h5>
                <p>${escapeHTML(
                  activityDescription(item.place, item.previous)
                )}</p>
                <a href="${mapLink(item.place)}"
                   target="_blank"
                   rel="noopener noreferrer">
                  Open location ↗
                </a>
              </div>
              <div class="activity-cost">
                ${money(item.cost, currency)}
              </div>
            </div>
          `).join("")
        : `
            <div class="empty-data">
              <strong>Flexible discovery day</strong>
              <p>
                Choose a confirmed attraction from the official tourism
                links above. Check its location, opening hours, and
                travel arrangements before adding it to your schedule.
              </p>
            </div>
          `;

      return `
        <article class="day-card">
          <div class="day-heading">
            <div class="day-badge">
              ${String(index + 1).padStart(2, "0")}
            </div>
            <div>
              <h4>Day ${index + 1}</h4>
              <p>Suggested activities and local discoveries</p>
            </div>
            <div class="day-plan-cost">
              ${money(perDay, currency)}
              <br>daily allowance
            </div>
          </div>
          <div class="day-activities">
            ${activityMarkup}
          </div>
        </article>
      `;
    }).join("");
  }

  function renderBudget(data) {
    const {
      budget,
      currency,
      days,
      travelers
    } = data;

    const values = [
      ["Transportation", budget * .20],
      ["Accommodation", budget * .30],
      ["Food and dining", budget * .25],
      ["Activities and fees", budget * .18],
      ["Other / buffer", budget * .07]
    ];

    $("budgetResults").innerHTML = `
      ${values.map(([label, amount]) => `
        <div class="budget-item">
          <span>${label}</span>
          <strong>${money(amount, currency)}</strong>
        </div>
      `).join("")}

      <div class="budget-item total">
        <span>
          Estimated total · ${days} days ·
          ${travelers} traveler${travelers === 1 ? "" : "s"}
        </span>
        <strong>${money(budget, currency)}</strong>
      </div>
    `;
  }

  function renderTips(data) {
    const tips = [
      [
        "Verify opening hours",
        "Confirm the operating hours, admission rules, and availability of each attraction before leaving."
      ],
      [
        "Plan local transport",
        "Distances shown are straight-line estimates, not driving or walking directions. Check actual routes and traffic."
      ],
      [
        "Support local communities",
        "Consider locally owned restaurants, guides, accommodations, and community-based experiences."
      ],
      [
        "Travel responsibly",
        "Respect local customs, heritage sites, residents, wildlife, and environmental guidelines."
      ],
      [
        "Accessibility",
        data.accessibility === "wheelchair"
          ? "Check step-free entrances, accessible toilets, surfaces, and transport directly with each venue."
          : data.accessibility === "senior"
            ? "Allow rest breaks and check walking distances, slopes, seating, and transport access."
            : data.accessibility === "halal"
              ? "Confirm Halal certification or food preparation practices directly with restaurants."
              : "Check dietary, family, and accessibility requirements directly with service providers."
      ],
      [
        "Keep a budget buffer",
        "Keep funds for unexpected expenses, local transport changes, and price differences."
      ]
    ];

    $("travelTips").innerHTML = tips.map(([title, description]) => `
      <article class="tip-card">
        <h4>${escapeHTML(title)}</h4>
        <p>${escapeHTML(description)}</p>
      </article>
    `).join("");
  }

  async function buildTrip(data) {
    showLoading();
    results.classList.add("hidden");

    try {
      setLoading("Locating your destination...");

      destinationLocation = await geocodeDestination(destination);

      const isPhilippines =
        destinationLocation.address.country_code === "ph";

      setLoading(
        isPhilippines
          ? "Searching Philippine tourism listings and local attractions..."
          : "Searching attractions and travel references..."
      );

      // Start map and article searches at the same time.
      const placesPromise = discoverPlaces(destinationLocation);

      const articlesPromise = Promise.allSettled([
        searchWikivoyage(destination),
        searchWikipedia(destination)
      ]);

      const [placesResult, articlesResult] = await Promise.all([
        Promise.allSettled([placesPromise]),
        articlesPromise
      ]);

      discoveredPlaces =
        placesResult[0].status === "fulfilled"
          ? placesResult[0].value
          : [];

      const articles = articlesResult.flatMap(result =>
        result.status === "fulfilled"
          ? result.value
          : []
      );

      const officialSources = getPhilippineSources(
        destination,
        destinationLocation
      );

      const selected = selectPlaces(
        discoveredPlaces,
        data.interests
      );

      const selections = chooseDailyPlaces(
        selected.activities,
        data.days,
        data.interests
      );

      const rate =
        dailyPlanningRates[data.currency] ||
        dailyPlanningRates.PHP;

      const suggestedBudget =
        rate * data.days * data.travelers;

      const finalBudget =
        data.budget > 0
          ? data.budget
          : suggestedBudget;

      const tripData = {
        ...data,
        budget: finalBudget,
        perDay: finalBudget / data.days,
        selections
      };

      lastTrip = tripData;

      $("resultTitle").textContent =
        `${destination} travel itinerary`;

      $("resultSubtitle").textContent =
        `${data.days} days · ${data.travelers} traveler` +
        `${data.travelers === 1 ? "" : "s"} · ` +
        `${data.interests.length
          ? data.interests.join(", ")
          : "Balanced experiences"}`;

      $("researchNotice").textContent =
        `${discoveredPlaces.length} named map places and ` +
        `${articles.length} travel/reference articles were retrieved. ` +
        (isPhilippines
          ? `${officialSources.length} Philippine tourism source links are also available. `
          : "") +
        "Map and article results may be incomplete. " +
        "Official source links are provided for further checking. " +
        "TripEase does not verify live opening hours, prices, bookings, " +
        "or transport schedules.";

      renderResearch(
        discoveredPlaces,
        articles,
        officialSources
      );

      renderBudget(tripData);
      renderDays(tripData);
      renderTips(data);

      loadingPanel.classList.add("hidden");
      results.classList.remove("hidden");

      results.scrollIntoView({
        behavior: "smooth",
        block: "start"
      });

      addMessage(
        `Your ${destination} trip plan is ready. ` +
        `I found ${discoveredPlaces.length} named map places ` +
        `and ${articles.length} travel articles. ` +
        (isPhilippines
          ? "I also added Philippine tourism and local government research links. "
          : "") +
        "Please check the source links and confirm travel details before your trip."
      );

    } catch (error) {
      loadingPanel.classList.add("hidden");
      showTripForm();

      addMessage(
        `I couldn't complete the destination search: ${error.message} ` +
        "Your trip details are still here. Please try again."
      );

      $("researchNotice").textContent =
        "Online research could not be completed. Please check your internet connection and try again.";
    }
  }

  destinationForm.addEventListener("submit", event => {
    event.preventDefault();

    const value = destinationInput.value.trim();

    if (!value) return;

    destination = value;

    $("destinationName").textContent = destination;

    addMessage(destination, "user");

    addMessage(
      `Great choice! Let's plan your trip to ${destination}. ` +
      "Please enter your estimated budget, trip duration, number of travelers, " +
      "and preferred experiences. You can select multiple interests. " +
      "Leave your budget blank if you want a suggested planning allowance."
    );

    showTripForm();

    $("budget").focus();
    destinationInput.value = "";
  });

  $("editDestination").addEventListener("click", () => {
    showEmptyWorkspace();

    destination = "";
    destinationLocation = null;

    destinationInput.focus();

    addMessage(
      "Let's choose a different destination. Where would you like to go?"
    );
  });

  tripForm.addEventListener("submit", async event => {
    event.preventDefault();

    const days = Number($("days").value);
    const travelers = Number($("travelers").value);
    const budgetInput = $("budget").value.trim();
    const currency = $("currency").value;

    const interests = Array.from(
      document.querySelectorAll('input[name="interest"]:checked')
    ).map(input => input.value);

    if (!Number.isInteger(days) || days < 1 || days > 21) {
      addMessage("Please enter a trip duration between 1 and 21 days.");
      $("days").focus();
      return;
    }

    if (!Number.isInteger(travelers) || travelers < 1 || travelers > 20) {
      addMessage("Please enter between 1 and 20 travelers.");
      $("travelers").focus();
      return;
    }

    if (
      budgetInput &&
      (!Number.isFinite(Number(budgetInput)) ||
        Number(budgetInput) <= 0)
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
      interests,
      accessibility: $("accessibility").value
    };

    await buildTrip(data);
  });

  $("resetButton").addEventListener("click", () => {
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
  });

  $("newPlanButton").addEventListener("click", () => {
    destination = "";
    destinationLocation = null;
    discoveredPlaces = [];
    lastTrip = null;

    tripForm.reset();
    destinationInput.value = "";

    showEmptyWorkspace();

    addMessage(
      "Ready for another adventure? Where would you like to go next?"
    );

    destinationInput.focus();
  });

  $("printButton").addEventListener("click", () => {
    window.print();
  });

});
