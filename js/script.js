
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

  const destinationName = $("destinationName");
  const editDestination = $("editDestination");

  const budgetInput = $("budget");
  const currencyInput = $("currency");
  const daysInput = $("days");
  const travelersInput = $("travelers");

  const resultTitle = $("resultTitle");
  const resultSubtitle = $("resultSubtitle");
  const tripOverview = $("tripOverview");
  const dayResults = $("dayResults");
  const budgetResults = $("budgetResults");
  const budgetNote = $("budgetNote");
  const stayResults = $("stayResults");
  const travelTips = $("travelTips");

  const downloadButton = $("downloadButton");
  const newPlanButton = $("newPlanButton");
  const resetButton = $("resetButton");
  const loadingText = $("loadingText");

  let currentDestination = "";
  let destinationLocation = null;
  let currentPlan = null;
  let requestController = null;

  const cache = new Map();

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

  const dailyBudgetDefaults = {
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

  const escapeHTML = value =>
    String(value ?? "").replace(/[&<>"']/g, char => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    })[char]);

  function getCurrency() {
    return currencyInput?.value || "PHP";
  }

  function money(amount, currency = getCurrency()) {
    const symbol = currencySymbols[currency] || currency + " ";
    return symbol + Math.round(Number(amount) || 0).toLocaleString();
  }

  function show(element) {
    if (element) element.hidden = false;
  }

  function hide(element) {
    if (element) element.hidden = true;
  }

  function setLoading(message = "Creating your personalized itinerary...") {
    if (loadingText) loadingText.textContent = message;
    show(loadingPanel);
    hide(emptyWorkspace);
    hide(results);
  }

  function stopLoading() {
    hide(loadingPanel);
  }

  function addChatMessage(message, type = "user") {
    if (!chatMessages) return;

    const bubble = document.createElement("div");
    bubble.className = `message ${type}`;
    bubble.textContent = message;
    chatMessages.appendChild(bubble);
    chatMessages.scrollTop = chatMessages.scrollHeight;
  }

  async function fetchJSON(url, timeout = 12000) {
    if (cache.has(url)) return cache.get(url);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeout);

    try {
      const response = await fetch(url, {
        signal: controller.signal,
        headers: { Accept: "application/json" }
      });

      if (!response.ok) throw new Error(`Request failed: ${response.status}`);

      const data = await response.json();
      cache.set(url, data);
      return data;
    } finally {
      clearTimeout(timeoutId);
    }
  }

  async function geocodeDestination(query) {
    const attempts = [
      `${query}, Philippines`,
      query
    ];

    for (const attempt of attempts) {
      try {
        const url =
          "https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&q=" +
          encodeURIComponent(attempt);

        const data = await fetchJSON(url);

        if (Array.isArray(data) && data.length) {
          const exact = data.find(item =>
            String(item.display_name).toLowerCase().includes(query.toLowerCase())
          );

          const chosen = exact || data[0];

          return {
            lat: Number(chosen.lat),
            lon: Number(chosen.lon),
            name: chosen.display_name,
            boundingbox: chosen.boundingbox || null
          };
        }
      } catch (error) {
        console.warn("Geocoding attempt failed:", error.message);
      }
    }

    return null;
  }

  function buildOverpassQuery(location, radius) {
    return `
      [out:json][timeout:20];
      (
        node(around:${radius},${location.lat},${location.lon})["tourism"~"attraction|museum|viewpoint|hotel|hostel|guest_house"];
        way(around:${radius},${location.lat},${location.lon})["tourism"~"attraction|museum|viewpoint|hotel|hostel|guest_house"];
        relation(around:${radius},${location.lat},${location.lon})["tourism"~"attraction|museum|viewpoint|hotel|hostel|guest_house"];

        node(around:${radius},${location.lat},${location.lon})["amenity"~"restaurant|cafe|fast_food"];
        way(around:${radius},${location.lat},${location.lon})["amenity"~"restaurant|cafe|fast_food"];

        node(around:${radius},${location.lat},${location.lon})["historic"];
        way(around:${radius},${location.lat},${location.lon})["historic"];

        node(around:${radius},${location.lat},${location.lon})["leisure"~"park|beach_resort"];
        way(around:${radius},${location.lat},${location.lon})["leisure"~"park|beach_resort"];

        node(around:${radius},${location.lat},${location.lon})["natural"~"beach|waterfall|cave|peak"];
        way(around:${radius},${location.lat},${location.lon})["natural"~"beach|waterfall|cave|peak"];

        node(around:${radius},${location.lat},${location.lon})["shop"~"mall|market"];
        way(around:${radius},${location.lat},${location.lon})["shop"~"mall|market"];
      );
      out center tags;
    `;
  }

  async function fetchPlaces(location) {
    const endpoints = [
      "https://overpass-api.de/api/interpreter",
      "https://overpass.kumi.systems/api/interpreter"
    ];

    const radii = [18000, 35000];
    let collected = [];

    for (const radius of radii) {
      const query = buildOverpassQuery(location, radius);

      for (const endpoint of endpoints) {
        try {
          const response = await fetch(endpoint, {
            method: "POST",
            headers: {
              "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8"
            },
            body: "data=" + encodeURIComponent(query)
          });

          if (!response.ok) continue;

          const data = await response.json();
          if (Array.isArray(data.elements)) {
            collected = collected.concat(data.elements);
          }

          if (collected.length >= 35) break;
        } catch (error) {
          console.warn("Map data provider unavailable:", error.message);
        }
      }

      if (collected.length >= 20) break;
    }

    const unique = new Map();

    collected.forEach(element => {
      const tags = element.tags || {};
      const name = tags.name || tags["name:en"];

      if (!name) return;

      const key = name.toLowerCase();
      if (!unique.has(key)) {
        unique.set(key, normalizePlace(element));
      }
    });

    return [...unique.values()];
  }

  function normalizePlace(element) {
    const tags = element.tags || {};
    const lat = element.lat ?? element.center?.lat;
    const lon = element.lon ?? element.center?.lon;

    return {
      name: tags.name || tags["name:en"] || "Unnamed place",
      lat: Number(lat),
      lon: Number(lon),
      tags,
      type: classifyPlace(tags),
      address: [
        tags["addr:street"],
        tags["addr:city"],
        tags["addr:province"]
      ].filter(Boolean).join(", "),
      website: tags.website || tags["contact:website"] || "",
      openingHours: tags.opening_hours || "",
      phone: tags.phone || tags["contact:phone"] || ""
    };
  }

  function classifyPlace(tags) {
    if (tags.amenity === "restaurant" || tags.amenity === "fast_food") {
      return "restaurant";
    }

    if (tags.amenity === "cafe") return "cafe";

    if (tags.tourism === "hotel" || tags.tourism === "hostel" ||
        tags.tourism === "guest_house") {
      return "accommodation";
    }

    if (tags.tourism === "museum") return "museum";
    if (tags.historic) return "heritage";
    if (tags.natural) return "nature";
    if (tags.leisure) return "nature";
    if (tags.shop) return "shopping";

    return "attraction";
  }

  function distanceKm(a, b) {
    if (!a || !b) return 0;

    const rad = value => value * Math.PI / 180;
    const dLat = rad(b.lat - a.lat);
    const dLon = rad(b.lon - a.lon);

    const lat1 = rad(a.lat);
    const lat2 = rad(b.lat);

    const h =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(lat1) * Math.cos(lat2) *
      Math.sin(dLon / 2) ** 2;

    return 6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
  }

  function sortByDistance(places, location) {
    return [...places].sort((a, b) =>
      distanceKm(a, location) - distanceKm(b, location)
    );
  }

  function estimateActivityCost(place, currency, travelers) {
    const tags = place.tags || {};
    const fee = tags.fee;

    if (fee === "no") return 0;

    const baseline = {
      PHP: 250,
      USD: 5,
      EUR: 5,
      GBP: 4,
      JPY: 700,
      SGD: 7,
      AUD: 8,
      CAD: 7,
      INR: 350,
      THB: 150
    };

    return (baseline[currency] || 5) * travelers;
  }

  function estimateMealCost(currency, travelers) {
    const baseline = {
      PHP: 250,
      USD: 10,
      EUR: 12,
      GBP: 10,
      JPY: 1200,
      SGD: 12,
      AUD: 15,
      CAD: 14,
      INR: 500,
      THB: 220
    };

    return (baseline[currency] || 10) * travelers;
  }

  function estimateTransportCost(currency, travelers, distance = 8) {
    const perKm = {
      PHP: 18,
      USD: 1.2,
      EUR: 1.1,
      GBP: 1,
      JPY: 120,
      SGD: 1.5,
      AUD: 1.8,
      CAD: 1.6,
      INR: 18,
      THB: 8
    };

    return Math.max(
      (perKm[currency] || 1) * distance * travelers,
      (currency === "PHP" ? 120 : 5) * travelers
    );
  }

  function estimateAccommodationNight(currency, destination) {
    const baseline = {
      PHP: 1800,
      USD: 45,
      EUR: 55,
      GBP: 45,
      JPY: 6500,
      SGD: 75,
      AUD: 90,
      CAD: 85,
      INR: 2500,
      THB: 1600
    };

    return baseline[currency] || 50;
  }

  function getInterests() {
    return [...document.querySelectorAll('input[name="interest"]:checked')]
      .map(input => input.value);
  }

  function pickPlaces(places, allowedTypes, count, used = new Set()) {
    const matching = places.filter(place =>
      allowedTypes.includes(place.type) &&
      !used.has(place.name)
    );

    const selected = matching.slice(0, count);
    selected.forEach(place => used.add(place.name));

    return selected;
  }

  function makeDailyPlan(places, day, totalDays, travelers, currency, usedPlaces) {
    const attractions = pickPlaces(
      places,
      ["attraction", "museum", "heritage", "nature", "shopping"],
      2,
      usedPlaces
    );

    const restaurants = places.filter(place =>
      ["restaurant", "cafe"].includes(place.type)
    );

    const breakfast = restaurants[(day - 1) % Math.max(restaurants.length, 1)];
    const lunch = restaurants[(day) % Math.max(restaurants.length, 1)];
    const dinner = restaurants[(day + 1) % Math.max(restaurants.length, 1)];

    const activity1 = attractions[0] || null;
    const activity2 = attractions[1] || null;

    const activities = [
      {
        time: "8:00 AM",
        title: "Breakfast and preparation",
        description: breakfast
          ? `Breakfast at ${breakfast.name}.`
          : "Have breakfast near your accommodation.",
        cost: estimateMealCost(currency, travelers),
        kind: "meal"
      },
      {
        time: "9:00 AM – 11:30 AM",
        title: activity1?.name || "Explore the destination",
        description: activity1
          ? `Visit ${activity1.name}. Allow time for exploration, photos, and enjoying the surroundings.`
          : "Explore a nearby attraction. Confirm its location and opening schedule locally.",
        cost: activity1
          ? estimateActivityCost(activity1, currency, travelers)
          : 0,
        kind: "activity",
        place: activity1
      },
      {
        time: "12:00 PM",
        title: "Lunch",
        description: lunch
          ? `Lunch at ${lunch.name}.`
          : "Choose a local restaurant for lunch.",
        cost: estimateMealCost(currency, travelers),
        kind: "meal"
      },
      {
        time: "1:30 PM – 3:30 PM",
        title: activity2?.name || "Leisure and sightseeing",
        description: activity2
          ? `Continue to ${activity2.name}. Take your time and enjoy the area.`
          : "Enjoy sightseeing, shopping, or relaxing at your own pace.",
        cost: activity2
          ? estimateActivityCost(activity2, currency, travelers)
          : 0,
        kind: "activity",
        place: activity2
      },
      {
        time: "3:30 PM – 5:30 PM",
        title: "Free time",
        description: "Rest, enjoy refreshments, browse local shops, or return to your accommodation.",
        cost: estimateMealCost(currency, travelers) * 0.35,
        kind: "free"
      },
      {
        time: "6:30 PM",
        title: "Dinner",
        description: dinner
          ? `Dinner at ${dinner.name}.`
          : "Enjoy dinner at a well-reviewed local restaurant.",
        cost: estimateMealCost(currency, travelers),
        kind: "meal"
      },
      {
        time: "8:00 PM onward",
        title: "Relaxing evening",
        description: "Enjoy a relaxed evening. Prepare for tomorrow and get enough rest.",
        cost: 0,
        kind: "free"
      }
    ];

    return {
      day,
      title: `Day ${day} – ${day === 1 ? "Arrival and exploration" : day === totalDays ? "Last-day experience" : "Discover the destination"}`,
      activities,
      subtotal: activities.reduce((sum, activity) => sum + activity.cost, 0)
    };
  }

  function buildBudget(days, travelers, currency, userBudget, dailyPlans) {
    const dailyRate = dailyBudgetDefaults[currency] || 50;
    const lodgingNight = estimateAccommodationNight(currency, currentDestination);

    const accommodation = lodgingNight * Math.max(1, days - 1);
    const food = dailyRate * 0.28 * days * travelers;
    const activities = dailyPlans.reduce((sum, day) => sum + day.activities
      .filter(activity => activity.kind === "activity")
      .reduce((subtotal, activity) => subtotal + activity.cost, 0), 0);

    const localTransport = dailyRate * 0.18 * days * travelers;
    const other = dailyRate * 0.12 * days * travelers;

    const total = accommodation + food + activities + localTransport + other;

    return {
      accommodation,
      food,
      activities,
      localTransport,
      other,
      total,
      userBudget: userBudget || null,
      perPerson: total / travelers,
      dailyAverage: total / days
    };
  }

  function renderOverview(days, travelers, budget, location) {
    if (!tripOverview) return;

    tripOverview.innerHTML = `
      <div class="overview-item">
        <span>Destination</span>
        <strong>${escapeHTML(currentDestination)}</strong>
      </div>
      <div class="overview-item">
        <span>Duration</span>
        <strong>${days} days</strong>
      </div>
      <div class="overview-item">
        <span>Travelers</span>
        <strong>${travelers}</strong>
      </div>
      <div class="overview-item">
        <span>Estimated total</span>
        <strong>${money(budget.total)}</strong>
      </div>
      <div class="overview-item">
        <span>Location data</span>
        <strong>${location ? "Found" : "Not available"}</strong>
      </div>
    `;
  }

  function renderDayPlans(dailyPlans) {
    if (!dayResults) return;

    dayResults.innerHTML = dailyPlans.map(day => `
      <article class="itinerary-day">
        <header class="itinerary-day-header">
          <h3>${escapeHTML(day.title)}</h3>
          <span>${money(day.subtotal)}</span>
        </header>

        <div class="itinerary-timeline">
          ${day.activities.map(activity => `
            <div class="itinerary-activity">
              <time>${escapeHTML(activity.time)}</time>
              <div class="activity-content">
                <h4>${escapeHTML(activity.title)}</h4>
                <p>${escapeHTML(activity.description)}</p>
                <span class="activity-cost">
                  Estimated: ${money(activity.cost)}
                </span>
              </div>
            </div>
          `).join("")}
        </div>
      </article>
    `).join("");
  }

  function renderBudget(budget, currency, userBudget) {
    if (!budgetResults) return;

    const rows = [
      ["Accommodation", budget.accommodation],
      ["Food and meals", budget.food],
      ["Activities and entrance fees", budget.activities],
      ["Local transportation", budget.localTransport],
      ["Other and contingency", budget.other]
    ];

    budgetResults.innerHTML = `
      <div class="budget-breakdown">
        ${rows.map(([label, value]) => `
          <div class="budget-row">
            <span>${escapeHTML(label)}</span>
            <strong>${money(value, currency)}</strong>
          </div>
        `).join("")}

        <div class="budget-row budget-total">
          <span>Estimated total</span>
          <strong>${money(budget.total, currency)}</strong>
        </div>

        <div class="budget-row">
          <span>Estimated per traveler</span>
          <strong>${money(budget.perPerson, currency)}</strong>
        </div>

        <div class="budget-row">
          <span>Average per day</span>
          <strong>${money(budget.dailyAverage, currency)}</strong>
        </div>
      </div>
    `;

    if (budgetNote) {
      if (userBudget > 0 && budget.total > userBudget) {
        budgetNote.textContent =
          `Your entered budget is ${money(userBudget)}. This estimate is above your budget by ${money(budget.total - userBudget)}. Consider simpler accommodation, fewer paid activities, or reducing travel costs.`;
      } else if (userBudget > 0) {
        budgetNote.textContent =
          `Your estimated trip cost is within your entered budget of ${money(userBudget)}. Keep a reserve for unexpected expenses.`;
      } else {
        budgetNote.textContent =
          "No budget was entered, so TripEase generated a planning estimate. Actual costs vary by season, availability, travel style, and provider.";
      }
    }
  }

  function renderAccommodation(places, currency, days) {
    if (!stayResults) return;

    const stays = places.filter(place => place.type === "accommodation").slice(0, 5);
    const estimate = estimateAccommodationNight(currency, currentDestination);

    if (!stays.length) {
      stayResults.innerHTML = `
        <p>No named accommodation listings were returned by the map data provider.</p>
        <p>Suggested search area: central ${escapeHTML(currentDestination)} or near the main transport hub.</p>
        <p>Planning estimate: ${money(estimate)} per room/night. This is not a live quote.</p>
      `;
      return;
    }

    stayResults.innerHTML = `
      <p class="accommodation-note">
        Listed properties are sourced from available map data. Rates and room availability
        are not provided by this data source; the amount below is a planning estimate only.
      </p>
      <div class="stay-list">
        ${stays.map(place => `
          <article class="stay-card">
            <h4>${escapeHTML(place.name)}</h4>
            <p>${escapeHTML(place.address || currentDestination)}</p>
            <p><strong>Planning estimate:</strong> ${money(estimate)} per room/night</p>
            <p><strong>Estimated ${Math.max(1, days - 1)} nights:</strong>
              ${money(estimate * Math.max(1, days - 1))}
            </p>
            ${place.website
              ? `<a href="${escapeHTML(place.website)}" target="_blank" rel="noopener noreferrer">Visit website</a>`
              : ""}
          </article>
        `).join("")}
      </div>
    `;
  }

  function renderTips(destination, location, interests) {
    if (!travelTips) return;

    const tips = [
      "Confirm attraction opening hours, admission fees, and reservation requirements before departure.",
      "Allow extra time for traffic, transfers, weather, and unexpected delays.",
      "Keep a small emergency fund separate from your planned daily spending.",
      "Check local transport availability and the last return trip before visiting distant attractions.",
      "Use official tourism websites and accommodation providers to confirm details."
    ];

    if (!location) {
      tips.unshift(
        "TripEase could not verify the destination coordinates. Check the spelling or try adding the province, region, or country."
      );
    }

    if (interests.includes("adventure")) {
      tips.push("For outdoor activities, check weather advisories and use licensed local guides where appropriate.");
    }

    travelTips.innerHTML = `<ul>${tips.map(tip => `<li>${escapeHTML(tip)}</li>`).join("")}</ul>`;
  }

  function renderPlan(plan) {
    currentPlan = plan;

    if (resultTitle) {
      resultTitle.textContent = `Your ${plan.days}-Day Trip to ${plan.destination}`;
    }

    if (resultSubtitle) {
      resultSubtitle.textContent =
        `${plan.travelers} traveler(s) · ${plan.currency} · Personalized itinerary`;
    }

    renderOverview(plan.days, plan.travelers, plan.budget, plan.location);
    renderDayPlans(plan.dailyPlans);
    renderBudget(plan.budget, plan.currency, plan.userBudget);
    renderAccommodation(plan.places, plan.currency, plan.days);
    renderTips(plan.destination, plan.location, plan.interests);

    show(results);
    hide(emptyWorkspace);
    stopLoading();

    results?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  async function generateItinerary() {
    if (!currentDestination) return;

    const days = Math.min(30, Math.max(1, Number(daysInput?.value) || 3));
    const travelers = Math.min(20, Math.max(1, Number(travelersInput?.value) || 1));
    const currency = getCurrency();
    const userBudget = Math.max(0, Number(budgetInput?.value) || 0);
    const interests = getInterests();

    if (requestController) requestController.abort();
    requestController = new AbortController();

    setLoading("Finding destination information and preparing your itinerary...");

    try {
      destinationLocation = await geocodeDestination(currentDestination);

      let places = [];
      if (destinationLocation) {
        places = await fetchPlaces(destinationLocation);
        places = sortByDistance(places, destinationLocation);
      }

      const usedPlaces = new Set();
      const dailyPlans = [];

      for (let day = 1; day <= days; day++) {
        dailyPlans.push(
          makeDailyPlan(places, day, days, travelers, currency, usedPlaces)
        );
      }

      const budget = buildBudget(days, travelers, currency, userBudget, dailyPlans);

      const plan = {
        destination: currentDestination,
        location: destinationLocation,
        days,
        travelers,
        currency,
        userBudget,
        interests,
        places,
        dailyPlans,
        budget,
        createdAt: new Date().toISOString()
      };

      renderPlan(plan);

      if (!places.length) {
        addChatMessage(
          "I created a general planning itinerary, but map listings were unavailable. Please verify attraction and restaurant names locally.",
          "assistant"
        );
      } else {
        addChatMessage(
          `Your ${days}-day itinerary for ${currentDestination} is ready. Please verify opening hours, prices, and availability before booking.`,
          "assistant"
        );
      }
    } catch (error) {
      console.error(error);
      stopLoading();
      show(emptyWorkspace);

      addChatMessage(
        "I couldn't retrieve destination data right now. Please check your internet connection and try again.",
        "assistant"
      );
    }
  }

  function resetTrip() {
    currentDestination = "";
    destinationLocation = null;
    currentPlan = null;

    if (destinationInput) destinationInput.value = "";
    if (tripForm) tripForm.reset();

    hide(tripFormSection);
    hide(results);
    hide(loadingPanel);
    show(emptyWorkspace);

    destinationInput?.focus();
  }

  function initializeTheme() {
    const saved = localStorage.getItem("tripease-theme");
    const theme = saved === "light" ? "light" : "dark";

    document.documentElement.dataset.theme = theme;
    document.documentElement.classList.toggle("light-mode", theme === "light");

    let toggle = $("themeToggle");

    if (!toggle) {
      toggle = document.createElement("button");
      toggle.id = "themeToggle";
      toggle.type = "button";
      toggle.className = "theme-toggle";
      toggle.setAttribute("aria-label", "Toggle light and dark mode");
      toggle.textContent = theme === "light" ? "☾ Dark mode" : "☀ Light mode";

      const header = document.querySelector("header");
      header?.appendChild(toggle);
    }

    toggle.addEventListener("click", () => {
      const isLight = document.documentElement.dataset.theme !== "light";
      const nextTheme = isLight ? "light" : "dark";

      document.documentElement.dataset.theme = nextTheme;
      document.documentElement.classList.toggle("light-mode", isLight);
      localStorage.setItem("tripease-theme", nextTheme);

      toggle.textContent = isLight ? "☾ Dark mode" : "☀ Light mode";
    });
  }

  async function exportPDF() {
    if (!currentPlan || !results) return;

    try {
      if (typeof window.html2pdf !== "function") {
        const script = document.createElement("script");
        script.src = "https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js";
        script.async = true;

        await new Promise((resolve, reject) => {
          script.onload = resolve;
          script.onerror = reject;
          document.head.appendChild(script);
        });
      }

      const clone = results.cloneNode(true);
      clone.style.background = "#ffffff";
      clone.style.color = "#222222";
      clone.style.padding = "24px";
      clone.style.width = "100%";

      const wrapper = document.createElement("div");
      wrapper.appendChild(clone);

      const options = {
        margin: 10,
        filename: `TripEase-${currentPlan.destination.replace(/[^a-z0-9]/gi, "-")}-Itinerary.pdf`,
        image: { type: "jpeg", quality: 0.95 },
        html2canvas: { scale: 1.5, useCORS: true },
        jsPDF: { unit: "mm", format: "a4", orientation: "portrait" },
        pagebreak: { mode: ["avoid-all", "css", "legacy"] }
      };

      await window.html2pdf().set(options).from(wrapper).save();
    } catch (error) {
      console.error("PDF export failed:", error);
      alert("PDF export failed. Please try again or use your browser's Print → Save as PDF.");
    }
  }

  destinationForm?.addEventListener("submit", event => {
    event.preventDefault();

    const value = destinationInput?.value.trim();
    if (!value) return;

    currentDestination = value;
    if (destinationName) destinationName.textContent = value;

    show(tripFormSection);
    hide(emptyWorkspace);
    hide(results);

    tripFormSection?.scrollIntoView({ behavior: "smooth", block: "start" });
  });

  editDestination?.addEventListener("click", () => {
    show(tripFormSection);
    destinationInput?.focus();
  });

  tripForm?.addEventListener("submit", event => {
    event.preventDefault();
    generateItinerary();
  });

  resetButton?.addEventListener("click", resetTrip);
  newPlanButton?.addEventListener("click", resetTrip);
  downloadButton?.addEventListener("click", exportPDF);

  initializeTheme();
  show(emptyWorkspace);
});
