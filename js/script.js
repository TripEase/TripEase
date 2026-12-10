
"use strict";

const $ = id => document.getElementById(id);

let latestText = "";

const destinations = {
  "puerto princesa": {
    displayName: "Puerto Princesa City, Palawan",

    hotels: [
      {
        name: "Go Hotels Puerto Princesa",
        tag: "Budget recommendation",
        address: "North Road, Barangay San Manuel",
        description: "Practical branded budget hotel option. Consider it if you want to save on accommodation and spend more on excursions.",
        rate: "₱1,450–₱2,200/night",
        total: "₱4,350–₱6,600",
        link: "https://www.gohotels.ph/"
      },
      {
        name: "Fersal Hotel Puerto Princesa",
        tag: "Central location",
        address: "Rizal Avenue, Puerto Princesa",
        description: "Downtown location, useful for accessing restaurants and city-center landmarks.",
        rate: "₱1,800–₱2,800/night",
        total: "₱5,400–₱8,400",
        link: "https://www.fersalhotel.com/"
      },
      {
        name: "Canvas Boutique Hotel",
        tag: "Comfort upgrade",
        address: "North Highway, San Miguel",
        description: "A design-oriented hotel for a more comfortable stay, with convenient airport-side access.",
        rate: "₱3,000–₱4,500/night",
        total: "₱9,000–₱13,500",
        link: "https://www.canvasboutiquehotel.com/"
      },
      {
        name: "Best Western Plus The Ivywall Hotel",
        tag: "Full-service option",
        address: "Rizal Avenue Extension, Puerto Princesa",
        description: "Full-service hotel choice for travelers prioritizing comfort, amenities and central access.",
        rate: "₱4,000–₱5,500/night",
        total: "₱12,000–₱16,500",
        link: "https://www.bestwestern.com/"
      }
    ],

    attractions: [
      "Immaculate Conception Cathedral",
      "Plaza Cuartel",
      "Palawan Wildlife Rescue and Conservation Center (Crocodile Farm)",
      "Mitra's Ranch",
      "Baker's Hill",
      "Puerto Princesa Subterranean River National Park",
      "Sabang Mangrove Forest",
      "Luli Island",
      "Cowrie Island",
      "Pambato Reef or Starfish Island",
      "Puerto Princesa City Baywalk Park"
    ],

    restaurants: [
      "Kinabuchs Grill and Bar, Rizal Avenue",
      "KaLui Restaurant, 369 Rizal Avenue",
      "Badjao Seafront Restaurant, Abueg Street",
      "Gerry's Grill, SM City Puerto Princesa"
    ],

    rates: {
      hotelNight: 1800,
      breakfast: 150,
      lunch: 300,
      dinner: 400,
      airportRide: 175,
      cityTour: 700,
      undergroundRiver: 2400,
      hondaBay: 1950,
      environmentalFee: 150,
      airfareEachWay: 3500,
      homeAirport: 500,
      eveningRides: 500,
      miscellaneous: 800
    }
  }
};

function money(n) {
  return "₱" + Math.round(n).toLocaleString("en-PH");
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[c]);
}

function getProfile(destination) {
  const key = Object.keys(destinations).find(k =>
    destination.toLowerCase().includes(k)
  );
  return key ? destinations[key] : null;
}

function table(headers, rows) {
  return `
    <div class="table-wrap">
      <table>
        <thead>
          <tr>${headers.map(h => `<th>${escapeHTML(h)}</th>`).join("")}</tr>
        </thead>
        <tbody>
          ${rows.map(row => `
            <tr>${row.map(cell => `<td>${cell}</td>`).join("")}</tr>
          `).join("")}
        </tbody>
      </table>
    </div>
  `;
}

function section(number, title, content) {
  return `
    <section class="itinerary-section">
      <h2>${number}. ${escapeHTML(title)}</h2>
      ${content}
    </section>
  `;
}

