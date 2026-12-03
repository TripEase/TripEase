document.addEventListener("DOMContentLoaded", () => {
  "use strict";

  const $ = (selector) => document.querySelector(selector);

  const chatMessages = $("#chatMessages");
  const chatForm = $("#chatForm");
  const chatInput = $("#chatInput");
  const welcomeSection = $("#welcomeSection");
  const composerTip = $("#composerTip");
  const newTripButton = $("#newTripButton");
  const sendButton = $("#sendButton");
  const sidebar = $("#sidebar");
  const mobileMenu = $("#mobileMenu");

  let currentDestination = null;
  let planningStage = "destination";
  let currentPlan = null;
  let tripPreferences = null;

  /*
   * CURATED DESTINATION DATA
   * These are static example schedules and estimates.
   * They are NOT live-verified attraction schedules or prices.
   */

  const destinations = {
    baguio: {
      name: "Baguio City",
      aliases: ["baguio", "baguio city"],
      country: "Philippines",
      currency: "PHP",
      daily: { stay: 1400, food: 750, transport: 400, activities: 450, extra: 200 },
      tips: [
        "Bring a light jacket; temperatures can be cool, especially in the evening.",
        "Traffic can be heavy during weekends and holidays. Allow extra time between attractions.",
        "Use jeepneys, taxis, or walking where practical. Confirm fares before departure.",
        "Check attraction opening days and garden or museum access before visiting."
      ],
      days: [
        {
          title: "Parks, gardens and city highlights",
          activities: [
            ["8:00 AM", "Breakfast near Session Road", "Start with a local breakfast and coffee. Choose a nearby cafe to avoid unnecessary travel.", 220, "Walk or taxi"],
            ["9:00 AM", "Burnham Park", "Walk around the central park, enjoy the lake area, or rent a bicycle if available.", 100, "Walk"],
            ["11:00 AM", "Baguio Cathedral", "Visit the landmark church near Session Road. Dress respectfully and observe services.", 0, "Walk"],
            ["12:00 PM", "Lunch around Session Road", "Try local Filipino dishes or a casual restaurant in the city center.", 300, "Walk"],
            ["2:00 PM", "Baguio Botanical Garden", "Explore landscaped paths and cultural displays. Confirm current entrance and exhibit availability.", 100, "Taxi or jeepney"],
            ["5:00 PM", "Session Road", "Enjoy an easy city stroll, shops, and an early dinner.", 250, "Walk"]
          ]
        },
        {
          title: "Heritage and local culture",
          activities: [
            ["8:00 AM", "Breakfast", "Have breakfast near your accommodation.", 200, "Walk"],
            ["9:00 AM", "The Mansion", "View the historic official residence from permitted public areas. Follow access restrictions.", 0, "Taxi or jeepney"],
            ["10:00 AM", "Wright Park", "Enjoy the pine surroundings and park paths. Horse activities are optional and separately priced.", 100, "Walk"],
            ["12:00 PM", "Lunch in the city", "Choose a local restaurant and try regional dishes.", 300, "Taxi or jeepney"],
            ["2:00 PM", "BenCab Museum", "Explore art and cultural collections. Check current admission, opening days, and transport before leaving.", 300, "Taxi"],
            ["5:00 PM", "Local cafe stop", "Relax with coffee or a snack before returning to town.", 180, "Taxi"]
          ]
        },
        {
          title: "Markets and mountain views",
          activities: [
            ["8:00 AM", "Breakfast", "Eat before heading to the outskirts.", 200, "Walk"],
            ["9:00 AM", "Good Shepherd area", "Visit the local shop area and look for regional products such as ube treats.", 250, "Taxi"],
            ["10:30 AM", "Mines View Park", "Enjoy the mountain viewpoint and browse nearby souvenir stalls.", 150, "Walk"],
            ["12:30 PM", "Lunch", "Have lunch near the viewpoint or return toward the city center.", 300, "Taxi"],
            ["2:30 PM", "Baguio Public Market", "Browse local produce, handicrafts, and regional food products.", 250, "Jeepney or taxi"],
            ["4:30 PM", "Pasalubong and departure preparation", "Shop for souvenirs and prepare for your return journey.", 250, "Walk"]
          ]
        },
        {
          title: "Slow travel and local discoveries",
          activities: [
            ["8:30 AM", "Leisurely breakfast", "Enjoy a relaxed breakfast and check out if needed.", 250, "Walk"],
            ["10:00 AM", "Camp John Hay", "Explore the public areas and pine-lined surroundings. Check access to specific facilities.", 250, "Taxi"],
            ["12:30 PM", "Lunch at Camp John Hay", "Choose a restaurant or cafe within the complex.", 450, "Walk"],
            ["2:00 PM", "Forest paths and leisure time", "Take an easy stroll and enjoy the mountain atmosphere.", 100, "Walk"],
            ["4:00 PM", "Return to city center", "Allow time for traffic and departure arrangements.", 250, "Taxi"]
          ]
        }
      ]
    },

    cebu: {
      name: "Cebu City",
      aliases: ["cebu", "cebu city"],
      country: "Philippines",
      currency: "PHP",
      daily: { stay: 1600, food: 850, transport: 650, activities: 650, extra: 250 },
      tips: [
        "Cebu City and island destinations are different areas; island-hopping requires additional transport and planning.",
        "Traffic can be substantial. Group nearby city attractions together.",
        "Confirm ferry schedules, weather, and tour inclusions before booking island activities.",
        "Bring sun protection and drinking water for outdoor excursions."
      ],
      days: [
        {
          title: "Historic Cebu and city landmarks",
          activities: [
            ["8:00 AM", "Breakfast", "Start with a local breakfast near your accommodation.", 220, "Walk"],
            ["9:00 AM", "Magellan's Cross", "Visit the historic cross pavilion near the Basilica area.", 0, "Taxi"],
            ["9:45 AM", "Basilica Minore del Santo Niño", "Explore the historic church grounds respectfully and observe service restrictions.", 0, "Walk"],
            ["11:00 AM", "Fort San Pedro", "Visit the Spanish-era fort and its historic grounds. Check current entrance arrangements.", 100, "Walk or taxi"],
            ["12:30 PM", "Lunch in downtown Cebu", "Try Cebuano dishes in a local restaurant.", 350, "Taxi"],
            ["2:30 PM", "Casa Gorordo Museum", "Explore heritage exhibits in a historic Cebu house. Confirm operating hours.", 150, "Taxi"],
            ["5:00 PM", "Cebu city food stop", "Enjoy an early dinner and local specialties.", 350, "Taxi"]
          ]
        },
        {
          title: "Views and Cebu's highlands",
          activities: [
            ["8:00 AM", "Breakfast", "Eat before traveling toward the uplands.", 220, "Walk"],
            ["9:00 AM", "Temple of Leah", "Explore the hilltop monument and viewpoints. Verify admission and current access.", 150, "Taxi or hired car"],
            ["11:00 AM", "Tops area", "Enjoy panoramic city views. Check the current venue entrance and operating conditions.", 250, "Hired car"],
            ["1:00 PM", "Lunch in the highlands", "Choose a restaurant in the Busay area.", 450, "Hired car"],
            ["3:00 PM", "Sirao Flower Garden", "Visit the flower garden if open and in season. Admission varies.", 200, "Hired car"],
            ["5:00 PM", "Return to Cebu City", "Allow extra time for descending traffic.", 300, "Hired car"]
          ]
        },
        {
          title: "Local food and shopping",
          activities: [
            ["8:00 AM", "Breakfast", "Enjoy a relaxed morning meal.", 220, "Walk"],
            ["9:30 AM", "Carbon Market area", "Explore local market culture. Keep valuables secure and be mindful of busy streets.", 150, "Taxi"],
            ["11:30 AM", "Cebu heritage walk", "Explore nearby historic streets and public landmarks.", 0, "Walk"],
            ["1:00 PM", "Cebuano lunch", "Try local dishes such as puso and grilled specialties.", 350, "Walk"],
            ["3:00 PM", "SM Seaside or city shopping", "Choose a convenient shopping center for souvenirs and indoor leisure.", 250, "Taxi"],
            ["5:30 PM", "Dinner", "Finish with a local meal before returning to your accommodation.", 350, "Taxi"]
          ]
        },
        {
          title: "Optional coastal extension",
          activities: [
            ["7:00 AM", "Early breakfast", "Prepare for a longer excursion and confirm your chosen tour in advance.", 250, "Walk"],
            ["9:00 AM", "Mactan coastal activity", "Choose a pre-booked beach or marine activity in Mactan. This is not included in city transport estimates.", 1200, "Pre-arranged transfer"],
            ["12:00 PM", "Lunch by the coast", "Have lunch near your activity provider.", 450, "Walk"],
            ["2:00 PM", "Leisure time", "Relax by the coast or return to the city.", 300, "Transfer"],
            ["5:00 PM", "Return", "Allow sufficient time for traffic.", 400, "Transfer"]
          ]
        }
      ]
    },

    manila: {
      name: "Manila",
      aliases: ["manila", "metro manila", "intramuros", "manila philippines"],
      country: "Philippines",
      currency: "PHP",
      daily: { stay: 1700, food: 850, transport: 550, activities: 500, extra: 250 },
      tips: [
        "Manila traffic is unpredictable. Use location-based clustering and avoid tight schedules.",
        "Intramuros is best explored on foot with sun protection and comfortable shoes.",
        "Use reputable ride-hailing or public transport and check current route information.",
        "Museum schedules, admission, and access may change; verify before visiting."
      ],
      days: [
        {
          title: "Intramuros heritage walk",
          activities: [
            ["8:00 AM", "Breakfast", "Eat near your accommodation before starting the heritage walk.", 220, "Walk"],
            ["9:00 AM", "Fort Santiago", "Explore the historic fort and grounds. Verify current entrance and museum access.", 150, "Walk"],
            ["10:30 AM", "Rizal Shrine", "Visit the museum dedicated to José Rizal within the historic fort complex.", 0, "Walk"],
            ["12:00 PM", "Lunch in Intramuros", "Choose a nearby Filipino restaurant or cafe.", 350, "Walk"],
            ["1:30 PM", "San Agustin Church and Museum", "Visit the historic church and museum, subject to current opening arrangements.", 200, "Walk"],
            ["3:30 PM", "Casa Manila", "Explore the reconstructed colonial-era house museum if open.", 150, "Walk"],
            ["5:00 PM", "Walls of Intramuros", "Enjoy an evening stroll in permitted public areas.", 100, "Walk"]
          ]
        },
        {
          title: "Museums and Manila's cultural center",
          activities: [
            ["8:00 AM", "Breakfast", "Start with a Filipino breakfast.", 220, "Walk"],
            ["9:30 AM", "National Museum of Fine Arts", "Explore Philippine art collections. Confirm opening days and galleries.", 0, "Taxi"],
            ["11:30 AM", "National Museum of Anthropology", "Discover Philippine cultural and historical collections.", 0, "Walk or taxi"],
            ["1:00 PM", "Lunch", "Choose a nearby restaurant.", 350, "Walk"],
            ["2:30 PM", "Rizal Park", "Visit the public park and Rizal Monument area.", 0, "Walk"],
            ["4:30 PM", "Manila Bay area", "Enjoy the waterfront area if conditions and access permit.", 150, "Taxi"]
          ]
        },
        {
          title: "Markets and city experiences",
          activities: [
            ["8:00 AM", "Breakfast", "Enjoy breakfast near your accommodation.", 220, "Walk"],
            ["9:30 AM", "Binondo", "Explore Manila's historic Chinatown and its streets.", 100, "Taxi"],
            ["10:30 AM", "Binondo food walk", "Try selected local snacks and Chinese-Filipino food. Keep the tasting budget controlled.", 350, "Walk"],
            ["12:30 PM", "Lunch in Binondo", "Have a sit-down meal at a local restaurant.", 350, "Walk"],
            ["2:30 PM", "Escolta heritage area", "Discover historic commercial buildings and public streets.", 100, "Walk"],
            ["4:30 PM", "Souvenir and coffee stop", "Finish with a cafe visit or local shopping.", 250, "Taxi"]
          ]
        },
        {
          title: "Leisure and neighborhood discovery",
          activities: [
            ["9:00 AM", "Relaxed breakfast", "Take a slower morning and check local traffic.", 250, "Walk"],
            ["10:30 AM", "Ayala Museum", "Visit Philippine history and art exhibits in Makati. Verify opening and admission.", 350, "Taxi"],
            ["1:00 PM", "Lunch in Makati", "Choose a restaurant around the museum or nearby district.", 450, "Walk"],
            ["3:00 PM", "Greenbelt area", "Enjoy a relaxed shopping and leisure stop.", 250, "Walk"],
            ["5:00 PM", "Return to accommodation", "Allow time for traffic and packing.", 300, "Ride-hailing"]
          ]
        }
      ]
    },

    boracay: {
      name: "Boracay",
      aliases: ["boracay", "boracay island"],
      country: "Philippines",
      daily: { stay: 2200, food: 1000, transport: 550, activities: 900, extra: 300 },
      tips: [
        "Transfers commonly involve Caticlan or another gateway, a boat crossing, and local transport; gateway fares are excluded from this estimate.",
        "Environmental and tourism requirements may apply. Check current rules and fees before traveling.",
        "Water activities depend on weather, sea conditions, and accredited operators.",
        "Respect beach rules and avoid leaving litter or disturbing marine life."
      ],
      days: [
        {
          title: "White Beach and island relaxation",
          activities: [
            ["8:00 AM", "Breakfast", "Have breakfast near your accommodation.", 250, "Walk"],
            ["9:00 AM", "White Beach", "Enjoy the beach and swimming where conditions are safe.", 0, "Walk"],
            ["11:00 AM", "Beachfront stroll", "Explore the shoreline and nearby local shops.", 150, "Walk"],
            ["12:30 PM", "Lunch", "Choose a local restaurant near the beach.", 450, "Walk"],
            ["2:00 PM", "Beach leisure", "Relax, swim, or book a permitted beach activity.", 350, "Walk"],
            ["5:00 PM", "Sunset by White Beach", "Enjoy the sunset while respecting local beach rules.", 0, "Walk"],
            ["6:30 PM", "Dinner", "Have dinner in the beachfront area.", 500, "Walk"]
          ]
        },
        {
          title: "Island scenery and marine activities",
          activities: [
            ["7:30 AM", "Breakfast", "Eat before your scheduled marine excursion.", 250, "Walk"],
            ["8:30 AM", "Pre-booked island-hopping tour", "Visit selected coastal stops with an accredited operator. Stops depend on conditions and permits.", 1200, "Boat"],
            ["12:00 PM", "Tour lunch", "Check whether lunch is included. Budget separately if it is not.", 450, "Boat"],
            ["2:00 PM", "Return and rest", "Return to your accommodation and take a break.", 150, "Boat or walk"],
            ["4:30 PM", "Beach leisure", "Enjoy a relaxed afternoon near your accommodation.", 0, "Walk"],
            ["6:30 PM", "Dinner", "Choose a local dining spot.", 500, "Walk"]
          ]
        },
        {
          title: "Local exploration and slow travel",
          activities: [
            ["8:00 AM", "Breakfast", "Have a relaxed breakfast.", 250, "Walk"],
            ["9:30 AM", "Puka Beach", "Visit the northern beach area and enjoy the coastal scenery.", 150, "E-trike"],
            ["11:30 AM", "Beach time", "Relax and swim only in designated safe areas.", 0, "Walk"],
            ["1:00 PM", "Lunch", "Have lunch near the beach or return toward the main area.", 450, "E-trike"],
            ["3:00 PM", "D'Mall area", "Browse shops and local products.", 250, "E-trike or walk"],
            ["5:00 PM", "Sunset", "Finish the day by the sea.", 0, "Walk"],
            ["6:30 PM", "Dinner", "Enjoy a final island dinner.", 500, "Walk"]
          ]
        },
        {
          title: "Flexible beach day",
          activities: [
            ["8:30 AM", "Breakfast", "Enjoy a slower morning.", 250, "Walk"],
            ["10:00 AM", "Choose a beach", "Return to a favorite beach or explore another accessible shoreline.", 200, "E-trike"],
            ["12:30 PM", "Lunch", "Try a local restaurant.", 450, "Walk"],
            ["2:00 PM", "Optional activity", "Choose a locally available activity after checking safety and operator credentials.", 800, "Local provider"],
            ["5:00 PM", "Sunset and relaxation", "Enjoy the shoreline and prepare for departure.", 100, "Walk"]
          ]
        }
      ]
    },

    "puerto princesa": {
      name: "Puerto Princesa",
      aliases: ["puerto princesa", "puerto princesa palawan", "palawan puerto princesa"],
      country: "Philippines",
      currency: "PHP",
      daily: { stay: 1600, food: 800, transport: 750, activities: 950, extra: 250 },
      tips: [
        "The Underground River is outside the city and usually requires advance arrangements, permits, and transport.",
        "Tour availability can be affected by weather and permit limits.",
        "Confirm tour pickup times, inclusions, and environmental fees with a reputable operator.",
        "Avoid assuming city attractions and distant coastal excursions fit into the same day."
      ],
      days: [
        {
          title: "City sights and local culture",
          activities: [
            ["8:00 AM", "Breakfast", "Have breakfast in Puerto Princesa.", 220, "Walk"],
            ["9:00 AM", "Palawan Heritage Center", "Explore cultural and historical exhibits if open.", 150, "Tricycle"],
            ["10:30 AM", "Immaculate Conception Cathedral", "Visit the city landmark respectfully.", 0, "Tricycle"],
            ["12:00 PM", "Lunch", "Try local Palawan food.", 350, "Tricycle"],
            ["2:00 PM", "Baywalk", "Enjoy a waterfront stroll and local atmosphere.", 100, "Tricycle"],
            ["4:30 PM", "Local market and souvenir stop", "Browse local products and prepare for the next excursion.", 250, "Tricycle"],
            ["6:30 PM", "Dinner", "Choose a local restaurant.", 350, "Tricycle"]
          ]
        },
        {
          title: "Puerto Princesa Underground River",
          activities: [
            ["6:00 AM", "Early breakfast", "Prepare for a full-day excursion and confirm your tour pickup.", 250, "Tour transfer"],
            ["8:30 AM", "Sabang arrival", "Follow your operator's registration and permit instructions.", 250, "Van"],
            ["9:30 AM", "Underground River tour", "Take the permitted boat excursion with the authorized operator.", 1500, "Boat"],
            ["12:00 PM", "Lunch in Sabang", "Have lunch; confirm whether it is included in your tour package.", 450, "Walk"],
            ["2:00 PM", "Return journey", "Travel back toward Puerto Princesa. Road times vary.", 350, "Van"],
            ["5:30 PM", "Rest and dinner", "Keep the evening light after the excursion.", 350, "Tricycle"]
          ]
        },
        {
          title: "Nature and coastal discovery",
          activities: [
            ["7:30 AM", "Breakfast", "Eat before heading out.", 220, "Walk"],
            ["9:00 AM", "Honda Bay excursion", "Join a permitted island-hopping tour with confirmed stops and fees.", 1400, "Boat"],
            ["12:00 PM", "Island lunch", "Check tour inclusions; bring funds for meals and environmental charges.", 450, "Boat"],
            ["2:00 PM", "Marine leisure", "Enjoy permitted swimming or beach activities if conditions allow.", 200, "Boat"],
            ["4:00 PM", "Return to city", "Allow time for transfer and rest.", 350, "Van"],
            ["6:30 PM", "Dinner", "Enjoy a local dinner.", 350, "Tricycle"]
          ]
        },
        {
          title: "Relaxed city day",
          activities: [
            ["8:30 AM", "Breakfast", "Take a relaxed morning.", 220, "Walk"],
            ["10:00 AM", "Mitra's Ranch area", "Visit the viewpoint area if open and accessible.", 250, "Tricycle"],
            ["12:30 PM", "Lunch", "Have lunch in the city.", 350, "Tricycle"],
            ["2:00 PM", "Local shopping", "Browse local crafts and food products.", 250, "Tricycle"],
            ["4:30 PM", "Baywalk", "Enjoy a final coastal stroll.", 100, "Tricycle"],
            ["6:00 PM", "Dinner", "Finish with a local meal.", 350, "Tricycle"]
          ]
        }
      ]
    },

    singapore: {
      name: "Singapore",
      aliases: ["singapore"],
      country: "Singapore",
      currency: "PHP",
      daily: { stay: 5000, food: 1800, transport: 700, activities: 1600, extra: 500 },
      tips: [
        "Singapore costs are shown in approximate PHP conversions; exchange rates change.",
        "Use an appropriate public transport payment method and check current fare rules.",
        "Gardens, museums, and attractions may have separate ticketed areas.",
        "Observe local laws, public cleanliness rules, and posted restrictions."
      ],
      days: [
        {
          title: "Marina Bay icons",
          activities: [
            ["8:00 AM", "Breakfast", "Enjoy breakfast at a nearby cafe or hawker center.", 500, "MRT or walk"],
            ["9:00 AM", "Merlion Park", "Visit the iconic waterfront landmark and take photos.", 0, "MRT or walk"],
            ["10:30 AM", "Marina Bay waterfront", "Explore the public promenade and skyline.", 0, "Walk"],
            ["12:00 PM", "Lunch at a hawker center", "Try local Singaporean dishes and keep the meal budget reasonable.", 500, "MRT"],
            ["2:00 PM", "Gardens by the Bay", "Explore outdoor gardens; ticketed conservatories are extra.", 1200, "MRT"],
            ["5:30 PM", "Marina Bay Sands area", "Enjoy the public waterfront and architecture.", 0, "Walk"],
            ["7:00 PM", "Dinner", "Have dinner at a hawker center or casual restaurant.", 600, "MRT"]
          ]
        },
        {
          title: "Culture and neighborhoods",
          activities: [
            ["8:00 AM", "Breakfast", "Start with local kaya toast or another breakfast option.", 450, "MRT"],
            ["9:30 AM", "Chinatown", "Explore the heritage streets and public cultural areas.", 0, "MRT or walk"],
            ["11:00 AM", "Buddha Tooth Relic Temple", "Visit respectfully and check visitor access.", 0, "Walk"],
            ["12:30 PM", "Chinatown food center", "Enjoy a local hawker lunch.", 500, "Walk"],
            ["2:30 PM", "Little India", "Explore colorful streets, shops, and cultural landmarks.", 250, "MRT"],
            ["4:30 PM", "Kampong Glam", "Visit the heritage neighborhood and Sultan Mosque exterior; respect worshipper areas.", 250, "MRT"],
            ["6:30 PM", "Dinner", "Choose a local dining option.", 600, "MRT"]
          ]
        },
        {
          title: "Gardens, shopping and city life",
          activities: [
            ["8:00 AM", "Breakfast", "Enjoy breakfast near your accommodation.", 450, "MRT"],
            ["9:30 AM", "Singapore Botanic Gardens", "Explore the public gardens and landscaped paths.", 0, "MRT"],
            ["12:00 PM", "Lunch", "Have lunch at a nearby food center.", 500, "MRT"],
            ["2:00 PM", "Orchard Road", "Browse shopping areas and public spaces.", 300, "MRT"],
            ["4:30 PM", "National Gallery Singapore", "Visit galleries if open; ticketing and exhibitions vary.", 1000, "MRT"],
            ["7:00 PM", "Dinner", "Enjoy a final local meal.", 600, "MRT"]
          ]
        },
        {
          title: "Leisure and waterfront extension",
          activities: [
            ["9:00 AM", "Breakfast", "Take a slower morning.", 500, "MRT"],
            ["10:30 AM", "Sentosa public areas", "Explore accessible public areas; paid attractions are optional.", 500, "MRT and local transit"],
            ["1:00 PM", "Lunch", "Have lunch on the island.", 700, "Walk"],
            ["3:00 PM", "Beach leisure", "Relax at a public beach and observe posted rules.", 0, "Walk"],
            ["5:30 PM", "Return to city", "Allow time for transit.", 500, "Transit"],
            ["7:00 PM", "Dinner", "Choose a final Singapore meal.", 700, "MRT"]
          ]
        }
      ]
    },

    tokyo: {
      name: "Tokyo",
      aliases: ["tokyo", "tokyo japan"],
      country: "Japan",
      currency: "PHP",
      daily: { stay: 5500, food: 2000, transport: 900, activities: 1800, extra: 600 },
      tips: [
        "Tokyo is large. Keep each day focused on one or two nearby districts.",
        "Rail fares and passes depend on routes. Check current fares and service times.",
        "Some temples, shrines, and gardens close earlier than shopping areas.",
        "The PHP amounts are illustrative conversion estimates, not current exchange quotes."
      ],
      days: [
        {
          title: "Asakusa and Tokyo's traditional side",
          activities: [
            ["8:00 AM", "Japanese breakfast", "Try a local breakfast or convenience-store meal.", 500, "Train"],
            ["9:00 AM", "Senso-ji Temple", "Visit the historic temple grounds respectfully.", 0, "Train and walk"],
            ["10:30 AM", "Nakamise Street", "Browse traditional shops and snacks, subject to opening times.", 500, "Walk"],
            ["12:00 PM", "Lunch in Asakusa", "Enjoy a local noodle or rice meal.", 800, "Walk"],
            ["2:00 PM", "Sumida Park", "Enjoy riverside views and a relaxed stroll.", 0, "Walk"],
            ["4:00 PM", "Tokyo Skytree area", "Explore the complex; observation deck tickets are separate.", 1800, "Walk or train"],
            ["6:30 PM", "Dinner", "Choose a local restaurant in the area.", 1000, "Train"]
          ]
        },
        {
          title: "Shibuya and Harajuku",
          activities: [
            ["8:00 AM", "Breakfast", "Have breakfast near your hotel.", 500, "Train"],
            ["9:00 AM", "Meiji Jingu", "Walk through the shrine's forested approach and grounds.", 0, "Train and walk"],
            ["11:00 AM", "Harajuku", "Explore Takeshita Street and nearby shops when open.", 700, "Walk"],
            ["12:30 PM", "Lunch", "Enjoy a Japanese casual meal.", 900, "Walk"],
            ["2:00 PM", "Omotesando", "Explore architecture, shopping, and cafes.", 500, "Walk"],
            ["4:00 PM", "Shibuya Crossing", "Visit the famous crossing and surrounding public areas.", 0, "Train"],
            ["6:00 PM", "Shibuya dinner", "Try a local restaurant.", 1200, "Walk"]
          ]
        },
        {
          title: "Ueno and Akihabara",
          activities: [
            ["8:00 AM", "Breakfast", "Start with a local breakfast.", 500, "Train"],
            ["9:00 AM", "Ueno Park", "Enjoy the park and outdoor spaces.", 0, "Train"],
            ["10:30 AM", "Tokyo National Museum", "Explore Japanese art and history if open; admission varies.", 1000, "Walk"],
            ["12:30 PM", "Lunch in Ueno", "Have lunch at a local restaurant.", 800, "Walk"],
            ["2:30 PM", "Akihabara", "Explore electronics, anime, and gaming shops.", 500, "Train"],
            ["5:00 PM", "Local cafe", "Take a break and enjoy a cafe experience.", 800, "Walk"],
            ["6:30 PM", "Dinner", "Finish with a Japanese meal.", 1200, "Walk"]
          ]
        },
        {
          title: "Flexible Tokyo extension",
          activities: [
            ["9:00 AM", "Breakfast", "Enjoy a relaxed morning.", 500, "Train"],
            ["10:30 AM", "Shinjuku Gyoen", "Explore the landscaped garden if open; check admission and seasonal rules.", 500, "Train"],
            ["1:00 PM", "Lunch", "Have lunch in Shinjuku.", 900, "Walk"],
            ["3:00 PM", "Shinjuku district", "Explore public streets and shopping areas.", 500, "Walk"],
            ["5:30 PM", "Observation or leisure", "Choose an observation deck or free public viewpoint after checking access.", 1500, "Train"],
            ["7:00 PM", "Dinner", "Enjoy a final Tokyo dinner.", 1200, "Walk"]
          ]
        }
      ]
    },

    bangkok: {
      name: "Bangkok",
      aliases: ["bangkok", "bangkok thailand"],
      country: "Thailand",
      currency: "PHP",
      daily: { stay: 3000, food: 1300, transport: 800, activities: 1200, extra: 400 },
      tips: [
        "Bangkok traffic can be intense. Use BTS, MRT, river boats, or taxis based on route and conditions.",
        "Dress modestly for temple visits and follow footwear and photography rules.",
        "Confirm current temple opening hours and entrance fees.",
        "PHP costs are approximate conversion estimates and can change with exchange rates."
      ],
      days: [
        {
          title: "Historic temples and the riverside",
          activities: [
            ["8:00 AM", "Thai breakfast", "Try a local breakfast near your accommodation.", 400, "BTS or walk"],
            ["9:00 AM", "Grand Palace", "Visit the royal complex if open and follow dress requirements.", 1500, "Taxi or boat"],
            ["11:30 AM", "Wat Pho", "Explore the temple complex and Reclining Buddha area.", 500, "Walk"],
            ["1:00 PM", "Lunch", "Enjoy Thai food nearby.", 500, "Walk"],
            ["2:30 PM", "Wat Arun", "Visit the riverside temple and check current access.", 400, "River boat"],
            ["5:00 PM", "Chao Phraya riverside", "Enjoy the waterfront and public areas.", 250, "Boat"],
            ["7:00 PM", "Dinner", "Try a local Thai restaurant.", 700, "Transit"]
          ]
        },
        {
          title: "Markets and city neighborhoods",
          activities: [
            ["8:00 AM", "Breakfast", "Enjoy a local breakfast.", 400, "BTS"],
            ["9:30 AM", "Jim Thompson House", "Visit the traditional Thai house museum if open.", 700, "BTS"],
            ["12:00 PM", "Lunch", "Try Thai noodles or rice dishes.", 500, "Walk"],
            ["1:30 PM", "Siam district", "Explore shopping centers and public spaces.", 500, "BTS"],
            ["4:00 PM", "Lumphini Park", "Enjoy a walk and a break from the city.", 0, "MRT"],
            ["6:30 PM", "Dinner", "Have dinner at a local restaurant or food center.", 700, "Transit"]
          ]
        },
        {
          title: "Culture and local food",
          activities: [
            ["8:00 AM", "Breakfast", "Start with a local meal.", 400, "Transit"],
            ["9:30 AM", "Golden Mount (Wat Saket)", "Explore the temple and viewpoint if access is available.", 300, "Taxi"],
            ["11:30 AM", "Old Bangkok streets", "Discover historic streets and local neighborhood life.", 200, "Walk"],
            ["1:00 PM", "Lunch", "Try regional Thai dishes.", 500, "Walk"],
            ["3:00 PM", "Chinatown", "Explore Yaowarat and its food culture during appropriate hours.", 300, "Transit"],
            ["5:30 PM", "Street food exploration", "Choose reputable stalls and be mindful of food safety.", 700, "Walk"],
            ["7:00 PM", "Dinner", "Finish with a Thai meal.", 700, "Walk"]
          ]
        },
        {
          title: "Relaxed city extension",
          activities: [
            ["9:00 AM", "Breakfast", "Take a slower morning.", 400, "Transit"],
            ["10:30 AM", "Bangkok National Museum", "Explore collections if open; check schedules in advance.", 500, "Taxi"],
            ["1:00 PM", "Lunch", "Have lunch near the museum or old city.", 500, "Walk"],
            ["3:00 PM", "River cruise or ferry", "Choose a public river transport experience after checking routes and fares.", 500, "Boat"],
            ["5:00 PM", "Leisure time", "Rest, shop, or return to your hotel.", 300, "Transit"],
            ["7:00 PM", "Dinner", "Enjoy a final local dinner.", 700, "Transit"]
          ]
        }
      ]
    }
  };

  const interestKeywords = {
    relaxation: ["relax", "relaxation", "leisure", "beach", "spa", "slow travel"],
    adventure: ["adventure", "outdoor", "hiking", "hike", "trek", "water sports", "sports"],
    food: ["food", "foodie", "culinary", "restaurant", "cuisine", "dining", "eating"],
    culture: ["culture", "cultural", "heritage", "history", "historical", "museum", "traditional"],
    nature: ["nature", "sightseeing", "scenery", "landscape", "garden", "view", "mountain"],
    shopping: ["shopping", "shop", "entertainment", "nightlife", "market"],
    romantic: ["romantic", "couple", "honeymoon", "date"],
    family: ["family", "kids", "children", "family-friendly"]
  };

  function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, (char) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    }[char]));
  }

  function money(value) {
    return "₱" + Math.round(value).toLocaleString("en-PH");
  }

  function addMessage(role, content, isHTML = false) {
    const wrapper = document.createElement("div");
    wrapper.className = `message ${role}`;

    const avatar = document.createElement("div");
    avatar.className = "message-avatar";
    avatar.textContent = role === "user" ? "YOU" : "TE";

    const messageContent = document.createElement("div");
    messageContent.className = "message-content";

    const name = document.createElement("div");
    name.className = "message-name";
    name.textContent = role === "user" ? "You" : "TripEase";

    const bubble = document.createElement("div");
    bubble.className = "message-bubble";

    if (isHTML) {
      bubble.innerHTML = content;
    } else {
      const paragraph = document.createElement("p");
      paragraph.textContent = content;
      bubble.appendChild(paragraph);
    }

    messageContent.append(name, bubble);
    wrapper.append(avatar, messageContent);
    chatMessages.appendChild(wrapper);

    wrapper.scrollIntoView({ behavior: "smooth", block: "nearest" });

    return wrapper;
  }

  function showTyping() {
    const wrapper = document.createElement("div");
    wrapper.className = "message assistant typing-message";

    wrapper.innerHTML = `
      <div class="message-avatar">TE</div>
      <div class="message-content">
        <div class="message-name">TripEase</div>
        <div class="message-bubble typing-indicator" aria-label="Preparing your itinerary">
          <span></span><span></span><span></span>
        </div>
      </div>
    `;

    chatMessages.appendChild(wrapper);
    wrapper.scrollIntoView({ behavior: "smooth", block: "nearest" });

    return wrapper;
  }

  function findDestination(text) {
    const normalized = text.toLowerCase().trim();

    for (const key of Object.keys(destinations)) {
      const destination = destinations[key];

      for (const alias of destination.aliases) {
        if (normalized === alias || normalized.includes(alias)) {
          return key;
        }
      }
    }

    return null;
  }

  function getBudget(text) {
    const normalized = text.toLowerCase().replace(/,/g, "");

    if (
      normalized.includes("no budget") ||
      normalized.includes("suggest a budget") ||
      normalized.includes("suggest budget") ||
      normalized.includes("you decide") ||
      normalized.includes("not sure") ||
      normalized.includes("unsure")
    ) {
      return null;
    }

    let match = normalized.match(/(?:₱|php\s*)(\d+(?:\.\d+)?)\s*(k)?/i);

    if (!match) {
      match = normalized.match(/(\d+(?:\.\d+)?)\s*(k)?\s*(?:php|pesos|peso)/i);
    }

    if (match) {
      let amount = Number(match[1]);
      if (match[2] && match[2].toLowerCase() === "k") amount *= 1000;
      return amount;
    }

    // Fallback: first number not associated with days.
    const withoutDays = normalized.replace(/\d+\s*(?:days?|d)\b/g, "");
    const numberMatch = withoutDays.match(/\b(\d{3,7})\b/);

    return numberMatch ? Number(numberMatch[1]) : null;
  }

  function getDuration(text) {
    const match = text.toLowerCase().match(/(\d+)\s*(?:days?|d)\b/);

    if (match) {
      return Math.max(1, Math.min(4, Number(match[1])));
    }

    const wordNumbers = {
      one: 1,
      two: 2,
      three: 3,
      four: 4
    };

    const lower = text.toLowerCase();

    for (const [word, number] of Object.entries(wordNumbers)) {
      if (lower.includes(`${word} day`) || lower.includes(`${word}-day`)) {
        return number;
      }
    }

    return null;
  }

  function getInterests(text) {
    const normalized = text.toLowerCase();
    const interests = [];

    for (const [category, keywords] of Object.entries(interestKeywords)) {
      if (keywords.some((keyword) => normalized.includes(keyword))) {
        interests.push(category);
      }
    }

    return interests;
  }

  function getInterestLabels(interests) {
    const labels = {
      relaxation: "Relaxation and leisure",
      adventure: "Adventure and outdoor activities",
      food: "Food and culinary exploration",
      culture: "Culture and heritage",
      nature: "Nature and sightseeing",
      shopping: "Shopping and entertainment",
      romantic: "Romantic getaway",
      family: "Family-friendly activities"
    };

    return interests.map((interest) => labels[interest] || interest);
  }

  function estimateBudget(destination, duration, interests) {
    const daily = destination.daily;

    let multiplier = 1;

    if (interests.includes("adventure")) multiplier += 0.08;
    if (interests.includes("romantic")) multiplier += 0.12;
    if (interests.includes("family")) multiplier += 0.15;
    if (interests.includes("shopping")) multiplier += 0.12;

    const lodging = daily.stay * Math.max(1, duration - 1);
    const food = daily.food * duration;
    const transport = daily.transport * duration;
    const activities = daily.activities * duration * multiplier;
    const extras = daily.extra * duration;

    const total = lodging + food + transport + activities + extras;

    return {
      lodging,
      food,
      transport,
      activities,
      extras,
      total: Math.round(total),
      dailyAverage: Math.round(total / duration)
    };
  }

  function buildBudgetHTML(budget, suppliedBudget) {
    const isOver = suppliedBudget && budget.total > suppliedBudget;

    return `
      <section class="budget-card">
        <h3>✦ Estimated trip budget</h3>
        <p class="budget-subtitle">
          Approximate per-person costs in Philippine pesos.
          Accommodation assumes a basic-to-midrange room.
        </p>

        <div class="budget-line">
          <span>Accommodation</span>
          <strong>${money(budget.lodging)}</strong>
        </div>

        <div class="budget-line">
          <span>Food and dining</span>
          <strong>${money(budget.food)}</strong>
        </div>

        <div class="budget-line">
          <span>Local transportation</span>
          <strong>${money(budget.transport)}</strong>
        </div>

        <div class="budget-line">
          <span>Activities and entrance fees</span>
          <strong>${money(budget.activities)}</strong>
        </div>

        <div class="budget-line">
          <span>Other expenses</span>
          <strong>${money(budget.extras)}</strong>
        </div>

        <div class="budget-total">
          <span>Estimated total</span>
          <strong>${money(budget.total)}</strong>
        </div>

        <div class="budget-line">
          <span>Average per day</span>
          <strong>${money(budget.dailyAverage)}</strong>
        </div>

        ${
          suppliedBudget
            ? `<div class="budget-line">
                <span>Your budget</span>
                <strong>${money(suppliedBudget)}</strong>
              </div>`
            : ""
        }

        ${
          isOver
            ? `<div class="budget-warning">
                ⚠️ This sample plan is above your stated budget by
                ${money(budget.total - suppliedBudget)}.
                Consider budget accommodation, fewer paid activities,
                simpler meals, and public transport. This estimate excludes
                long-distance travel to and from the destination.
              </div>`
            : suppliedBudget
              ? `<div class="budget-warning">
                  ✓ The sample estimate is within your stated budget.
                  Keep a reserve for unexpected expenses and gateway transport.
                </div>`
              : ""
        }
      </section>
    `;
  }

  function buildDayHTML(day, index, destination) {
    const activitiesHTML = day.activities.map((activity) => {
      const [time, title, description, cost, transport] = activity;

      return `
        <div class="schedule-item">
          <div class="schedule-time">${escapeHTML(time)}</div>

          <div class="schedule-details">
            <h4>${escapeHTML(title)}</h4>
            <p>${escapeHTML(description)}</p>

            <div class="schedule-meta">
              <span class="meta-pill">${escapeHTML(transport)}</span>
              <span class="meta-pill cost">
                ${cost === 0 ? "Free / no admission estimate" : "Est. " + money(cost)}
              </span>
            </div>
          </div>
        </div>
      `;
    }).join("");

    const dayEstimate = Math.round(
      destination.daily.food +
      destination.daily.transport +
      destination.daily.activities +
      destination.daily.extra
    );

    return `
      <section class="day-card">
        <div class="day-heading">
          <div class="day-number">DAY ${index + 1}</div>

          <div>
            <h3>${escapeHTML(day.title)}</h3>
            <p>${index === 0 ? "Start exploring" : "Continue your journey"}</p>
          </div>

          <div class="day-cost">${money(dayEstimate)} / day*</div>
        </div>

        <div class="schedule">
          ${activitiesHTML}
        </div>
      </section>
    `;
  }

  function buildItinerary(destinationKey, preferences) {
    const destination = destinations[destinationKey];
    const duration = preferences.duration;

    const budget = estimateBudget(
      destination,
      duration,
      preferences.interests
    );

    const selectedDays = destination.days.slice(0, duration);

    const daysHTML = selectedDays.map((day, index) =>
      buildDayHTML(day, index, destination)
    ).join("");

    const labels = getInterestLabels(preferences.interests);

    const interestText = labels.length
      ? labels.join(", ")
      : "General sightseeing and balanced exploration";

    const itineraryHTML = `
      <div class="itinerary">

        <header class="itinerary-header">
          <div class="itinerary-kicker">YOUR PERSONALIZED TRAVEL PLAN</div>

          <h2>${escapeHTML(destination.name)} Adventure</h2>

          <p>
            A ${duration}-day sample itinerary shaped around
            ${escapeHTML(interestText)}.
            Activities are arranged by general area to help reduce unnecessary travel.
          </p>

          <div class="itinerary-stats">
            <div class="stat">
              <small>Destination</small>
              <strong>${escapeHTML(destination.name)}</strong>
            </div>

            <div class="stat">
              <small>Duration</small>
              <strong>${duration} ${duration === 1 ? "day" : "days"}</strong>
            </div>

            <div class="stat">
              <small>Estimated total</small>
              <strong>${money(budget.total)}</strong>
            </div>
          </div>
        </header>

        ${daysHTML}

        ${buildBudgetHTML(budget, preferences.budget)}

        <section class="travel-tips">
          <h3>✧ Practical travel tips</h3>
          <ul>
            ${destination.tips.map((tip) => `<li>${escapeHTML(tip)}</li>`).join("")}
            <li>Check opening hours, admission fees, transport schedules, and weather before leaving.</li>
            <li>Keep emergency funds separate from your planned trip budget.</li>
            <li>Use reputable accommodation, tour operators, and transport providers.</li>
          </ul>
        </section>

        <div class="itinerary-disclaimer">
          <strong>Important:</strong> This is a curated, offline sample itinerary,
          not a live-verified booking plan. Attraction schedules, transport,
          prices, access, and availability may change. Cost estimates are
          illustrative and may exclude flights, intercity transfers, travel
          insurance, and gateway fees. Confirm details with official providers
          before traveling.
          <br><br>
          *The day amount is a general daily planning estimate; itemized
          activities may be included in category estimates. Avoid adding
          the daily figure to the total budget a second time.
        </div>

      </div>
    `;

    currentPlan = {
      destination: destination.name,
      duration,
      budget,
      interests: preferences.interests
    };

    return itineraryHTML;
  }

  function askDestination() {
    currentDestination = null;
    tripPreferences = null;
    currentPlan = null;
    planningStage = "destination";

    composerTip.innerHTML =
      "<span>✦</span> Start with a destination, like “Baguio” or “Tokyo”.";

    chatInput.placeholder = "Where would you like to go?";

    addMessage(
      "assistant",
      "Welcome back, traveler! ✦ Where would you like to explore? You can enter a Philippine destination or one of our supported international cities."
    );
  }

  function askTripDetails(destinationKey) {
    currentDestination = destinationKey;
    planningStage = "details";

    const destination = destinations[destinationKey];

    composerTip.innerHTML =
      "<span>✦</span> Answer all three in one message, or say “suggest a budget”.";

    chatInput.placeholder =
      "Budget, number of days, and interests...";

    addMessage(
      "assistant",
      `Great choice! ${destination.name} has plenty to explore. ✦\n\nTell me these three things together:\n\n1. **Estimated total budget:** How much would you like to spend? You can say “suggest a budget” if you're unsure.\n\n2. **Duration:** How many days will you stay? (1–4 days for this offline planner.)\n\n3. **Travel interests:** Choose any combination—relaxation, adventure, food, culture, nature, shopping, romantic, or family-friendly.\n\nExample: “₱12,000, 3 days, food, culture, and sightseeing.”`
    );
  }

  function processTripDetails(text) {
    const budget = getBudget(text);
    const duration = getDuration(text);
    const interests = getInterests(text);

    const budgetIsExplicitlyUncertain =
      /not sure|unsure|suggest.*budget|you decide|no budget/i.test(text);

    if (!duration) {
      addMessage(
        "assistant",
        "How many days will you be staying? Please include the duration, such as 2 days or 3 days."
      );
      return;
    }

    if (!interests.length) {
      addMessage(
        "assistant",
        "What travel experiences do you enjoy? You can choose multiple interests, such as food, culture, nature, adventure, relaxation, shopping, romance, or family-friendly activities."
      );
      return;
    }

    const finalBudget = budgetIsExplicitlyUncertain ? null : budget;

    tripPreferences = {
      budget: finalBudget,
      duration,
      interests
    };

    const destination = destinations[currentDestination];

    const typing = showTyping();

    sendButton.disabled = true;

    window.setTimeout(() => {
      typing.remove();
      sendButton.disabled = false;

      const estimate = estimateBudget(destination, duration, interests);

      if (!finalBudget) {
        addMessage(
          "assistant",
          `For ${duration} ${duration === 1 ? "day" : "days"} in ${destination.name}, a reasonable sample planning budget is around ${money(estimate.total)} per person, excluding flights and long-distance travel. This is an offline estimate, not a current quotation.\n\nI'll use that as your suggested budget and prepare your itinerary. You can adjust your budget afterward.`
        );
      }

      const itinerary = buildItinerary(currentDestination, tripPreferences);

      addMessage("assistant", itinerary, true);

      planningStage = "finished";

      composerTip.innerHTML =
        "<span>✦</span> Want to start another destination or adjust your trip?";

      chatInput.placeholder =
        "Ask for another destination or start a new trip...";
    }, 500);
  }

  function processUserMessage(text) {
    addMessage("user", text);

    if (planningStage === "destination") {
      const destinationKey = findDestination(text);

      if (!destinationKey) {
        addMessage(
          "assistant",
          "I don't have a curated offline itinerary for that destination yet. To avoid inventing landmarks or presenting unverified information as fact, please try one of these supported destinations: Baguio, Cebu, Manila, Boracay, Puerto Princesa, Singapore, Tokyo, or Bangkok."
        );
        return;
      }

      askTripDetails(destinationKey);
      return;
    }

    if (planningStage === "details") {
      processTripDetails(text);
      return;
    }

    if (planningStage === "finished") {
      const destinationKey = findDestination(text);

      if (destinationKey) {
        askTripDetails(destinationKey);
        return;
      }

      if (/new trip|start over|another trip|restart/i.test(text)) {
        askDestination();
        return;
      }

      addMessage(
        "assistant",
        "I can create another offline itinerary for a supported destination. Enter a destination name, or click “Start a new trip” to begin again."
      );
    }
  }

  chatForm.addEventListener("submit", (event) => {
    event.preventDefault();

    const text = chatInput.value.trim();

    if (!text) return;

    chatInput.value = "";
    chatInput.style.height = "auto";

    processUserMessage(text);
  });

  chatInput.addEventListener("input", () => {
    chatInput.style.height = "auto";
    chatInput.style.height =
      Math.min(chatInput.scrollHeight, 180) + "px";
  });

  chatInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      chatForm.requestSubmit();
    }
  });

  newTripButton.addEventListener("click", () => {
    chatMessages.innerHTML = "";
    welcomeSection.style.display = "flex";

    currentDestination = null;
    planningStage = "destination";
    currentPlan = null;
    tripPreferences = null;

    chatInput.value = "";
    chatInput.placeholder = "Where would you like to go?";
    composerTip.innerHTML =
      "<span>✦</span> Start with a destination, like “Baguio” or “Tokyo”.";

    sidebar.classList.remove("open");

    chatInput.focus();
  });

  document.querySelectorAll("[data-destination]").forEach((button) => {
    button.addEventListener("click", () => {
      const destination = button.dataset.destination;
      welcomeSection.style.display = "none";

      const destinationKey = findDestination(destination);

      if (destinationKey) {
        addMessage("user", destination);
        askTripDetails(destinationKey);
      }
    });
  });

  mobileMenu.addEventListener("click", () => {
    sidebar.classList.toggle("open");
  });

  // Close sidebar on outside click on mobile.
  document.addEventListener("click", (event) => {
    if (
      window.innerWidth <= 780 &&
      sidebar.classList.contains("open") &&
      !sidebar.contains(event.target) &&
      !mobileMenu.contains(event.target)
    ) {
      sidebar.classList.remove("open");
    }
  });

});
