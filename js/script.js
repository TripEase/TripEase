
"use strict";

/* =========================================
   TRIPEASE - API-FREE ITINERARY GENERATOR
   ========================================= */

const $ = id => document.getElementById(id);

let latestItinerary = "";
let latestPlainText = "";

/* =========================================
   DESTINATION DATABASE
   Add more destinations to this object.
   Prices are planning estimates, not live quotes.
   ========================================= */

const DESTINATIONS = {

  "puerto princesa": {
    name: "Puerto Princesa City, Palawan",

    hotels: [
      {
        name: "Go Hotels Puerto Princesa",
        location: "North Road, Barangay San Manuel",
        category: "Budget recommendation",
        description: "Practical branded budget hotel option. Consider it if you want to save on accommodation and spend more on excursions.",
        low: 1450,
        high: 2200
      },
      {
        name: "Fersal Hotel Puerto Princesa",
        location: "Rizal Avenue, Puerto Princesa",
        category: "City-center alternative",
        description: "A downtown location useful for accessing restaurants and city-center landmarks.",
        low: 1800,
        high: 2800
      },
      {
        name: "Canvas Boutique Hotel",
        location: "North Highway, San Miguel",
        category: "Comfort upgrade",
        description: "A design-oriented hotel for travelers looking for a more comfortable stay and airport-side convenience.",
        low: 3000,
        high: 4500
      },
      {
        name: "Best Western Plus The Ivywall Hotel",
        location: "Rizal Avenue Extension",
        category: "Full-service hotel",
        description: "A full-service hotel choice for travelers prioritizing comfort, amenities and central access.",
        low: 4000,
        high: 5500
      }
    ],

    recommendedHotel: 0,

    restaurants: [
      {
        name: "Kinabuchs Grill and Bar",
        location: "Rizal Avenue",
        meal: "Lunch",
        low: 250,
        high: 450
      },
      {
        name: "KaLui Restaurant",
        location: "369 Rizal Avenue",
        meal: "Dinner",
        low: 400,
        high: 700
      },
      {
        name: "Badjao Seafront Restaurant",
        location: "Abueg Street",
        meal: "Dinner",
        low: 350,
        high: 650
      },
      {
        name: "Gerry's Grill",
        location: "SM City Puerto Princesa",
        meal: "Dinner",
        low: 300,
        high: 500
      }
    ],

    cityTour: {
      name: "Puerto Princesa city tour",
      low: 600,
      high: 1000
    },

    undergroundRiver: {
      name: "Puerto Princesa Underground River shared tour",
      low: 2200,
      high: 2800
    },

    hondaBay: {
      name: "Honda Bay shared island-hopping tour",
      low: 1800,
      high: 2300
    },

    environmentalFee: 150,

    days: [
      {
        title: "Quezon City to Puerto Princesa",
        theme: "Travel, check in, explore Puerto Princesa's city attractions, enjoy local food and have a relaxing evening.",
        periods: [
          {
            heading: "Morning — Home, airport and flight",
            rows: [
              ["3:15 AM", "Wake up, shower, dress and check your identification, flight booking, luggage, phone, charger and wallet.", "At home", "₱0"],
              ["3:35 AM", "Leave your home and walk to the nearest safe pickup point on the main road.", "Walking", "₱0"],
              ["3:45 AM", "Travel to an accessible main road or pickup point.", "Tricycle", "₱50–₱150"],
              ["4:00 AM", "Travel to Ninoy Aquino International Airport. Confirm the terminal using your airline booking.", "GrabCar or metered taxi", "₱350–₱700"],
              ["5:00 AM", "Enter the airport and locate your airline check-in counter.", "Walking", "₱0"],
              ["5:00–6:00 AM", "Check in, drop baggage, pass security and buy breakfast or water.", "Walking", "₱150–₱250"],
              ["6:30–8:00 AM", "Board your domestic flight from Manila (MNL) to Puerto Princesa (PPS). Compare Cebu Pacific, Philippine Airlines and AirAsia Philippines.", "Airplane", "₱2,000–₱5,000"],
              ["8:00–8:45 AM", "Arrive, collect baggage and exit the arrivals area.", "Walking", "₱0"],
              ["8:45–9:15 AM", "Travel to your hotel. Ask about the hotel's shuttle or arrange an agreed-fare tricycle or taxi.", "Tricycle or taxi", "₱100–₱250"],
              ["9:15–9:45 AM", "Leave luggage at reception if your room is not ready. Confirm check-in and tour pickup arrangements.", "Walking", "Usually free"]
            ]
          },
          {
            heading: "Late morning — Historic downtown",
            rows: [
              ["10:00–10:40 AM", "Visit Immaculate Conception Cathedral. Explore the grounds and take respectful photographs.", "Tricycle, then walking", "Free"],
              ["10:40–10:50 AM", "Walk to Plaza Cuartel.", "Walking", "Free"],
              ["10:50–11:30 AM", "Visit Plaza Cuartel, a historic memorial site. Read the memorial information and explore the landscaped area. Verify public access.", "Walking", "Free"],
              ["11:30 AM–12:30 PM", "Have lunch at Kinabuchs Grill and Bar on Rizal Avenue. Check menu prices before ordering.", "Walking or tricycle", "₱250–₱450"]
            ]
          },
          {
            heading: "Afternoon — Named city attractions",
            rows: [
              ["12:30–1:00 PM", "Meet your booked city-tour driver or proceed to the confirmed pickup point.", "Tour vehicle or tricycle", "Included or local fare"],
              ["1:00–2:00 PM", "Explore Palawan Wildlife Rescue and Conservation Center (Crocodile Farm) in Irawan. Follow visitor paths and observe wildlife.", "Shared city-tour van", "₱40–₱150 entrance allowance"],
              ["2:00–2:30 PM", "Transfer to Mitra's Ranch in Sta. Monica.", "Same tour van", "Included in tour"],
              ["2:30–3:15 PM", "Enjoy the viewpoint, take photographs and relax. Optional activities may cost extra.", "Walking", "Free"],
              ["3:15–3:30 PM", "Transfer to Baker's Hill.", "Same tour van", "Included in tour"],
              ["3:30–4:15 PM", "Explore the gardens, browse the bakery and purchase pastries if desired.", "Walking", "Free entry; purchases extra"],
              ["4:15–5:00 PM", "Return to your hotel.", "Tour van or tricycle", "Included or ₱100–₱250"],
              ["5:00–6:00 PM", "Check in, shower, unpack, charge devices and take a nap.", "Hotel", "₱0"]
            ]
          },
          {
            heading: "Evening — Dinner, waterfront and free time",
            rows: [
              ["6:00–7:15 PM", "Have dinner at KaLui Restaurant, 369 Rizal Avenue. Check opening days and reserve ahead.", "Walking or tricycle", "₱400–₱700"],
              ["7:15–7:35 PM", "Travel to Puerto Princesa City Baywalk Park.", "Tricycle", "₱50–₱150"],
              ["7:35–8:15 PM", "Stroll along the waterfront, take photographs and relax.", "Walking", "Free"],
              ["8:15–8:45 PM", "Return to your hotel.", "Tricycle or walking if nearby", "₱50–₱150"],
              ["8:45 PM onward", "Free time. Prepare your Underground River day bag and sleep early.", "Hotel", "₱0"]
            ]
          }
        ],
        overnight: "Go Hotels Puerto Princesa or your selected accommodation."
      },

      {
        title: "Puerto Princesa Underground River",
        theme: "Nature, limestone cave formations, rainforest and guided underground river exploration.",
        periods: [
          {
            heading: "Morning — Hotel pickup and Sabang transfer",
            rows: [
              ["5:30 AM", "Wake up, dress and prepare identification, water, sunscreen, cash, waterproof pouch and a small towel.", "Hotel", "₱0"],
              ["6:00 AM", "Eat breakfast at the hotel or a nearby bakery. Confirm whether breakfast is included.", "Walking", "₱100–₱200"],
              ["6:30 AM", "Be ready in the lobby for your prebooked pickup.", "Shared tour van", "Included in tour"],
              ["6:30–9:00 AM", "Travel toward Sabang along Puerto Princesa North Road. Allow for multiple hotel pickups and traffic.", "Air-conditioned shared van", "Included"],
              ["9:00–9:30 AM", "Follow your guide through registration and permit procedures. Keep identification available.", "Walking", "Confirm package inclusion"],
              ["9:30–10:00 AM", "Board the authorized motorized boat to the park entrance. Wear your life vest and follow safety instructions.", "Motorized outrigger boat", "Included"],
              ["10:00–11:15 AM", "Take the guided paddle boat tour inside Puerto Princesa Subterranean River National Park. Listen to the guide and observe cave formations.", "Guided paddle boat", "Included in tour"],
              ["11:15–11:45 AM", "Return to Sabang.", "Motorized boat", "Included"],
              ["11:45 AM–12:45 PM", "Have lunch at the tour's designated restaurant or buffet. Confirm meal inclusions before booking.", "Walking", "Included or ₱200–₱350"]
            ]
          },
          {
            heading: "Afternoon — Optional mangroves and return",
            rows: [
              ["12:45–1:30 PM", "Optional Sabang Mangrove Paddle Boat Tour. If available and you have energy, take a guided mangrove ride; otherwise enjoy free time in Sabang.", "Paddle boat or walking", "₱200–₱350 optional"],
              ["1:30–2:00 PM", "Meet your group at the designated pickup point.", "Walking", "₱0"],
              ["2:00–4:30 PM", "Return to Puerto Princesa.", "Shared van", "Included"],
              ["4:30–6:00 PM", "Rest at the hotel, shower, nap, charge devices and enjoy free time.", "Hotel", "₱0"]
            ]
          },
          {
            heading: "Evening — Dinner and rest",
            rows: [
              ["6:00–6:30 PM", "Travel to Badjao Seafront Restaurant on Abueg Street.", "Tricycle", "₱100–₱200"],
              ["6:30–7:45 PM", "Enjoy a local seafood or Filipino meal. Check menu prices and availability.", "Walking", "₱350–₱650"],
              ["7:45–8:15 PM", "Return to your hotel.", "Tricycle", "₱100–₱200"],
              ["8:15 PM onward", "Free time. Prepare beachwear, towel, sunscreen and water for Honda Bay.", "Hotel", "₱0"]
            ]
          }
        ],
        overnight: "Same hotel, night 2."
      },

      {
        title: "Honda Bay Island Hopping",
        theme: "Beaches, swimming, island exploration, snorkeling and relaxed leisure.",
        periods: [
          {
            heading: "Morning — Sta. Lourdes Wharf and islands",
            rows: [
              ["6:00 AM", "Wake up, shower and wear swimwear under comfortable clothes. Pack a towel, dry clothes, sunscreen, water, waterproof pouch and cash.", "Hotel", "₱0"],
              ["6:30 AM", "Have breakfast.", "Hotel or bakery", "₱100–₱200"],
              ["7:00 AM", "Wait for your confirmed hotel pickup.", "Shared tour van", "Included"],
              ["7:00–8:00 AM", "Travel to Sta. Lourdes Wharf, Honda Bay.", "Shared van", "Included"],
              ["8:00–8:30 AM", "Register, listen to the safety briefing, wear your life vest and board the boat.", "Walking", "Confirm package inclusion"],
              ["8:30–9:00 AM", "Boat ride to Luli Island.", "Motorized island-hopping boat", "Included"],
              ["9:00–10:00 AM", "Explore Luli Island. Take photographs, enjoy the scenery and swim only in designated safe areas.", "Walking and swimming", "Package inclusion"],
              ["10:00–10:30 AM", "Transfer to Cowrie Island.", "Motorized boat", "Included"],
              ["10:30 AM–12:00 PM", "Visit Cowrie Island. Relax, swim, take photographs or sit in a shaded area.", "Walking and swimming", "Package inclusion"]
            ]
          },
          {
            heading: "Lunch and afternoon island stops",
            rows: [
              ["12:00–1:00 PM", "Have the included picnic or buffet lunch, or buy food at the designated island stop. Verify meal inclusion.", "Walking", "Included or ₱250–₱350"],
              ["1:00–2:00 PM", "Visit Pambato Reef or Starfish Island, depending on the operator's route, sea conditions and availability. Snorkeling is optional.", "Motorized boat", "Package; gear may cost extra"],
              ["2:00–2:30 PM", "Return to Sta. Lourdes Wharf.", "Motorized boat", "Included"],
              ["2:30–3:30 PM", "Transfer back to the hotel.", "Shared van", "Included"],
              ["3:30–5:30 PM", "Free time: shower, change into dry clothes, nap, relax, enjoy hotel amenities or rest.", "Hotel", "₱0"]
            ]
          },
          {
            heading: "Evening — Dinner and shopping",
            rows: [
              ["6:00–6:30 PM", "Travel to SM City Puerto Princesa.", "Tricycle", "₱100–₱200"],
              ["6:30–7:30 PM", "Have dinner at Gerry's Grill, SM City Puerto Princesa.", "Walking", "₱300–₱500"],
              ["7:30–8:30 PM", "Browse the mall, buy souvenirs or necessities, or enjoy a drink.", "Walking", "Optional"],
              ["8:30–9:00 PM", "Return to your accommodation.", "Tricycle", "₱100–₱200"],
              ["9:00 PM onward", "Pack, confirm airport transfer and check your flight time. Enjoy your last evening.", "Hotel", "₱0"]
            ]
          }
        ],
        overnight: "Same hotel, night 3."
      },

      {
        title: "Puerto Princesa to Quezon City",
        theme: "Breakfast, hotel checkout, airport transfer and return journey home.",
        periods: [
          {
            heading: "Morning — Hotel checkout and airport",
            rows: [
              ["7:00 AM", "Wake up, shower and check your belongings.", "Hotel", "₱0"],
              ["7:30–8:00 AM", "Have breakfast.", "Hotel or nearby bakery", "₱100–₱200"],
              ["8:00–8:30 AM", "Pack, inspect your room, settle incidental charges and check out.", "Walking", "₱0"],
              ["8:30–9:00 AM", "Travel to Puerto Princesa International Airport.", "Hotel shuttle, tricycle or taxi", "₱100–₱250"],
              ["9:00–10:30 AM", "Check in, drop baggage, pass security and wait at the boarding gate.", "Walking", "₱0"],
              ["Scheduled flight", "Fly from Puerto Princesa (PPS) to Manila (MNL). Select an actual suitable flight.", "Domestic airplane", "₱2,000–₱5,000"],
              ["After landing", "Collect baggage and head to the authorized pickup area.", "Walking", "₱0"]
            ]
          },
          {
            heading: "Return journey — Manila to Quezon City",
            rows: [
              ["After arrival", "Travel from NAIA to Quezon City. Allow additional time for Manila traffic.", "GrabCar or taxi", "₱350–₱700"],
              ["Final leg", "Take a tricycle from a convenient drop-off point or walk the last stretch to your home.", "Tricycle or walking", "₱50–₱150"],
              ["Afternoon", "Arrive home, unpack and rest after your trip.", "At home", "₱0"]
            ]
          }
        ],
        overnight: "Trip completed. Return to your home."
      }
    ]
  },

  "cebu": {
    name: "Cebu, Philippines",
    hotels: [
      { name: "Budget hotel in Cebu City", location: "Cebu City", category: "Budget option", description: "Look for a private room near the city center and public transport.", low: 1500, high: 2500 },
      { name: "Midrange Cebu City hotel", location: "Cebu City", category: "Comfort option", description: "A convenient base for heritage attractions and restaurants.", low: 2500, high: 4000 },
      { name: "Mactan resort", location: "Mactan Island", category: "Resort option", description: "Consider this if beach access and resort amenities are priorities.", low: 3500, high: 6500 }
    ],
    recommendedHotel: 0,
    restaurants: [
      { name: "Local Cebu lechon restaurant", location: "Cebu City", low: 250, high: 500 },
      { name: "Filipino restaurant in the city center", location: "Cebu City", low: 200, high: 450 },
      { name: "Local café", location: "Cebu City", low: 150, high: 350 }
    ],
    places: [
      ["Magellan's Cross", "Historic landmark"],
      ["Basilica Minore del Santo Niño", "Historic religious site"],
      ["Fort San Pedro", "Heritage fort"],
      ["Cebu Taoist Temple", "Temple and viewpoint"],
      ["Temple of Leah", "Architectural attraction"],
      ["Sirao Flower Garden", "Flower garden"],
      ["Mactan", "Coastal area and marine activities"]
    ]
  },

  "bohol": {
    name: "Bohol, Philippines",
    hotels: [
      { name: "Tagbilaran city hotel", location: "Tagbilaran City", category: "Budget option", description: "Convenient for town services and transport connections.", low: 1400, high: 2500 },
      { name: "Panglao guesthouse", location: "Panglao", category: "Comfort option", description: "A practical base for beach activities and island excursions.", low: 1800, high: 3200 },
      { name: "Panglao beachfront resort", location: "Panglao", category: "Resort option", description: "A more comfortable stay near the beach.", low: 3500, high: 6500 }
    ],
    recommendedHotel: 1,
    restaurants: [
      { name: "Loboc-area Filipino restaurant", location: "Loboc", low: 200, high: 450 },
      { name: "Panglao seafood restaurant", location: "Panglao", low: 300, high: 650 },
      { name: "Local café", location: "Panglao", low: 150, high: 350 }
    ],
    places: [
      ["Chocolate Hills viewing area", "Landscape viewpoint"],
      ["Philippine Tarsier Sanctuary", "Wildlife conservation visit"],
      ["Loboc River", "River scenery and activities"],
      ["Baclayon Church", "Heritage church"],
      ["Alona Beach", "Beachfront area"],
      ["Hinagdanan Cave", "Limestone cave"]
    ]
  },

  "boracay": {
    name: "Boracay, Philippines",
    hotels: [
      { name: "Station 2 budget accommodation", location: "Station 2, Boracay", category: "Budget option", description: "Look for a private room within walking distance of the main beach.", low: 1800, high: 3000 },
      { name: "Midrange hotel near White Beach", location: "Boracay", category: "Comfort option", description: "A convenient option for beach access and dining.", low: 3000, high: 5000 },
      { name: "Station 1 beachfront resort", location: "Station 1, Boracay", category: "Comfort upgrade", description: "A more relaxed beachfront stay.", low: 5000, high: 9000 }
    ],
    recommendedHotel: 0,
    restaurants: [
      { name: "Local Filipino restaurant", location: "D'Mall area", low: 250, high: 500 },
      { name: "Beach-area seafood restaurant", location: "White Beach", low: 350, high: 750 },
      { name: "Casual café", location: "Boracay", low: 180, high: 350 }
    ],
    places: [
      ["White Beach", "Beach and sunset"],
      ["D'Mall", "Shopping and dining"],
      ["Bulabog Beach", "Watersports area"],
      ["Puka Shell Beach", "Scenic beach"],
      ["Willy's Rock", "Shoreline landmark"],
      ["Mount Luho", "Island viewpoint"],
      ["Diniwid Beach", "Quieter beach area"]
    ]
  },

  "siargao": {
    name: "Siargao, Philippines",
    hotels: [
      { name: "General Luna guesthouse", location: "General Luna", category: "Budget option", description: "A convenient base near restaurants and local services.", low: 1500, high: 2600 },
      { name: "Midrange boutique hotel", location: "General Luna", category: "Comfort option", description: "Consider a private room with air-conditioning and convenient transport access.", low: 2500, high: 4500 },
      { name: "Siargao resort accommodation", location: "General Luna area", category: "Resort option", description: "A more comfortable option for a relaxed island stay.", low: 4000, high: 7500 }
    ],
    recommendedHotel: 0,
    restaurants: [
      { name: "General Luna Filipino restaurant", location: "General Luna", low: 200, high: 450 },
      { name: "Seafood restaurant", location: "General Luna", low: 300, high: 650 },
      { name: "Local café", location: "General Luna", low: 180, high: 350 }
    ],
    places: [
      ["Cloud 9", "Surfing area and boardwalk"],
      ["General Luna", "Town center and dining"],
      ["Magpupungko Rock Pools", "Natural tidal pools; tide-dependent"],
      ["Sugba Lagoon", "Lagoon excursion; access and conditions vary"],
      ["Naked Island", "Sandbar excursion"],
      ["Daku Island", "Island excursion"],
      ["Coconut Road", "Scenic palm-lined road"]
    ]
  }
};