function dayHeader(day, title, theme) {
  return `
    <div class="day-heading">
      <h2>${escapeHTML(day)} — ${escapeHTML(title)}</h2>
      <p><strong>Theme:</strong> ${escapeHTML(theme)}</p>
    </div>
  `;
}

function hotelCards(profile, nights) {
  return `
    <div class="hotel-grid">
      ${profile.hotels.map((hotel, index) => `
        <div class="hotel-card">
          <span class="hotel-tag">${escapeHTML(hotel.tag)}</span>
          <h3>${escapeHTML(hotel.name)}</h3>
          <p>${escapeHTML(hotel.address)}</p>
          <p>${escapeHTML(hotel.description)}</p>
          <p class="hotel-price">Indicative rate: ${escapeHTML(hotel.rate)}</p>
          <p>${nights}-night estimate: ${nights === 3 ? escapeHTML(hotel.total) : "Confirm current multi-night rate with the property."}</p>
          <a href="${escapeHTML(hotel.link)}" target="_blank" rel="noopener">Visit hotel website</a>
        </div>
      `).join("")}
    </div>
  `;
}

function makeDayTable(rows) {
  return table(
    ["Time", "Activity", "Specific transportation", "Estimated cost"],
    rows.map(row => row.map(escapeHTML))
  );
}

function puertoPrincesaDay1(origin, days, pax) {
  return `
    ${dayHeader("DAY 1", "Quezon City to Puerto Princesa", "Travel, check in, explore the city, enjoy local food and have a relaxing evening.")}

    <h3>Morning — Home, airport, flight and hotel</h3>
    ${makeDayTable([
      ["3:15 AM", "Wake up, shower, dress, check ID, flight booking, luggage, phone, charger and wallet.", "At home", "₱0"],
      ["3:35 AM", "Leave your home and walk to the nearest safe pickup point.", "Walking", "₱0"],
      ["3:45 AM", "Travel to an accessible main road or pickup point.", "Tricycle", "₱50–₱150"],
      ["4:00 AM", "Travel to NAIA. Confirm your terminal using your airline confirmation.", "GrabCar or metered taxi", "₱350–₱700"],
      ["5:00 AM", "Enter the airport and locate the airline check-in counter.", "Walking", "₱0"],
      ["5:00–6:00 AM", "Check in, drop baggage, pass security and buy breakfast or water.", "Walking", "₱150–₱250"],
      ["6:30–8:00 AM", "Board your selected domestic flight from Manila (MNL) to Puerto Princesa (PPS).", "Airplane", "₱2,000–₱5,000"],
      ["8:00–8:45 AM", "Arrive, collect baggage and exit arrivals.", "Walking", "₱0"],
      ["8:45–9:15 AM", "Travel to your hotel. Ask about the hotel shuttle or agree on a tricycle/taxi fare.", "Tricycle or taxi", "₱100–₱250"],
      ["9:15–9:45 AM", "Leave luggage at reception if the room is not ready. Confirm check-in and tour pickup arrangements.", "Walking", "Usually free"]
    ])}

    <p><em>Flight times are illustrative, not a current schedule. Choose an actual flight that allows enough time for afternoon activities.</em></p>

    <h3>Late morning — Historic downtown</h3>
    ${makeDayTable([
      ["10:00–10:40 AM", "Visit Immaculate Conception Cathedral. Explore the grounds and take respectful photographs.", "Tricycle, then walking", "Free; confirm any fees"],
      ["10:40–10:50 AM", "Walk to Plaza Cuartel.", "Walking", "Free"],
      ["10:50–11:30 AM", "Visit Plaza Cuartel, a historic memorial site. Read the memorial information and explore the grounds.", "Walking", "Free; verify access"],
      ["11:30 AM–12:30 PM", "Lunch at Kinabuchs Grill and Bar, Rizal Avenue. Check menu prices.", "Walk or tricycle", "₱250–₱450"],
      ["12:30–1:00 PM", "Meet your booked city-tour driver or proceed to the pickup point.", "Tour vehicle or tricycle", "Included or local fare"]
    ])}

    <h3>Afternoon — Named city attractions</h3>
    ${makeDayTable([
      ["1:00–2:00 PM", "Explore Palawan Wildlife Rescue and Conservation Center (Crocodile Farm) in Irawan.", "Shared city-tour van", "₱40–₱150 entrance allowance"],
      ["2:00–2:30 PM", "Transfer to Mitra's Ranch, Sta. Monica.", "Same tour van", "Included in tour"],
      ["2:30–3:15 PM", "Enjoy the viewpoint, take photographs and relax.", "Walking", "Free"],
      ["3:15–3:30 PM", "Transfer to Baker's Hill.", "Same tour van", "Included in tour"],
      ["3:30–4:15 PM", "Walk through the gardens, browse the bakery and purchase pastries if desired.", "Walking", "Free entry; purchases extra"],
      ["4:15–5:00 PM", "Return to your hotel.", "Tour van or tricycle", "Included or ₱100–₱250"],
      ["5:00–6:00 PM", "Check in, shower, unpack, charge devices and take a nap.", "Hotel", "₱0"]
    ])}

    <h3>Evening — Dinner, waterfront and free time</h3>
    ${makeDayTable([
      ["6:00–7:15 PM", "Dinner at KaLui Restaurant, 369 Rizal Avenue. Check opening days and reserve ahead.", "Walk or tricycle", "₱400–₱700"],
      ["7:15–7:35 PM", "Travel to Puerto Princesa City Baywalk Park.", "Tricycle", "₱50–₱150"],
      ["7:35–8:15 PM", "Stroll along the waterfront, take photographs and relax.", "Walking", "Free"],
      ["8:15–8:45 PM", "Return to hotel.", "Tricycle or walking if nearby", "₱50–₱150"],
      ["8:45 PM onward", "Free time. Prepare your Underground River day bag and sleep early.", "Hotel", "₱0"]
    ])}

    <p><strong>Overnight:</strong> Your selected Puerto Princesa accommodation.</p>
  `;
}

