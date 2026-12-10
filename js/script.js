"use strict";

document.addEventListener("DOMContentLoaded", () => {
  const $ = id => document.getElementById(id);

  const form = $("tripForm");
  const welcome = $("welcome");
  const conversation = $("conversation");
  const loading = $("loading");
  const generateBtn = $("generateBtn");

  const originInput = $("origin");
  const destinationInput = $("destination");
  const daysInput = $("days");
  const travelersInput = $("travelers");
  const budgetInput = $("budget");
  const styleInput = $("style");
  const preferencesInput = $("preferences");

  const themeToggle = $("themeToggle");
  const mobileThemeToggle = $("mobileThemeToggle");

  /* THEME */

  function setTheme(theme) {
    document.documentElement.classList.toggle("dark", theme === "dark");
    document.documentElement.classList.toggle("light", theme === "light");

    localStorage.setItem("tripease-theme", theme);

    const icon = theme === "dark" ? "☀" : "☾";
    const label = theme === "dark" ? "Light appearance" : "Dark appearance";

    $("themeIcon").textContent = icon;
    $("themeText").textContent = label;
    mobileThemeToggle.textContent = icon;
  }

  const savedTheme = localStorage.getItem("tripease-theme");

  setTheme(savedTheme || (
    window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light"
  ));

  function toggleTheme() {
    setTheme(
      document.documentElement.classList.contains("dark")
        ? "light"
        : "dark"
    );
  }

  themeToggle.addEventListener("click", toggleTheme);
  mobileThemeToggle.addEventListener("click", toggleTheme);

  /* RESET */

  $("newTripBtn").addEventListener("click", resetTrip);

  function resetTrip() {
    form.reset();

    welcome.classList.remove("hidden");
    conversation.classList.add("hidden");
    conversation.innerHTML = "";

    loading.classList.add("hidden");

    window.scrollTo({
      top: 0,
      behavior: "smooth"
    });
  }

  /* DESTINATION SUGGESTIONS */

  document.querySelectorAll(".suggestion").forEach(button => {
    button.addEventListener("click", () => {
      destinationInput.value = button.dataset.destination;
      destinationInput.focus();
    });
  });

  /* HTML ESCAPE */

  function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    })[character]);
  }

  function money(value) {
    return "₱" + Math.round(value).toLocaleString("en-PH");
  }

  /* FORM SUBMIT */

  form.addEventListener("submit", async event => {
    event.preventDefault();

    const trip = {
      origin: originInput.value.trim(),
      destination: destinationInput.value.trim(),
      days: Number(daysInput.value),
      travelers: Number(travelersInput.value),
      budget: Number(budgetInput.value) || 0,
      style: styleInput.value,
      preferences: preferencesInput.value.trim()
    };

    if (!trip.origin || !trip.destination) {
      alert("Please enter your starting point and destination.");
      return;
    }

    welcome.classList.add("hidden");
    conversation.classList.add("hidden");
    loading.classList.remove("hidden");

    generateBtn.disabled = true;
    generateBtn.textContent = "Planning...";

    try {
      $("loadingTitle").textContent = "Personalizing your itinerary";
      $("loadingText").textContent =
        "Preparing activities, travel schedule, accommodation, and budget.";

      /*
        The itinerary generator is destination-aware.
        Puerto Princesa has a curated itinerary.
        Other locations use available map data where possible,
        with transparent estimates and generic fallback guidance.
      */

      const itinerary = await buildItinerary(trip);

      renderItinerary(trip, itinerary);

      loading.classList.add("hidden");
      conversation.classList.remove("hidden");

      conversation.scrollIntoView({
        behavior: "smooth",
        block: "start"
      });

    } catch (error) {
      console.error(error);

      loading.classList.add("hidden");

      conversation.classList.remove("hidden");
      conversation.innerHTML = `
        <div class="ai-message">
          <h2>We couldn't create your itinerary.</h2>
          <p>Please check your internet connection and try again.</p>
          <p class="result-subtitle">
            Some map and location services may temporarily be unavailable.
          </p>
        </div>
      `;

    } finally {
      generateBtn.disabled = false;
      generateBtn.innerHTML = 'Plan my trip <span>↗</span>';
    }
  });

  /* ITINERARY DATA */

  function activity(
    time,
    title,
    description,
    transport,
    cost,
    duration
  ) {
    return {
      time,
      title,
      description,
      transport,
      cost,
      duration
    };
  }

  function puertoPrincesaPlan(trip) {
    const days = trip.days;
    const pax = trip.travelers;

    const plan = [
      {
        title: "Arrival, city landmarks, and local food",
        activities: [
          activity(
            "6:00–8:00 AM",
            "Travel to Puerto Princesa",
            "Take your booked flight or land transport to Puerto Princesa. Allow sufficient time for check-in, baggage claim, and airport transfers.",
            "Airline / airport transfer",
            0,
            "2 hours allocated; actual travel varies"
          ),
          activity(
            "8:00–9:00 AM",
            "Transfer and hotel luggage drop",
            "Proceed to your accommodation. If your room is not ready, ask the hotel to store your luggage.",
            "Tricycle or hotel transfer",
            250,
            "30–60 minutes"
          ),
          activity(
            "9:00–10:00 AM",
            "Breakfast",
            "Have breakfast at your hotel or a nearby local café. Choose a filling meal before sightseeing.",
            "Walk",
            250,
            "1 hour"
          ),
          activity(
            "10:00–11:00 AM",
            "Immaculate Conception Cathedral",
            "Visit the blue cathedral and its grounds. Dress respectfully and check whether services or events are taking place.",
            "Tricycle",
            100,
            "45–60 minutes"
          ),
          activity(
            "11:00 AM–12:00 PM",
            "Plaza Cuartel",
            "Explore the historical memorial site beside the cathedral. Read the interpretive displays and take a short walk.",
            "Walk",
            0,
            "30–45 minutes"
          ),
          activity(
            "12:00–1:00 PM",
            "Lunch in the city",
            "Choose a nearby Filipino restaurant and have a relaxed lunch.",
            "Walk or tricycle",
            350,
            "1 hour"
          ),
          activity(
            "1:00–2:00 PM",
            "Hotel check-in and rest",
            "Return to your accommodation, check in, freshen up, and rest after the journey.",
            "Tricycle",
            150,
            "1 hour"
          ),
          activity(
            "2:00–4:00 PM",
            "Crocodile Farm and Nature Park",
            "Visit the wildlife facility if operating. Check current admission, schedule, and transport availability before leaving.",
            "Tricycle or hired vehicle",
            500,
            "1.5–2 hours"
          ),
          activity(
            "4:00–5:00 PM",
            "Mitra's Ranch",
            "Enjoy the elevated viewpoint and open surroundings. Confirm access and weather conditions.",
            "Hired tricycle or vehicle",
            300,
            "45–60 minutes"
          ),
          activity(
            "5:00–6:00 PM",
            "Baker's Hill",
            "Browse the bakery and gardens, buy local snacks, and enjoy a relaxed stop before dinner.",
            "Hired vehicle",
            250,
            "45–60 minutes"
          ),
          activity(
            "6:00–7:00 PM",
            "Free time and freshen up",
            "Return to your hotel, shower, relax, and prepare for dinner.",
            "Hotel transfer",
            100,
            "1 hour"
          ),
          activity(
            "7:00–8:30 PM",
            "Dinner at KaLui or another local restaurant",
            "Enjoy a seafood or Filipino dinner. KaLui is popular; reserve ahead and confirm current operating details.",
            "Tricycle",
            700,
            "1–1.5 hours"
          ),
          activity(
            "8:30 PM onward",
            "Rest / optional Baywalk stroll",
            "If you still have energy and conditions are suitable, take a short evening stroll. Otherwise return to the hotel.",
            "Tricycle or walk",
            150,
            "Flexible"
          )
        ]
      },
      {
        title: "Puerto Princesa Underground River excursion",
        activities: [
          activity(
            "5:30–6:30 AM",
            "Wake up and breakfast",
            "Have an early breakfast and prepare water, sun protection, cash, and any required tour documents.",
            "Hotel",
            250,
            "1 hour"
          ),
          activity(
            "6:30–9:00 AM",
            "Transfer to Sabang",
            "Join your confirmed tour transport from Puerto Princesa to Sabang. Road travel commonly takes several hours depending on pickup and traffic.",
            "Pre-booked tour van",
            0,
            "Approximately 2–3 hours"
          ),
          activity(
            "9:00–10:00 AM",
            "Registration and waiting period",
            "Complete required registration and permits. Tour sequencing and waiting time depend on visitor volume and river operations.",
            "Tour coordination",
            0,
            "Variable"
          ),
          activity(
            "10:00 AM–12:00 PM",
            "Puerto Princesa Underground River",
            "Take the authorized boat excursion through the subterranean river with the assigned guide. Follow safety and environmental instructions.",
            "Authorized tour boats",
            1500,
            "Variable; confirm tour inclusions"
          ),
          activity(
            "12:00–1:00 PM",
            "Lunch in Sabang",
            "Enjoy lunch at the tour-arranged restaurant or a local eatery. Confirm whether lunch is included in your package.",
            "Walk",
            450,
            "1 hour"
          ),
          activity(
            "1:00–2:00 PM",
            "Sabang village / mangrove option",
            "If time, weather, and tour arrangements permit, consider a mangrove paddle tour or a short village visit.",
            "Local tour",
            500,
            "Optional; verify availability"
          ),
          activity(
            "2:00–5:00 PM",
            "Return to Puerto Princesa",
            "Travel back to the city. The return time may change due to tour queues and road conditions.",
            "Tour van",
            0,
            "Approximately 2–3 hours"
          ),
          activity(
            "5:00–6:30 PM",
            "Rest and free time",
            "Take a shower, relax, and enjoy unplanned time at your accommodation.",
            "Hotel",
            0,
            "1.5 hours"
          ),
          activity(
            "6:30–8:00 PM",
            "Dinner",
            "Choose a local restaurant near your hotel or the waterfront. Avoid scheduling a distant restaurant if you are tired.",
            "Tricycle",
            500,
            "1–1.5 hours"
          ),
          activity(
            "8:00 PM onward",
            "Leisure evening",
            "Free time, snacks, or an early night after the excursion.",
            "Walk",
            150,
            "Flexible"
          )
        ]
      },
      {
        title: "Honda Bay island-hopping and leisure",
        activities: [
          activity(
            "6:00–7:00 AM",
            "Breakfast and preparation",
            "Prepare swimwear, towel, reef-safe sun protection, water, and a waterproof bag.",
            "Hotel",
            250,
            "1 hour"
          ),
          activity(
            "7:00–8:00 AM",
            "Transfer to Honda Bay departure area",
            "Meet your confirmed tour provider and check boat departure, island sequence, and included fees.",
            "Tour transfer",
            250,
            "Allow for pickup and traffic"
          ),
          activity(
            "8:00 AM–12:00 PM",
            "Honda Bay island-hopping",
            "Visit islands included in your confirmed tour, which may vary with weather, tides, and local operating arrangements. Do not assume every island is included.",
            "Authorized boat",
            1800,
            "Half-day; verify package"
          ),
          activity(
            "12:00–1:00 PM",
            "Lunch",
            "Eat at the tour-arranged location or return to the mainland, depending on the package.",
            "Tour boat / local transfer",
            450,
            "1 hour"
          ),
          activity(
            "1:00–2:00 PM",
            "Return to the city",
            "Travel back from the bay and allow time for showering and changing.",
            "Tour transfer",
            0,
            "Variable"
          ),
          activity(
            "2:00–4:00 PM",
            "Free time",
            "Rest at your hotel, enjoy the pool if available, or explore nearby shops at your own pace.",
            "Walk",
            200,
            "2 hours"
          ),
          activity(
            "4:00–5:30 PM",
            "Souvenir shopping",
            "Browse local products and souvenirs. Compare prices and keep receipts for your travel budget.",
            "Tricycle",
            300,
            "1–1.5 hours"
          ),
          activity(
            "5:30–6:30 PM",
            "Sunset / Baywalk leisure",
            "Enjoy a relaxed waterfront walk if weather and local conditions are suitable.",
            "Tricycle",
            150,
            "1 hour"
          ),
          activity(
            "6:30–8:00 PM",
            "Dinner",
            "Try a local seafood or Filipino restaurant. Choose one close to your accommodation for a comfortable evening.",
            "Tricycle",
            650,
            "1–1.5 hours"
          ),
          activity(
            "8:00 PM onward",
            "Free evening",
            "Relax, pack purchases, or enjoy quiet time.",
            "Hotel",
            0,
            "Flexible"
          )
        ]
      },
      {
        title: "Departure and return journey",
        activities: [
          activity(
            "7:00–8:00 AM",
            "Breakfast",
            "Have breakfast and check your departure schedule.",
            "Hotel",
            250,
            "1 hour"
          ),
          activity(
            "8:00–9:00 AM",
            "Packing and check-out",
            "Check the room, settle incidental charges, and confirm your airport transfer.",
            "Hotel",
            0,
            "1 hour"
          ),
          activity(
            "9:00–10:00 AM",
            "Optional nearby stop",
            "If your flight is later and your luggage is stored safely, visit a nearby café or shop. Skip this if airport timing is tight.",
            "Walk / tricycle",
            250,
            "Optional"
          ),
          activity(
            "At least 2–3 hours before flight",
            "Transfer to Puerto Princesa Airport",
            "Proceed to the airport with sufficient buffer. Follow your airline's current check-in guidance.",
            "Taxi / tricycle / hotel transfer",
            300,
            "Allow for traffic and airline requirements"
          ),
          activity(
            "Departure",
            "Return to your place of origin",
            "Board your booked flight or transport. Your arrival transfer to your final address is not included unless separately arranged.",
            "Booked transport",
            0,
            "Depends on booking"
          )
        ]
      }
    ];

    return plan.slice(0, days);
  }

  /* FALLBACK FOR OTHER DESTINATIONS */

  async function getMapPlaces(destination) {
    try {
      const query = `
        [out:json][timeout:20];
        area["name"="${destination}"]["boundary"="administrative"]->.searchArea;
        (
          node["tourism"~"attraction|museum|viewpoint"](area.searchArea);
          way["tourism"~"attraction|museum|viewpoint"](area.searchArea);
          node["amenity"~"restaurant|cafe"](area.searchArea);
        );
        out center 30;
      `;

      const response = await fetch(
        "https://overpass-api.de/api/interpreter",
        {
          method: "POST",
          body: query
        }
      );

      if (!response.ok) return [];

      const data = await response.json();

      return (data.elements || [])
        .map(item => item.tags?.name)
        .filter(Boolean)
        .filter((name, index, array) => array.indexOf(name) === index)
        .slice(0, 20);

    } catch {
      return [];
    }
  }

  function genericPlan(trip, places) {
    const destination = trip.destination;
    const days = trip.days;

    const selectedPlaces = places.length
      ? places
      : [
          `Explore the main attractions in ${destination}`,
          `Discover local food and restaurants in ${destination}`,
          `Visit a cultural or historical landmark in ${destination}`,
          `Enjoy a scenic area or nature experience in ${destination}`
        ];

    const plan = [];

    for (let day = 1; day <= days; day++) {
      const placeA = selectedPlaces[(day * 2 - 2) % selectedPlaces.length];
      const placeB = selectedPlaces[(day * 2 - 1) % selectedPlaces.length];

      plan.push({
        title: day === 1
          ? "Arrival and destination introduction"
          : day === days
            ? "Leisure and departure"
            : `Explore ${destination}`,
        activities: [
          activity(
            "7:00–8:00 AM",
            "Breakfast",
            "Have breakfast at your accommodation or a nearby café.",
            "Walk",
            250,
            "1 hour"
          ),
          activity(
            "8:00–9:00 AM",
            "Travel to first attraction",
            `Check local transportation options and travel to ${placeA}. Confirm route and admission details before departure.`,
            "Local transport",
            300,
            "Allow for traffic"
          ),
          activity(
            "9:00–11:00 AM",
            placeA,
            "Explore the attraction, take photos, and follow local visitor guidelines. Opening hours and admission should be verified.",
            "Walk",
            400,
            "1–2 hours"
          ),
          activity(
            "11:00 AM–12:00 PM",
            "Free time",
            "Take a break, browse nearby shops, or enjoy a café.",
            "Walk",
            200,
            "1 hour"
          ),
          activity(
            "12:00–1:00 PM",
            "Lunch",
            `Try a well-reviewed local restaurant in ${destination}. Check recent reviews and menu prices.`,
            "Walk / local transport",
            400,
            "1 hour"
          ),
          activity(
            "1:00–2:00 PM",
            "Rest period",
            "Return to your accommodation or relax in a suitable public area.",
            "Local transport",
            250,
            "1 hour"
          ),
          activity(
            "2:00–4:00 PM",
            placeB,
            "Visit the second suggested point of interest. Verify the location, opening hours, and whether advance booking is required.",
            "Local transport",
            500,
            "1–2 hours"
          ),
          activity(
            "4:00–6:00 PM",
            "Unscheduled leisure time",
            "Enjoy free time. You can rest, shop, take photos, or skip optional activities if tired.",
            "Walk",
            250,
            "2 hours"
          ),
          activity(
            "6:00–7:30 PM",
            "Dinner",
            "Choose a local restaurant near your current location or accommodation.",
            "Local transport",
            500,
            "1–1.5 hours"
          ),
          activity(
            "7:30 PM onward",
            "Relax and prepare for tomorrow",
            "Return to your accommodation, review tomorrow's plan, and rest.",
            "Local transport",
            200,
            "Flexible"
          )
        ]
      });
    }

    return plan;
  }

  /* BUILD TRIP */

  async function buildItinerary(trip) {
    const normalized = trip.destination.toLowerCase();

    if (
      normalized.includes("puerto princesa") ||
      normalized.includes("palawan")
    ) {
      return {
        days: puertoPrincesaPlan(trip),
        curated: true
      };
    }

    const places = await getMapPlaces(trip.destination);

    return {
      days: genericPlan(trip, places),
      curated: false,
      placesFound: places.length
    };
  }

  /* RENDER ACTIVITIES */

  function renderActivity(item, pax) {
    const cost = item.cost * pax;

    return `
      <div class="timeline-item">
        <div class="timeline-time">
          ${escapeHTML(item.time)}
        </div>

        <div class="timeline-details">
          <h4>${escapeHTML(item.title)}</h4>

          <p>${escapeHTML(item.description)}</p>

          <div class="timeline-meta">
            <span>🚐 ${escapeHTML(item.transport)}</span>
            <span>⏱ ${escapeHTML(item.duration)}</span>
            <span>💰 ${money(cost)} group estimate</span>
          </div>
        </div>
      </div>
    `;
  }

  /* BUDGET ESTIMATE */

  function calculateBudget(trip) {
    const pax = trip.travelers;
    const nights = Math.max(1, trip.days - 1);

    let hotelPerRoom = 1800;
    let foodPerPerson = 1000;
    let transportPerPerson = 900;
    let activitiesPerPerson = 700;

    if (trip.style === "budget") {
      hotelPerRoom = 1200;
      foodPerPerson = 650;
      transportPerPerson = 500;
      activitiesPerPerson = 450;
    }

    if (trip.style === "relaxed") {
      hotelPerRoom = 3500;
      foodPerPerson = 1600;
      transportPerPerson = 1500;
      activitiesPerPerson = 1200;
    }

    if (trip.style === "adventure") {
      activitiesPerPerson = 1400;
      transportPerPerson = 1100;
    }

    if (trip.style === "romantic") {
      hotelPerRoom = 3200;
      foodPerPerson = 1500;
    }

    if (trip.style === "family") {
      hotelPerRoom = 2800;
      foodPerPerson = 1100;
    }

    const rooms = Math.ceil(pax / 2);

    const accommodation = hotelPerRoom * nights * rooms;
    const food = foodPerPerson * trip.days * pax;
    const localTransport = transportPerPerson * trip.days * pax;
    const activities = activitiesPerPerson * trip.days * pax;

    const intercity = 4000 * pax;
    const miscellaneous = (food + activities) * 0.1;

    const subtotal =
      accommodation +
      food +
      localTransport +
      activities +
      intercity +
      miscellaneous;

    const contingency = subtotal * 0.15;

    const total = subtotal + contingency;

    return {
      accommodation,
      food,
      localTransport,
      activities,
      intercity,
      miscellaneous,
      contingency,
      total
    };
  }

  /* HOTEL OPTIONS */

  function hotelRecommendations(trip) {
    const destination = trip.destination.toLowerCase();

    if (
      destination.includes("puerto princesa") ||
      destination.includes("palawan")
    ) {
      return [
        {
          name: "Go Hotels Puerto Princesa",
          description:
            "Consider for a practical city stay. Confirm current room availability, location, and inclusions.",
          price: "Budget-oriented; check current rates"
        },
        {
          name: "Fersal Hotel Puerto Princesa",
          description:
            "A city accommodation option to compare for convenient access to urban services.",
          price: "Compare dates and room types"
        },
        {
          name: "Canvas Boutique Hotel",
          description:
            "A more design-focused accommodation option near the airport area; check room suitability and transfer needs.",
          price: "Check current booking prices"
        },
        {
          name: "Best Western Plus The Ivywall Hotel",
          description:
            "An upscale option to consider if comfort and amenities are priorities.",
          price: "Usually a higher-cost option; verify rates"
        }
      ];
    }

    return [
      {
        name: `Verified accommodation search in ${trip.destination}`,
        description:
          "Compare properties by recent reviews, location, cancellation terms, and distance to your planned attractions.",
        price: "Live rates are not available in this static website"
      },
      {
        name: "Budget lodging",
        description:
          "Look for guesthouses or hostels with recent reviews and reliable transport access.",
        price: "Check current listings"
      },
      {
        name: "Mid-range hotel",
        description:
          "Compare room inclusions, breakfast, taxes, and cancellation policies.",
        price: "Check current listings"
      }
    ];
  }

  /* RENDER FINAL ITINERARY */

  function renderItinerary(trip, itinerary) {
    const budget = calculateBudget(trip);
    const hotelOptions = hotelRecommendations(trip);

    let html = `
      <div class="user-message">
        <div>
          Plan a ${trip.days}-day trip from
          <strong>${escapeHTML(trip.origin)}</strong>
          to <strong>${escapeHTML(trip.destination)}</strong>
          for ${trip.travelers} traveler(s).
        </div>
      </div>

      <div class="ai-message">
        <div class="ai-heading">
          <div class="ai-avatar">✦</div>
          <div>
            <strong>TripEase AI</strong>
            <small>Your personalized travel plan</small>
          </div>
        </div>

        <h2 class="itinerary-title">
          Your ${trip.days}-Day ${escapeHTML(trip.destination)} Itinerary
        </h2>

        <p class="result-subtitle">
          ${trip.days} days · ${Math.max(0, trip.days - 1)} nights ·
          ${trip.travelers} traveler(s) · ${escapeHTML(trip.style)} travel
        </p>

        <div class="result-actions">
          <button id="printItinerary">🖨 Print / Save as PDF</button>
          <button id="copyItinerary">Copy trip summary</button>
        </div>

        <div class="trip-overview">
          <div class="overview-item">
            <small>TRAVELERS</small>
            <strong>${trip.travelers} person(s)</strong>
          </div>

          <div class="overview-item">
            <small>DURATION</small>
            <strong>${trip.days} days</strong>
          </div>

          <div class="overview-item">
            <small>ESTIMATED TOTAL</small>
            <strong>${money(budget.total)}</strong>
          </div>
        </div>

        ${
          itinerary.curated
            ? `<p>Destination-specific itinerary prepared for Puerto Princesa.</p>`
            : `<p class="result-subtitle">
              This destination uses map-listed points of interest and planning
              estimates. Names, operating hours, routes, and availability
              should be independently confirmed before travel.
            </p>`
        }
    `;

    itinerary.days.forEach((day, index) => {
      const dayNumber = index + 1;

      html += `
        <section class="day-section">
          <div class="day-header">
            <h3>Day ${dayNumber} — ${escapeHTML(day.title)}</h3>
            <p>
              ${dayNumber === 1
                ? "Arrival and getting settled"
                : dayNumber === trip.days
                  ? "Departure day and flexible activities"
                  : "Explore, experience, and enjoy"}
            </p>
          </div>

          <div class="day-content">
            ${day.activities.map(item => renderActivity(item, trip.travelers)).join("")}
          </div>
        </section>
      `;
    });

    html += `
      <section class="hotel-card">
        <h3>Accommodation recommendations</h3>

        <p class="result-subtitle">
          Suggested properties or accommodation categories to compare.
          Availability and live prices have not been checked.
        </p>

        ${hotelOptions.map(hotel => `
          <div class="hotel-option">
            <strong>${escapeHTML(hotel.name)}</strong>
            <p>${escapeHTML(hotel.description)}</p>
            <p><strong>${escapeHTML(hotel.price)}</strong></p>
          </div>
        `).join("")}
      </section>

      <section class="budget-card">
        <h3>Estimated trip budget</h3>

        <p class="result-subtitle">
          Group estimate for ${trip.travelers} traveler(s).
          Accommodation assumes approximately two guests per room.
        </p>

        ${budgetRow("Accommodation", budget.accommodation)}
        ${budgetRow("Food and meals", budget.food)}
        ${budgetRow("Local transportation", budget.localTransport)}
        ${budgetRow("Activities and admission", budget.activities)}
        ${budgetRow("Intercity transportation reserve", budget.intercity)}
        ${budgetRow("Miscellaneous", budget.miscellaneous)}
        ${budgetRow("Emergency contingency (15%)", budget.contingency)}

        <div class="budget-row budget-total">
          <span>Estimated total</span>
          <strong>${money(budget.total)}</strong>
        </div>

        <div class="budget-row">
          <span>Estimated per traveler</span>
          <strong>${money(budget.total / trip.travelers)}</strong>
        </div>

        ${
          trip.budget
            ? `<div class="budget-row">
                <span>Your stated budget</span>
                <strong>${money(trip.budget)}</strong>
              </div>
              <div class="budget-row">
                <span>Budget difference</span>
                <strong>${money(trip.budget - budget.total)}</strong>
              </div>`
            : ""
        }
      </section>

      <section class="tips-card">
        <h3>Important travel tips</h3>

        <ul>
          <li>Confirm accommodation rates, taxes, and room availability before booking.</li>
          <li>Confirm flight or ferry schedules and airport transfer costs separately.</li>
          <li>Check tour permits, admission fees, weather, and cancellation rules.</li>
          <li>Allow extra time for traffic, queues, and weather-related changes.</li>
          <li>Do not treat estimated costs as confirmed supplier quotations.</li>
          <li>Keep free time flexible rather than rushing between attractions.</li>
          <li>For remote excursions, use authorized local operators and follow safety guidance.</li>
        </ul>
      </section>

      <p class="result-subtitle">
        ${
          trip.preferences
            ? `Your preferences: ${escapeHTML(trip.preferences)}`
            : "You can customize this plan based on your interests."
        }
      </p>

      <p class="result-subtitle">
        TripEase estimates are planning aids, not confirmed reservations.
        Verify details directly with providers before departure.
      </p>
      </div>
    `;

    conversation.innerHTML = html;

    $("printItinerary").addEventListener("click", () => {
      window.print();
    });

    $("copyItinerary").addEventListener("click", async () => {
      const text = conversation.innerText;

      try {
        await navigator.clipboard.writeText(text);
        $("copyItinerary").textContent = "Copied!";
      } catch {
        alert("Copy is unavailable in this browser. You can print or save as PDF.");
      }
    });
  }

  function budgetRow(label, amount) {
    return `
      <div class="budget-row">
        <span>${escapeHTML(label)}</span>
        <strong>${money(amount)}</strong>
      </div>
    `;
  }
});
