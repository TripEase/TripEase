
"use strict";

document.addEventListener("DOMContentLoaded", () => {
  const $ = (id) => document.getElementById(id);

  const form = $("tripForm");
  const themeToggle = $("themeToggle");
  const themeIcon = $("themeIcon");
  const themeLabel = $("themeLabel");

  $("year").textContent = new Date().getFullYear();

  // LIGHT / DARK MODE
  const savedTheme = localStorage.getItem("tripease-theme") || "light";
  setTheme(savedTheme);

  themeToggle.addEventListener("click", () => {
    const current = document.documentElement.dataset.theme || "light";
    const next = current === "dark" ? "light" : "dark";
    setTheme(next);
    localStorage.setItem("tripease-theme", next);
  });

  function setTheme(theme) {
    document.documentElement.dataset.theme = theme;
    const dark = theme === "dark";
    themeIcon.textContent = dark ? "☀" : "☾";
    themeLabel.textContent = dark ? "Light mode" : "Dark mode";
    themeToggle.setAttribute(
      "aria-label",
      dark ? "Switch to light mode" : "Switch to dark mode"
    );
  }

  // DEMONSTRATION ITINERARY
  // This is a sample plan, not live-verified booking information.
  const puertoPrincesaPlan = {
    title: "Puerto Princesa, Palawan",
    subtitle: "4 days · 3 nights · Sample door-to-door travel plan",
    hotels: [
      {
        name: "Go Hotels Puerto Princesa",
        location: "North Road, cor. San Miguel Road, Puerto Princesa",
        description: "A practical budget-oriented hotel option. Check room type, inclusions, and current availability before booking.",
        price: 1800
      },
      {
        name: "Fersal Hotel Puerto Princesa",
        location: "Puerto Princesa City",
        description: "Another hotel option to compare for location, room inclusions, and transport access.",
        price: 2200
      },
      {
        name: "Canvas Boutique Hotel",
        location: "Puerto Princesa City, near the airport area",
        description: "A more design-focused accommodation option. Confirm the exact room rate and taxes for your dates.",
        price: 3500
      }
    ],
    days: [
      {
        title: "Day 1 — Arrival and Puerto Princesa city highlights",
        intro: "Travel from Quezon City to Manila airport, fly to Puerto Princesa, check in, and explore selected city landmarks.",
        activities: [
          ["3:30 AM", "Prepare and leave your home", "258 Area 9 Nawasa Line, Barangay Holy Spirit, Quezon City", "Book a metered taxi or app-based ride to NAIA. Allow extra time for traffic and airport procedures.", "Private car / taxi", "1 hr 30 min–2 hr", "₱600–₱1,000"],
          ["5:30 AM", "Airport check-in", "NAIA Terminal — confirm terminal with airline", "Arrive at the correct terminal. Check in, drop baggage if needed, and proceed through security.", "Walking inside airport", "1–2 hr", "Included"],
          ["7:30 AM", "Flight to Puerto Princesa", "Manila (MNL) to Puerto Princesa (PPS)", "Take your booked direct flight. Flight time is commonly around 1 hr 20 min, subject to airline schedule.", "Commercial flight", "About 1 hr 20 min", "₱3,500 estimate"],
          ["9:30 AM", "Airport transfer", "Puerto Princesa International Airport to hotel", "Collect baggage and meet your pre-arranged hotel transfer or take an available airport tricycle/taxi. Confirm fare before departure.", "Hotel transfer / tricycle", "15–30 min", "₱150–₱350"],
          ["10:00 AM", "Hotel bag drop", "Selected hotel in Puerto Princesa", "Ask whether early check-in is available. If the room is not ready, leave luggage with reception if permitted.", "Walking", "20 min", "No extra cost assumed"],
          ["11:00 AM", "Lunch", "Kinabuchs Grill and Bar", "Try local Filipino dishes and seafood. Ask for menu prices before ordering.", "Tricycle / taxi", "10–20 min", "₱250–₱400"],
          ["12:30 PM", "Puerto Princesa Cathedral", "Immaculate Conception Cathedral", "Visit this well-known blue-and-white church near the city center. Observe respectful dress and quiet behavior.", "Tricycle, then short walk", "30–40 min", "Free; donations optional"],
          ["1:15 PM", "Plaza Cuartel", "Plaza Cuartel, near the cathedral", "Explore this historic memorial site and read the interpretive information to understand its World War II history.", "Walk", "5–10 min walk; 30 min visit", "Free / subject to local rules"],
          ["2:00 PM", "Hotel check-in and rest", "Selected hotel", "Return to the hotel, complete check-in, unpack, hydrate, and rest after the journey.", "Tricycle / taxi", "10–20 min", "₱100–₱200"],
          ["4:00 PM", "Mitra's Ranch", "Mitra's Ranch, Sta. Monica", "Enjoy the elevated view of Puerto Princesa and the surrounding landscape. Confirm entrance and activity fees on arrival.", "Tricycle / hired vehicle", "20–30 min each way", "₱200–₱400 transport estimate; fees extra if applicable"],
          ["5:15 PM", "Baker's Hill", "Baker's Hill, Sta. Monica", "Walk around the landscaped grounds and browse the bakery for local pastries and souvenirs.", "Short ride from Mitra's Ranch", "10–15 min ride; 45 min visit", "₱100–₱250 snacks / purchases"],
          ["6:30 PM", "Dinner", "KaLui Restaurant", "A popular seafood and Filipino dining stop. Reservations may be advisable. Check current opening hours and menu prices.", "Tricycle / taxi", "15–25 min", "₱400–₱650"],
          ["7:45 PM", "Return to hotel", "Selected hotel", "Return to your accommodation. Prepare swimwear, sun protection, water, and any tour requirements for tomorrow.", "Tricycle / taxi", "10–20 min", "₱100–₱200"],
          ["8:15 PM", "Free time and rest", "Hotel", "Relax, shower, charge your phone, and get enough sleep before the Underground River tour.", "Free time", "Until bedtime", "₱0"]
        ]
      },
      {
        title: "Day 2 — Puerto Princesa Underground River",
        intro: "A full-day nature excursion to one of Palawan's best-known attractions. Tour inclusions, permits, departure times, and fees must be confirmed with the operator.",
        activities: [
          ["6:00 AM", "Wake up and prepare", "Hotel", "Wear comfortable clothes and footwear. Bring drinking water, sun protection, a small dry bag, and cash.", "At accommodation", "45 min", "₱0"],
          ["6:45 AM", "Breakfast", "Hotel or nearby breakfast shop", "Eat before departure. Confirm whether breakfast is included in your room rate.", "Walk", "30 min", "₱150–₱250"],
          ["7:30 AM", "Tour pickup", "Hotel pickup point", "Meet your confirmed Underground River tour operator. Check the booking voucher and ask what the package includes.", "Tour van", "Pickup window varies", "Included in tour estimate"],
          ["8:00 AM", "Drive to Sabang", "Puerto Princesa to Sabang", "Travel through countryside and coastal scenery. Follow the operator's instructions for any stops.", "Shared tour van", "About 1 hr 30 min–2 hr", "Included in tour estimate"],
          ["10:00 AM", "Underground River registration", "Puerto Princesa Subterranean River National Park visitor area", "Complete the required registration and permit process with your accredited tour operator. Wait for your assigned boat schedule.", "Walking", "30–60 min or longer", "Included only if specified by package"],
          ["11:00 AM", "Boat transfer", "Sabang beach to cave entrance", "Board the authorized boat when called. Wear your life vest and follow staff safety instructions.", "Motorized outrigger boat", "About 15–20 min", "Confirm package inclusion"],
          ["11:30 AM", "Underground River tour", "Puerto Princesa Subterranean River National Park", "Explore the remarkable limestone cave and underground river with the authorized audio-guided or assigned tour arrangement.", "Paddle boat", "About 45–60 min", "Confirm permits and fees"],
          ["12:45 PM", "Lunch", "Designated Sabang lunch venue", "Enjoy the lunch included in your package, if provided. Otherwise, pay directly at the restaurant.", "Walk", "45–60 min", "₱250–₱450 if not included"],
          ["2:00 PM", "Sabang free time", "Sabang beach area", "Relax by the shore, take photographs, or browse local stalls. Swimming depends on sea conditions and safety advisories.", "Walk", "30–45 min", "₱0–₱150"],
          ["3:00 PM", "Return to Puerto Princesa", "Sabang to hotel", "Board your assigned tour van and return to the city. Travel time depends on traffic and tour arrangements.", "Shared tour van", "About 1 hr 30 min–2 hr", "Included in tour estimate"],
          ["5:00 PM", "Hotel rest", "Selected hotel", "Freshen up and take a break after the full-day excursion.", "Walking", "1 hr", "₱0"],
          ["6:30 PM", "Dinner", "Badjao Seafront Restaurant", "Enjoy a seafood dinner in a waterfront setting. Confirm operating hours, reservations, and menu prices.", "Tricycle / taxi", "15–25 min", "₱350–₱600"],
          ["8:00 PM", "Return and free time", "Selected hotel", "Return to the hotel. Keep the evening relaxed and prepare for the next day's island-hopping activity.", "Tricycle / taxi", "15–25 min", "₱100–₱200"]
        ]
      },
      {
        title: "Day 3 — Honda Bay island-hopping adventure",
        intro: "A day on the water visiting selected Honda Bay islands. The final island sequence depends on weather, sea conditions, boat assignment, and the tour operator.",
        activities: [
          ["6:00 AM", "Wake up and prepare", "Hotel", "Pack swimwear, towel, sunblock, water, waterproof pouch, and a change of clothes.", "At accommodation", "45 min", "₱0"],
          ["6:45 AM", "Breakfast", "Hotel or nearby café", "Have breakfast before the tour. Bring light snacks if allowed by the operator.", "Walk", "30 min", "₱150–₱250"],
          ["7:30 AM", "Tour pickup", "Hotel pickup point", "Meet your confirmed Honda Bay tour operator. Check the boat, environmental fees, entrance fees, and lunch inclusions.", "Tour van", "Pickup time varies", "Included in tour estimate"],
          ["8:15 AM", "Travel to Honda Bay", "Puerto Princesa city to Honda Bay wharf", "Ride to the wharf and follow the guide's registration and boat assignment instructions.", "Shared van", "30–45 min", "Included in tour estimate"],
          ["9:00 AM", "Boat departure", "Honda Bay wharf", "Board the assigned boat. Wear your life vest and keep valuables protected from water.", "Motorized outrigger boat", "15–30 min between stops", "Boat fee / package inclusion to confirm"],
          ["9:30 AM", "Island visit", "Luli Island", "Visit the sandbar island known for its changing shoreline. Follow local swimming and tide instructions.", "Boat and walking", "1–1.5 hr", "Entrance fee to confirm"],
          ["11:00 AM", "Island visit", "Cowrie Island", "Enjoy the beach, relax under shaded areas, and take time for photographs. Optional activities may cost extra.", "Boat and walking", "1–1.5 hr", "Entrance fee to confirm"],
          ["12:30 PM", "Lunch break", "Designated island lunch area", "Eat the tour-provided lunch if included. Otherwise, purchase food from an available island vendor.", "Walking", "45–60 min", "₱250–₱400 if not included"],
          ["1:30 PM", "Island visit", "Pambato Reef or another operator-approved stop", "Enjoy the marine environment only if sea conditions and local rules permit. Use reef-safe practices and never touch coral or wildlife.", "Boat / snorkeling", "45–60 min", "Equipment or fees to confirm"],
          ["3:00 PM", "Return to the wharf", "Honda Bay to city", "Return by assigned boat, then meet your transport back to the hotel.", "Boat and shared van", "45–60 min combined", "Included in tour estimate"],
          ["4:00 PM", "Hotel rest and free time", "Selected hotel", "Shower, rest, and enjoy unplanned personal time. Keep the evening flexible in case the tour returns late.", "Walking", "1.5–2 hr", "₱0"],
          ["6:30 PM", "Dinner", "Gerry's Grill, SM City Puerto Princesa", "Choose from Filipino grilled dishes and familiar comfort food. Check the current menu and branch hours.", "Tricycle / taxi", "10–20 min", "₱300–₱500"],
          ["8:00 PM", "Last evening in Puerto Princesa", "Hotel or nearby area", "Enjoy free time, organize souvenirs, and pack most of your belongings for tomorrow's flight.", "Free time", "Until bedtime", "₱0"]
        ]
      },
      {
        title: "Day 4 — Check-out and return to Quezon City",
        intro: "Have breakfast, check out, travel to the airport, and return to your original starting point in Quezon City.",
        activities: [
          ["6:30 AM", "Wake up and pack", "Selected hotel", "Check drawers, bathroom, charging outlets, and safe before leaving. Keep identification and flight details accessible.", "At accommodation", "45 min", "₱0"],
          ["7:15 AM", "Breakfast", "Hotel or nearby café", "Have breakfast and settle any personal hotel charges.", "Walk", "30 min", "₱150–₱250"],
          ["8:00 AM", "Hotel check-out", "Selected hotel", "Return room keys and confirm that your bill is settled. Ask reception to arrange airport transport if needed.", "Walking", "20 min", "No extra cost assumed"],
          ["8:30 AM", "Airport transfer", "Hotel to Puerto Princesa International Airport", "Take your confirmed hotel transfer, tricycle, or taxi. Allow enough time for airport check-in.", "Hotel transfer / tricycle", "15–30 min", "₱150–₱350"],
          ["9:00 AM", "Airport check-in", "Puerto Princesa International Airport", "Check the flight display, airline counter, baggage allowance, and boarding gate.", "Walking", "1–2 hr", "Included"],
          ["11:00 AM", "Flight to Manila", "Puerto Princesa (PPS) to Manila (MNL)", "Board your booked flight. Confirm the actual departure time and terminal in advance.", "Commercial flight", "About 1 hr 20 min", "₱3,500 estimate"],
          ["12:30 PM", "Arrival in Manila", "NAIA", "Collect baggage and check your onward route home. Traffic conditions may affect your return journey.", "Walking", "30–60 min", "Included"],
          ["1:30 PM", "Travel to Quezon City", "NAIA to Barangay Holy Spirit, Quezon City", "Use a metered taxi or app-based ride. Confirm the destination address before departure.", "Private car / taxi", "1–2 hr or more", "₱600–₱1,000"],
          ["3:00 PM", "Arrive home", "258 Area 9 Nawasa Line, Barangay Holy Spirit, Quezon City", "Unload your belongings and check that all luggage and personal items are accounted for.", "Walking", "End of trip", "₱0"]
        ]
      }
    ],
    tips: [
      "Book flights and accommodation only after checking the actual travel dates, baggage rules, cancellation conditions, and total price.",
      "For the Underground River, use an authorized tour operator and confirm permits, environmental fees, boat transfers, and lunch inclusions.",
      "Honda Bay island stops can change because of weather, tide, boat assignments, and local regulations.",
      "Confirm all transport fares before boarding. App-based fares and metered taxi fares may change with demand and traffic.",
      "Bring valid identification, cash for small vendors, drinking water, sun protection, and a waterproof pouch.",
      "Keep a flexible schedule. The times shown are planning targets, not guaranteed transport or tour departure times."
    ],
    costs: [
      ["Quezon City ↔ NAIA ground transport", 1600],
      ["Round-trip Manila ↔ Puerto Princesa flights", 7000],
      ["Airport transfers in Puerto Princesa", 700],
      ["Accommodation — 3 nights (₱1,800/night estimate)", 5400],
      ["Meals and drinking water", 2400],
      ["Day 1 city transport and local visits", 700],
      ["Day 2 Underground River tour estimate", 2400],
      ["Day 3 Honda Bay tour estimate", 1950],
      ["Environmental / entrance fees allowance", 300],
      ["Additional local rides", 500],
      ["Snacks and souvenirs allowance", 800]
    ]
  };

  form.addEventListener("submit", (event) => {
    event.preventDefault();

    const origin = $("origin").value.trim();
    const destination = $("destination").value.trim();
    const days = Number($("days").value);
    const travelers = Math.max(1, Number($("travelers").value) || 1);
    const budget = Number($("budget").value) || 0;

    if (!origin || !destination) {
      alert("Please enter both your place of origin and destination.");
      return;
    }

    $("welcomeState").classList.add("hidden");
    $("itineraryResult").classList.add("hidden");
    $("loadingState").classList.remove("hidden");

    window.setTimeout(() => {
      $("loadingState").classList.add("hidden");

      if (!destination.toLowerCase().includes("puerto princesa")) {
        showDemoLimitation(origin, destination);
        return;
      }

      renderItinerary({
        origin,
        destination,
        days,
        travelers,
        budget
      });
    }, 450);
  });

  function showDemoLimitation(origin, destination) {
    $("welcomeState").classList.remove("hidden");
    $("welcomeState").innerHTML = `
      <div class="welcome-icon">✦</div>
      <div class="eyebrow">DESTINATION RECEIVED</div>
      <h2>${escapeHTML(destination)}</h2>
      <p>Your starting point is ${escapeHTML(origin)}.</p>
      <p>This front-end demonstration currently contains a sample itinerary for Puerto Princesa only. It does not yet have a live research or AI service to safely create a verified itinerary for this destination.</p>
      <p>Connect a secure backend itinerary service to generate destination-specific attractions, routes, accommodation, and updated prices.</p>
    `;
  }

  function renderItinerary(input) {
    const plan = puertoPrincesaPlan;
    const nights = Math.max(0, input.days - 1);
    const totalPerPerson = plan.costs.reduce((sum, item) => sum + item[1], 0);
    const total = totalPerPerson * input.travelers;
    const hotelTotal = 1800 * nights;

    $("tripTitle").textContent = plan.title;
    $("tripSubtitle").textContent =
      `${input.origin} → ${plan.title} · ${input.days} days / ${nights} nights · ${input.travelers} traveler(s)`;

    $("notice").textContent =
      "DEMONSTRATION ITINERARY: The route and named places below are a sample planning guide. Prices, schedules, operating hours, availability, entrance fees, and tour inclusions have not been live-verified. Confirm them with the relevant airline, hotel, transport provider, and tour operator before travel.";

    $("overview").innerHTML = [
      ["Starting point", input.origin],
      ["Destination", plan.title],
      ["Duration", `${input.days} days / ${nights} nights`],
      ["Travelers", input.travelers]
    ].map(([label, value]) => `
      <div class="overview-item">
        <span>${escapeHTML(label)}</span>
        <strong>${escapeHTML(String(value))}</strong>
      </div>
    `).join("");

    $("accommodationList").innerHTML = plan.hotels.map((hotel) => `
      <article class="hotel-card">
        <h4>${escapeHTML(hotel.name)}</h4>
        <p><strong>Location:</strong> ${escapeHTML(hotel.location)}</p>
        <p>${escapeHTML(hotel.description)}</p>
        <div class="hotel-price">About ${money(hotel.price)} / night</div>
      </article>
    `).join("");

    $("dayList").innerHTML = plan.days.slice(0, input.days).map((day, index) => `
      <article class="day-card">
        <div class="day-header">
          <h4>${escapeHTML(day.title)}</h4>
          <span>${day.activities.length} itinerary steps</span>
        </div>
        <p class="day-intro">${escapeHTML(day.intro)}</p>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Time</th>
                <th>Step / Place</th>
                <th>Tour guide instructions</th>
                <th>Transportation</th>
                <th>Duration</th>
                <th>Estimated cost</th>
              </tr>
            </thead>
            <tbody>
              ${day.activities.map((activity) => `
                <tr>
                  <td><strong>${escapeHTML(activity[0])}</strong></td>
                  <td><strong>${escapeHTML(activity[1])}</strong><br>${escapeHTML(activity[2])}</td>
                  <td>${escapeHTML(activity[3])}</td>
                  <td>${escapeHTML(activity[4])}</td>
                  <td>${escapeHTML(activity[5])}</td>
                  <td>${escapeHTML(activity[6])}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </article>
    `).join("");

    $("travelTips").innerHTML = plan.tips.map((tip) =>
      `<li>${escapeHTML(tip)}</li>`
    ).join("");

    const costs = plan.costs.map(([label, amount]) => {
      let adjusted = amount;

      if (label.includes("Accommodation")) adjusted = hotelTotal;
      if (input.travelers > 1 && !label.includes("Accommodation")) {
        adjusted = amount * input.travelers;
      }
      return [label, adjusted];
    });

    const adjustedTotal = costs.reduce((sum, item) => sum + item[1], 0);

    $("budgetTable").innerHTML = `
      <table class="budget-table">
        <thead><tr><th>Expense category</th><th>Estimated cost</th></tr></thead>
        <tbody>
          ${costs.map(([label, amount]) => `
            <tr><td>${escapeHTML(label)}</td><td>${money(amount)}</td></tr>
          `).join("")}
        </tbody>
      </table>
    `;

    $("grandTotal").textContent = money(adjustedTotal);

    if (input.budget > 0) {
      const difference = input.budget - adjustedTotal;
      $("notice").textContent += difference >= 0
        ? ` Your entered budget is ${money(input.budget)}. This sample estimate is ${money(difference)} below that budget.`
        : ` Your entered budget is ${money(input.budget)}. This sample estimate is ${money(Math.abs(difference))} above that budget.`;
    }

    $("itineraryResult").classList.remove("hidden");
    $("printButton").onclick = () => window.print();
    $("itineraryResult").scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function money(value) {
    return new Intl.NumberFormat("en-PH", {
      style: "currency",
      currency: "PHP",
      maximumFractionDigits: 0
    }).format(value);
  }

  function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, (character) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    })[character]);
  }
});
