
"use strict";

const $ = id => document.getElementById(id);

let latestText = "";

const peso = amount =>
  "₱" + Math.round(amount).toLocaleString("en-PH");

const safe = value =>
  String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");

const destinations = {
  "puerto princesa": {
    name: "Puerto Princesa City, Palawan",
    hotels: [
      {
        name: "Go Hotels Puerto Princesa",
        category: "Budget recommendation",
        address: "North Road, Barangay San Manuel",
        description: "Practical branded budget hotel option. Consider it if you want to save on accommodation and spend more on excursions.",
        min: 1450,
        max: 2200
      },
      {
        name: "Fersal Hotel Puerto Princesa",
        category: "City-center alternative",
        address: "Rizal Avenue, Puerto Princesa",
        description: "Downtown location, useful for accessing restaurants and city-center landmarks.",
        min: 1800,
        max: 2800
      },
      {
        name: "Canvas Boutique Hotel",
        category: "Comfort upgrade",
        address: "North Highway, San Miguel",
        description: "Design-oriented hotel for a more comfortable stay and airport-side convenience.",
        min: 3000,
        max: 4500
      },
      {
        name: "Best Western Plus The Ivywall Hotel",
        category: "Full-service option",
        address: "Rizal Avenue Extension",
        description: "Full-service hotel choice for travelers prioritizing comfort, amenities and central access.",
        min: 4000,
        max: 5500
      }
    ],
    days: [
      {
        title: "Quezon City to Puerto Princesa",
        theme: "Travel, check in, explore city attractions, enjoy local food and have a relaxing evening.",
        groups: [
          {
            heading: "Morning — Home, airport, flight and hotel",
            rows: [
              ["3:15 AM", "Wake up, shower, dress, check identification, flight details, luggage, phone, charger and wallet.", "At home", "₱0"],
              ["3:35 AM", "Leave your starting location and walk to a safe pickup point on the main road.", "Walking", "₱0"],
              ["3:45 AM", "Travel to an accessible pickup point if needed.", "Local tricycle", "₱50–₱150"],
              ["4:00 AM", "Travel to Ninoy Aquino International Airport. Confirm your terminal using your airline confirmation.", "Taxi or ride-hailing car", "₱350–₱700"],
              ["5:00 AM", "Enter the airport and locate the airline check-in counter.", "Walking", "₱0"],
              ["5:00–6:00 AM", "Check in, drop baggage, pass security and buy breakfast or water.", "Walking", "₱150–₱250"],
              ["6:30–8:00 AM", "Illustrative flight window from Manila (MNL) to Puerto Princesa (PPS). Select an actual available flight.", "Domestic airplane", "₱2,000–₱5,000"],
              ["8:00–8:45 AM", "Arrive, collect baggage and exit the arrivals area.", "Walking", "₱0"],
              ["8:45–9:15 AM", "Travel to your hotel. Ask about the hotel shuttle or arrange an agreed-fare local transfer.", "Hotel shuttle, tricycle or taxi", "₱100–₱250"],
              ["9:15–9:45 AM", "Leave your luggage at reception if the room is not ready. Confirm check-in and tour pickup arrangements.", "Walking", "Usually free"]
            ]
          },
          {
            heading: "Late morning — Historic downtown",
            rows: [
              ["10:00–10:40 AM", "Visit Immaculate Conception Cathedral. Explore the grounds and take respectful photographs.", "Tricycle, then walking", "Free"],
              ["10:40–10:50 AM", "Walk to Plaza Cuartel.", "Walking", "Free"],
              ["10:50–11:30 AM", "Visit Plaza Cuartel, a historic memorial site. Check public access.", "Walking", "Free"],
              ["11:30 AM–12:30 PM", "Lunch at Kinabuchs Grill and Bar along Rizal Avenue. Check menu prices.", "Walk or tricycle", "₱250–₱450"]
            ]
          },
          {
            heading: "Afternoon — City attractions",
            rows: [
              ["12:30–1:00 PM", "Meet your booked city-tour driver or proceed to the agreed pickup point.", "Tour vehicle or tricycle", "Included or local fare"],
              ["1:00–2:00 PM", "Visit Palawan Wildlife Rescue and Conservation Center (Crocodile Farm) in Irawan. Follow visitor paths.", "Shared city-tour van", "₱40–₱150 entrance allowance"],
              ["2:00–2:30 PM", "Transfer to Mitra's Ranch in Sta. Monica.", "Same tour van", "Included"],
              ["2:30–3:15 PM", "Enjoy the viewpoint, take photographs and relax.", "Walking", "Free"],
              ["3:15–3:30 PM", "Transfer to Baker's Hill.", "Same tour van", "Included"],
              ["3:30–4:15 PM", "Explore the gardens, browse the bakery and purchase pastries if desired.", "Walking", "Free entry; purchases extra"],
              ["4:15–5:00 PM", "Return to your hotel.", "Tour van or tricycle", "Included or ₱100–₱250"],
              ["5:00–6:00 PM", "Check in, shower, unpack, charge devices and rest.", "Hotel", "₱0"]
            ]
          },
          {
            heading: "Evening — Dinner, waterfront and free time",
            rows: [
              ["6:00–7:15 PM", "Dinner at KaLui Restaurant, 369 Rizal Avenue. Check opening days and reserve ahead.", "Walk or tricycle", "₱400–₱700"],
              ["7:15–7:35 PM", "Travel to Puerto Princesa City Baywalk Park.", "Tricycle", "₱50–₱150"],
              ["7:35–8:15 PM", "Stroll along the waterfront, take photographs and relax.", "Walking", "Free"],
              ["8:15–8:45 PM", "Return to the hotel.", "Tricycle or walking if nearby", "₱50–₱150"],
              ["8:45 PM onward", "Free time. Prepare your Underground River day bag and sleep early.", "Hotel", "₱0"]
            ]
          }
        ]
      },
      {
        title: "Puerto Princesa Underground River",
        theme: "Nature, limestone cave formations, rainforest and guided underground river exploration.",
        groups: [
          {
            heading: "Morning — Hotel pickup and Sabang transfer",
            rows: [
              ["5:30 AM", "Wake up and prepare identification, water, sunscreen, cash, waterproof pouch and a small towel.", "Hotel", "₱0"],
              ["6:00 AM", "Eat breakfast at the hotel or a nearby bakery. Confirm if breakfast is included.", "Walking", "₱100–₱200"],
              ["6:30 AM", "Be ready in the lobby for your prebooked pickup.", "Shared tour van", "Included in tour if confirmed"],
              ["6:30–9:00 AM", "Travel toward Sabang along Puerto Princesa North Road. Allow for multiple hotel pickups and traffic.", "Air-conditioned shared van", "Tour inclusion to confirm"],
              ["9:00–9:30 AM", "Follow the guide through registration and permit procedures. Keep identification available.", "Walking", "Confirm package inclusion"],
              ["9:30–10:00 AM", "Board the authorized motorized boat to the park entrance. Wear a life vest.", "Motorized outrigger boat", "Confirm package inclusion"],
              ["10:00–11:15 AM", "Take the guided paddle boat tour inside Puerto Princesa Subterranean River National Park.", "Guided paddle boat", "Confirm package inclusion"],
              ["11:15–11:45 AM", "Return to Sabang.", "Motorized boat", "Confirm package inclusion"],
              ["11:45 AM–12:45 PM", "Lunch at the tour's designated restaurant or buffet. Confirm meal inclusion before booking.", "Walking", "Included or ₱200–₱350"]
            ]
          },
          {
            heading: "Afternoon — Optional mangroves and return",
            rows: [
              ["12:45–1:30 PM", "Optional Sabang Mangrove Paddle Boat Tour. If unavailable or you are tired, enjoy free time in Sabang.", "Paddle boat or walking", "₱200–₱350 optional"],
              ["1:30–2:00 PM", "Meet the group at the designated pickup point.", "Walking", "₱0"],
              ["2:00–4:30 PM", "Return to Puerto Princesa.", "Shared van", "Tour inclusion to confirm"],
              ["4:30–6:00 PM", "Rest at the hotel, shower, nap, charge devices and enjoy free time.", "Hotel", "₱0"]
            ]
          },
          {
            heading: "Evening — Dinner",
            rows: [
              ["6:00–6:30 PM", "Travel to Badjao Seafront Restaurant along Abueg Street.", "Tricycle", "₱100–₱200"],
              ["6:30–7:45 PM", "Enjoy a local seafood or Filipino meal. Check menu prices and availability.", "Walking", "₱350–₱650"],
              ["7:45–8:15 PM", "Return to your hotel.", "Tricycle", "₱100–₱200"],
              ["8:15 PM onward", "Free time. Prepare beachwear, towel, sunscreen and water for Honda Bay.", "Hotel", "₱0"]
            ]
          }
        ]
      },
      {
        title: "Honda Bay Island Hopping",
        theme: "Beaches, swimming, island exploration, snorkeling and relaxed leisure.",
        groups: [
          {
            heading: "Morning — Sta. Lourdes Wharf and islands",
            rows: [
              ["6:00 AM", "Wake up, shower and wear swimwear under comfortable clothes. Pack a towel, dry clothes, sunscreen, water and cash.", "Hotel", "₱0"],
              ["6:30 AM", "Have breakfast.", "Hotel or bakery", "₱100–₱200"],
              ["7:00 AM", "Wait for your confirmed hotel pickup.", "Shared tour van", "Included if confirmed"],
              ["7:00–8:00 AM", "Travel to Sta. Lourdes Wharf, Honda Bay.", "Shared van", "Tour inclusion to confirm"],
              ["8:00–8:30 AM", "Register, listen to the safety briefing, wear your life vest and board the boat.", "Walking", "Confirm fees"],
              ["8:30–9:00 AM", "Boat ride to Luli Island.", "Motorized island-hopping boat", "Tour inclusion to confirm"],
              ["9:00–10:00 AM", "Explore Luli Island. Take photographs and swim only in designated safe areas.", "Walking and swimming", "Tour inclusion to confirm"],
              ["10:00–10:30 AM", "Transfer to Cowrie Island.", "Motorized boat", "Tour inclusion to confirm"],
              ["10:30 AM–12:00 PM", "Visit Cowrie Island. Relax, swim or enjoy the shaded areas.", "Walking and swimming", "Tour inclusion to confirm"]
            ]
          },
          {
            heading: "Lunch and afternoon island stops",
            rows: [
              ["12:00–1:00 PM", "Have the included picnic or buffet lunch, or buy food at the designated island stop. Verify meal inclusion.", "Walking", "Included or ₱250–₱350"],
              ["1:00–2:00 PM", "Visit Pambato Reef or Starfish Island, depending on the operator's route, sea conditions and availability.", "Motorized boat", "Tour inclusion to confirm; gear may cost extra"],
              ["2:00–2:30 PM", "Return to Sta. Lourdes Wharf.", "Motorized boat", "Tour inclusion to confirm"],
              ["2:30–3:30 PM", "Transfer back to the hotel.", "Shared van", "Tour inclusion to confirm"],
              ["3:30–5:30 PM", "Free time: shower, change clothes, nap, relax or enjoy hotel amenities.", "Hotel", "₱0"]
            ]
          },
          {
            heading: "Evening — Dinner and shopping",
            rows: [
              ["6:00–6:30 PM", "Travel to SM City Puerto Princesa.", "Tricycle", "₱100–₱200"],
              ["6:30–7:30 PM", "Dinner at Gerry's Grill, SM City Puerto Princesa. Check current branch operations.", "Walking", "₱300–₱500"],
              ["7:30–8:30 PM", "Browse the mall, buy souvenirs or necessities, or enjoy a drink.", "Walking", "Optional"],
              ["8:30–9:00 PM", "Return to your accommodation.", "Tricycle", "₱100–₱200"],
              ["9:00 PM onward", "Pack, confirm your airport transfer and check your flight time.", "Hotel", "₱0"]
            ]
          }
        ]
      },
      {
        title: "Puerto Princesa to Quezon City",
        theme: "Breakfast, hotel checkout, airport transfer and return journey.",
        groups: [
          {
            heading: "Morning — Hotel checkout and airport",
            rows: [
              ["7:00 AM", "Wake up, shower and check your belongings.", "Hotel", "₱0"],
              ["7:30–8:00 AM", "Have breakfast.", "Hotel or nearby bakery", "₱100–₱200"],
              ["8:00–8:30 AM", "Pack, inspect your room, settle incidental charges and check out.", "Walking", "₱0"],
              ["8:30–9:00 AM", "Travel to Puerto Princesa International Airport.", "Hotel shuttle, tricycle or taxi", "₱100–₱250"],
              ["9:00–10:30 AM", "Check in, drop baggage, pass security and wait at the boarding gate.", "Walking", "₱0"],
              ["Scheduled flight", "Fly from Puerto Princesa (PPS) to Manila (MNL). Select an actual available flight.", "Domestic airplane", "₱2,000–₱5,000"]
            ]
          },
          {
            heading: "Return to your place of origin",
            rows: [
              ["After landing", "Collect baggage and proceed to the authorized airport pickup area.", "Walking", "₱0"],
              ["Next", "Travel from NAIA to your original location. Allow extra time for Manila traffic.", "Taxi or ride-hailing car", "₱350–₱700"],
              ["Final leg", "Take a local tricycle from a convenient drop-off point or walk the last stretch if safe.", "Tricycle or walking", "₱50–₱150"],
              ["Afternoon", "Arrive at your starting location and complete your trip.", "—", "—"]
            ]
          }
        ]
      }
    ],
    budget: [
      ["Local transportation", "Home to NAIA and local last-mile rides", 500],
      ["Airfare", "Manila to Puerto Princesa", 3500],
      ["Airfare", "Puerto Princesa to Manila", 3500],
      ["Airport transfer", "Puerto Princesa airport to hotel and return", 400],
      ["Accommodation", "Private room estimate: ₱1,800 × 3 nights", 5400],
      ["Food", "Meals, drinks and snacks over four days", 2400],
      ["City tour", "Shared half-day city tour allowance", 700],
      ["City attractions", "Entrance and optional fees allowance", 150],
      ["Underground River", "Shared tour planning allowance", 2400],
      ["Honda Bay", "Shared tour planning allowance", 1950],
      ["Environmental fee", "Allowance; confirm actual fee", 150],
      ["Local evening rides", "Restaurants, Baywalk and mall", 500],
      ["Souvenirs and contingency", "Small purchases and unexpected expenses", 800],
      ["Return ground transport", "NAIA to Quezon City and final leg", 500]
    ],
    sources: [
      ["Department of Tourism Philippines", "https://philippines.travel/"],
      ["Puerto Princesa City Government", "https://puertoprincesa.ph/"],
      ["Puerto Princesa Underground River", "https://undergroundriver.puertoprincesa.ph/"]
    ]
  }
};