function puertoPrincesaDay2() {
  return `
    ${dayHeader("DAY 2", "Puerto Princesa Underground River", "Nature, limestone cave formations, rainforest and guided underground river exploration.")}

    <h3>Morning — Hotel pickup and Sabang transfer</h3>
    ${makeDayTable([
      ["5:30 AM", "Wake up, dress and prepare ID, water, sunscreen, cash, waterproof pouch and small towel.", "Hotel", "₱0"],
      ["6:00 AM", "Eat breakfast at the hotel or nearby bakery. Check if breakfast is included.", "Walking", "₱100–₱200"],
      ["6:30 AM", "Be ready in the lobby for your prebooked pickup.", "Shared tour van", "Included in tour"],
      ["6:30–9:00 AM", "Travel toward Sabang along Puerto Princesa North Road. Allow for multiple pickups and traffic.", "Air-conditioned shared van", "Included"],
      ["9:00–9:30 AM", "Follow the guide through registration and permit procedures. Keep identification available.", "Walking", "Confirm package inclusion"],
      ["9:30–10:00 AM", "Board the authorized motorized boat to the park entrance. Wear the life vest.", "Motorized outrigger boat", "Included"],
      ["10:00–11:15 AM", "Take the guided paddle boat tour inside Puerto Princesa Subterranean River National Park.", "Guided paddle boat", "Included in tour"],
      ["11:15–11:45 AM", "Return to Sabang.", "Motorized boat", "Included"],
      ["11:45 AM–12:45 PM", "Lunch at the tour's designated restaurant or buffet. Confirm inclusions before booking.", "Walking", "Included or ₱200–₱350"]
    ])}

    <h3>Afternoon — Optional mangroves and return</h3>
    ${makeDayTable([
      ["12:45–1:30 PM", "Optional Sabang Mangrove Paddle Boat Tour. Otherwise enjoy free time in Sabang.", "Paddle boat or walking", "₱200–₱350 optional"],
      ["1:30–2:00 PM", "Meet the group at the designated pickup point.", "Walking", "₱0"],
      ["2:00–4:30 PM", "Return to Puerto Princesa.", "Shared van", "Included"],
      ["4:30–6:00 PM", "Rest at hotel, shower, nap, charge devices and enjoy free time.", "Hotel", "₱0"]
    ])}

    <h3>Evening — Dinner</h3>
    ${makeDayTable([
      ["6:00–6:30 PM", "Travel to Badjao Seafront Restaurant, Abueg Street.", "Tricycle", "₱100–₱200"],
      ["6:30–7:45 PM", "Dinner, ideally a local seafood or Filipino meal. Check menu prices.", "Walking", "₱350–₱650"],
      ["7:45–8:15 PM", "Return to hotel.", "Tricycle", "₱100–₱200"],
      ["8:15 PM onward", "Free time; prepare beachwear, towel, sunscreen and water for Honda Bay.", "Hotel", "₱0"]
    ])}

    <p><strong>Overnight:</strong> Same hotel, night 2.</p>
    <p><em>Tour inclusions, permits, environmental fees, boat fees and meal arrangements must be confirmed with the selected operator.</em></p>
  `;
}

