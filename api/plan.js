
const MODEL = process.env.OPENAI_MODEL || "gpt-6.2-astra";

const ALLOWED_CURRENCIES = [
  "PHP", "USD", "EUR", "GBP", "JPY",
  "SGD", "THB", "MYR", "IDR", "KRW"
];

async function openAIRequest(input, useSearch = false) {
  const response = await fetch(
    "https://api.openai.com/v1/responses",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: MODEL,
        input,
        ...(useSearch
          ? {
              tools: [
                {
                  type: "web_search",
                  search_context_size: "high"
                }
              ],
              tool_choice: "required"
            }
          : {})
      })
    }
  );

  const data = await response.json();

  if (!response.ok) {
    console.error("OpenAI API error:", data);

    throw new Error(
      data.error?.message || "OpenAI request failed."
    );
  }

  let text = "";

  const sources = [];

  for (const item of data.output || []) {
    if (item.type !== "message") continue;

    for (const content of item.content || []) {
      if (content.type === "output_text") {
        text += content.text || "";

        for (const annotation of content.annotations || []) {
          if (
            annotation.type === "url_citation" &&
            annotation.url
          ) {
            sources.push({
              title: annotation.title || annotation.url,
              url: annotation.url
            });
          }
        }
      }
    }
  }

  if (!text.trim()) {
    throw new Error("The AI returned an empty response.");
  }

  return {
    text,
    sources
  };
}

function researchPrompt(trip) {
  return `
You are the live destination research assistant for TripEase.

Research the user's destination using web search.

Destination: ${trip.destination}
Duration: ${trip.duration} days
Currency: ${trip.currency}
Interests: ${trip.interests.join(", ")}

Research real and useful information:

1. Actual attractions and landmarks.
2. Museums, parks, historical sites and cultural locations.
3. Genuine restaurants, markets and food districts.
4. Neighborhoods and geographic groupings.
5. Local transport options and connections.
6. Admission prices and costs where published.
7. Opening hours and closure days where available.
8. Official attraction and tourism websites.
9. Travel routes and realistic distances.
10. Accommodation areas and realistic price ranges.

Research rules:
- Prefer official and authoritative sources.
- Verify place names and locations.
- Do not fabricate businesses or landmarks.
- Do not invent prices, addresses, opening times or transport routes.
- Identify whether prices are current, approximate or unavailable.
- Gather enough suitable locations to cover every trip day.
- Identify locations suitable for the user's interests.
- Include source URLs.
- State uncertainties honestly.
- Do not claim availability or bookings without confirmation.

Return detailed structured research notes.
`;
}

function itineraryPrompt(trip, research) {
  let budgetInstruction;

  if (trip.budgetMode === "suggest") {
    budgetInstruction = `
The traveler does not know their budget.

Research and suggest a realistic budget for the whole trip,
based on destination, duration, interests, accommodation,
food, transport, entrance fees and activities.

Provide a practical budget range and a recommended target.
Explain budget, mid-range and higher-comfort possibilities
when useful.

Do not invent current prices.
`;
  } else {
    budgetInstruction = `
The traveler's total budget is ${trip.budget} ${trip.currency}
per person for the entire trip.

Treat this as the TOTAL trip budget, not a daily budget.

Try to keep the itinerary within this budget.
If the budget is unrealistic, explain why and offer a lower-cost
alternative and a realistic minimum estimate.
`;
  }

  return `
You are TripEase AI, a professional travel planner.

Create a complete, practical and personalized travel itinerary.

TRIP DETAILS

Destination: ${trip.destination}
Duration: ${trip.duration} days
Currency: ${trip.currency}
Interests: ${trip.interests.join(", ")}

BUDGET:
${budgetInstruction}

DESTINATION RESEARCH:
${research}

CORE OBJECTIVE:

Transform a simple destination request into a detailed,
ready-to-use itinerary using real destinations, attractions,
landmarks, restaurants and travel experiences.

IMPORTANT ACCURACY RULES:

- Use actual named places supported by research.
- Never use generic placeholders.
- Never invent attractions, businesses, restaurants or landmarks.
- Never fabricate official links.
- Never present an unverified opening time as confirmed.
- Clearly label prices as estimates when appropriate.
- Use realistic transport durations and identify estimates.
- Group places geographically to reduce backtracking.
- Allow time for meals, queues, breaks and transfers.
- Avoid unrealistic schedules.
- Include appropriate accommodation recommendations.
- Do not claim that reservations have been made.
- Explain when dates are needed to confirm operating hours.
- Clearly state the assumed traveler count.
- Use ${trip.currency} consistently.

REQUIRED OUTPUT:

# Trip Overview

Include:
- Destination
- Trip duration
- Traveler assumptions
- Recommended accommodation area
- Recommended overall budget
- Budget feasibility
- Important travel considerations

# Before You Go

Include:
- Accommodation location advice
- Local transportation advice
- Booking priorities
- Official travel information
- Useful links
- Relevant practical considerations

# Complete Day-by-Day Itinerary

Generate exactly ${trip.duration} days.

For EVERY day provide:

- Day number and theme
- Geographic area
- Morning schedule
- Specific real attraction or landmark
- Suggested activity
- Estimated time at each location
- Transport to the next destination
- Estimated transfer duration
- Lunch at a real restaurant or credible food area
- Afternoon attractions
- Dinner recommendation
- Evening activity when suitable
- Breaks and realistic pacing
- Estimated attraction expenses
- Estimated food expenses
- Estimated transport expenses
- Daily total
- Useful source links

Explain WHY each attraction is recommended for the traveler's interests.

Do not merely list places.
Explain the practical sequence and how the traveler can follow it.

# Accommodation

Suggest suitable real hotels or accommodation options if research supports them.

Explain:
- Location
- Why it is suitable
- Approximate nightly price if supported
- Link to official website or booking source

Clearly state that prices and availability change.

# Complete Budget Breakdown

Include:
- Accommodation
- Transportation
- Meals
- Entrance fees
- Activities
- Shopping or miscellaneous
- Contingency
- Estimated total

Calculate totals consistently.

Clearly distinguish:
- Per-person costs
- Per-night costs
- Daily totals
- Whole-trip totals

Do not double-count costs.

# Practical Travel Guide

Include:
- Transportation tips
- Safety considerations
- Local etiquette
- Booking recommendations
- Money-saving advice
- Weather-related considerations where researched
- Rainy-day alternatives
- Accessibility notes when information is available

# Sources

Provide citations and clickable source URLs.

FINAL REVIEW:

Before answering, ensure:
- Exactly ${trip.duration} days are included.
- Every day has specific real places.
- The route is geographically sensible.
- Meals and transportation are addressed.
- Activity durations are realistic.
- The interests influence the itinerary.
- Budget calculations are consistent.
- Uncertain details are labeled.
- No generic placeholder attractions remain.
- No false claims of live booking or guaranteed availability.

Return a comprehensive, organized Markdown itinerary.
`;
}

