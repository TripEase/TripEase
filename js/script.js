"use strict";

/* =========================================================
   TRIPEASE ITINERARY GENERATOR
   No API key, AI account, or server required.
   Destination information below is built into the website.
========================================================= */

document.addEventListener("DOMContentLoaded", () => {
  const $ = (id) => document.getElementById(id);

  const form = $("tripForm");
  const loadingPanel = $("loadingPanel");
  const resultSection = $("resultSection");
  const itineraryOutput = $("itineraryOutput");
  const generateButton = $("generateButton");

  /* ---------------- THEME SWITCH ---------------- */

  const savedTheme = localStorage.getItem("tripease-theme") || "dark";
  document.documentElement.dataset.theme = savedTheme;
  updateThemeButton(savedTheme);

  $("themeToggle").addEventListener("click", () => {
    const current = document.documentElement.dataset.theme;
    const next = current === "dark" ? "light" : "dark";

    document.documentElement.dataset.theme = next;
    localStorage.setItem("tripease-theme", next);
    updateThemeButton(next);
  });

  function updateThemeButton(theme) {
    $("themeIcon").textContent = theme === "dark" ? "☀" : "☾";
    $("themeText").textContent = theme === "dark" ? "Light mode" : "Dark mode";
  }

  /* ---------------- DESTINATION INFORMATION ----------------
     Add more destinations here as you expand TripEase.
     Prices are planning allowances, NOT live quotations.
  ------------------------------------------------------------ */

  const destinations = {
    "puerto princesa": {
      name: "Puerto Princesa City, Palawan",
      hotels: [
        {
          name: "Go Hotels Puerto Princesa",
          area: "North Road, Barangay San Manuel",
          description: "Practical branded budget hotel option for travelers who want to prioritize tours and activities.",
          rate: 1800,
          label: "Budget recommendation"
        },
        {
          name: "Fersal Hotel Puerto Princesa",
          area: "Rizal Avenue, Puerto Princesa",
          description: "A downtown accommodation option convenient for accessing city-center restaurants and landmarks.",
          rate: 2300,
          label: "Central location"
        },
        {
          name: "Canvas Boutique Hotel",
          area: "North Highway, San Miguel",
          description: "A more stylish accommodation option with convenient access to the airport area.",
          rate: 3750,
          label: "Comfort upgrade"
        },
        {
          name: "Best Western Plus The Ivywall Hotel",
          area: "Rizal Avenue Extension",
          description: "A full-service hotel option for travelers who prefer more amenities and central access.",
          rate: 4750,
          label: "Premium option"
        }
      ],
      restaurants: [
        "Kinabuchs Grill and Bar, Rizal Avenue",
        "KaLui Restaurant, 369 Rizal Avenue",
        "Badjao Seafront Restaurant, Abueg Street",
        "Gerry's Grill, SM City Puerto Princesa"
      ],
      attractions: [
        "Immaculate Conception Cathedral",
        "Plaza Cuartel",
        "Palawan Wildlife Rescue and Conservation Center (Crocodile Farm)",
        "Mitra's Ranch",
        "Baker's Hill",
        "Puerto Princesa City Baywalk Park",
        "Puerto Princesa Subterranean River National Park",
        "Sabang Mangrove Forest",
        "Luli Island",
        "Cowrie Island",
        "Pambato Reef"
      ],
      cityTour: 700,
      undergroundRiver: 2400,
      hondaBay: 1950,
      airportTransfer: 400,
      airfareOneWay: 3500,
      localTransport: 500,
      foodPerDay: 600,
      attractionAllowance: 150,
      environmentalFee: 150,
      specialTours: true
    }
  };

  /* ---------------- HELPER FUNCTIONS ---------------- */

  function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, (character) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    })[character]);
  }

  function peso(amount) {
    return "₱" + Math.round(amount).toLocaleString("en-PH");
  }

  function cleanDestination(value) {
    return value.toLowerCase()
      .replace(/,?\s*palawan/gi, "")
      .replace(/,?\s*philippines/gi, "")
      .trim();
  }

  function getDestinationProfile(destination) {
    const key = cleanDestination(destination);

    if (key.includes("puerto princesa") || key.includes("puerto-princesa")) {
      return destinations["puerto princesa"];
    }

    return null;
  }

  function getSelectedPreferences() {
    return [...document.querySelectorAll('input[name="preference"]:checked')]
      .map((input) => input.value);
  }

  function getDateLabel(dateValue) {
    if (!dateValue) return "No travel dates provided";

    const date = new Date(dateValue + "T00:00:00");

    return date.toLocaleDateString("en-PH", {
      year: "numeric",
      month: "long",
      day: "numeric"
    });
  }

  function table(rows) {
    return `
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
            ${rows.map((row) => `
              <tr>
                <td>${escapeHTML(row.time)}</td>
                <td>${escapeHTML(row.activity)}</td>
                <td>${escapeHTML(row.transport)}</td>
                <td>${escapeHTML(row.cost)}</td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    `;
  }

  function section(title, content) {
    return `
      <div class="itinerary-section">
        <h2 class="section-title">${title}</h2>
        ${content}
      </div>
    `;
  }

  /* ---------------- DAILY ITINERARY ---------------- */

  function makePuertoPrincesaDay(day, totalDays, origin, hotelName) {
    const lastDay = day === totalDays;
    const firstDay = day === 1;

    if (firstDay) {
      return {
        title: `DAY ${day} — ${escapeHTML(origin)} to Puerto Princesa`,
        theme: "Travel, hotel check-in, explore historic city attractions, enjoy local food, and have a relaxing evening.",
        overnight: hotelName,
        rows: [
          {
            time: "3:15 AM",
            activity: "Wake up, shower, dress, check your ID, flight booking, luggage, phone, charger and wallet.",
            transport: "At home",
            cost: "₱0"
          },
          {
            time: "3:35 AM",
            activity: `Leave your accommodation in ${origin}. Walk to a safe pickup point.`,
            transport: "Walking",
            cost: "₱0"
          },
          {
            time: "3:45 AM",
            activity: "Travel to an accessible main road or pickup point.",
            transport: "Local tricycle or agreed pickup",
            cost: "₱50–₱150"
          },
          {
            time: "4:00 AM",
            activity: "Travel to Ninoy Aquino International Airport. Confirm your terminal with your airline.",
            transport: "GrabCar or metered taxi",
            cost: "₱350–₱700"
          },
          {
            time: "5:00–6:00 AM",
            activity: "Check in, drop baggage, pass security and buy breakfast or water.",
            transport: "Walking inside airport",
            cost: "₱150–₱250"
          },
          {
            time: "Scheduled flight",
            activity: "Fly from Manila (MNL) to Puerto Princesa (PPS). Choose an actual flight before travelling.",
            transport: "Domestic airplane",
            cost: `${peso(3500)} one-way planning allowance`
          },
          {
            time: "After landing",
            activity: "Collect your luggage, exit arrivals and travel to your accommodation.",
            transport: "Hotel shuttle, tricycle or taxi",
            cost: "₱100–₱250"
          },
          {
            time: "Late morning",
            activity: "Leave your luggage at reception if your room is not ready. Confirm check-in and tour arrangements.",
            transport: "Walking",
            cost: "Usually free"
          },
          {
            time: "10:00–10:40 AM",
            activity: "Visit Immaculate Conception Cathedral. Explore the grounds and take respectful photographs.",
            transport: "Tricycle and walking",
            cost: "Free"
          },
          {
            time: "10:40–11:30 AM",
            activity: "Walk to Plaza Cuartel. Explore the historic memorial site and landscaped grounds.",
            transport: "Walking",
            cost: "Free"
          },
          {
            time: "11:30 AM–12:30 PM",
            activity: "Lunch at Kinabuchs Grill and Bar, Rizal Avenue. Check the menu and order according to your budget.",
            transport: "Walking or tricycle",
            cost: "₱250–₱450"
          },
          {
            time: "1:00–2:00 PM",
            activity: "Visit Palawan Wildlife Rescue and Conservation Center (Crocodile Farm). Follow visitor instructions.",
            transport: "Prearranged city-tour vehicle",
            cost: "Entrance allowance ₱40–₱150"
          },
          {
            time: "2:00–2:45 PM",
            activity: "Proceed to Mitra's Ranch in Sta. Monica. Enjoy the viewpoint and take photographs.",
            transport: "Same tour vehicle",
            cost: "Tour transfer allowance"
          },
          {
            time: "2:45–3:30 PM",
            activity: "Visit Baker's Hill. Explore the gardens and browse the bakery.",
            transport: "Same tour vehicle",
            cost: "Free entry; purchases optional"
          },
          {
            time: "3:30–5:00 PM",
            activity: "Return to your hotel, check in, shower, unpack and rest.",
            transport: "Tour vehicle or local ride",
            cost: "Included or local fare"
          },
          {
            time: "6:00–7:15 PM",
            activity: "Dinner at KaLui Restaurant, 369 Rizal Avenue. Check opening days and reserve ahead.",
            transport: "Walking or tricycle",
            cost: "₱400–₱700"
          },
          {
            time: "7:30–8:15 PM",
            activity: "Visit Puerto Princesa City Baywalk Park. Enjoy the waterfront and take photographs.",
            transport: "Tricycle and walking",
            cost: "₱50–₱150"
          },
          {
            time: "8:15 PM onward",
            activity: "Return to your hotel. Enjoy free time and prepare your things for the next day's tour.",
            transport: "Tricycle or walking",
            cost: "₱50–₱150"
          }
        ]
      };
    }

    if (lastDay) {
      return {
        title: `DAY ${day} — Puerto Princesa to ${escapeHTML(origin)}`,
        theme: "Breakfast, hotel check-out, airport transfer, return flight and journey home.",
        overnight: "Return to your home destination.",
        rows: [
          {
            time: "7:00 AM",
            activity: "Wake up, shower and check all your belongings.",
            transport: "Hotel",
            cost: "₱0"
          },
          {
            time: "7:30–8:00 AM",
            activity: "Eat breakfast at your hotel or a nearby bakery.",
            transport: "Walking",
            cost: "₱100–₱200"
          },
          {
            time: "8:00–8:30 AM",
            activity: "Pack, inspect your room, settle incidental charges and check out.",
            transport: "Walking",
            cost: "₱0"
          },
          {
            time: "Before flight",
            activity: "Travel to Puerto Princesa International Airport. Allow sufficient time before departure.",
            transport: "Hotel shuttle, tricycle or taxi",
            cost: "₱100–₱250"
          },
          {
            time: "Airport check-in",
            activity: "Check in, drop baggage, pass security and wait at your boarding gate.",
            transport: "Walking",
            cost: "₱0"
          },
          {
            time: "Scheduled flight",
            activity: "Fly from Puerto Princesa (PPS) to Manila (MNL). Select an actual return flight.",
            transport: "Domestic airplane",
            cost: `${peso(3500)} one-way planning allowance`
          },
          {
            time: "After landing",
            activity: "Collect your luggage and proceed to the authorized airport pickup area.",
            transport: "Walking",
            cost: "₱0"
          },
          {
            time: "Next",
            activity: `Travel from NAIA to ${origin}. Allow extra time for traffic.`,
            transport: "GrabCar or metered taxi",
            cost: "₱350–₱700"
          },
          {
            time: "Final leg",
            activity: "Use a local ride or walk the final stretch to your home.",
            transport: "Tricycle or walking",
            cost: "₱50–₱150"
          },
          {
            time: "End of trip",
            activity: "Arrive home and complete your Puerto Princesa trip.",
            transport: "—",
            cost: "—"
          }
        ]
      };
    }

    if (day === 2) {
      return {
        title: `DAY ${day} — Puerto Princesa Underground River`,
        theme: "Nature, limestone cave formations, rainforest and guided underground river exploration.",
        overnight: hotelName,
        rows: [
          {
            time: "5:30 AM",
            activity: "Wake up and prepare your ID, water, sunscreen, cash, waterproof pouch and small towel.",
            transport: "Hotel",
            cost: "₱0"
          },
          {
            time: "6:00 AM",
            activity: "Eat breakfast at your hotel or a nearby bakery.",
            transport: "Walking",
            cost: "₱100–₱200"
          },
          {
            time: "6:30 AM",
            activity: "Be ready in the lobby for your prebooked Underground River tour pickup.",
            transport: "Shared tour van",
            cost: "Included if confirmed in tour package"
          },
          {
            time: "6:30–9:00 AM",
            activity: "Travel toward Sabang along Puerto Princesa North Road. Allow time for other passenger pickups.",
            transport: "Air-conditioned shared van",
            cost: "Tour package"
          },
          {
            time: "9:00–9:30 AM",
            activity: "Follow your guide through registration and permit procedures. Keep your identification ready.",
            transport: "Walking",
            cost: "Confirm package inclusions"
          },
          {
            time: "9:30–10:00 AM",
            activity: "Board the authorized motorized boat to the park entrance. Wear your life vest.",
            transport: "Motorized outrigger boat",
            cost: "Confirm package inclusions"
          },
          {
            time: "10:00–11:15 AM",
            activity: "Take the guided paddle boat tour inside Puerto Princesa Subterranean River National Park.",
            transport: "Guided paddle boat",
            cost: "Tour package"
          },
          {
            time: "11:15 AM–12:45 PM",
            activity: "Return to Sabang and have lunch at the designated restaurant. Confirm whether the meal is included.",
            transport: "Boat and walking",
            cost: "Included or ₱200–₱350"
          },
          {
            time: "12:45–1:30 PM",
            activity: "Optional Sabang Mangrove Paddle Boat Tour, if available. Otherwise enjoy free time in Sabang.",
            transport: "Paddle boat or walking",
            cost: "Optional ₱200–₱350"
          },
          {
            time: "1:30–2:00 PM",
            activity: "Meet your group at the confirmed pickup point.",
            transport: "Walking",
            cost: "₱0"
          },
          {
            time: "2:00–4:30 PM",
            activity: "Return to Puerto Princesa City.",
            transport: "Shared van",
            cost: "Tour package"
          },
          {
            time: "4:30–6:00 PM",
            activity: "Rest at the hotel, shower, take a nap and enjoy free time.",
            transport: "Hotel",
            cost: "₱0"
          },
          {
            time: "6:30–7:45 PM",
            activity: "Dinner at Badjao Seafront Restaurant, Abueg Street. Check current menu prices.",
            transport: "Tricycle",
            cost: "₱350–₱650"
          },
          {
            time: "7:45 PM onward",
            activity: "Return to your hotel and prepare your beachwear, towel, sunscreen and water for the next day.",
            transport: "Tricycle",
            cost: "₱100–₱200"
          }
        ]
      };
    }

    if (day === 3) {
      return {
        title: `DAY ${day} — Honda Bay Island Hopping`,
        theme: "Beaches, swimming, island exploration, snorkeling and relaxed leisure.",
        overnight: hotelName,
        rows: [
          {
            time: "6:00 AM",
            activity: "Wake up, shower and wear swimwear under comfortable clothes. Pack a towel, dry clothes, sunscreen and water.",
            transport: "Hotel",
            cost: "₱0"
          },
          {
            time: "6:30 AM",
            activity: "Eat breakfast at the hotel or a nearby bakery.",
            transport: "Walking",
            cost: "₱100–₱200"
          },
          {
            time: "7:00 AM",
            activity: "Wait for your confirmed hotel pickup.",
            transport: "Shared tour van",
            cost: "Tour package"
          },
          {
            time: "7:00–8:00 AM",
            activity: "Travel to Sta. Lourdes Wharf, Honda Bay.",
            transport: "Shared van",
            cost: "Tour package"
          },
          {
            time: "8:00–8:30 AM",
            activity: "Register, listen to the safety briefing, wear your life vest and board the boat.",
            transport: "Walking",
            cost: "Confirm package inclusions"
          },
          {
            time: "8:30–9:00 AM",
            activity: "Travel by boat to Luli Island.",
            transport: "Motorized island-hopping boat",
            cost: "Tour package"
          },
          {
            time: "9:00–10:00 AM",
            activity: "Explore Luli Island, take photographs and swim only in designated safe areas.",
            transport: "Walking and swimming",
            cost: "Tour package"
          },
          {
            time: "10:00–10:30 AM",
            activity: "Transfer to Cowrie Island.",
            transport: "Motorized boat",
            cost: "Tour package"
          },
          {
            time: "10:30 AM–12:00 PM",
            activity: "Visit Cowrie Island. Relax, swim, take photos or enjoy a shaded area.",
            transport: "Walking and swimming",
            cost: "Tour package"
          },
          {
            time: "12:00–1:00 PM",
            activity: "Have lunch at the designated island stop. Confirm meal inclusion before booking.",
            transport: "Walking",
            cost: "Included or ₱250–₱350"
          },
          {
            time: "1:00–2:00 PM",
            activity: "Visit Pambato Reef or Starfish Island, depending on the operator's route, sea conditions and availability.",
            transport: "Motorized boat",
            cost: "Tour package; gear may be extra"
          },
          {
            time: "2:00–3:30 PM",
            activity: "Return to the wharf and travel back to your hotel.",
            transport: "Boat and shared van",
            cost: "Tour package"
          },
          {
            time: "3:30–5:30 PM",
            activity: "Free time. Shower, dry your clothes, nap, relax or enjoy hotel amenities.",
            transport: "Hotel",
            cost: "₱0"
          },
          {
            time: "6:00–7:30 PM",
            activity: "Have dinner at Gerry's Grill, SM City Puerto Princesa. Check menu prices.",
            transport: "Tricycle and walking",
            cost: "₱300–₱500"
          },
          {
            time: "7:30–8:30 PM",
            activity: "Browse SM City Puerto Princesa, buy souvenirs or necessities, or enjoy a drink.",
            transport: "Walking",
            cost: "Optional"
          },
          {
            time: "8:30 PM onward",
            activity: "Return to your hotel, pack and confirm your airport transfer.",
            transport: "Tricycle",
            cost: "₱100–₱200"
          }
        ]
      };
    }

    return {
      title: `DAY ${day} — Free time and local exploration`,
      theme: "A flexible day for additional sightseeing, local food, relaxation and personal activities.",
      overnight: hotelName,
      rows: [
        {
          time: "7:30 AM",
          activity: "Wake up, freshen up and enjoy breakfast.",
          transport: "Hotel or nearby restaurant",
          cost: "₱100–₱200"
        },
        {
          time: "8:30–10:00 AM",
          activity: "Enjoy a relaxed morning. Review nearby attractions and choose an activity that fits your interests.",
          transport: "Walking or local ride",
          cost: "₱0–₱150"
        },
        {
          time: "10:00 AM–12:00 PM",
          activity: "Visit an attraction in the destination. Confirm its location, opening hours and entrance fee before departing.",
          transport: "Local transport",
          cost: "Allowance ₱100–₱300"
        },
        {
          time: "12:00–1:00 PM",
          activity: "Lunch at a local restaurant. Try a regional dish.",
          transport: "Walking or local ride",
          cost: "₱200–₱350"
        },
        {
          time: "1:00–3:00 PM",
          activity: "Explore another nearby attraction or cultural site. Avoid travelling to distant locations without checking travel time.",
          transport: "Local transport",
          cost: "Allowance ₱100–₱300"
        },
        {
          time: "3:00–5:00 PM",
          activity: "Free time for rest, shopping, coffee or personal activities.",
          transport: "Walking",
          cost: "Optional"
        },
        {
          time: "6:00–7:30 PM",
          activity: "Dinner at a local restaurant of your choice.",
          transport: "Walking or local ride",
          cost: "₱250–₱450"
        },
        {
          time: "7:30 PM onward",
          activity: "Return to your accommodation and enjoy your evening.",
          transport: "Local ride",
          cost: "₱50–₱150"
        }
      ]
    };
  }

  /* ---------------- GENERAL DESTINATION FALLBACK ---------------- */

  function makeGeneralDay(day, totalDays, origin, destination, hotelName) {
    const isFirst = day === 1;
    const isLast = day === totalDays;

    if (isFirst) {
      return {
        title: `DAY ${day} — ${escapeHTML(origin)} to ${escapeHTML(destination)}`,
        theme: "Travel, arrival, accommodation check-in and a relaxed introduction to your destination.",
        overnight: hotelName,
        rows: [
          {
            time: "Morning",
            activity: `Depart from ${origin}. Confirm your actual flight, bus, ferry or other transport schedule before travelling.`,
            transport: "Appropriate intercity transport",
            cost: "Obtain current fare"
          },
          {
            time: "Arrival",
            activity: `Arrive in ${destination}. Collect your belongings and proceed to your confirmed accommodation.`,
            transport: "Airport, port or terminal transfer",
            cost: "Obtain local fare"
          },
          {
            time: "Late morning",
            activity: "Ask the accommodation to store your luggage if your room is not ready. Confirm check-in time.",
            transport: "Walking",
            cost: "Usually free"
          },
          {
            time: "12:00 PM",
            activity: "Have lunch at a nearby local restaurant. Check its current menu and prices.",
            transport: "Walking or local ride",
            cost: "Personal allowance"
          },
          {
            time: "1:00–3:00 PM",
            activity: `Explore a nearby attraction in ${destination}. Verify the exact location, admission and opening hours before departure.`,
            transport: "Local transport",
            cost: "Check current fees"
          },
          {
            time: "3:00–5:00 PM",
            activity: "Check in, unpack, shower and enjoy free time.",
            transport: "Accommodation",
            cost: "₱0"
          },
          {
            time: "6:00–7:30 PM",
            activity: "Enjoy dinner at a local restaurant and try regional food.",
            transport: "Walking or local ride",
            cost: "Personal allowance"
          },
          {
            time: "Evening",
            activity: "Return to your accommodation, prepare for the next day and rest.",
            transport: "Local ride",
            cost: "Check local fare"
          }
        ]
      };
    }

    if (isLast) {
      return {
        title: `DAY ${day} — ${escapeHTML(destination)} to ${escapeHTML(origin)}`,
        theme: "Breakfast, check-out, transfer to your departure terminal and return journey.",
        overnight: "Return to your home destination.",
        rows: [
          {
            time: "7:00 AM",
            activity: "Wake up, shower, have breakfast and check your belongings.",
            transport: "Accommodation",
            cost: "Personal allowance"
          },
          {
            time: "8:00 AM",
            activity: "Pack, inspect the room, settle incidental charges and check out.",
            transport: "Walking",
            cost: "₱0"
          },
          {
            time: "Before departure",
            activity: "Travel to the airport, port or bus terminal. Allow enough time for check-in and security.",
            transport: "Confirmed local transfer",
            cost: "Obtain current fare"
          },
          {
            time: "Scheduled departure",
            activity: `Travel from ${destination} back to ${origin}. Use your confirmed transport booking.`,
            transport: "Flight, bus, ferry or other booked transport",
            cost: "Use actual ticket price"
          },
          {
            time: "Arrival",
            activity: `Arrive at your return terminal and continue to your home in ${origin}.`,
            transport: "Local transport",
            cost: "Obtain local fare"
          }
        ]
      };
    }

    return {
      title: `DAY ${day} — Explore ${escapeHTML(destination)}`,
      theme: "Sightseeing, local food, personal activities and free time.",
      overnight: hotelName,
      rows: [
        {
          time: "7:00–8:00 AM",
          activity: "Wake up and have breakfast at your accommodation or a nearby restaurant.",
          transport: "Walking",
          cost: "Personal allowance"
        },
        {
          time: "8:00–9:00 AM",
          activity: "Travel to a selected attraction. Confirm the exact route and opening time.",
          transport: "Local transport",
          cost: "Check local fare"
        },
        {
          time: "9:00–11:30 AM",
          activity: `Explore a verified attraction in ${destination}. Follow local visitor guidelines.`,
          transport: "Walking",
          cost: "Check entrance fee"
        },
        {
          time: "11:30 AM–12:30 PM",
          activity: "Have lunch at a nearby restaurant and try local food.",
          transport: "Walking or local ride",
          cost: "Personal allowance"
        },
        {
          time: "12:30–2:30 PM",
          activity: "Continue sightseeing at a nearby attraction, if practical. Avoid scheduling distant places too close together.",
          transport: "Local transport",
          cost: "Check local fare and admission"
        },
        {
          time: "2:30–5:30 PM",
          activity: "Return to your accommodation or enjoy free time for shopping, coffee and relaxation.",
          transport: "Local transport",
          cost: "Optional"
        },
        {
          time: "6:00–7:30 PM",
          activity: "Dinner at a local restaurant.",
          transport: "Walking or local ride",
          cost: "Personal allowance"
        },
        {
          time: "7:30 PM onward",
          activity: "Return to your accommodation and rest.",
          transport: "Local ride",
          cost: "Check local fare"
        }
      ]
    };
  }

  /* ---------------- BUILD THE ACCOMMODATION SECTION ---------------- */

  function buildHotels(profile, nights, budgetPerPerson, travelers, style) {
    let hotels;

    if (profile) {
      hotels = profile.hotels;
    } else {
      hotels = [
        {
          name: "Budget private accommodation",
          area: "Choose a property near the main town or activity pickup area.",
          description: "A private room option. Check the property's reviews, location, facilities and cancellation terms.",
          rate: 1800,
          label: "Budget option"
        },
        {
          name: "Comfortable mid-range accommodation",
          area: "Choose a convenient location near transport and restaurants.",
          description: "A private room with additional comfort. Verify the actual room type and amenities.",
          rate: 2800,
          label: "Mid-range option"
        },
        {
          name: "Comfort upgrade",
          area: "Select a well-reviewed property convenient to your planned activities.",
          description: "A higher accommodation allowance for travelers prioritizing comfort.",
          rate: 4200,
          label: "Comfort upgrade"
        }
      ];
    }

    const selected = style.includes("Premium") ? hotels[hotels.length - 1] : hotels[0];

    const cards = hotels.map((hotel) => `
      <article class="hotel-card">
        <p class="eyebrow">${escapeHTML(hotel.label)}</p>
        <h3>${escapeHTML(hotel.name)}</h3>
        <p>${escapeHTML(hotel.area)}</p>
        <p>${escapeHTML(hotel.description)}</p>
        <p class="hotel-price">Indicative rate: ${peso(hotel.rate)} / night</p>
        <p>${nights} nights: ${peso(hotel.rate * nights)} per room</p>
        <p>Confirm room occupancy, private bathroom, air-conditioning, taxes, breakfast, check-in time and cancellation policy.</p>
      </article>
    `).join("");

    return {
      html: `
        <div class="hotel-grid">${cards}</div>
        <div class="recommendation">
          <strong>My recommendation:</strong> Consider ${escapeHTML(selected.name)} as a starting point for your accommodation search. Its displayed price is only a planning estimate, not a confirmed available room. Confirm the total price for your travel dates directly with the property.
        </div>
      `,
      selected
    };
  }

  /* ---------------- BUDGET CALCULATION ---------------- */

  function calculateBudget(data, profile, hotel, nights, days) {
    const people = data.travelers;

    const roomRate = hotel.rate;
    const roomsNeeded = Math.max(1, Math.ceil(people / 2));
    const accommodation = roomRate * nights * roomsNeeded;

    const food = (profile ? profile.foodPerDay : 650) * days * people;

    const airfare = (profile ? profile.airfareOneWay * 2 : 3500 * 2) * people;
    const airportTransfers = (profile ? profile.airportTransfer : 600) * people;

    const localTransport = (profile ? profile.localTransport : 700) * days * people;

    let tours = 0;
    let entranceFees = profile ? profile.attractionAllowance * people : 300 * people;
    let environmental = 0;

    if (profile && profile.specialTours) {
      if (days >= 2) tours += profile.undergroundRiver * people;
      if (days >= 3) tours += profile.hondaBay * people;
      if (days >= 2) tours += profile.cityTour * people;
      environmental = profile.environmentalFee * people;
    }

    const extras = 800 * people;
    const total = accommodation + food + airfare +
      airportTransfers + localTransport + tours +
      entranceFees + environmental + extras;

    const perPerson = total / people;
    const suggestedBudget = Math.ceil((perPerson * 1.1) / 500) * 500;

    return {
      roomsNeeded,
      accommodation,
      food,
      airfare,
      airportTransfers,
      localTransport,
      tours,
      entranceFees,
      environmental,
      extras,
      total,
      perPerson,
      suggestedBudget
    };
  }

  function buildBudgetTable(budget) {
    const rows = [
      ["Accommodation", `${peso(budget.accommodation)} (${budget.roomsNeeded} room(s), entire stay)`],
      ["Round-trip airfare allowance", peso(budget.airfare)],
      ["Airport transfers", peso(budget.airportTransfers)],
      ["Food and drinks", peso(budget.food)],
      ["Local transportation", peso(budget.localTransport)],
      ["Tours and activities", peso(budget.tours)],
      ["Entrance fee allowance", peso(budget.entranceFees)],
      ["Environmental fee allowance", peso(budget.environmental)],
      ["Souvenirs and contingency", peso(budget.extras)]
    ];

    return `
      <div class="table-wrap">
        <table class="budget-table">
          <thead>
            <tr><th>Category</th><th>Estimated expense</th></tr>
          </thead>
          <tbody>
            ${rows.map((row) => `
              <tr><td>${escapeHTML(row[0])}</td><td>${escapeHTML(row[1])}</td></tr>
            `).join("")}
            <tr class="total-row">
              <td>ESTIMATED TOTAL — ALL TRAVELERS</td>
              <td>${peso(budget.total)}</td>
            </tr>
            <tr class="total-row">
              <td>ESTIMATED COST PER PERSON</td>
              <td>${peso(budget.perPerson)}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <div class="budget-highlight">
        <small>Suggested funds to prepare per person</small>
        <strong>${peso(budget.suggestedBudget)}</strong>
        <small>Includes an additional 10% planning allowance.</small>
      </div>
    `;
  }

  /* ---------------- BUILD COMPLETE ITINERARY ---------------- */

  function generateItinerary(data) {
    const profile = getDestinationProfile(data.destination);
    const days = data.days;
    const nights = Math.max(0, days - 1);

    const hotelData = buildHotels(
      profile,
      nights,
      data.budget,
      data.travelers,
      data.style
    );

    const hotel = hotelData.selected;

    const budget = calculateBudget(
      data,
      profile,
      hotel,
      nights,
      days
    );

    const chosenBudget = data.budget > 0
      ? peso(data.budget)
      : peso(budget.suggestedBudget);

    const dailySections = [];

    for (let day = 1; day <= days; day++) {
      const plan = profile
        ? makePuertoPrincesaDay(day, days, data.origin, hotel.name)
        : makeGeneralDay(day, days, data.origin, data.destination, hotel.name);

      dailySections.push(`
        <section class="itinerary-section day-section">
          <h2 class="day-heading">${plan.title}</h2>
          <p class="day-theme"><strong>Theme:</strong> ${escapeHTML(plan.theme)}</p>
          ${table(plan.rows)}
          <div class="day-end">
            <strong>Overnight:</strong> ${escapeHTML(plan.overnight)}
          </div>
        </section>
      `);
    }

    const preferences = data.preferences.length
      ? data.preferences.join(", ")
      : "General sightseeing and relaxation";

    const sourceNote = profile
      ? `This built-in Puerto Princesa itinerary includes named attractions, restaurants and accommodation suggestions. Prices and tour inclusions are planning allowances and have not been checked against live provider availability.`
      : `This destination does not yet have a dedicated TripEase destination profile. The schedule is a planning framework, not a verified list of attractions, hotels or restaurants. Add researched destination information to the destinations section in script.js to provide named local recommendations.`;

    const checklist = [
      "Choose your actual travel dates and confirm round-trip transport.",
      "Compare accommodation options and reserve a private room.",
      "Confirm airport, port or terminal transfers.",
      "Check tour availability, inclusions and pickup locations.",
      "Verify attraction opening hours and admission fees.",
      "Check weather and local travel advisories.",
      "Prepare identification, booking confirmations and emergency contacts.",
      "Keep cash for local transport, fees and unexpected expenses."
    ];

    return `
      <article class="itinerary-document">

        <header class="document-header">
          <p class="eyebrow">TRIPEASE TRAVEL PLAN</p>
          <h1>TripEase Complete Travel Itinerary</h1>
          <div class="route-line">${escapeHTML(data.origin)} → ${escapeHTML(data.destination)}</div>

          <div class="trip-meta">
            <div class="meta-item">
              <small>TRIP DURATION</small>
              <strong>${days} Days · ${nights} Nights</strong>
            </div>
            <div class="meta-item">
              <small>TRAVELERS</small>
              <strong>${data.travelers} ${data.travelers === 1 ? "adult" : "travelers"}</strong>
            </div>
            <div class="meta-item">
              <small>TRAVEL DATE</small>
              <strong>${escapeHTML(getDateLabel(data.date))}</strong>
            </div>
            <div class="meta-item">
              <small>TRAVEL STYLE</small>
              <strong>${escapeHTML(data.style)}</strong>
            </div>
            <div class="meta-item">
              <small>INTERESTS</small>
              <strong>${escapeHTML(preferences)}</strong>
            </div>
            <div class="meta-item">
              <small>BUDGET PER PERSON</small>
              <strong>${chosenBudget}</strong>
            </div>
          </div>

          <p class="document-intro">
            This itinerary organizes your trip from departure to return. It includes accommodation suggestions, a daily schedule, activities, transportation guidance, meal allowances, free time and an itemized budget.
          </p>

          <div class="estimate-notice">
            <strong>Important travel notice:</strong>
            ${escapeHTML(sourceNote)}
            No bookings have been made. Actual airfare, accommodation rates, local fares, opening hours, tour schedules and availability may change. Confirm all details before travelling.
          </div>
        </header>

        ${section("1. Recommended accommodations", hotelData.html)}

        ${dailySections.join("")}

        ${section("Complete budget breakdown", buildBudgetTable(budget))}

        ${section("Booking checklist", `
          <div class="checklist">
            ${checklist.map((item) => `
              <div class="checklist-item">□ ${escapeHTML(item)}</div>
            `).join("")}
          </div>
        `)}

        <div class="final-recommendation">
          <strong>Final recommendation</strong>
          <p>
            Prepare approximately <strong>${peso(budget.suggestedBudget)} per person</strong> as a starting travel fund. The current planning estimate is ${peso(budget.perPerson)} per person, based on the assumptions listed above.
          </p>
          <p>
            ${days} days and ${nights} nights are planned with time for meals, transportation, activities and rest. Adjust the schedule after confirming your actual bookings.
          </p>
        </div>

        <p class="document-intro">
          <strong>TripEase reminder:</strong> All prices are estimates, not guaranteed quotations. Confirm the exact rates, routes, opening hours and availability with the relevant airline, hotel, restaurant or tour operator.
        </p>
      </article>
    `;
  }

  /* ---------------- FORM SUBMISSION ---------------- */

  form.addEventListener("submit", (event) => {
    event.preventDefault();

    const origin = $("origin").value.trim();
    const destination = $("destination").value.trim();
    const days = Number($("days").value);
    const travelers = Number($("travelers").value);
    const budget = Number($("budget").value) || 0;

    if (!origin || !destination) {
      alert("Please enter your place of origin and destination.");
      return;
    }

    if (!Number.isInteger(days) || days < 1 || days > 14) {
      alert("Please enter a trip duration from 1 to 14 days.");
      return;
    }

    if (!Number.isInteger(travelers) || travelers < 1 || travelers > 30) {
      alert("Please enter between 1 and 30 travelers.");
      return;
    }

    if (budget < 0) {
      alert("Please enter a valid budget.");
      return;
    }

    const data = {
      origin,
      destination,
      days,
      travelers,
      budget,
      date: $("travelDate").value,
      style: $("travelStyle").value,
      preferences: getSelectedPreferences()
    };

    generateButton.disabled = true;
    loadingPanel.hidden = false;
    resultSection.hidden = true;

    /*
      Short display delay for feedback.
      The itinerary itself is generated locally and does not
      wait for an external AI service or network request.
    */
    window.setTimeout(() => {
      try {
        itineraryOutput.innerHTML = generateItinerary(data);
        resultSection.hidden = false;
        loadingPanel.hidden = true;

        resultSection.scrollIntoView({
          behavior: "smooth",
          block: "start"
        });
      } catch (error) {
        console.error("TripEase generation error:", error);
        alert("Something went wrong while creating your itinerary. Please check your entries and try again.");
        loadingPanel.hidden = true;
      } finally {
        generateButton.disabled = false;
      }
    }, 250);
  });

  /* ---------------- PRINT / SAVE PDF ---------------- */

  $("printButton").addEventListener("click", () => {
    window.print();
  });

  /* ---------------- PLAN ANOTHER TRIP ---------------- */

  $("newTripButton").addEventListener("click", () => {
    resultSection.hidden = true;
    form.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });
  });
});