function puertoPrincesaDay3() {
  return `
    ${dayHeader("DAY 3", "Honda Bay Island Hopping", "Beaches, swimming, island exploration, snorkeling and relaxed leisure.")}

    <h3>Morning — Sta. Lourdes Wharf and islands</h3>
    ${makeDayTable([
      ["6:00 AM", "Wake up, shower and wear swimwear under comfortable clothes. Pack towel, dry clothes, sunscreen, water and cash.", "Hotel", "₱0"],
      ["6:30 AM", "Breakfast.", "Hotel or bakery", "₱100–₱200"],
      ["7:00 AM", "Wait for confirmed hotel pickup.", "Shared tour van", "Included"],
      ["7:00–8:00 AM", "Travel to Sta. Lourdes Wharf, Honda Bay.", "Shared van", "Included"],
      ["8:00–8:30 AM", "Register, listen to the safety briefing, wear your life vest and board the boat.", "Walking", "Confirm package inclusion"],
      ["8:30–9:00 AM", "Boat ride to Luli Island.", "Motorized island-hopping boat", "Included"],
      ["9:00–10:00 AM", "Explore Luli Island. Take photographs and swim only in designated safe areas.", "Walking/swimming", "Package"],
      ["10:00–10:30 AM", "Transfer to Cowrie Island.", "Motorized boat", "Included"],
      ["10:30 AM–12:00 PM", "Visit Cowrie Island. Relax, swim, take photographs or sit in a shaded area.", "Walking/swimming", "Package"]
    ])}

    <h3>Lunch and afternoon island stops</h3>
    ${makeDayTable([
      ["12:00–1:00 PM", "Have the included picnic/buffet lunch or buy food at the designated island stop. Verify meal inclusion.", "Walking", "Included or ₱250–₱350"],
      ["1:00–2:00 PM", "Visit Pambato Reef or Starfish Island, depending on the operator's route, sea conditions and availability.", "Motorized boat", "Package; gear may cost extra"],
      ["2:00–2:30 PM", "Return to Sta. Lourdes Wharf.", "Motorized boat", "Included"],
      ["2:30–3:30 PM", "Transfer back to the hotel.", "Shared van", "Included"],
      ["3:30–5:30 PM", "Free time: shower, change clothes, nap, relax or enjoy hotel amenities.", "Hotel", "₱0"]
    ])}

    <h3>Evening — Dinner and shopping</h3>
    ${makeDayTable([
      ["6:00–6:30 PM", "Travel to SM City Puerto Princesa.", "Tricycle", "₱100–₱200"],
      ["6:30–7:30 PM", "Dinner at Gerry's Grill, SM City Puerto Princesa. Check current branch and menu.", "Walking", "₱300–₱500"],
      ["7:30–8:30 PM", "Browse the mall, buy souvenirs or necessities, or enjoy a drink.", "Walking", "Optional"],
      ["8:30–9:00 PM", "Return to accommodation.", "Tricycle", "₱100–₱200"],
      ["9:00 PM onward", "Pack, confirm airport transfer and check your flight time.", "Hotel", "₱0"]
    ])}

    <p><strong>Overnight:</strong> Same hotel, night 3.</p>
    <p><em>Island sequence and stops depend on the operator, sea conditions, tide and local regulations.</em></p>
  `;
}