function reviewPrompt(trip, draft) {
  return `
You are the final quality-control reviewer for TripEase AI.

Destination: ${trip.destination}
Duration: ${trip.duration} days
Currency: ${trip.currency}
Interests: ${trip.interests.join(", ")}

Review the complete itinerary.

Check:
- Are all requested days included?
- Are real named places used?
- Are any attractions generic or placeholders?
- Are the locations geographically sensible?
- Is the travel schedule realistic?
- Are transfer times included?
- Are meals and breaks included?
- Is accommodation addressed?
- Are costs clearly estimated?
- Are budget totals consistent?
- Are costs double-counted?
- Are unsupported claims clearly qualified?
- Are source links preserved?
- Does the itinerary match the interests?
- Is the suggested budget reasonable if the traveler requested budget assistance?

Do not invent facts.
Do not fabricate prices or sources.
Do not falsely claim verified live availability.
Do not shorten the itinerary.

Correct errors and return the COMPLETE improved itinerary.

Include every day, budget breakdown, practical tips and sources.

DRAFT:
${draft}
`;
}

module.exports = async function handler(req, res) {
  const allowedOrigins = [
    "https://mazeekeen19-ship-it.github.io"
  ];

  const origin = req.headers.origin;

  if (allowedOrigins.includes(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
  }

  res.setHeader("Vary", "Origin");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    return res.status(204).end();
  }

  if (req.method !== "POST") {
    return res.status(405).json({
      error: "Method not allowed. Use POST."
    });
  }

  if (!process.env.OPENAI_API_KEY) {
    return res.status(500).json({
      error: "Server configuration is missing the OpenAI API key."
    });
  }

  try {
    const body = req.body || {};

    const trip = {
      destination: String(body.destination || "").trim(),
      currency: String(body.currency || ""),
      budgetMode: String(body.budgetMode || ""),
      budget: Number(body.budget),
      duration: Number(body.duration),
      interests: body.interests
    };

    if (
      trip.destination.length < 2 ||
      trip.destination.length > 160
    ) {
      return res.status(400).json({
        error: "Please enter a valid destination."
      });
    }

    if (!ALLOWED_CURRENCIES.includes(trip.currency)) {
      return res.status(400).json({
        error: "Please select a supported currency."
      });
    }

    if (
      !Number.isInteger(trip.duration) ||
      trip.duration < 1 ||
      trip.duration > 14
    ) {
      return res.status(400).json({
        error: "Trip duration must be between 1 and 14 days."
      });
    }

    if (
      trip.budgetMode !== "suggest" &&
      trip.budgetMode !== "specified"
    ) {
      return res.status(400).json({
        error: "Please select a budget preference."
      });
    }

    if (
      trip.budgetMode === "specified" &&
      (!Number.isFinite(trip.budget) || trip.budget <= 0)
    ) {
      return res.status(400).json({
        error: "Please enter a valid total budget."
      });
    }

    if (
      !Array.isArray(trip.interests) ||
      trip.interests.length < 1 ||
      trip.interests.length > 10
    ) {
      return res.status(400).json({
        error: "Please choose at least one travel interest."
      });
    }

    trip.interests = trip.interests
      .map(value => String(value).slice(0, 100));

    // Stage 1: Research real destination information.
    const research = await openAIRequest(
      researchPrompt(trip),
      true
    );

    // Stage 2: Create the complete itinerary using research.
    const draft = await openAIRequest(
      itineraryPrompt(trip, research.text),
      true
    );

    // Stage 3: Review and correct itinerary quality.
    const final = await openAIRequest(
      reviewPrompt(trip, draft.text),
      false
    );

    const uniqueSources = Array.from(
      new Map(
        [...research.sources, ...draft.sources]
          .filter(source => /^https?:\/\//i.test(source.url))
          .map(source => [source.url, source])
      ).values()
    );

    let itinerary = final.text;

    if (uniqueSources.length > 0) {
      itinerary += "\n\n## Additional Research Sources\n";

      itinerary += uniqueSources
        .map(source =>
          `- [${source.title}](${source.url})`
        )
        .join("\n");
    }

    return res.status(200).json({
      itinerary,
      sources: uniqueSources,
      researched: true,
      reviewed: true
    });

  } catch (error) {
    console.error("TripEase API error:", error);

    return res.status(500).json({
      error:
        error.message ||
        "TripEase could not generate your itinerary."
    });
  }
};
