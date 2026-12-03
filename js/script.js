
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

  function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;",
      '"': "&quot;", "'": "&#039;"
    })[character]);
  }

  function cleanText(value) {
    return String(value || "").replace(/<[^>]*>/g, "").trim();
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
  }

  function classifyPlace(tags) {
    if (tags.tourism === "hotel" || tags.tourism === "hostel" ||
        tags.tourism === "guest_house" || tags.tourism === "motel") {
      return "accommodation";
    }
    if (tags.amenity === "restaurant" || tags.amenity === "fast_food") return "restaurant";
    if (tags.amenity === "cafe" || tags.amenity === "bar") return "cafe";
    if (tags.shop) return "shopping";
    if (tags.historic) return "heritage";
    if (tags.leisure === "park" || tags.natural || tags.leisure === "nature_reserve") return "nature";
    if (tags.tourism === "museum") return "museum";
    if (tags.tourism === "attraction" || tags.tourism === "viewpoint" ||
        tags.tourism === "artwork" || tags.tourism === "zoo" ||
        tags.tourism === "theme_park") return "attraction";
    return "other";
  }

  async function geocodeDestination(place) {
    const url = new URL("https://nominatim.openstreetmap.org/search");
    url.searchParams.set("q", place);
    url.searchParams.set("format", "jsonv2");
    url.searchParams.set("limit", "1");
    url.searchParams.set("addressdetails", "1");

    const response = await fetch(url.toString(), {
      headers: { "Accept": "application/json" }
    });

    if (!response.ok) {
      throw new Error("The destination search service is temporarily unavailable.");
    }

    const data = await response.json();

    if (!data.length) {
      throw new Error("The destination could not be located. Try adding its city, region, or country.");
    }

    return {
      lat: Number(data[0].lat),
      lon: Number(data[0].lon),
      name: data[0].display_name,
      address: data[0].address || {}
    };
  }

  async function discoverPlaces(location) {
    const query = `
      [out:json][timeout:25];
      (
        node(around:10000,${location.lat},${location.lon})["tourism"~"attraction|museum|viewpoint|artwork|zoo|theme_park|hotel|hostel|guest_house"];
        way(around:10000,${location.lat},${location.lon})["tourism"~"attraction|museum|viewpoint|artwork|zoo|theme_park|hotel|hostel|guest_house"];
        relation(around:10000,${location.lat},${location.lon})["tourism"~"attraction|museum|viewpoint|artwork|zoo|theme_park|hotel|hostel|guest_house"];
        node(around:10000,${location.lat},${location.lon})["historic"];
        way(around:10000,${location.lat},${location.lon})["historic"];
        node(around:10000,${location.lat},${location.lon})["leisure"="park"];
        way(around:10000,${location.lat},${location.lon})["leisure"="park"];
        node(around:10000,${location.lat},${location.lon})["amenity"~"restaurant|cafe|fast_food"];
        way(around:10000,${location.lat},${location.lon})["amenity"~"restaurant|cafe|fast_food"];
        node(around:10000,${location.lat},${location.lon})["shop"];
      );
      out center tags;
    `;

    const endpoints = [
      "https://overpass-api.de/api/interpreter",
      "https://overpass.kumi.systems/api/interpreter"
    ];

    let lastError;

    for (const endpoint of endpoints) {
      try {
        const response = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8" },
          body: "data=" + encodeURIComponent(query)
        });

        if (!response.ok) throw new Error("Map data service returned an error.");

        const data = await response.json();

        return (data.elements || []).map(element => {
          const tags = element.tags || {};
          const lat = element.lat ?? element.center?.lat;
          const lon = element.lon ?? element.center?.lon;
          const name = tags.name || tags["name:en"];

          if (!name || !Number.isFinite(Number(lat)) || !Number.isFinite(Number(lon))) return null;

          return {
            id: `${element.type}-${element.id}`,
            name,
            lat: Number(lat),
            lon: Number(lon),
            type: classifyPlace(tags),
            tags,
            address: [
              tags["addr:street"],
              tags["addr:city"] || tags["addr:town"] || tags["addr:village"]
            ].filter(Boolean).join(", "),
            website: tags.website || tags["contact:website"] || "",
            openingHours: tags.opening_hours || "",
            fee: tags.fee || "",
            wheelchair: tags.wheelchair || ""
          };
        }).filter(Boolean);
      } catch (error) {
        lastError = error;
      }
    }

    throw lastError || new Error("Online place research is unavailable.");
  }

  async function searchTravelArticles(place) {
    const url = new URL("https://en.wikivoyage.org/w/api.php");
    url.searchParams.set("action", "query");
    url.searchParams.set("list", "search");
    url.searchParams.set("srsearch", `${place} travel attractions things to do`);
    url.searchParams.set("format", "json");
    url.searchParams.set("origin", "*");
    url.searchParams.set("srlimit", "5");

    const response = await fetch(url.toString());

    if (!response.ok) throw new Error("Travel guide search failed.");

    const data = await response.json();

    return (data.query?.search || []).map(item => ({
      title: item.title,
      snippet: cleanText(item.snippet),
      source: "Wikivoyage",
      url: "https://en.wikivoyage.org/wiki/" + encodeURIComponent(item.title.replace(/ /g, "_"))
    }));
  }

  async function searchReferenceArticles(place) {
    const url = new URL("https://en.wikipedia.org/w/api.php");
    url.searchParams.set("action", "query");
    url.searchParams.set("list", "search");
    url.searchParams.set("srsearch", `${place} tourism landmarks culture`);
    url.searchParams.set("format", "json");
    url.searchParams.set("origin", "*");
    url.searchParams.set("srlimit", "5");

    const response = await fetch(url.toString());

    if (!response.ok) throw new Error("Reference article search failed.");

    const data = await response.json();

    return (data.query?.search || []).map(item => ({
      title: item.title,
      snippet: cleanText(item.snippet),
      source: "Wikipedia",
      url: "https://en.wikipedia.org/wiki/" + encodeURIComponent(item.title.replace(/ /g, "_"))
    }));
  }

  function distanceKm(a, b) {
    const radians = degree => degree * Math.PI / 180;
    const dLat = radians(b.lat - a.lat);
    const dLon = radians(b.lon - a.lon);
    const lat1 = radians(a.lat);
    const lat2 = radians(b.lat);

    const value = Math.sin(dLat / 2) ** 2 +
      Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;

    return 6371 * 2 * Math.atan2(Math.sqrt(value), Math.sqrt(1 - value));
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

  function selectPlaces(places, interests) {
    const selected = uniquePlaces(places);
    const attractionTypes = ["attraction", "museum", "heritage", "nature"];
    const foodTypes = ["restaurant", "cafe"];
    const lodgingTypes = ["accommodation"];

    const has = type => selected.filter(place => place.type === type);
    const attractions = selected.filter(place => attractionTypes.includes(place.type));
    const restaurants = selected.filter(place => foodTypes.includes(place.type));
    const accommodations = selected.filter(place => lodgingTypes.includes(place.type));
    const shopping = has("shopping");

    const preferred = [];
    if (interests.includes("food")) preferred.push(...restaurants);
    if (interests.includes("shopping")) preferred.push(...shopping);
    if (interests.includes("nature")) preferred.push(...has("nature"));
    if (interests.includes("culture")) preferred.push(...has("heritage"), ...has("museum"));
    if (interests.includes("adventure")) preferred.push(...attractions, ...has("nature"));
    if (interests.includes("relaxation")) preferred.push(...has("nature"), ...attractions);
    if (interests.includes("romantic")) preferred.push(...has("nature"), ...restaurants);
    if (interests.includes("family")) preferred.push(...attractions, ...has("nature"));

    const ordered = uniquePlaces([...preferred, ...attractions, ...restaurants, ...shopping, ...selected]);
    return {
      activities: ordered.filter(place => !lodgingTypes.includes(place.type)).slice(0, 60),
      restaurants,
      accommodations
    };
  }

  function mapLink(place) {
    return `https://www.openstreetmap.org/?mlat=${encodeURIComponent(place.lat)}&mlon=${encodeURIComponent(place.lon)}#map=17/${encodeURIComponent(place.lat)}/${encodeURIComponent(place.lon)}`;
  }

  function placeCard(place) {
    const type = categoryLabels[place.type] || "Local place";
    const extra = [
      place.address,
      place.openingHours ? `Hours listed: ${place.openingHours}` : "",
      place.wheelchair ? `Wheelchair access: ${place.wheelchair}` : ""
    ].filter(Boolean).join(" · ");

    return `
      <article class="place-card">
        <div class="place-type">${escapeHTML(type)}</div>
        <h4>${escapeHTML(place.name)}</h4>
        <p>${escapeHTML(extra || "Location listed in OpenStreetMap. Confirm details before visiting.")}</p>
        <a href="${mapLink(place)}" target="_blank" rel="noopener noreferrer">View map location ↗</a>
        ${place.website ? `<br><a href="${escapeHTML(place.website)}" target="_blank" rel="noopener noreferrer">Website ↗</a>` : ""}
      </article>
    `;
  }

  function renderResearch(places, articles) {
    $("placeCount").textContent = `${places.length} places found`;

    $("placeResults").innerHTML = places.length
      ? places.slice(0, 24).map(placeCard).join("")
      : `<div class="empty-data">No named places were returned for this area. Try a nearby city or a more specific destination. You can still use the travel-guide research below.</div>`;

    $("wikiResults").innerHTML = articles.length
      ? articles.map(article => `
          <article class="wiki-card">
            <small>${escapeHTML(article.source)}</small>
            <h4>${escapeHTML(article.title)}</h4>
            <p>${escapeHTML(article.snippet)}</p>
            <a href="${escapeHTML(article.url)}" target="_blank" rel="noopener noreferrer">Read article ↗</a>
          </article>
        `).join("")
      : `<div class="empty-data">No travel-guide articles were found. Try searching for the destination directly using the linked public sources.</div>`;
  }

  function chooseDailyPlaces(places, days, interests) {
    const usable = places.filter(place =>
      ["attraction", "museum", "heritage", "nature", "shopping"].includes(place.type)
    );

    const food = places.filter(place =>
      ["restaurant", "cafe"].includes(place.type)
    );

    const result = [];
    const remaining = [...usable];

    for (let day = 0; day < days; day++) {
      const dayPlaces = [];
      let current = destinationLocation;

      for (let stop = 0; stop < 2 && remaining.length; stop++) {
        let bestIndex = 0;
        let bestScore = Infinity;

        remaining.forEach((place, index) => {
          const distance = distanceKm(current, place);
          const typeBonus = interests.includes("nature") && place.type === "nature" ? 2 : 0;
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

      const restaurant = food[day % Math.max(food.length, 1)] || null;
      result.push({ places: dayPlaces, restaurant });
    }

    return result;
  }

  function activityDescription(place, previous) {
    const distance = previous ? distanceKm(previous, place) : null;
    const distanceText = distance === null
      ? "Start from your accommodation or the destination center."
      : `Approximate straight-line distance from the previous stop: ${distance.toFixed(1)} km.`;

    const typeDescriptions = {
      attraction: "Explore this listed attraction and allow time for photos and sightseeing.",
      museum: "Explore the exhibits and learn about the destination's history and culture.",
      heritage: "Discover local history and heritage. Follow visitor rules and respect the site.",
      nature: "Enjoy the natural surroundings and follow local conservation guidelines.",
      shopping: "Explore local shops and look for locally made products.",
      restaurant: "Enjoy a meal at this listed food establishment. Check its menu and opening hours."
    };

    return `${typeDescriptions[place.type] || "Explore this local place."} ${distanceText}`;
  }

  function renderDays(data) {
    const { days, currency, perDay, selections } = data;
    const container = $("dayResults");

    if (!selections.some(day => day.places.length || day.restaurant)) {
      container.innerHTML = `
        <div class="empty-data">
          The online map service did not return enough named attractions to build a verified stop-by-stop route.
          Use the destination research above to choose places, then check their locations and travel times before setting your schedule.
        </div>`;
      return;
    }

    container.innerHTML = selections.map((day, index) => {
      const items = [];
      day.places.forEach((place, placeIndex) => {
        items.push({
          time: placeIndex === 0 ? "9:00 AM" : "1:30 PM",
          place,
          previous: placeIndex === 0 ? null : day.places[placeIndex - 1],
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

      const activityMarkup = items.map(item => `
        <div class="day-activity">
          <div class="activity-time">${item.time}</div>
          <div class="activity-info">
            <h5>${escapeHTML(item.place.name)}</h5>
            <p>${escapeHTML(activityDescription(item.place, item.previous))}</p>
            <a href="${mapLink(item.place)}" target="_blank" rel="noopener noreferrer">Open location ↗</a>
          </div>
          <div class="activity-cost">${money(item.cost, currency)}</div>
        </div>
      `).join("");

      return `
        <article class="day-card">
          <div class="day-heading">
            <div class="day-badge">${String(index + 1).padStart(2, "0")}</div>
            <div><h4>Day ${index + 1}</h4><p>Suggested activities and local discoveries</p></div>
            <div class="day-plan-cost">${money(perDay, currency)}<br>daily allowance</div>
          </div>
          <div class="day-activities">
            ${activityMarkup || `<div class="empty-data">No verified local stops were found for this day.</div>`}
          </div>
        </article>
      `;
    }).join("");
  }

  function renderBudget(data) {
    const { budget, currency, days, travelers } = data;
    const total = budget;
    const values = [
      ["Transportation", total * .20],
      ["Accommodation", total * .30],
      ["Food and dining", total * .25],
      ["Activities and fees", total * .18],
      ["Other / buffer", total * .07]
    ];

    $("budgetResults").innerHTML = `
      ${values.map(([label, amount]) => `
        <div class="budget-item"><span>${label}</span><strong>${money(amount, currency)}</strong></div>
      `).join("")}
      <div class="budget-item total"><span>Estimated total · ${days} days · ${travelers} traveler${travelers === 1 ? "" : "s"}</span><strong>${money(total, currency)}</strong></div>
    `;
  }

  function renderTips(data, placeCount) {
    const tips = [
      ["Verify opening hours", "Confirm the operating hours, admission rules, and availability of each attraction before leaving."],
      ["Plan local transport", "The distances shown are straight-line estimates, not driving or walking directions. Check actual routes and traffic."],
      ["Support local communities", "Consider locally owned restaurants, guides, accommodations, and community-based experiences."],
      ["Travel responsibly", "Respect local customs, heritage sites, residents, wildlife, and environmental guidelines."],
      ["Accessibility", data.accessibility === "wheelchair"
        ? "Check step-free entrances, accessible toilets, surfaces, and transport with each venue before visiting."
        : data.accessibility === "senior"
          ? "Allow rest breaks and check walking distances, slopes, seating, and transport access."
          : data.accessibility === "halal"
            ? "Confirm Halal certification or food preparation practices directly with restaurants."
            : "Check dietary, family, and accessibility requirements directly with service providers."],
      ["Keep a budget buffer", "Keep some funds for unexpected expenses, local transport changes, and price differences."]
    ];

    $("travelTips").innerHTML = tips.map(([title, description]) => `
      <article class="tip-card"><h4>${escapeHTML(title)}</h4><p>${escapeHTML(description)}</p></article>
    `).join("");
  }

  async function buildTrip(data) {
    showLoading();
    results.classList.add("hidden");

    try {
      setLoading("Locating your destination...");
      destinationLocation = await geocodeDestination(destination);

      setLoading("Discovering attractions, restaurants, and local places...");
      const placesPromise = discoverPlaces(destinationLocation);

      setLoading("Searching travel guides and reference articles...");
      const articlePromise = Promise.allSettled([
        searchTravelArticles(destination),
        searchReferenceArticles(destination)
      ]);

      const [placesResult, articlesResult] = await Promise.all([
        Promise.allSettled([placesPromise]),
        articlePromise
      ]);

      discoveredPlaces = placesResult[0].status === "fulfilled"
        ? placesResult[0].value
        : [];

      const articles = articlesResult.flatMap(result =>
        result.status === "fulfilled" ? result.value : []
      );

      const interests = data.interests;
      const selected = selectPlaces(discoveredPlaces, interests);
      const selections = chooseDailyPlaces(selected.activities, data.days, interests);

      const rate = dailyPlanningRates[data.currency] || dailyPlanningRates.PHP;
      const suggestedBudget = rate * data.days * data.travelers;
      const finalBudget = data.budget > 0 ? data.budget : suggestedBudget;
      const perDay = finalBudget / data.days;

      const tripData = {
        ...data,
        budget: finalBudget,
        perDay,
        selections
      };

      lastTrip = tripData;

      $("resultTitle").textContent = `${destination} travel itinerary`;
      $("resultSubtitle").textContent =
        `${data.days} days · ${data.travelers} traveler${data.travelers === 1 ? "" : "s"} · ${data.interests.length ? data.interests.join(", ") : "Balanced experiences"}`;

      $("researchNotice").textContent =
        `${discoveredPlaces.length} named map places and ${articles.length} travel/reference articles were retrieved. ` +
        (discoveredPlaces.length
          ? "Listings come from OpenStreetMap and may be incomplete. Check each place's current details."
          : "The map service returned no named local places. The destination is still accepted, but a reliable stop-by-stop itinerary could not be built from the available map data.") +
        " TripEase does not verify live opening hours, prices, bookings, or transport schedules.";

      renderResearch(discoveredPlaces, articles);
      renderBudget(tripData);
      renderDays(tripData);
      renderTips(data, discoveredPlaces.length);

      loadingPanel.classList.add("hidden");
      results.classList.remove("hidden");
      results.scrollIntoView({ behavior: "smooth", block: "start" });

      addMessage(
        `I've completed the online search for ${destination}. I found ${discoveredPlaces.length} named map places and ${articles.length} reference articles. Your itinerary and budget estimate are ready below. Please verify the details before travelling.`
      );
    } catch (error) {
      loadingPanel.classList.add("hidden");
      showTripForm();

      addMessage(
        `I couldn't complete the online research: ${error.message} Please check your internet connection or try again later.`
      );

      $("researchNotice").textContent =
        "Online research could not be completed. Your trip details are still available; please try the research again.";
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
      `Great choice! Let's plan your trip to ${destination}. Please enter your estimated total budget, how many days you will travel, and the experiences you enjoy. You can select multiple interests. If you are unsure about your budget, leave it blank and I will suggest a planning allowance.`
    );

    showTripForm();
    $("budget").focus();
    destinationInput.value = "";
  });

  $("editDestination").addEventListener("click", () => {
    showEmptyWorkspace();
    destination = "";
    destinationInput.focus();
    addMessage("Let's choose a different destination. Where would you like to go?");
  });

  tripForm.addEventListener("submit", async event => {
    event.preventDefault();

    const days = Number($("days").value);
    const travelers = Number($("travelers").value);
    const budgetInput = $("budget").value;
    const budget = budgetInput === "" ? 0 : Number(budgetInput);
    const currency = $("currency").value;
    const interests = [...document.querySelectorAll('input[name="interest"]:checked')]
      .map(input => input.value);
    const accessibility = $("accessibility").value;

    if (!Number.isInteger(days) || days < 1 || days > 21) {
      alert("Please enter a trip duration between 1 and 21 days.");
      $("days").focus();
      return;
    }

    if (!Number.isInteger(travelers) || travelers < 1 || travelers > 20) {
      alert("Please enter between 1 and 20 travelers.");
      $("travelers").focus();
      return;
    }

    if (!Number.isFinite(budget) || budget < 0) {
      alert("Please enter a valid budget or leave it blank.");
      $("budget").focus();
      return;
    }

    if (!destination) {
      addMessage("Please enter your destination first.");
      return;
    }

    const data = { days, travelers, budget, currency, interests, accessibility };
    addMessage(
      `${budget > 0 ? money(budget, currency) : "Please suggest a budget"} · ${days} days · ${travelers} traveler(s) · ${interests.length ? interests.join(", ") : "Flexible interests"}`,
      "user"
    );

    if (budget === 0) {
      const suggested = (dailyPlanningRates[currency] || dailyPlanningRates.PHP) * days * travelers;
      addMessage(`I'll use ${money(suggested, currency)} as an initial sample planning allowance. You can adjust your budget after reviewing the estimate.`);
    }

    await buildTrip(data);
  });

  $("printButton").addEventListener("click", () => window.print());

  function resetTrip() {
    destination = "";
    destinationLocation = null;
    discoveredPlaces = [];
    lastTrip = null;
    tripForm.reset();
    $("days").value = 3;
    $("travelers").value = 1;
    $("currency").value = "PHP";
    chatMessages.innerHTML = "";
    addMessage("Hello, traveler! I'm Trip Ease, your travel planning assistant. Where would you like to go?");
    results.classList.add("hidden");
    showEmptyWorkspace();
    destinationInput.focus();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  $("resetButton").addEventListener("click", resetTrip);
  $("newPlanButton").addEventListener("click", resetTrip);
});