function puertoPrincesaDay4() {
  return `
    ${dayHeader("DAY 4", "Puerto Princesa to Quezon City", "Check out, return flight and complete journey back home.")}

    ${makeDayTable([
      ["7:00 AM", "Wake up, shower and check belongings.", "Hotel", "₱0"],
      ["7:30–8:00 AM", "Breakfast.", "Hotel or nearby bakery", "₱100–₱200"],
      ["8:00–8:30 AM", "Pack, inspect room, settle incidental charges and check out.", "Walking", "₱0"],
      ["8:30–9:00 AM", "Travel to Puerto Princesa International Airport.", "Hotel shuttle, tricycle or taxi", "₱100–₱250"],
      ["9:00–10:30 AM", "Check in, drop baggage, pass security and wait at boarding gate.", "Walking", "₱0"],
      ["Scheduled flight", "Fly Puerto Princesa (PPS) to Manila (MNL). Select an actual available flight.", "Domestic airplane", "₱2,000–₱5,000"],
      ["After landing", "Collect baggage and proceed to the authorized pickup area.", "Walking", "₱0"],
      ["Next", "Travel from NAIA to Quezon City. Allow for Manila traffic.", "GrabCar or taxi", "₱350–₱700"],
      ["Final leg", "Travel from a convenient drop-off point to your home.", "Tricycle or walking", "₱50–₱150"],
      ["Afternoon", "Arrive back at your place of origin.", "—", "—"]
    ])}
  `;
}