function getProfile(destination) {
  const key = Object.keys(destinations).find(k =>
    destination.toLowerCase().includes(k)
  );
  return key ? destinations[key] : null;
}

function createHotelCards(profile, nights) {
  return profile.hotels.map((hotel, index) => `
    <article class="hotel-card">
      <span class="eyebrow">${safe(hotel.category)}</span>
      <h4>${safe(hotel.name)}</h4>
      <p>${safe(hotel.address)}</p>
      <p>${safe(hotel.description)}</p>
      <p class="hotel-price">
        Indicative rate: ${peso(hotel.min)}–${peso(hotel.max)}/night
      </p>
      <p><strong>${nights}-night estimate:</strong>
        ${peso(hotel.min * nights)}–${peso(hotel.max * nights)}
      </p>
    </article>
  `).join("");
}

function createDaySections(profile, requestedDays) {
  let html = "";

  for (let i = 0; i < requestedDays; i++) {
    const day = profile.days[i % profile.days.length];

    html += `
      <section class="day-section">
        <div class="day-title">
          <h3>${i + 1}. DAY ${i + 1} — ${safe(day.title)}</h3>
          <p>Theme: ${safe(day.theme)}</p>
        </div>

        ${day.groups.map(group => `
          <h4 class="section-heading">${safe(group.heading)}</h4>
          <div class="table-wrap">
            <table class="itinerary-table">
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Step-by-step activity</th>
                  <th>Specific transportation</th>
                  <th>Estimated cost</th>
                </tr>
              </thead>
              <tbody>
                ${group.rows.map(row => `
                  <tr>
                    <td>${safe(row[0])}</td>
                    <td>${safe(row[1])}</td>
                    <td>${safe(row[2])}</td>
                    <td>${safe(row[3])}</td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        `).join("")}

        <p class="section-intro">
          Overnight: Stay at your selected accommodation.
          ${i === requestedDays - 1 ? "Check out according to your return travel schedule." : "Keep your evening flexible and prepare for the next day's activities."}
        </p>
      </section>
    `;
  }

  return html;
}

function createBudget(profile, pax, days, requestedBudget) {
  const base = profile.budget.map(item => ({
    category: item[0],
    description: item[1],
    cost: item[2]
  }));

  const originalTotal = base.reduce((sum, item) => sum + item.cost, 0);

  // Scale the example's 4-day budget for duration and group size.
  const scale = (days / 4) * pax;

  const rows = base.map(item => ({
    ...item,
    cost: Math.round(item.cost * scale)
  }));

  const total = rows.reduce((sum, item) => sum + item.cost, 0);
  const adjustedTotal = requestedBudget && requestedBudget > 0
    ? requestedBudget
    : total;

  return { rows, total: adjustedTotal, calculated: total, originalTotal };
}

function createGenericPlan(data) {
  const dayRows = [
    ["7:00–8:00 AM", "Breakfast near your accommodation.", "Walking or local transport", "₱100–₱200"],
    ["8:00–9:00 AM", "Travel to a major local attraction. Confirm the best route with your hotel or a licensed transport provider.", "Taxi, public transport or pre-arranged transfer", "Estimate locally"],
    ["9:00–11:30 AM", "Visit a named attraction selected after checking local tourism information and access conditions.", "Walking", "Confirm entrance fee"],
    ["11:30 AM–12:30 PM", "Travel to a restaurant near the next activity area.", "Local transport", "Estimate locally"],
    ["12:30–1:30 PM", "Lunch at a local restaurant. Check menu prices before ordering.", "Walking", "₱200–₱400"],
    ["1:30–3:30 PM", "Explore another nearby attraction or cultural site.", "Walking or local transport", "Confirm entrance fee"],
    ["3:30–5:00 PM", "Free time for rest, shopping or a relaxed café visit.", "Walking", "Optional"],
    ["5:00–6:30 PM", "Return to your accommodation and prepare for dinner.", "Local transport", "Estimate locally"],
    ["6:30–8:00 PM", "Dinner at a restaurant near your accommodation.", "Walking", "₱250–₱500"],
    ["8:00 PM onward", "Free time and rest. Prepare for the next day.", "Accommodation", "₱0"]
  ];

  let daysHtml = "";

  for (let day = 1; day <= data.days; day++) {
    daysHtml += `
      <section class="day-section">
        <div class="day-title">
          <h3>DAY ${day} — ${day === 1 ? "Arrival and local exploration" : day === data.days ? "Final day and departure" : "Destination exploration"}</h3>
          <p>Theme: Sightseeing, local food, free time and a balanced pace.</p>
        </div>

        <div class="table-wrap">
          <table class="itinerary-table">
            <thead>
              <tr>
                <th>Time</th>
                <th>Step-by-step activity</th>
                <th>Specific transportation</th>
                <th>Estimated cost</th>
              </tr>
            </thead>
            <tbody>
              ${dayRows.map(row => `
                <tr>${row.map(cell => `<td>${safe(cell)}</td>`).join("")}</tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </section>
    `;
  }

  return `
    <div class="trip-cover">
      <div class="trip-route">${safe(data.origin)} → ${safe(data.destination)}</div>
      <h2>${data.days} Days · ${Math.max(0, data.days - 1)} Nights</h2>
      <p><strong>Origin:</strong> ${safe(data.origin)}</p>
      <p><strong>Destination:</strong> ${safe(data.destination)}</p>
      <p><strong>Travelers:</strong> ${data.pax}</p>
      <p><strong>Travel style:</strong> ${safe(data.style)}</p>
      <p><strong>Travel dates:</strong> ${safe(data.dates || "Not provided")}</p>
      <p>This is a general planning template. Destination-specific hotel names, restaurant names, attraction details, route instructions and live costs have not been researched for this destination in this API-free version.</p>
    </div>

    <h3 class="section-heading">1. Recommended accommodation</h3>
    <p class="section-intro">Compare licensed accommodation near the destination center or the main activity area. Confirm the exact property, address, nightly rate and availability before booking.</p>
    <div class="recommendation">
      <strong>Accommodation planning recommendation</strong>
      <p>Choose one convenient base for the entire trip where practical. This reduces repeated luggage transfers and makes day trips easier.</p>
    </div>

    <h3 class="section-heading">2. Complete daily itinerary</h3>
    ${daysHtml}

    <h3 class="section-heading">3. Budget planning</h3>
    <p>Enter a budget to use it as your planning target. Actual destination costs require local research and supplier confirmation.</p>
    <div class="source-note">This general itinerary does not contain verified destination-specific prices. Do not treat its example costs as a travel quotation.</div>
  `;
}

function createPuertoPrincesaPlan(data, profile) {
  const nights = Math.max(0, data.days - 1);
  const budget = createBudget(profile, data.pax, data.days, data.budget);

  const recommendation = profile.hotels[0];
  const recommendedHotelTotal = recommendation.min * nights;

  const hotelSection = `
    <h3 class="section-heading">1. Recommended accommodations</h3>
    <p class="section-intro">
      I recommend staying in Puerto Princesa City for all ${nights} night(s), where practical.
      This keeps your luggage in one place and provides a base for city sightseeing,
      Underground River tours and Honda Bay island hopping.
    </p>

    <div class="hotel-grid">
      ${createHotelCards(profile, nights)}
    </div>

    <div class="recommendation">
      <strong>My recommendation</strong>
      <p>Consider ${safe(recommendation.name)} if you find a suitable private room within its indicative rate range. It is a budget-oriented starting point for comparing accommodation.</p>
      <p>Before booking, confirm private room and bathroom, air-conditioning, check-in times, breakfast, airport transfers, tour pickup coverage, taxes and cancellation policy.</p>
    </div>
  `;

  const budgetSection = `
    <h3 class="section-heading">6. Complete budget breakdown</h3>
    <p class="section-intro">Estimated ${data.pax === 1 ? "solo traveler" : "group"} budget · ${data.days} days · ${nights} nights</p>

    <div class="table-wrap">
      <table class="budget-table">
        <thead>
          <tr>
            <th>Category</th>
            <th>Expense</th>
            <th>Estimated cost</th>
          </tr>
        </thead>
        <tbody>
          ${budget.rows.map(item => `
            <tr>
              <td>${safe(item.category)}</td>
              <td>${safe(item.description)}</td>
              <td>${peso(item.cost)}</td>
            </tr>
          `).join("")}
          <tr class="budget-total">
            <td colspan="2">TOTAL ESTIMATED COST</td>
            <td>${peso(budget.total)}</td>
          </tr>
          <tr>
            <td colspan="2">Estimated cost per traveler</td>
            <td>${peso(budget.total / data.pax)}</td>
          </tr>
        </tbody>
      </table>
    </div>

    <div class="recommendation">
      <h3>Estimated total</h3>
      <div class="trip-route">${peso(budget.total)}</div>
      <p><strong>Suggested amount to prepare:</strong> ${peso(Math.ceil(budget.total * 1.1 / 500) * 500)}</p>
      <p>This is a scaled planning estimate based on the built-in four-day sample. It is not a live quotation. The budget target you entered is shown as a planning target and does not guarantee that the trip can be completed at that amount.</p>
    </div>
  `;

  return `
    <div class="trip-cover">
      <div class="trip-route">${safe(data.origin)} → ${safe(profile.name)}</div>
      <h2>${data.days} Days · ${nights} Nights</h2>
      <p><strong>Origin:</strong> ${safe(data.origin)}</p>
      <p><strong>Destination:</strong> ${safe(profile.name)}</p>
      <p><strong>Travelers:</strong> ${data.pax} ${data.pax === 1 ? "adult" : "travelers"}</p>
      <p><strong>Travel style:</strong> ${safe(data.style)}</p>
      <p><strong>Travel dates:</strong> ${safe(data.dates || "Not provided")}</p>
      <p><strong>Budget:</strong> ${data.budget ? peso(data.budget) + " target" : "Suggested estimate provided below"}</p>
      <p>This itinerary includes accommodation suggestions, named attractions, restaurants, transportation planning, free time, detailed daily schedules and an itemized budget.</p>
      <p>No bookings have been made. Hotel rates, flight schedules, fares, tour availability and opening times require confirmation.</p>
    </div>

    ${hotelSection}

    <h3 class="section-heading">2. Complete day-by-day itinerary</h3>
    ${createDaySections(profile, data.days)}

    ${budgetSection}

    <h3 class="section-heading">7. Booking checklist</h3>
    <ul class="checklist">
      <li>Choose your travel dates and book round-trip flights or other intercity transport.</li>
      <li>Reserve accommodation for ${nights} night(s).</li>
      <li>Confirm airport transfers and pickup arrangements.</li>
      <li>Confirm Underground River tour permits, schedule and inclusions.</li>
      <li>Confirm Honda Bay tour route, fees, lunch and equipment inclusions.</li>
      <li>Check restaurant opening days and reservation requirements.</li>
      <li>Confirm flight terminal, baggage allowance and check-in requirements.</li>
      <li>Check weather, sea conditions and tour cancellation policies.</li>
      <li>Prepare cash for local transport, entrance fees and small purchases.</li>
      <li>Save accommodation and tour confirmations offline.</li>
    </ul>

    <h3 class="section-heading">8. Travel information and reference links</h3>
    <ul class="checklist">
      ${profile.sources.map(source => `
        <li><a href="${source[1]}" target="_blank" rel="noopener">${safe(source[0])}</a></li>
      `).join("")}
    </ul>

    <div class="source-note">
      These are useful starting points for checking official information. The current contents of these sites have not been fetched or verified by this API-free planner. All sample hotel rates, tour prices and transport costs must be confirmed with providers.
    </div>

    <h3 class="section-heading">Final recommendation</h3>
    <p>Use this itinerary as a planning guide, then confirm the actual flights, accommodation, tour inclusions and local transportation before paying. Keep a contingency amount for fare changes, weather-related adjustments and unexpected expenses.</p>
  `;
}

function generateItinerary(data) {
  const profile = getProfile(data.destination);

  if (profile) {
    return createPuertoPrincesaPlan(data, profile);
  }

  return createGenericPlan(data);
}

$("themeToggle").addEventListener("click", () => {
  document.documentElement.classList.toggle("light");

  const isLight = document.documentElement.classList.contains("light");

  localStorage.setItem("tripease-theme", isLight ? "light" : "dark");
  $("themeToggle").textContent = isLight ? "☾ Dark mode" : "☀ Light mode";
});

if (localStorage.getItem("tripease-theme") === "light") {
  document.documentElement.classList.add("light");
  $("themeToggle").textContent = "☾ Dark mode";
}

$("tripForm").addEventListener("submit", event => {
  event.preventDefault();

  const data = {
    origin: $("origin").value.trim(),
    destination: $("destination").value.trim(),
    days: Number($("days").value),
    pax: Number($("travelers").value),
    budget: Number($("budget").value) || null,
    dates: $("dates").value.trim(),
    style: $("style").value,
    preferences: $("preferences").value.trim()
  };

  if (!data.origin || !data.destination) {
    alert("Please enter your origin and destination.");
    return;
  }

  if (!Number.isInteger(data.days) || data.days < 1 || data.days > 14) {
    alert("Please enter a trip duration from 1 to 14 days.");
    return;
  }

  if (!Number.isInteger(data.pax) || data.pax < 1 || data.pax > 20) {
    alert("Please enter between 1 and 20 travelers.");
    return;
  }

  $("generateBtn").disabled = true;
  $("generateBtn").textContent = "Preparing itinerary...";
  $("resultPanel").classList.add("hidden");
  $("loadingPanel").classList.remove("hidden");

  // Local generation only. No API calls are made.
  setTimeout(() => {
    try {
      const html = generateItinerary(data);

      $("itineraryOutput").innerHTML = html;
      $("resultHeading").textContent = "TripEase Complete Travel Itinerary";
      $("resultSubtitle").textContent =
        `${data.origin} → ${data.destination} · ${data.days} days · ${data.pax} traveler(s)`;

      latestText = $("itineraryOutput").innerText;

      $("loadingPanel").classList.add("hidden");
      $("resultPanel").classList.remove("hidden");

      $("generateBtn").disabled = false;
      $("generateBtn").innerHTML = 'Generate complete travel itinerary <span>↗</span>';

      $("resultPanel").scrollIntoView({ behavior: "smooth" });
    } catch (error) {
      console.error(error);
      $("loadingPanel").classList.add("hidden");
      $("generateBtn").disabled = false;
      $("generateBtn").innerHTML = 'Generate complete travel itinerary <span>↗</span>';
      alert("Something went wrong while preparing the itinerary.");
    }
  }, 350);
});

$("copyBtn").addEventListener("click", async () => {
  if (!latestText) return;

  try {
    await navigator.clipboard.writeText(latestText);
    $("copyBtn").textContent = "Copied ✓";

    setTimeout(() => {
      $("copyBtn").textContent = "Copy itinerary";
    }, 1500);
  } catch {
    alert("Your browser could not copy the itinerary. Please select and copy the text manually.");
  }
});

$("pdfBtn").addEventListener("click", () => {
  window.print();
});
