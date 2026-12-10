
"use strict";

document.addEventListener("DOMContentLoaded", () => {
  const $ = id => document.getElementById(id);

  const destinationForm = $("destinationForm");
  const destinationInput = $("destinationInput");
  const originInput = $("originInput");
  const tripForm = $("tripForm");
  const tripFormSection = $("tripFormSection");
  const emptyWorkspace = $("emptyWorkspace");
  const loadingPanel = $("loadingPanel");
  const results = $("results");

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
  let currentOrigin = "";
  let currentPlan = null;
  let destinationLocation = null;
  const cache = new Map();

  const symbols = {
    PHP: "₱", USD: "$", EUR: "€", GBP: "£", JPY: "¥",
    SGD: "S$", AUD: "A$", CAD: "C$", INR: "₹", THB: "฿"
  };

  const dailyRates = {
    PHP: 2500, USD: 50, EUR: 46, GBP: 40, JPY: 7500,
    SGD: 67, AUD: 78, CAD: 69, INR: 4200, THB: 1750
  };

  const hotelRates = {
    PHP: 1800, USD: 45, EUR: 55, GBP: 45, JPY: 6500,
    SGD: 75, AUD: 90, CAD: 85, INR: 2500, THB: 1600
  };

  const longDistanceRates = {
    PHP: 3500, USD: 70, EUR: 90, GBP: 75, JPY: 10000,
    SGD: 100, AUD: 120, CAD: 110, INR: 5000, THB: 2500
  };

  const escapeHTML = value =>
    String(value ?? "").replace(/[&<>"']/g, c => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;",
      '"': "&quot;", "'": "&#039;"
    })[c]);

  const currency = () => currencyInput?.value || "PHP";

  function money(value, cur = currency()) {
    return (symbols[cur] || cur + " ") +
      Math.round(Number(value) || 0).toLocaleString();
  }

  function show(el) {
    if (el) el.hidden = false;
  }

  function hide(el) {
    if (el) el.hidden = true;
  }

  function loading(message) {
    if (loadingText) loadingText.textContent = message;
    show(loadingPanel);
    hide(results);
    hide(emptyWorkspace);
  }

  function finishLoading() {
    hide(loadingPanel);
  }

  async function fetchJSON(url, timeout = 15000) {
    if (cache.has(url)) return cache.get(url);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeout);

    try {
      const response = await fetch(url, {
        signal: controller.signal,
        headers: { Accept: "application/json" }
      });

      if (!response.ok) throw new Error("HTTP " + response.status);

      const data = await response.json();
      cache.set(url, data);
      return data;
    } finally {
      clearTimeout(timer);
    }
  }

  async function geocode(query) {
    if (!query) return null;

    const attempts = [
      query + ", Philippines",
      query
    ];

    for (const q of attempts) {
      try {
        const url =
          "https://nominatim.openstreetmap.org/search?format=jsonv2&limit=3&q=" +
          encodeURIComponent(q);

        const data = await fetchJSON(url);

        if (data?.length) {
          const match = data.find(x =>
            x.display_name.toLowerCase().includes(query.toLowerCase())
          ) || data[0];

          return {
            lat: Number(match.lat),
            lon: Number(match.lon),
            name: match.display_name
          };
        }
      } catch (e) {
        console.warn("Geocoding unavailable:", e.message);
      }
    }

    return null;
  }

  async function getPlaces(location) {
    if (!location) return [];

    const query = `
      [out:json][timeout:20];
      (
        node(around:30000,${location.lat},${location.lon})["tourism"~"attraction|museum|viewpoint|hotel|hostel|guest_house"];
        way(around:30000,${location.lat},${location.lon})["tourism"~"attraction|museum|viewpoint|hotel|hostel|guest_house"];
        node(around:30000,${location.lat},${location.lon})["amenity"~"restaurant|cafe"];
        way(around:30000,${location.lat},${location.lon})["amenity"~"restaurant|cafe"];
        node(around:30000,${location.lat},${location.lon})["historic"];
        way(around:30000,${location.lat},${location.lon})["historic"];
        node(around:30000,${location.lat},${location.lon})["natural"~"beach|waterfall|cave|peak"];
        way(around:30000,${location.lat},${location.lon})["natural"~"beach|waterfall|cave|peak"];
        node(around:30000,${location.lat},${location.lon})["leisure"~"park|garden"];
        way(around:30000,${location.lat},${location.lon})["leisure"~"park|garden"];
      );
      out center tags;
    `;

    const endpoints = [
      "https://overpass-api.de/api/interpreter",
      "https://overpass.kumi.systems/api/interpreter"
    ];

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
        return normalizePlaces(data.elements || []);
      } catch (e) {
        console.warn("Overpass provider failed:", e.message);
      }
    }

    return [];
  }

  function normalizePlaces(elements) {
    const unique = new Map();

    for (const el of elements) {
      const tags = el.tags || {};
      const name = tags.name || tags["name:en"];
      if (!name) continue;

      const type = classify(tags);
      const lat = el.lat ?? el.center?.lat;
      const lon = el.lon ?? el.center?.lon;

      if (!Number.isFinite(Number(lat)) || !Number.isFinite(Number(lon))) {
        continue;
      }

      if (!unique.has(name.toLowerCase())) {
        unique.set(name.toLowerCase(), {
          name,
          type,
          lat: Number(lat),
          lon: Number(lon),
          tags,
          website: tags.website || tags["contact:website"] || "",
          address: [
            tags["addr:street"],
            tags["addr:city"],
            tags["addr:province"]
          ].filter(Boolean).join(", ")
        });
      }
    }

    return [...unique.values()];
  }

  function classify(tags) {
    if (tags.tourism === "hotel" ||
        tags.tourism === "hostel" ||
        tags.tourism === "guest_house") return "hotel";

    if (tags.amenity === "restaurant") return "restaurant";
    if (tags.amenity === "cafe") return "cafe";
    if (tags.tourism === "museum") return "museum";
    if (tags.historic) return "heritage";
    if (tags.natural) return "nature";
    if (tags.leisure) return "leisure";

    return "attraction";
  }

  function selectUnique(places, types, used, limit) {
    const matches = places.filter(p =>
      types.includes(p.type) && !used.has(p.name)
    ).slice(0, limit);

    matches.forEach(p => used.add(p.name));
    return matches;
  }

  function selectedInterests() {
    return [...document.querySelectorAll('input[name="interest"]:checked')]
      .map(x => x.value);
  }

  function estimateMeal(cur, people) {
    const values = {
      PHP: 280, USD: 12, EUR: 13, GBP: 11, JPY: 1300,
      SGD: 14, AUD: 16, CAD: 15, INR: 450, THB: 230
    };
    return (values[cur] || 12) * people;
  }

  function estimateActivity(cur, people, place) {
    if (place?.tags?.fee === "no") return 0;

    const values = {
      PHP: 300, USD: 8, EUR: 8, GBP: 7, JPY: 900,
      SGD: 9, AUD: 10, CAD: 9, INR: 350, THB: 180
    };
    return (values[cur] || 8) * people;
  }

  function estimateLocalTransport(cur, people) {
    const values = {
      PHP: 350, USD: 15, EUR: 15, GBP: 13, JPY: 1800,
      SGD: 18, AUD: 20, CAD: 18, INR: 500, THB: 300
    };
    return (values[cur] || 15) * people;
  }

  function activityDescription(place) {
    if (!place) {
      return "Explore the area, check local visitor information, and confirm opening hours before travelling.";
    }

    return `Visit ${place.name}. Allow time to explore, take photos, enjoy the surroundings, and check local admission rules.`;
  }

  function buildDay(day, days, places, people, cur, used) {
    const attractions = selectUnique(
      places,
      ["attraction", "museum", "heritage", "nature", "leisure"],
      used,
      2
    );

    const restaurants = places.filter(p =>
      p.type === "restaurant" || p.type === "cafe"
    );

    const hotel = places.find(p => p.type === "hotel");
    const first = attractions[0];
    const second = attractions[1];

    const restaurant1 = restaurants[(day - 1) % Math.max(1, restaurants.length)];
    const restaurant2 = restaurants[(day) % Math.max(1, restaurants.length)];

    const mealCost = estimateMeal(cur, people);
    const activityCost1 = estimateActivity(cur, people, first);
    const activityCost2 = estimateActivity(cur, people, second);
    const transportCost = estimateLocalTransport(cur, people);

    let schedule;

    if (day === 1) {
      schedule = [
        {
          time: "6:00–8:00 AM",
          title: "Arrival and transfer to accommodation",
          detail: "Arrive at the destination terminal or transport hub. Collect luggage, meet your transfer, and travel to your accommodation. Confirm check-in or luggage storage.",
          cost: transportCost,
          category: "transport"
        },
        {
          time: "8:00–9:00 AM",
          title: "Breakfast and refresh",
          detail: restaurant1
            ? `Breakfast at ${restaurant1.name}.`
            : "Have breakfast near your accommodation.",
          cost: mealCost,
          category: "food"
        },
        {
          time: "9:00–11:30 AM",
          title: first?.name || "Easy first sightseeing stop",
          detail: activityDescription(first),
          cost: activityCost1,
          category: "activity"
        },
        {
          time: "11:30 AM–12:00 PM",
          title: "Transfer and buffer time",
          detail: "Travel to lunch. This buffer accommodates traffic, queues, and small delays.",
          cost: transportCost * 0.35,
          category: "transport"
        },
        {
          time: "12:00–1:00 PM",
          title: "Lunch",
          detail: restaurant2
            ? `Lunch at ${restaurant2.name}.`
            : "Lunch at a nearby local restaurant.",
          cost: mealCost,
          category: "food"
        },
        {
          time: "1:00–3:00 PM",
          title: "Hotel check-in or rest",
          detail: "Check in if the room is ready. Otherwise leave luggage with the property if permitted. Rest and hydrate.",
          cost: 0,
          category: "rest"
        },
        {
          time: "3:00–5:00 PM",
          title: second?.name || "Relaxed afternoon exploration",
          detail: activityDescription(second),
          cost: activityCost2,
          category: "activity"
        },
        {
          time: "5:00–6:30 PM",
          title: "Free time",
          detail: "Return to the hotel, enjoy refreshments, or explore nearby shops at your own pace.",
          cost: mealCost * 0.3,
          category: "free"
        },
        {
          time: "6:30–8:00 PM",
          title: "Dinner",
          detail: "Choose a restaurant near your accommodation and avoid scheduling a long transfer on arrival day.",
          cost: mealCost,
          category: "food"
        },
        {
          time: "8:00 PM onward",
          title: "Rest",
          detail: "Prepare for tomorrow, check tour meeting points, and get a good night's sleep.",
          cost: 0,
          category: "rest"
        }
      ];
    } else if (day === days) {
      schedule = [
        {
          time: "7:00–8:00 AM",
          title: "Breakfast and check-out preparation",
          detail: "Eat breakfast, pack, check your belongings, and settle any accommodation charges.",
          cost: mealCost,
          category: "food"
        },
        {
          time: "8:00–10:30 AM",
          title: first?.name || "Final nearby sightseeing",
          detail: activityDescription(first),
          cost: activityCost1,
          category: "activity"
        },
        {
          time: "10:30–11:30 AM",
          title: "Return and collect luggage",
          detail: "Return to the accommodation or luggage storage. Allow enough time for checkout.",
          cost: transportCost * 0.4,
          category: "transport"
        },
        {
          time: "11:30 AM–12:30 PM",
          title: "Lunch",
          detail: "Have lunch near the transfer route or terminal.",
          cost: mealCost,
          category: "food"
        },
        {
          time: "12:30 PM onward",
          title: "Transfer to departure terminal",
          detail: "Proceed to the airport, ferry terminal, bus station, or other departure point. Add substantial buffer time and follow your confirmed ticket instructions.",
          cost: transportCost,
          category: "transport"
        },
        {
          time: "Departure",
          title: "Return journey",
          detail: "Board your confirmed return transport. Departure times and fares must be checked with the carrier.",
          cost: 0,
          category: "transport"
        }
      ];
    } else {
      schedule = [
        {
          time: "7:00–8:00 AM",
          title: "Breakfast",
          detail: restaurant1
            ? `Breakfast at ${restaurant1.name}.`
            : "Breakfast near your accommodation.",
          cost: mealCost,
          category: "food"
        },
        {
          time: "8:00–9:00 AM",
          title: "Transfer to first activity",
          detail: "Use a locally available taxi, ride-hailing service, public transport, or pre-arranged tour transfer. Confirm fare and travel time.",
          cost: transportCost * 0.5,
          category: "transport"
        },
        {
          time: "9:00 AM–12:00 PM",
          title: first?.name || "Morning sightseeing",
          detail: activityDescription(first),
          cost: activityCost1,
          category: "activity"
        },
        {
          time: "12:00–1:00 PM",
          title: "Lunch",
          detail: restaurant2
            ? `Lunch at ${restaurant2.name}.`
            : "Lunch at a nearby local restaurant.",
          cost: mealCost,
          category: "food"
        },
        {
          time: "1:00–2:00 PM",
          title: "Transfer and rest break",
          detail: "Travel to the next stop and allow time for hydration and restroom breaks.",
          cost: transportCost * 0.5,
          category: "transport"
        },
        {
          time: "2:00–4:30 PM",
          title: second?.name || "Afternoon activity",
          detail: activityDescription(second),
          cost: activityCost2,
          category: "activity"
        },
        {
          time: "4:30–6:00 PM",
          title: "Free time",
          detail: "Relax, browse local shops, enjoy a café, or return to the accommodation.",
          cost: mealCost * 0.3,
          category: "free"
        },
        {
          time: "6:00–7:30 PM",
          title: "Dinner",
          detail: "Enjoy dinner at a local restaurant. Ask about regional specialties.",
          cost: mealCost,
          category: "food"
        },
        {
          time: "7:30 PM onward",
          title: "Evening at leisure",
          detail: "Return to the hotel, prepare for tomorrow, and rest.",
          cost: 0,
          category: "rest"
        }
      ];
    }

    return {
      day,
      title: day === 1
        ? "Arrival, check-in, and first exploration"
        : day === days
          ? "Final activities and return journey"
          : `Explore ${currentDestination} – Day ${day}`,
      schedule,
      subtotal: schedule.reduce((sum, item) => sum + item.cost, 0),
      hotel
    };
  }

  function calculateBudget(days, people, cur, dailyPlans, userBudget) {
    const nights = Math.max(0, days - 1);
    const hotelPerNight = hotelRates[cur] || 50;

    const accommodation = hotelPerNight * nights;
    const meals = dailyPlans.reduce((sum, day) =>
      sum + day.schedule
        .filter(x => x.category === "food")
        .reduce((s, x) => s + x.cost, 0), 0);

    const activities = dailyPlans.reduce((sum, day) =>
      sum + day.schedule
        .filter(x => x.category === "activity")
        .reduce((s, x) => s + x.cost, 0), 0);

    const localTransport = dailyPlans.reduce((sum, day) =>
      sum + day.schedule
        .filter(x => x.category === "transport")
        .reduce((s, x) => s + x.cost, 0), 0);

    const longDistance = (longDistanceRates[cur] || 50) * people;

    const contingency = (accommodation + meals + activities +
      localTransport + longDistance) * 0.10;

    const total = accommodation + meals + activities +
      localTransport + longDistance + contingency;

    return {
      accommodation,
      meals,
      activities,
      localTransport,
      longDistance,
      contingency,
      total,
      perPerson: total / people,
      perDay: total / days,
      userBudget
    };
  }

  function renderOverview(plan) {
    if (!tripOverview) return;

    tripOverview.innerHTML = `
      <div class="overview-item"><span>Origin</span><strong>${escapeHTML(plan.origin || "Not specified")}</strong></div>
      <div class="overview-item"><span>Destination</span><strong>${escapeHTML(plan.destination)}</strong></div>
      <div class="overview-item"><span>Duration</span><strong>${plan.days} days / ${Math.max(0, plan.days - 1)} nights</strong></div>
      <div class="overview-item"><span>Travelers</span><strong>${plan.people}</strong></div>
      <div class="overview-item"><span>Currency</span><strong>${plan.currency}</strong></div>
      <div class="overview-item"><span>Estimated trip total</span><strong>${money(plan.budget.total, plan.currency)}</strong></div>
    `;
  }

  function renderDays(plan) {
    if (!dayResults) return;

    dayResults.innerHTML = plan.dailyPlans.map(day => `
      <article class="itinerary-day">
        <header class="itinerary-day-header">
          <h3>${escapeHTML(day.title)}</h3>
          <strong>${money(day.subtotal, plan.currency)}</strong>
        </header>

        <div class="itinerary-timeline">
          ${day.schedule.map(item => `
            <div class="itinerary-activity">
              <time>${escapeHTML(item.time)}</time>
              <div class="activity-content">
                <h4>${escapeHTML(item.title)}</h4>
                <p>${escapeHTML(item.detail)}</p>
                <span class="activity-cost">
                  Estimated cost: ${money(item.cost, plan.currency)}
                </span>
              </div>
            </div>
          `).join("")}
        </div>
      </article>
    `).join("");
  }

  function renderBudget(plan) {
    if (!budgetResults) return;

    const b = plan.budget;
    const rows = [
      ["Accommodation", b.accommodation],
      ["Meals", b.meals],
      ["Activities and entrance fees", b.activities],
      ["Local transportation", b.localTransport],
      ["Intercity / long-distance transport allowance", b.longDistance],
      ["Contingency reserve (10%)", b.contingency]
    ];

    budgetResults.innerHTML = `
      ${rows.map(([label, amount]) => `
        <div class="budget-row">
          <span>${escapeHTML(label)}</span>
          <strong>${money(amount, plan.currency)}</strong>
        </div>
      `).join("")}

      <div class="budget-row budget-total">
        <span>Estimated total trip cost</span>
        <strong>${money(b.total, plan.currency)}</strong>
      </div>

      <div class="budget-row">
        <span>Estimated cost per traveler</span>
        <strong>${money(b.perPerson, plan.currency)}</strong>
      </div>

      <div class="budget-row">
        <span>Average daily cost</span>
        <strong>${money(b.perDay, plan.currency)}</strong>
      </div>
    `;

    if (budgetNote) {
      if (b.userBudget && b.total > b.userBudget) {
        budgetNote.textContent =
          `This estimate exceeds your budget by ${money(b.total - b.userBudget, plan.currency)}. Consider lower-cost lodging, fewer paid tours, or adjusting trip duration.`;
      } else if (b.userBudget) {
        budgetNote.textContent =
          `The estimated total is within your entered budget. Keep the contingency reserve for unexpected costs.`;
      } else {
        budgetNote.textContent =
          "Budget was not provided. TripEase estimated a planning budget. Accommodation and transport allowances are not live quotes.";
      }
    }
  }

  function renderStays(plan) {
    if (!stayResults) return;

    const stays = plan.places.filter(p => p.type === "hotel").slice(0, 6);
    const nightly = hotelRates[plan.currency] || 50;
    const nights = Math.max(1, plan.days - 1);

    if (!stays.length) {
      stayResults.innerHTML = `
        <h3>Accommodation recommendation</h3>
        <p>No named accommodation listings were found in the public map data.</p>
        <p><strong>Suggested search:</strong> centrally located accommodation near the main attractions or transport terminal in ${escapeHTML(plan.destination)}.</p>
        <p><strong>Planning estimate:</strong> ${money(nightly, plan.currency)} per room per night.</p>
        <p><strong>${nights}-night estimate:</strong> ${money(nightly * nights, plan.currency)}.</p>
        <p>Use hotel booking websites to verify property names, actual rates, room occupancy, availability, and location.</p>
      `;
      return;
    }

    stayResults.innerHTML = `
      <h3>Accommodation options</h3>
      <p>These are mapped property listings, not confirmed recommendations or booking availability.</p>
      ${stays.map(place => `
        <article class="stay-card">
          <h4>${escapeHTML(place.name)}</h4>
          <p>${escapeHTML(place.address || plan.destination)}</p>
          <p>Estimated planning rate: ${money(nightly, plan.currency)} / room / night</p>
          <p>${nights} nights estimate: ${money(nightly * nights, plan.currency)}</p>
          ${place.website
            ? `<a href="${escapeHTML(place.website)}" target="_blank" rel="noopener noreferrer">Property website</a>`
            : ""}
        </article>
      `).join("")}
      <p><strong>Important:</strong> Prices are generic estimates and are not verified rates for these individual properties.</p>
    `;
  }

  function renderTips(plan) {
    if (!travelTips) return;

    const tips = [
      "Confirm the exact attraction address, opening hours, admission fee, and reservation policy before leaving.",
      "Confirm all flights, ferry tickets, buses, and tour schedules directly with the provider.",
      "Do not treat estimated map distances as actual travel durations; traffic and road conditions can change substantially.",
      "Confirm hotel check-in, check-out, room occupancy, luggage storage, and total taxes before booking.",
      "Keep emergency funds and a buffer for weather delays, traffic, or missed connections.",
      "For island destinations, check local weather advisories and sea conditions before boat transfers.",
      "Use official tourism pages and local government advisories for current visitor information."
    ];

    travelTips.innerHTML = `<ul>${tips.map(t => `<li>${escapeHTML(t)}</li>`).join("")}</ul>`;
  }

  function renderPlan(plan) {
    currentPlan = plan;

    if (resultTitle) {
      resultTitle.textContent = `${plan.days}-Day Travel Itinerary: ${plan.destination}`;
    }

    if (resultSubtitle) {
      resultSubtitle.textContent =
        `${plan.origin || "Origin not entered"} → ${plan.destination} · ${plan.people} traveler(s)`;
    }

    if (destinationName) destinationName.textContent = plan.destination;

    renderOverview(plan);
    renderDays(plan);
    renderBudget(plan);
    renderStays(plan);
    renderTips(plan);

    finishLoading();
    show(results);
    hide(emptyWorkspace);

    results?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  async function generateItinerary() {
    const days = Math.max(1, Math.min(30, Number(daysInput?.value) || 4));
    const people = Math.max(1, Math.min(20, Number(travelersInput?.value) || 1));
    const cur = currency();
    const userBudget = Math.max(0, Number(budgetInput?.value) || 0);

    const interests = selectedInterests();

    loading("Researching destination listings and assembling your detailed itinerary...");

    try {
      destinationLocation = await geocode(currentDestination);

      const places = destinationLocation
        ? await getPlaces(destinationLocation)
        : [];

      const used = new Set();
      const dailyPlans = [];

      for (let day = 1; day <= days; day++) {
        dailyPlans.push(
          buildDay(day, days, places, people, cur, used)
        );
      }

      const budget = calculateBudget(days, people, cur, dailyPlans, userBudget);

      const plan = {
        origin: currentOrigin,
        destination: currentDestination,
        location: destinationLocation,
        days,
        people,
        currency: cur,
        interests,
        places,
        dailyPlans,
        budget
      };

      renderPlan(plan);
    } catch (error) {
      console.error(error);
      finishLoading();
      show(emptyWorkspace);

      alert("TripEase couldn't retrieve public map information. Please try again.");
    }
  }

  function resetTrip() {
    currentDestination = "";
    currentOrigin = "";
    destinationLocation = null;
    currentPlan = null;

    destinationForm?.reset();
    tripForm?.reset();

    hide(tripFormSection);
    hide(results);
    hide(loadingPanel);
    show(emptyWorkspace);

    destinationInput?.focus();
  }

  function setupTheme() {
    const saved = localStorage.getItem("tripease-theme") || "dark";
    document.documentElement.dataset.theme = saved;
    document.documentElement.classList.toggle("light-mode", saved === "light");

    let toggle = $("themeToggle");

    if (!toggle) {
      toggle = document.createElement("button");
      toggle.id = "themeToggle";
      toggle.type = "button";
      toggle.className = "theme-toggle";
      toggle.setAttribute("aria-label", "Switch appearance");
      document.querySelector("header")?.appendChild(toggle);
    }

    function updateLabel() {
      toggle.textContent =
        document.documentElement.dataset.theme === "light"
          ? "☾ Dark mode"
          : "☀ Light mode";
    }

    updateLabel();

    toggle.addEventListener("click", () => {
      const next =
        document.documentElement.dataset.theme === "light" ? "dark" : "light";

      document.documentElement.dataset.theme = next;
      document.documentElement.classList.toggle("light-mode", next === "light");
      localStorage.setItem("tripease-theme", next);
      updateLabel();
    });
  }

  async function downloadPDF() {
    if (!currentPlan || !results) return;

    try {
      if (!window.html2pdf) {
        const script = document.createElement("script");
        script.src =
          "https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js";

        await new Promise((resolve, reject) => {
          script.onload = resolve;
          script.onerror = reject;
          document.head.appendChild(script);
        });
      }

      const clone = results.cloneNode(true);
      clone.style.background = "#fff";
      clone.style.color = "#222";
      clone.style.padding = "24px";

      const wrapper = document.createElement("div");
      wrapper.appendChild(clone);

      await window.html2pdf().set({
        margin: 10,
        filename: `TripEase-${currentPlan.destination.replace(/[^a-z0-9]/gi, "-")}.pdf`,
        image: { type: "jpeg", quality: 0.95 },
        html2canvas: { scale: 1.5, useCORS: true },
        jsPDF: { unit: "mm", format: "a4", orientation: "portrait" }
      }).from(wrapper).save();
    } catch (error) {
      console.error(error);
      alert("PDF export failed. Try your browser's Print → Save as PDF.");
    }
  }

  destinationForm?.addEventListener("submit", event => {
    event.preventDefault();

    currentDestination = destinationInput?.value.trim() || "";
    currentOrigin = originInput?.value.trim() || "";

    if (!currentDestination) return;

    if (destinationName) destinationName.textContent = currentDestination;

    show(tripFormSection);
    hide(results);
    hide(emptyWorkspace);

    tripFormSection?.scrollIntoView({ behavior: "smooth", block: "start" });
  });

  editDestination?.addEventListener("click", () => {
    show(tripFormSection);
    destinationInput?.focus();
  });

  tripForm?.addEventListener("submit", event => {
    event.preventDefault();
    if (!currentDestination) {
      alert("Please enter a destination first.");
      return;
    }
    generateItinerary();
  });

  resetButton?.addEventListener("click", resetTrip);
  newPlanButton?.addEventListener("click", resetTrip);
  downloadButton?.addEventListener("click", downloadPDF);

  setupTheme();
  show(emptyWorkspace);
});