function buildPuertoPrincesa(data) {
  const profile = destinations["puerto princesa"];
  const nights = Math.max(0, data.days - 1);
  const pax = data.pax;
  const r = profile.rates;

  const lodging = r.hotelNight * nights;
  const food = (r.breakfast + r.lunch + r.dinner) * data.days;
  const flights = r.airfareEachWay * 2;
  const transport = r.homeAirport + r.airportRide * 2 + r.eveningRides + 500;
  const tours = r.cityTour + r.undergroundRiver + r.hondaBay + r.environmentalFee;
  const extras = r.miscellaneous;

  const perPerson = lodging + food + flights + transport + tours + extras;
  const groupTotal = perPerson * pax;
  const budgetLow = Math.round(groupTotal * .85);
  const budgetHigh = Math.round(groupTotal * 1.15);

  const origin = data.origin;
  const destination = profile.displayName;

  let content = `
    <div class="itinerary-cover">
      <span class="eyebrow">TRIPEASE TRAVEL PLAN</span>
      <h1>TripEase Complete Travel Itinerary<br>
      <span>${escapeHTML(origin)} → ${escapeHTML(destination)}</span></h1>

      <p><strong>${data.days} Days · ${Math.max(0, data.days - 1)} Nights</strong></p>

      <div class="trip-summary">
        <div class="summary-item"><small>Origin</small><strong>${escapeHTML(origin)}</strong></div>
        <div class="summary-item"><small>Destination</small><strong>${escapeHTML(destination)}</strong></div>
        <div class="summary-item"><small>Travelers</small><strong>${pax} traveler(s)</strong></div>
        <div class="summary-item"><small>Travel style</small><strong>${escapeHTML(data.style)}</strong></div>
        <div class="summary-item"><small>Travel dates</small><strong>${escapeHTML(data.dates || "Not provided")}</strong></div>
        <div class="summary-item"><small>Suggested budget</small><strong>${money(budgetLow)}–${money(budgetHigh)}</strong></div>
      </div>

      <p>This itinerary includes the complete trip from your origin and back, hotel recommendations, specific restaurants and attractions, transportation guidance, free time, detailed daily schedules and an itemized budget.</p>

      <div class="notice">
        No dates were provided or verified against live schedules. Flight times, accommodation rates, fares, tour availability and opening times are estimates or require confirmation. No bookings have been made.
      </div>
    </div>
  `;

  content += section("1", "Recommended accommodations",
    `<p>I recommend staying in Puerto Princesa City for all ${nights} nights. This keeps your luggage in one place and provides a convenient base for city sightseeing, Underground River tours and Honda Bay island hopping.</p>
    ${hotelCards(profile, nights)}
    <p><strong>My recommendation:</strong> Consider Go Hotels Puerto Princesa if you find a suitable private room within your budget. Compare the final room price, inclusions and location before booking.</p>
    <p>Before booking, confirm private room and bathroom, air-conditioning, check-in and check-out times, breakfast, airport transfer, tour pickup coverage, taxes and cancellation policy.</p>`
  );

  if (data.days >= 1) content += section("2", "DAY 1 — Origin to Puerto Princesa", puertoPrincesaDay1(origin, data.days, pax));
  if (data.days >= 2) content += section("3", "DAY 2 — Puerto Princesa Underground River", puertoPrincesaDay2());
  if (data.days >= 3) content += section("4", "DAY 3 — Honda Bay Island Hopping", puertoPrincesaDay3());
  if (data.days >= 4) content += section("5", "DAY 4 — Return journey", puertoPrincesaDay4());

  if (data.days > 4) {
    for (let day = 5; day <= data.days; day++) {
      content += section(
        String(day + 1),
        `DAY ${day} — Additional leisure day`,
        `<p>Use this day for a relaxed activity, a return visit to a favorite location or additional local sightseeing. Confirm the attraction, transport and opening hours before setting out.</p>
        ${makeDayTable([
          ["8:00–9:00 AM", "Breakfast and prepare for the day.", "Hotel", "₱100–₱200"],
          ["9:00 AM–12:00 PM", "Choose one additional activity after confirming access and travel time.", "Licensed local transport", "Confirm fare"],
          ["12:00–1:00 PM", "Lunch at a local restaurant.", "Walking or local transport", "₱250–₱400"],
          ["1:00–3:30 PM", "Continue the selected activity or explore nearby shops.", "Walking/local transport", "Variable"],
          ["3:30–5:30 PM", "Free time and rest.", "Hotel", "₱0"],
          ["6:00–8:00 PM", "Dinner and a relaxed evening.", "Walking/local transport", "₱300–₱500"]
        ])}`
      );
    }
  }

  content += section("6", "Complete budget breakdown",
    `<p><strong>Estimated ${pax}-traveler budget</strong></p>
    ${table(["Category", "Expense", "Estimated cost"], [
      ["Local transportation", "Origin/home and final local transfers", money(transport * pax)],
      ["Airfare", "Round-trip Manila–Puerto Princesa estimate", money(flights * pax)],
      ["Accommodation", `${nights} nights, private room estimate`, money(lodging * pax)],
      ["Food", "Meals and drinks", money(food * pax)],
      ["Tours", "City tour, Underground River and Honda Bay", money(tours * pax)],
      ["Miscellaneous", "Souvenirs and incidental expenses", money(extras * pax)],
      ["TOTAL ESTIMATED COST", `${data.days} days / ${nights} nights`, money(groupTotal)]
    ])}
    <p class="budget-total">${money(groupTotal)}</p>
    <p>Estimated total for the group. Estimated per traveler: ${money(perPerson)}.</p>
    <p>Suggested contingency funds: ${money(Math.round(groupTotal * .10))}.</p>
    <p><strong>Important:</strong> This is a planning calculation, not a live quote. The flight, hotel and tour figures are illustrative estimates. Verify each amount and adjust the budget after selecting actual providers. Do not treat this calculation as a confirmed package price.</p>
    <h3>Overall budget range</h3>
    ${table(["Travel style", "Estimated total"], [
      ["Budget-conscious, lower airfare and simple private room", money(budgetLow)],
      ["Recommended planning estimate", money(groupTotal)],
      ["Higher airfare, hotel upgrade and extra spending", money(budgetHigh)]
    ])}`
  );

  content += section("7", "Booking checklist",
    `<ul>
      <li>Choose travel dates and book round-trip flights.</li>
      <li>Reserve accommodation for ${nights} nights.</li>
      <li>Confirm hotel pickup for Underground River and Honda Bay tours.</li>
      <li>Book the Underground River tour and verify permit inclusions.</li>
      <li>Book the Honda Bay tour and verify island sequence and fees.</li>
      <li>Check restaurant opening days and reserve if needed.</li>
      <li>Confirm flight terminal, baggage allowance and airport transfer.</li>
      <li>Check weather and sea conditions before island hopping.</li>
      <li>Keep cash for local rides, fees and small purchases.</li>
      <li>Save hotel and tour confirmations offline.</li>
    </ul>`
  );

  content += section("8", "Final recommendation",
    `<p>For this trip, prepare approximately ${money(Math.ceil(groupTotal * 1.10))} for the group, subject to actual flight, hotel and tour quotations.</p>
    <p>This plan is designed to include major Puerto Princesa experiences while preserving rest and free time instead of filling every hour with activities.</p>`
  );

  return content;
}