/* =========================================
   GENERAL HELPERS
   ========================================= */

function peso(number) {
  return "₱" + Math.round(number).toLocaleString("en-PH");
}

function safe(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function findDestination(destination) {
  const input = destination.toLowerCase();

  const key = Object.keys(DESTINATIONS).find(item =>
    input.includes(item)
  );

  return key ? DESTINATIONS[key] : null;
}

function formatRange(low, high) {
  return `${peso(low)}–${peso(high)}`;
}

function average(low, high) {
  return (low + high) / 2;
}

function calculateNights(days) {
  return Math.max(0, days - 1);
}

/* =========================================
   HOTEL SECTION
   ========================================= */

function renderHotels(profile, nights) {
  if (!profile.hotels || !profile.hotels.length) {
    return `
      <div class="recommendation">
        No destination-specific hotel list is available in the built-in database yet.
        Look for a private room in the destination center, near transport and restaurants.
        Confirm the final quotation directly with the property.
      </div>
    `;
  }

  const cards = profile.hotels.map((hotel, index) => {
    const lowTotal = hotel.low * nights;
    const highTotal = hotel.high * nights;

    return `
      <div class="hotel-card">
        <h4>${safe(hotel.name)}</h4>
        <p><strong>${safe(hotel.category)}</strong></p>
        <p>${safe(hotel.location)}</p>
        <p>${safe(hotel.description)}</p>
        <p class="hotel-price">Indicative rate: ${formatRange(hotel.low, hotel.high)}/night</p>
        <p><strong>${nights}-night estimate: ${formatRange(lowTotal, highTotal)}</strong></p>
      </div>
    `;
  }).join("");

  const recommended = profile.hotels[profile.recommendedHotel || 0];

  return `
    ${cards}

    <div class="recommendation">
      <strong>My recommendation</strong>
      <p>Consider ${safe(recommended.name)} if its actual room rate, location and amenities match your needs.</p>
      <p>Before booking, confirm private room and bathroom, air-conditioning, check-in/check-out times, breakfast, airport transfer, tour pickup coverage, taxes and cancellation policy.</p>
    </div>
  `;
}

/* =========================================
   DAILY TABLE SECTION
   ========================================= */

function renderDay(day, index, profile) {
  if (day.periods) {
    return `
      <section class="day-section">
        <div class="day-heading">
          <h3>${index + 1}. DAY ${index + 1} — ${safe(day.title)}</h3>
          <p><strong>Theme:</strong> ${safe(day.theme)}</p>
        </div>

        ${day.periods.map(period => `
          <h4>${safe(period.heading)}</h4>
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
                ${period.rows.map(row => `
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

        <p><strong>Overnight:</strong> ${safe(day.overnight)}</p>
      </section>
    `;
  }

  return renderGenericDay(day, index, profile);
}

/* =========================================
   GENERIC DAILY SCHEDULE
   Used when a destination has places but
   does not yet have a full detailed itinerary.
   ========================================= */

function renderGenericDay(day, index, profile) {
  const places = profile.places || [];
  const restaurants = profile.restaurants || [];

  const place1 = places[(index * 2) % places.length] ||
    ["Local attraction", "Visit a suitable local attraction."];
  const place2 = places[(index * 2 + 1) % places.length] ||
    ["Nearby point of interest", "Explore the destination center."];

  const restaurant1 = restaurants[index % restaurants.length] ||
    { name: "Local restaurant", location: "Destination center", low: 200, high: 450 };

  const restaurant2 = restaurants[(index + 1) % restaurants.length] ||
    { name: "Local café", location: "Destination center", low: 150, high: 350 };

  const rows = [
    ["7:00–8:00 AM", "Wake up, shower, get dressed and prepare your day bag. Check the weather and planned activities.", "Accommodation", "₱0"],
    ["8:00–9:00 AM", "Have breakfast and prepare for the first activity.", "Walking", "₱100–₱200"],
    ["9:00–9:45 AM", `Travel to ${place1[0]}. Confirm the route and fare with your hotel or licensed local transport provider.`, "Taxi, tricycle or local transport", "Confirm locally"],
    ["9:45–11:30 AM", `Visit ${place1[0]}. ${place1[1]}. Allow time for photographs, exploration and breaks.`, "Walking", "Verify entrance fee"],
    ["11:30 AM–12:15 PM", "Travel toward the lunch area. Choose a restaurant near the afternoon activity to reduce backtracking.", "Local transport", "Confirm locally"],
    ["12:15–1:30 PM", `Lunch at ${restaurant1.name}, ${restaurant1.location}.`, "Walking", formatRange(restaurant1.low, restaurant1.high)],
    ["1:30–2:00 PM", `Transfer to ${place2[0]}.`, "Local transport", "Confirm locally"],
    ["2:00–3:30 PM", `Explore ${place2[0]}. ${place2[1]}`, "Walking", "Verify entrance fee"],
    ["3:30–5:00 PM", "Free time. Return to your accommodation, rest, enjoy the surroundings or choose an optional activity.", "Local transport or walking", "Optional"],
    ["5:00–6:30 PM", "Freshen up and enjoy a relaxed evening. Avoid scheduling another distant attraction.", "Accommodation", "₱0"],
    ["6:30–8:00 PM", `Dinner at ${restaurant2.name}, ${restaurant2.location}. Check menu prices and opening hours.`, "Local transport", formatRange(restaurant2.low, restaurant2.high)],
    ["8:00 PM onward", "Return to your accommodation. Enjoy free time, prepare for tomorrow and rest.", "Walking or local transport", "Confirm locally"]
  ];

  return `
    <section class="day-section">
      <div class="day-heading">
        <h3>${index + 1}. DAY ${index + 1} — ${safe(day.title)}</h3>
        <p><strong>Theme:</strong> ${safe(day.theme)}</p>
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
            ${rows.map(row => `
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

      <p><strong>Overnight:</strong> Your selected accommodation in ${safe(profile.name)}.</p>
    </section>
  `;
}

/* =========================================
   GENERIC DESTINATION PROFILE
   ========================================= */

function createFallbackProfile(destination) {
  return {
    name: destination,
    hotels: [],
    restaurants: [
      { name: "Local Filipino restaurant", location: destination, low: 200, high: 450 },
      { name: "Local café", location: destination, low: 150, high: 350 }
    ],
    places: [
      ["Destination town center", "Explore the central district and visitor information area."],
      ["Local cultural attraction", "Explore local history and culture. Confirm visitor access."],
      ["Nature or scenic attraction", "Choose an established nature attraction and confirm access conditions."]
    ]
  };
}

/* =========================================
   BUDGET CALCULATOR
   ========================================= */

function calculateBudget(data, profile) {
  const days = data.days;
  const pax = data.travelers;
  const nights = calculateNights(days);

  const hotel = profile.hotels?.[profile.recommendedHotel || 0];

  const hotelLow = hotel ? hotel.low * nights : 1500 * nights;
  const hotelHigh = hotel ? hotel.high * nights : 3000 * nights;

  let airfareLow = 0;
  let airfareHigh = 0;
  let localLow = 0;
  let localHigh = 0;
  let foodLow = 0;
  let foodHigh = 0;
  let activitiesLow = 0;
  let activitiesHigh = 0;

  if (profile.name.toLowerCase().includes("puerto princesa")) {
    airfareLow = 4000;
    airfareHigh = 10000;
    localLow = 1000;
    localHigh = 1800;
    foodLow = 1600 * days;
    foodHigh = 2300 * days;
    activitiesLow = 5100;
    activitiesHigh = 6500;
  } else {
    airfareLow = 0;
    airfareHigh = 0;
    localLow = 300 * days;
    localHigh = 700 * days;
    foodLow = 500 * days;
    foodHigh = 1000 * days;
    activitiesLow = 500 * days;
    activitiesHigh = 1500 * days;
  }

  const contingencyLow = Math.round(
    (hotelLow + foodLow + localLow + activitiesLow) * .10
  );

  const contingencyHigh = Math.round(
    (hotelHigh + foodHigh + localHigh + activitiesHigh) * .15
  );

  const totalLow = (hotelLow + foodLow + localLow + activitiesLow +
    airfareLow + contingencyLow) * pax;

  const totalHigh = (hotelHigh + foodHigh + localHigh + activitiesHigh +
    airfareHigh + contingencyHigh) * pax;

  return {
    hotelLow: hotelLow * pax,
    hotelHigh: hotelHigh * pax,
    airfareLow: airfareLow * pax,
    airfareHigh: airfareHigh * pax,
    localLow: localLow * pax,
    localHigh: localHigh * pax,
    foodLow: foodLow * pax,
    foodHigh: foodHigh * pax,
    activitiesLow: activitiesLow * pax,
    activitiesHigh: activitiesHigh * pax,
    contingencyLow: contingencyLow * pax,
    contingencyHigh: contingencyHigh * pax,
    totalLow,
    totalHigh,
    perPersonLow: totalLow / pax,
    perPersonHigh: totalHigh / pax
  };
}

function renderBudget(budget, data) {
  const rows = [
    ["Airfare / intercity transportation", budget.airfareLow, budget.airfareHigh],
    ["Accommodation", budget.hotelLow, budget.hotelHigh],
    ["Food and drinks", budget.foodLow, budget.foodHigh],
    ["Local transportation", budget.localLow, budget.localHigh],
    ["Activities and entrance estimates", budget.activitiesLow, budget.activitiesHigh],
    ["Contingency allowance", budget.contingencyLow, budget.contingencyHigh]
  ];

  return `
    <section class="itinerary-section">
      <h3>6. Complete budget breakdown</h3>
      <p><strong>Estimated ${data.travelers}-traveler budget</strong></p>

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
            ${rows.map(row => `
              <tr>
                <td>${safe(row[0])}</td>
                <td>Estimated trip expenses</td>
                <td>${formatRange(row[1], row[2])}</td>
              </tr>
            `).join("")}
            <tr class="budget-total">
              <td colspan="2">TOTAL ESTIMATED COST</td>
              <td>${formatRange(budget.totalLow, budget.totalHigh)}</td>
            </tr>
            <tr>
              <td colspan="2">Estimated cost per traveler</td>
              <td>${formatRange(budget.perPersonLow, budget.perPersonHigh)}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="summary-grid">
        <div class="summary-box">
          <small>Estimated low budget</small>
          <strong>${peso(budget.totalLow)}</strong>
        </div>
        <div class="summary-box">
          <small>Estimated high budget</small>
          <strong>${peso(budget.totalHigh)}</strong>
        </div>
        <div class="summary-box">
          <small>Travelers</small>
          <strong>${data.travelers}</strong>
        </div>
      </div>

      <p class="muted">For destinations other than the built-in Puerto Princesa sample, intercity fares and activity costs are broad planning allowances. Actual costs depend on the origin, dates, operator, accommodation and selected activities.</p>
    </section>
  `;
}

/* =========================================
   MAIN ITINERARY GENERATOR
   ========================================= */

function generateItinerary(data) {
  const matchedProfile = findDestination(data.destination);
  const profile = matchedProfile
    ? DESTINATIONS[matchedProfile]
    : createFallbackProfile(data.destination);

  const nights = calculateNights(data.days);
  const budget = calculateBudget(data, profile);

  const dailyData = [];

  for (let i = 0; i < data.days; i++) {
    if (profile.days && profile.days[i]) {
      dailyData.push(profile.days[i]);
    } else {
      dailyData.push({
        title: i === 0
          ? "Arrival and destination exploration"
          : i === data.days - 1
            ? "Final day and return journey"
            : "Explore the destination",
        theme: "Explore local attractions, enjoy local food and preserve time for rest."
      });
    }
  }

  const budgetText = data.budget
    ? peso(data.budget)
    : `${peso(budget.totalLow)}–${peso(budget.totalHigh)}`;

  let html = `
    <div class="itinerary-intro">
      <h2>TripEase Complete Travel Itinerary</h2>
      <p class="route">${safe(data.origin)} → ${safe(profile.name)}</p>

      <div class="summary-grid">
        <div class="summary-box">
          <small>TRIP DURATION</small>
          <strong>${data.days} Days · ${nights} Nights</strong>
        </div>
        <div class="summary-box">
          <small>TRAVELERS</small>
          <strong>${data.travelers} traveler(s)</strong>
        </div>
        <div class="summary-box">
          <small>SUGGESTED BUDGET</small>
          <strong>${budgetText}</strong>
        </div>
      </div>

      <p><strong>Origin:</strong> ${safe(data.origin)}</p>
      <p><strong>Destination:</strong> ${safe(profile.name)}</p>
      <p><strong>Travel dates:</strong> ${safe(data.dates || "Not provided")}</p>
      <p><strong>Reason for traveling:</strong> ${safe(data.reason)}</p>
      <p><strong>Travel style:</strong> ${safe(data.travelStyle)}</p>
      <p><strong>Preferences:</strong> ${safe(data.preferences || "General sightseeing, local food and relaxation")}</p>

      <p>This itinerary is organized to include accommodation suggestions, attractions, restaurants, transportation guidance, free time, daily schedules and an estimated budget breakdown.</p>

      <p class="muted">No dates were provided unless specified above. Flight schedules, accommodation rates, fares, tour availability and opening times require confirmation. No bookings have been made.</p>
    </div>

    <section class="itinerary-section">
      <h3>1. Recommended accommodations</h3>
      <p>For a ${nights}-night trip, choose one convenient accommodation base where possible. This reduces repeated packing and unnecessary transfers. Compare the location with your planned activities and transport access.</p>

      ${renderHotels(profile, nights)}

      <p class="muted">Hotel rates are indicative planning estimates, not live quotations. Confirm the final price directly with the property.</p>
    </section>

    <section class="itinerary-section">
      <h3>2. Transportation and arrival plan</h3>
      <p><strong>Origin:</strong> ${safe(data.origin)}</p>
      <p><strong>Destination:</strong> ${safe(profile.name)}</p>
      <p>For long-distance or inter-island travel, compare licensed airlines, bus operators or ferry operators according to your actual route. Confirm the departure terminal, arrival terminal, baggage allowance, check-in requirements and transfer arrangements.</p>
      <p>For the final transfer, arrange a hotel shuttle, licensed taxi, ride-hailing service where available or agreed-fare local transport. Confirm the pickup location and fare before departure.</p>
      <p class="muted">Exact transport connections and live fares cannot be verified by this API-free planner. The Puerto Princesa example below uses Manila–Puerto Princesa flight assumptions; adjust the transport plan for your actual origin.</p>
    </section>
  `;

  dailyData.forEach((day, index) => {
    html += renderDay(day, index, profile);
  });

  html += renderBudget(budget, data);

  html += `
    <section class="itinerary-section">
      <h3>7. Booking checklist</h3>
      <ul class="checklist">
        <li>Choose your travel dates and confirm round-trip transportation.</li>
        <li>Reserve accommodation for ${nights} night(s).</li>
        <li>Confirm private-room details, check-in and checkout times.</li>
        <li>Check attraction operating hours, admission fees and reservation rules.</li>
        <li>Confirm tour pickup arrangements and package inclusions.</li>
        <li>Check weather, sea conditions and local travel advisories.</li>
        <li>Arrange airport, port or terminal transfers.</li>
        <li>Prepare identification, cash, emergency contacts and travel essentials.</li>
        <li>Keep booking confirmations accessible offline.</li>
      </ul>
    </section>

    <section class="itinerary-section">
      <h3>8. Useful travel information</h3>
      <ul>
        <li><a href="https://philippines.travel/" target="_blank" rel="noopener">Philippines Department of Tourism travel portal</a></li>
        <li><a href="https://www.tourism.gov.ph/" target="_blank" rel="noopener">Department of Tourism Philippines</a></li>
        <li><a href="https://www.philippineairlines.com/" target="_blank" rel="noopener">Philippine Airlines</a></li>
        <li><a href="https://www.cebupacificair.com/" target="_blank" rel="noopener">Cebu Pacific</a></li>
        <li><a href="https://www.airasia.com/" target="_blank" rel="noopener">AirAsia</a></li>
      </ul>
    </section>

    <section class="itinerary-section">
      <h3>Final recommendation</h3>
      <div class="recommendation">
        <p>For this trip, prepare funds toward the higher end of the estimated range if you want additional flexibility for unexpected expenses, transport changes or optional activities.</p>
        <p>Choose accommodation that balances location, comfort and price. Reserve major transport and tours ahead of time, and keep the free-time periods in the itinerary rather than overloading every day.</p>
        <p><strong>Suggested planning budget:</strong> ${budgetText}</p>
      </div>
    </section>
  `;

  return {
    html,
    profile,
    budget
  };
}

/* =========================================
   THEME
   ========================================= */

function setTheme(theme) {
  document.documentElement.classList.toggle("light", theme === "light");
  $("themeToggle").textContent =
    theme === "light" ? "☾ Dark mode" : "☀ Light mode";

  localStorage.setItem("tripease-theme", theme);
}

setTheme(localStorage.getItem("tripease-theme") || "dark");

$("themeToggle").addEventListener("click", () => {
  const isLight = document.documentElement.classList.contains("light");
  setTheme(isLight ? "dark" : "light");
});

/* =========================================
   FORM SUBMISSION
   ========================================= */

$("tripForm").addEventListener("submit", event => {
  event.preventDefault();

  const data = {
    origin: $("origin").value.trim(),
    destination: $("destination").value.trim(),
    days: Number($("days").value),
    travelers: Number($("travelers").value),
    budget: Number($("budget").value) || null,
    dates: $("travelDates").value.trim(),
    reason: $("reason").value,
    travelStyle: $("travelStyle").value,
    preferences: $("preferences").value.trim()
  };

  if (!data.origin || !data.destination) {
    alert("Please enter your origin and destination.");
    return;
  }

  if (
    !Number.isInteger(data.days) ||
    data.days < 1 ||
    data.days > 14 ||
    !Number.isInteger(data.travelers) ||
    data.travelers < 1 ||
    data.travelers > 20
  ) {
    alert("Please enter a valid number of days and travelers.");
    return;
  }

  $("generateBtn").disabled = true;
  $("generateBtn").textContent = "Preparing itinerary...";
  $("resultPanel").classList.add("hidden");
  $("loadingPanel").classList.remove("hidden");

  $("assistantMessage").textContent =
    `I'm organizing your trip from ${data.origin} to ${data.destination}. Your itinerary will appear below.`;

  setTimeout(() => {
    try {
      const result = generateItinerary(data);

      $("itineraryOutput").innerHTML = result.html;

      $("resultHeading").textContent =
        "TripEase Complete Travel Itinerary";

      $("resultSubtitle").textContent =
        `${data.origin} → ${result.profile.name} · ${data.days} days · ${data.travelers} traveler(s)`;

      latestItinerary = result.html;
      latestPlainText = $("itineraryOutput").innerText;

      $("loadingPanel").classList.add("hidden");
      $("resultPanel").classList.remove("hidden");

      $("assistantMessage").textContent =
        "Your complete travel itinerary is ready! Review the accommodation recommendations, daily schedules, transportation guidance and estimated budget below.";

      $("generateBtn").disabled = false;
      $("generateBtn").textContent = "Generate complete itinerary ↗";

      $("resultPanel").scrollIntoView({
        behavior: "smooth",
        block: "start"
      });
    } catch (error) {
      console.error(error);

      $("loadingPanel").classList.add("hidden");
      $("generateBtn").disabled = false;
      $("generateBtn").textContent = "Generate complete itinerary ↗";

      $("assistantMessage").textContent =
        "Something went wrong while creating your itinerary. Please check your information and try again.";
    }
  }, 350);
});

/* =========================================
   COPY ITINERARY
   ========================================= */

$("copyBtn").addEventListener("click", async () => {
  if (!latestPlainText) return;

  try {
    await navigator.clipboard.writeText(latestPlainText);
    $("copyBtn").textContent = "Copied ✓";

    setTimeout(() => {
      $("copyBtn").textContent = "Copy itinerary";
    }, 1500);
  } catch {
    alert("Copy is unavailable. Please select and copy the itinerary manually.");
  }
});

/* =========================================
   PRINT / SAVE PDF
   ========================================= */

$("printBtn").addEventListener("click", () => {
  window.print();
});
