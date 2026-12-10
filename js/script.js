"use strict";

document.addEventListener("DOMContentLoaded", () => {
  const $ = id => document.getElementById(id);

  const form = $("tripForm");
  const results = $("results");
  const welcome = $("welcome");
  const loading = $("loading");

  /* THEME */

  function setTheme(theme) {
    document.documentElement.classList.toggle("dark", theme === "dark");
    localStorage.setItem("tripease-theme", theme);

    $("themeToggle").innerHTML =
      (theme === "dark" ? "☀" : "☾") + " <span>Switch appearance</span>";

    $("mobileTheme").textContent = theme === "dark" ? "☀" : "☾";
  }

  setTheme(
    localStorage.getItem("tripease-theme") ||
    (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light")
  );

  function toggleTheme() {
    setTheme(document.documentElement.classList.contains("dark") ? "light" : "dark");
  }

  $("themeToggle").addEventListener("click", toggleTheme);
  $("mobileTheme").addEventListener("click", toggleTheme);

  $("newTrip").addEventListener("click", () => {
    form.reset();
    results.classList.add("hidden");
    welcome.classList.remove("hidden");
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  /* HELPERS */

  const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;",
    '"': "&quot;", "'": "&#39;"
  })[c]);

  const peso = n => "₱" + Math.round(n).toLocaleString("en-PH");

  function mapsDirections(from, to, mode = "driving") {
    return "https://www.google.com/maps/dir/?api=1&origin=" +
      encodeURIComponent(from) +
      "&destination=" + encodeURIComponent(to) +
      "&travelmode=" + encodeURIComponent(mode);
  }

  function mapsSearch(place) {
    return "https://www.google.com/maps/search/?api=1&query=" +
      encodeURIComponent(place);
  }

  function link(from, to, label = "Open route in Google Maps") {
    return `<a class="route-link" target="_blank" rel="noopener"
      href="${mapsDirections(from, to)}">${esc(label)} ↗</a>`;
  }

  function activity(time, place, details, transport, cost, duration, from) {
    return { time, place, details, transport, cost, duration, from };
  }

  /* DOOR-TO-DOOR ORIGIN ROUTE */

  function originJourney(origin, destination) {
    const ncr = /quezon city|manila|makati|pasig|taguig|parañaque|paranaque|las piñas|las pinas|caloocan|marikina|mandaluyong|muntinlupa|valenzuela|navotas|malabon|san juan|pateros/i.test(origin);

    const airport = ncr
      ? "Ninoy Aquino International Airport (NAIA), Metro Manila"
      : "The most suitable departure airport for " + origin;

    return [
      activity(
        "Before departure",
        "Check your booking and travel documents",
        "Confirm airline, flight number, departure airport, terminal, baggage allowance, check-in deadline, and whether your ticket includes checked baggage. Terminal assignments can change; use the airline's latest confirmation.",
        "At home",
        0,
        "15–30 minutes"
      ),
      activity(
        "Recommended departure window",
        "Travel from your exact origin to the airport",
        `Arrange a taxi, ride-hailing car, private vehicle, or public transport from ${origin} to ${airport}. Check the live route and traffic before leaving. The route link opens navigation; it does not guarantee a travel time or fare.`,
        "Taxi / ride-hailing / public transport",
        800,
        "Check live traffic and allow a generous buffer",
        origin
      ),
      activity(
        "Airport arrival",
        "Find your airline check-in counter",
        `Enter the appropriate departure terminal at ${airport}. Check airport screens and airline information for the correct counter. If already checked in and traveling without checked baggage, follow the airline's instructions.`,
        "Walk inside airport",
        0,
        "Allow 2–3 hours or more before domestic departure; follow airline guidance"
      ),
      activity(
        "Before boarding",
        "Check-in, baggage drop, and security",
        "Present required identification and booking details, drop checked luggage if applicable, pass security screening, and check the boarding gate and boarding time on airport displays.",
        "Airport procedures",
        0,
        "Allow queue time"
      ),
      activity(
        "Boarding",
        "Proceed to the assigned boarding gate",
        "Remain near the assigned gate, monitor announcements, and board when called. Gate and boarding time may change.",
        "Airport",
        0,
        "Follow airline boarding instructions"
      )
    ];
  }

  function arrivalJourney(destination, airport, hotel) {
    return [
      activity(
        "After landing",
        "Disembark and follow arrival signs",
        "Follow signs to baggage claim if you checked luggage. Check the carousel displays and collect your bags. Keep valuables and travel documents with you.",
        "Walk",
        0,
        "Allow 20–45 minutes or longer"
      ),
      activity(
        "After baggage claim",
        "Find the official airport transport area",
        `Use the airport's authorized taxi, transfer, or ride-hailing pickup arrangements. Confirm the driver, vehicle, fare basis, and pickup point before boarding.`,
        "Official taxi / prebooked transfer",
        500,
        "Allow for queue and pickup delays"
      ),
      activity(
        "Airport transfer",
        `Travel to ${hotel}`,
        `Follow the route to your accommodation in ${destination}. The linked route is a map reference; check current traffic, road restrictions, and actual pickup instructions.`,
        "Taxi / booked transfer",
        500,
        "Estimate only; check live routing",
        airport
      ),
      activity(
        "Hotel arrival",
        "Check in and settle into your accommodation",
        "Present your booking and identification, confirm room details and check-out time, ask about luggage storage, and settle any deposit or incidental requirements.",
        "Hotel reception",
        0,
        "Allow 20–40 minutes"
      )
    ];
  }

  /* DESTINATION-SPECIFIC PUERTO PRINCESA PLAN */

  function puertoPrincesaDays(days) {
    const city = "Puerto Princesa City, Palawan";
    const hotel = "Go Hotels Puerto Princesa, Puerto Princesa City";
    const cathedral = "Immaculate Conception Cathedral, Puerto Princesa";
    const plaza = "Plaza Cuartel, Puerto Princesa";
    const crocodile = "Palawan Wildlife Rescue and Conservation Center, Puerto Princesa";
    const mitra = "Mitra's Ranch, Puerto Princesa";
    const bakers = "Baker's Hill, Puerto Princesa";
    const sabang = "Sabang, Puerto Princesa, Palawan";
    const river = "Puerto Princesa Subterranean River National Park";
    const bay = "Honda Bay, Puerto Princesa";
    const baywalk = "Puerto Princesa Baywalk";
    const kalui = "KaLui Restaurant, Puerto Princesa";

    const day1 = [
      activity("8:00–9:00 AM", "Breakfast near your hotel",
        "Have breakfast, confirm your city tour transport, and keep drinking water with you.",
        "Walk / tricycle", 250, "1 hour", hotel),
      activity("9:00–9:30 AM", "Travel to Immaculate Conception Cathedral",
        "Ask your driver to take you to the cathedral. Confirm the fare before departure.",
        "Tricycle / taxi", 150, "Allow 15–30 minutes", hotel),
      activity("9:30–10:15 AM", cathedral,
        "Visit the cathedral grounds respectfully. Check whether services or events are underway.",
        "Walk", 0, "45 minutes"),
      activity("10:15–10:30 AM", "Walk to Plaza Cuartel",
        "Proceed to the historical memorial beside the cathedral.",
        "Walk", 0, "Approximately 5–10 minutes", cathedral),
      activity("10:30–11:15 AM", plaza,
        "Explore the memorial and historical site. Take time to read the displays.",
        "Walk", 0, "45 minutes"),
      activity("11:15 AM–12:00 PM", "Travel and lunch",
        "Choose a nearby Filipino restaurant. Confirm menu prices and opening hours.",
        "Walk / tricycle", 350, "45 minutes", plaza),
      activity("12:00–1:00 PM", "Lunch and rest",
        "Eat, hydrate, and take a short break before the afternoon excursion.",
        "Restaurant", 350, "1 hour"),
      activity("1:00–2:00 PM", "Transfer to Palawan Wildlife Rescue and Conservation Center",
        "Check current operating status and transport arrangements in advance. Travel to the facility.",
        "Prearranged vehicle", 500, "Allow 45–60 minutes", city),
      activity("2:00–3:30 PM", crocodile,
        "Visit only during official operating hours and follow animal welfare and visitor instructions. Verify current admission.",
        "Walk", 500, "1–1.5 hours"),
      activity("3:30–4:15 PM", "Return toward city / accommodation",
        "Return to your hotel or continue only if a confirmed local tour includes the next stops.",
        "Prearranged vehicle", 500, "Travel time varies", crocodile),
      activity("4:15–6:00 PM", "Hotel downtime",
        "Freshen up, relax, and enjoy unscheduled time. Do not force additional sightseeing after a long day.",
        "Hotel", 0, "1 hour 45 minutes", hotel),
      activity("6:00–7:30 PM", "Dinner at KaLui Restaurant",
        "KaLui is a well-known local dining option. Confirm opening days, reservation requirements, current menu, and location before going.",
        "Tricycle / taxi", 700, "1–1.5 hours", hotel),
      activity("7:30 PM onward", "Free evening",
        "Return to your hotel or take a short optional stroll if conditions are safe and you still have energy.",
        "Tricycle / walk", 150, "Flexible", kalui)
    ];

    const day2 = [
      activity("5:00–6:00 AM", "Wake up and prepare",
        "Pack water, sun protection, a small towel, cash, and any tour-required documents. Confirm your pickup time with the operator.",
        "Hotel", 0, "1 hour", hotel),
      activity("6:00–6:30 AM", "Breakfast",
        "Have an early breakfast. Confirm whether your tour package includes breakfast or lunch.",
        "Hotel / nearby café", 250, "30 minutes"),
      activity("6:30–9:00 AM", "Drive to Sabang",
        "Meet your confirmed tour pickup. The road journey to Sabang takes a substantial portion of the morning; pickup order and traffic affect arrival.",
        "Prebooked tour van", 0, "Approximately 2–3 hours", hotel),
      activity("9:00–10:00 AM", "Registration and permit processing",
        "Complete the authorized visitor registration and permit process. Queues and boat dispatch depend on visitor volume and park operations.",
        "Tour operator / park arrangements", 0, "Variable", sabang),
      activity("10:00 AM–12:00 PM", river,
        "Join the authorized underground river boat excursion with the assigned guide. Follow park rules and safety instructions. Exact schedule and inclusions vary.",
        "Authorized tour boat", 1500, "Tour and queue duration varies", sabang),
      activity("12:00–1:00 PM", "Lunch in Sabang",
        "Have lunch at the restaurant included in your package or a local eatery. Verify whether meals are included to avoid double counting.",
        "Walk", 450, "1 hour", sabang),
      activity("1:00–2:00 PM", "Optional Sabang mangrove activity",
        "Only add a mangrove tour if available, weather permits, and the operator confirms sufficient time. Otherwise enjoy free time in Sabang.",
        "Local authorized tour", 500, "Optional; verify", sabang),
      activity("2:00–5:00 PM", "Return to Puerto Princesa",
        "Board the arranged vehicle and return to the city. Allow for road delays and tour dispatch changes.",
        "Tour van", 0, "Approximately 2–3 hours", sabang),
      activity("5:00–6:30 PM", "Rest at your accommodation",
        "Shower, rest, and enjoy free time. Avoid booking another distant excursion.",
        "Hotel", 0, "1.5 hours", hotel),
      activity("6:30–8:00 PM", "Dinner near the hotel",
        "Choose a nearby restaurant. Ask your accommodation for currently operating, reputable options.",
        "Walk / tricycle", 500, "1–1.5 hours", hotel),
      activity("8:00 PM onward", "Free evening",
        "Relax, prepare for tomorrow, or go to bed early.",
        "Hotel", 0, "Flexible")
    ];

    const day3 = [
      activity("6:00–7:00 AM", "Breakfast and island-hopping preparation",
        "Bring swimwear, towel, water, sun protection, waterproof storage, and cash for fees not included in the package.",
        "Hotel", 250, "1 hour", hotel),
      activity("7:00–8:00 AM", "Transfer to Honda Bay departure point",
        "Meet the tour provider and verify boat assignment, island sequence, environmental fees, and inclusions.",
        "Prebooked transfer", 250, "Pickup and traffic vary", hotel),
      activity("8:00 AM–12:00 PM", "Honda Bay island-hopping",
        "Visit only the islands included in your confirmed tour. Common tour stops may vary by operator, weather, tides, and local regulations. Do not assume Luli, Cowrie, Pambato, or Starfish Island are all included.",
        "Authorized tour boat", 1800, "Half-day estimate", bay),
      activity("12:00–1:00 PM", "Lunch",
        "Eat at the tour-arranged restaurant or designated island stop. Confirm meal inclusions and availability.",
        "Tour arrangement", 450, "1 hour", bay),
      activity("1:00–2:00 PM", "Return to mainland and city",
        "Return using the tour's scheduled transfer. Boat and road timing can vary.",
        "Tour transfer", 0, "Variable", bay),
      activity("2:00–4:00 PM", "Free time / hotel rest",
        "Take a shower, relax, or enjoy amenities at your accommodation.",
        "Hotel", 0, "2 hours", hotel),
      activity("4:00–5:30 PM", "Souvenir shopping",
        "Browse local shops for souvenirs and products. Check shop hours and compare prices.",
        "Tricycle / walk", 350, "1–1.5 hours", hotel),
      activity("5:30–6:30 PM", "Puerto Princesa Baywalk",
        "Take a relaxed waterfront walk if weather and local conditions are suitable.",
        "Tricycle", 150, "1 hour", hotel),
      activity("6:30–8:00 PM", "Dinner",
        "Choose a local restaurant convenient to your hotel or Baywalk. Check current hours and menu prices.",
        "Walk / tricycle", 650, "1–1.5 hours", baywalk),
      activity("8:00 PM onward", "Free evening and packing",
        "Relax and pack for departure. Keep documents, valuables, and travel essentials accessible.",
        "Hotel", 0, "Flexible", hotel)
    ];

    const day4 = [
      activity("7:00–8:00 AM", "Breakfast",
        "Have breakfast and check your airline's current departure time and baggage rules.",
        "Hotel", 250, "1 hour", hotel),
      activity("8:00–9:00 AM", "Packing and hotel checkout",
        "Check the room, settle any incidental charges, retrieve stored luggage, and confirm airport transport.",
        "Hotel", 0, "1 hour", hotel),
      activity("Before flight", "Transfer to Puerto Princesa Airport",
        "Arrange a confirmed taxi, hotel transfer, or other suitable ride. Leave enough buffer for traffic and airline check-in requirements.",
        "Taxi / hotel transfer", 300, "Allow a buffer", hotel),
      activity("Airport", "Check-in, baggage drop, and security",
        "Check the airline counter and airport display, complete baggage procedures, pass security, and proceed to the gate.",
        "Airport", 0, "Follow airline requirements"),
      activity("Boarding time", "Flight back to your departure airport",
        "Board your confirmed flight. Flight times, terminal, and fare depend on your actual booking.",
        "Airline", 0, "Use confirmed ticket"),
      activity("After arrival", "Airport to original place of origin",
        "Collect baggage and arrange your onward ride to your original address. The route link can be opened for navigation.",
        "Taxi / ride-hailing / public transport", 800, "Check live traffic", "Ninoy Aquino International Airport (NAIA)")
    ];

    const all = [day1, day2, day3, day4];
    return all.slice(0, days);
  }

  /* GENERIC DESTINATION PLAN */

  function genericDays(destination, days) {
    const plan = [];

    for (let i = 0; i < days; i++) {
      plan.push([
        activity("8:00–9:00 AM", "Breakfast",
          "Eat near your accommodation and check the day's transport and opening-hour information.",
          "Walk / local transport", 250, "1 hour"),
        activity("9:00–10:00 AM", "Travel to a major local attraction",
          `Search for reputable attractions in ${destination}, check the route, admission, and operating hours, and travel there.`,
          "Local transport", 300, "Check live route"),
        activity("10:00 AM–12:00 PM", `Explore ${destination}`,
          "Visit the selected attraction. Confirm its exact name, address, admission fees, and operating status before setting off.",
          "Walk", 500, "2 hours"),
        activity("12:00–1:00 PM", "Lunch at a local restaurant",
          "Choose a restaurant based on current reviews, location, menu, and opening hours.",
          "Walk / local transport", 400, "1 hour"),
        activity("1:00–2:00 PM", "Rest and free time",
          "Take a break, return to your accommodation if practical, or enjoy a nearby café.",
          "Local transport", 250, "1 hour"),
        activity("2:00–4:00 PM", "Afternoon sightseeing",
          `Choose a second verified attraction in ${destination}. Avoid booking distant stops without checking travel time.`,
          "Local transport", 500, "2 hours"),
        activity("4:00–6:00 PM", "Unscheduled leisure",
          "Enjoy free time, shopping, photos, or rest. This block is intentionally flexible.",
          "Walk", 250, "2 hours"),
        activity("6:00–7:30 PM", "Dinner",
          "Choose a local restaurant near your current location or accommodation.",
          "Walk / local transport", 500, "1.5 hours"),
        activity("7:30 PM onward", "Return and rest",
          "Return to your accommodation, prepare for tomorrow, and rest.",
          "Local transport", 200, "Flexible")
      ]);
    }

    return plan;
  }

  /* RENDER */

  function renderActivity(item, pax) {
    const route = item.from
      ? link(item.from, item.place, "Directions for this leg")
      : `<a class="route-link" target="_blank" rel="noopener"
          href="${mapsSearch(item.place)}">Find place on Google Maps ↗</a>`;

    return `
      <article class="step">
        <div class="step-time">${esc(item.time)}</div>
        <div>
          <h4>${esc(item.place)}</h4>
          <p>${esc(item.details)}</p>
          <div class="step-meta">
            <span>🚐 ${esc(item.transport)}</span>
            <span>⏱ ${esc(item.duration)}</span>
            <span>💰 ${peso(item.cost * pax)} group estimate</span>
          </div>
          ${route}
        </div>
      </article>`;
  }

  function budget(trip) {
    const nights = trip.days - 1;
    const rooms = Math.ceil(trip.pax / 2);

    let hotelRate = 1800;
    let foodRate = 1000;
    let transportRate = 900;
    let activityRate = 700;

    if (trip.style === "budget") {
      hotelRate = 1200;
      foodRate = 650;
      transportRate = 600;
      activityRate = 450;
    }

    if (trip.style === "relaxed") {
      hotelRate = 3200;
      foodRate = 1500;
      transportRate = 1300;
      activityRate = 1000;
    }

    if (trip.style === "adventure") activityRate = 1300;
    if (trip.style === "romantic") hotelRate = 3000;
    if (trip.style === "family") hotelRate = 2500;

    const accommodation = hotelRate * nights * rooms;
    const food = foodRate * trip.days * trip.pax;
    const local = transportRate * trip.days * trip.pax;
    const activities = activityRate * trip.days * trip.pax;

    // A provisional intercity reserve. Replace with actual ticket quotations.
    const intercity = 4500 * trip.pax;
    const miscellaneous = (food + activities) * 0.1;

    const subtotal = accommodation + food + local + activities +
      intercity + miscellaneous;
    const contingency = subtotal * 0.15;

    return {
      accommodation, food, local, activities, intercity,
      miscellaneous, contingency, total: subtotal + contingency
    };
  }

  function budgetRow(label, amount) {
    return `<div class="budget-line"><span>${esc(label)}</span><strong>${peso(amount)}</strong></div>`;
  }

  function render(trip, daysPlan, isPalawan) {
    const b = budget(trip);
    const nights = trip.days - 1;

    const departureAirport = "Ninoy Aquino International Airport (NAIA), Metro Manila";
    const arrivalAirport = "Puerto Princesa International Airport (PPS)";
    const hotel = "Go Hotels Puerto Princesa, Puerto Princesa City";

    let html = `
      <div class="result-heading">
        <div class="result-avatar">✦</div>
        <div><strong>TripEase Travel Plan</strong><small>Door-to-door itinerary</small></div>
      </div>

      <h2 class="result-title">${esc(trip.destination)} Travel Itinerary</h2>
      <p class="muted">${trip.days} days · ${nights} nights · ${trip.pax} traveler(s) · ${esc(trip.style)} style</p>

      <div class="action-row">
        <button id="printBtn">🖨 Print / Save as PDF</button>
        <button id="copyBtn">Copy itinerary</button>
      </div>

      <div class="summary-grid">
        <div class="summary-box"><small>ORIGIN</small><strong>${esc(trip.origin)}</strong></div>
        <div class="summary-box"><small>DESTINATION</small><strong>${esc(trip.destination)}</strong></div>
        <div class="summary-box"><small>ESTIMATED GROUP BUDGET</small><strong>${peso(b.total)}</strong></div>
      </div>

      <div class="notice">
        <strong>Travel accuracy notice:</strong> The Google Maps links provide navigation
        lookups, not verified turn-by-turn itineraries. Flight numbers, terminal assignments,
        live fares, hotel availability, and tour permits are not retrieved by this static
        GitHub Pages version. Confirm them with official providers before booking.
      </div>
    `;

    /* DAY 1: ORIGIN TO DESTINATION */

    const firstDay = [];

    if (isPalawan) {
      firstDay.push(...originJourney(trip.origin, trip.destination));

      firstDay.push(activity(
        "Flight duration",
        "Fly to Puerto Princesa (PPS)",
        `Book a confirmed flight from your departure airport to Puerto Princesa International Airport (PPS). Manila–Puerto Princesa is a common route, but schedules and fares vary. Do not rely on an assumed flight number.`,
        "Commercial airline",
        4500,
        "Use the duration on your confirmed ticket",
        departureAirport
      ));

      firstDay.push(...arrivalJourney(
        trip.destination,
        arrivalAirport,
        hotel
      ));
    } else {
      firstDay.push(...originJourney(trip.origin, "the appropriate departure terminal"));
      firstDay.push(activity(
        "Travel segment",
        `Travel from your departure terminal to ${trip.destination}`,
        "Select a confirmed flight, ferry, bus, or land transport booking appropriate to your route. Compare departure terminal, baggage allowance, duration, fare, and arrival point. No live schedule is retrieved here.",
        "Booked intercity transport",
        4500,
        "Depends on confirmed ticket"
      ));
      firstDay.push(activity(
        "Arrival",
        "Collect baggage and arrange onward transfer",
        "Follow arrival signs, collect luggage if applicable, use authorized transport, and navigate to your confirmed accommodation.",
        "Taxi / authorized transfer",
        600,
        "Check live route"
      ));
      firstDay.push(activity(
        "Check-in",
        "Check in at your accommodation",
        "Confirm the property's exact address, booking, check-in policy, deposits, and luggage arrangements.",
        "Hotel reception",
        0,
        "20–40 minutes"
      ));
    }

    firstDay.push(...daysPlan[0]);

    html += `
      <section class="section-card">
        <div class="section-head">
          <h3>Day 1 — From your doorstep to your destination</h3>
          <p>Origin journey, terminal procedures, arrival, transfer, and first-day activities</p>
        </div>
        <div class="section-body">
          ${firstDay.map(item => renderActivity(item, trip.pax)).join("")}
        </div>
      </section>`;

    for (let i = 1; i < daysPlan.length; i++) {
      html += `
        <section class="section-card">
          <div class="section-head">
            <h3>Day ${i + 1} — Destination exploration</h3>
            <p>Activities, local transfers, meals, and flexible leisure time</p>
          </div>
          <div class="section-body">
            ${daysPlan[i].map(item => renderActivity(item, trip.pax)).join("")}
          </div>
        </section>`;
    }

    /* RETURN HOME */

    html += `
      <section class="section-card">
        <div class="section-head">
          <h3>Final day — Return journey</h3>
          <p>Accommodation checkout, terminal transfer, and onward journey</p>
        </div>
        <div class="section-body">
          ${renderActivity(activity(
            "Morning",
            "Breakfast and final packing",
            "Check departure time, pack, check your room carefully, and settle any hotel charges.",
            "Accommodation",
            250,
            "Allow 1 hour",
            hotel
          ), trip.pax)}
          ${renderActivity(activity(
            "Before departure",
            "Checkout and transfer to airport / terminal",
            "Confirm pickup with your driver or transfer operator. Leave a traffic and check-in buffer appropriate to your departure.",
            "Taxi / booked transfer",
            500,
            "Check live traffic",
            hotel
          ), trip.pax)}
          ${renderActivity(activity(
            "Terminal",
            "Check-in, security, and boarding",
            "Follow the airline or transport operator's current instructions. Monitor displays and announcements for changes.",
            "Airport / terminal",
            0,
            "Allow required check-in buffer"
          ), trip.pax)}
          ${renderActivity(activity(
            "Arrival",
            "Return to your original area",
            `After arriving at your return terminal, collect baggage and arrange onward transportation to ${trip.origin}.`,
            "Taxi / ride-hailing / public transport",
            800,
            "Check live route",
            isPalawan ? "Ninoy Aquino International Airport (NAIA)" : trip.destination
          ), trip.pax)}
        </div>
      </section>`;

    /* ACCOMMODATION */

    html += `
      <section class="section-card">
        <div class="section-head"><h3>Accommodation suggestions</h3>
          <p>Check exact property address, rates, availability, and suitability before booking.</p>
        </div>
        <div class="section-body">
          ${
            isPalawan
              ? `
                <div class="hotel-option">
                  <strong>Go Hotels Puerto Princesa</strong>
                  <p>City accommodation option to compare. Confirm room type, current price, and transport convenience.</p>
                  <a class="route-link" href="${mapsSearch("Go Hotels Puerto Princesa")}" target="_blank" rel="noopener">Find on Maps ↗</a>
                </div>
                <div class="hotel-option">
                  <strong>Fersal Hotel Puerto Princesa</strong>
                  <p>Compare location, room rates, guest reviews, and included services.</p>
                  <a class="route-link" href="${mapsSearch("Fersal Hotel Puerto Princesa")}" target="_blank" rel="noopener">Find on Maps ↗</a>
                </div>
                <div class="hotel-option">
                  <strong>Canvas Boutique Hotel</strong>
                  <p>Compare room availability, airport access, and check-in conditions.</p>
                  <a class="route-link" href="${mapsSearch("Canvas Boutique Hotel Puerto Princesa")}" target="_blank" rel="noopener">Find on Maps ↗</a>
                </div>
                <div class="hotel-option">
                  <strong>Best Western Plus The Ivywall Hotel</strong>
                  <p>Another property to compare for amenities and comfort; verify current pricing.</p>
                  <a class="route-link" href="${mapsSearch("Best Western Plus The Ivywall Puerto Princesa")}" target="_blank" rel="noopener">Find on Maps ↗</a>
                </div>`
              : `
                <div class="hotel-option">
                  <strong>Accommodation search in ${esc(trip.destination)}</strong>
                  <p>Use current listings and compare recent reviews, address, cancellation terms, taxes, and accessibility.</p>
                  <a class="route-link" href="${mapsSearch("hotels in " + trip.destination)}" target="_blank" rel="noopener">Search hotels on Maps ↗</a>
                </div>`
          }
        </div>
      </section>`;

    /* BUDGET */

    html += `
      <section class="section-card">
        <div class="section-head">
          <h3>Complete estimated budget</h3>
          <p>Group total for ${trip.pax} traveler(s). These are planning allowances, not supplier quotes.</p>
        </div>
        <div class="section-body">
          ${budgetRow("Accommodation", b.accommodation)}
          ${budgetRow("Meals and food", b.food)}
          ${budgetRow("Local transportation", b.local)}
          ${budgetRow("Activities and admission", b.activities)}
          ${budgetRow("Intercity / flight allowance", b.intercity)}
          ${budgetRow("Miscellaneous", b.miscellaneous)}
          ${budgetRow("15% contingency reserve", b.contingency)}
          <div class="budget-line total"><span>Estimated trip total</span><strong>${peso(b.total)}</strong></div>
          <div class="budget-line"><span>Estimated per traveler</span><strong>${peso(b.total / trip.pax)}</strong></div>
          ${trip.budget ? `
            <div class="budget-line"><span>Your budget</span><strong>${peso(trip.budget)}</strong></div>
            <div class="budget-line"><span>Budget remaining / shortfall</span><strong>${peso(trip.budget - b.total)}</strong></div>
          ` : ""}
        </div>
      </section>

      <div class="notice">
        <strong>Personalization:</strong> ${esc(trip.preferences || "No extra preferences provided.")}
        <br><br>
        Please verify all listed attractions, routes, transport options, restaurant
        operating hours, hotel rates, and travel schedules. Prices can change by
        date, season, group size, and availability.
      </div>
    `;

    results.innerHTML = html;

    $("printBtn").addEventListener("click", () => window.print());

    $("copyBtn").addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(results.innerText);
        $("copyBtn").textContent = "Copied!";
      } catch {
        alert("Clipboard access is unavailable. Use Print / Save as PDF instead.");
      }
    });
  }

  /* SUBMIT */

  form.addEventListener("submit", async event => {
    event.preventDefault();

    const trip = {
      origin: $("origin").value.trim(),
      destination: $("destination").value.trim(),
      days: Number($("days").value),
      pax: Number($("pax").value),
      budget: Number($("budget").value) || 0,
      style: $("style").value,
      preferences: $("preferences").value.trim()
    };

    if (!trip.origin || !trip.destination) {
      alert("Please enter both your origin and destination.");
      return;
    }

    welcome.classList.add("hidden");
    results.classList.add("hidden");
    loading.classList.remove("hidden");
    $("submitBtn").disabled = true;
    $("submitBtn").textContent = "Preparing itinerary...";

    try {
      const isPalawan =
        /puerto princesa|palawan/i.test(trip.destination);

      let plan;

      if (isPalawan) {
        plan = puertoPrincesaDays(trip.days);
      } else {
        plan = genericDays(trip.destination, trip.days);
      }

      render(trip, plan, isPalawan);

      loading.classList.add("hidden");
      results.classList.remove("hidden");
      results.scrollIntoView({ behavior: "smooth", block: "start" });

    } catch (error) {
      console.error(error);
      loading.classList.add("hidden");
      alert("Something went wrong while creating the itinerary.");
    } finally {
      $("submitBtn").disabled = false;
      $("submitBtn").textContent = "Create my itinerary ↗";
    }
  });
});