function buildGeneral(data) {
  const nights = Math.max(0, data.days - 1);
  let content = `
    <div class="itinerary-cover">
      <span class="eyebrow">TRIPEASE TRAVEL PLAN</span>
      <h1>TripEase Complete Travel Itinerary<br>
      <span>${escapeHTML(data.origin)} → ${escapeHTML(data.destination)}</span></h1>
      <p><strong>${data.days} Days · ${nights} Nights</strong></p>
      <div class="trip-summary">
        <div class="summary-item"><small>Origin</small><strong>${escapeHTML(data.origin)}</strong></div>
        <div class="summary-item"><small>Destination</small><strong>${escapeHTML(data.destination)}</strong></div>
        <div class="summary-item"><small>Travelers</small><strong>${data.pax}</strong></div>
        <div class="summary-item"><small>Travel style</small><strong>${escapeHTML(data.style)}</strong></div>
      </div>
      <div class="notice">This destination does not yet have a detailed TripEase destination profile. The following is a planning framework, not a researched list of confirmed local attractions, hotels, restaurants or transport services.</div>
    </div>
  `;

  content += section("1", "Recommended accommodations",
    `<p>Compare licensed hotels, guesthouses and resorts in ${escapeHTML(data.destination)}. Choose a property close to the attractions and transport terminals you plan to use. Verify actual hotel names, addresses, room rates, availability and policies before booking.</p>`
  );

  for (let day = 1; day <= data.days; day++) {
    content += section(
      String(day + 1),
      `DAY ${day} — ${day === 1 ? "Arrival and orientation" : day === data.days ? "Leisure and departure preparation" : "Explore the destination"}`,
      `${dayHeader("DAY " + day, "Travel schedule", "A balanced day with meal breaks and free time.")}
      ${makeDayTable([
        ["7:30–8:30 AM", "Breakfast and prepare for the day.", "Hotel or nearby café", "Confirm locally"],
        ["8:30–9:30 AM", "Travel to a verified local attraction.", "Licensed local transport", "Confirm route and fare"],
        ["9:30–11:30 AM", "Visit a named attraction selected after local research.", "Walking", "Confirm entrance fee"],
        ["11:30 AM–12:30 PM", "Travel to a nearby restaurant.", "Walking or local transport", "Confirm fare"],
        ["12:30–1:30 PM", "Lunch at a verified local restaurant.", "Walking", "Confirm menu prices"],
        ["1:30–3:30 PM", "Visit a second nearby attraction, subject to opening hours.", "Licensed local transport", "Confirm locally"],
        ["3:30–5:30 PM", "Free time and rest at your accommodation.", "Hotel", "₱0"],
        ["6:00–7:30 PM", "Dinner at a restaurant near your accommodation.", "Walking or local transport", "Confirm menu prices"],
        ["7:30 PM onward", "Free time and prepare for the next day.", "Hotel", "₱0"]
      ])}`
    );
  }

  content += section(String(data.days + 2), "Estimated budget and booking checklist",
    `<p>Actual expenses cannot be responsibly quoted until accommodation, transport operators, activities and travel dates are verified.</p>
    <ul>
      <li>Confirm round-trip transportation.</li>
      <li>Compare accommodation quotations.</li>
      <li>Verify attractions and entrance fees.</li>
      <li>Confirm restaurant locations and operating hours.</li>
      <li>Check weather and local travel advisories.</li>
    </ul>`
  );

  return content;
}

$("tripForm").addEventListener("submit", event => {
  event.preventDefault();

  const data = {
    origin: $("origin").value.trim(),
    destination: $("destination").value.trim(),
    days: Number($("days").value),
    pax: Number($("travelers").value),
    budget: Number($("budget").value) || null,
    dates: $("dates").value.trim() || "Not provided",
    style: $("style").value,
    preferences: $("preferences").value.trim()
  };

  if (!data.origin || !data.destination) {
    alert("Please enter your origin and destination.");
    return;
  }

  if (!Number.isInteger(data.days) || data.days < 1 || data.days > 14 ||
      !Number.isInteger(data.pax) || data.pax < 1 || data.pax > 20) {
    alert("Please enter a valid duration and number of travelers.");
    return;
  }

  $("loading").classList.remove("hidden");
  $("resultPanel").classList.add("hidden");
  $("generateBtn").disabled = true;
  $("generateBtn").textContent = "Creating your itinerary...";

  setTimeout(() => {
    const profile = getProfile(data.destination);

    const html = profile
      ? buildPuertoPrincesa(data)
      : buildGeneral(data);

    $("itinerary").innerHTML = html;
    $("resultHeading").textContent = "TripEase Complete Travel Itinerary";
    latestText = $("itinerary").innerText;

    $("loading").classList.add("hidden");
    $("resultPanel").classList.remove("hidden");
    $("generateBtn").disabled = false;
    $("generateBtn").textContent = "Generate complete travel itinerary ↗";

    $("resultPanel").scrollIntoView({ behavior: "smooth" });
  }, 500);
});

$("themeToggle").addEventListener("click", () => {
  document.documentElement.classList.toggle("light");

  const light = document.documentElement.classList.contains("light");
  localStorage.setItem("tripease-theme", light ? "light" : "dark");
  $("themeToggle").textContent = light ? "☾ Dark mode" : "☀ Light mode";
});

if (localStorage.getItem("tripease-theme") === "light") {
  document.documentElement.classList.add("light");
  $("themeToggle").textContent = "☾ Dark mode";
}

$("copyBtn").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(latestText);
    $("copyBtn").textContent = "Copied ✓";
    setTimeout(() => $("copyBtn").textContent = "Copy itinerary", 1500);
  } catch {
    alert("Please select and copy the itinerary manually.");
  }
});

$("printBtn").addEventListener("click", () => window.print());
