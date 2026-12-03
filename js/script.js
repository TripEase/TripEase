
const ALLOWED_CURRENCIES = [
  "PHP", "USD", "EUR", "GBP", "JPY",
  "SGD", "THB", "MYR", "IDR", "KRW"
];

const MODEL = process.env.OPENAI_MODEL || "gpt-6.2-astra";

async function callOpenAI({ input, useSearch = false }) {
  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model: MODEL,
      tools: useSearch
        ? [{ type: "web_search", search_context_size: "high" }]
        : [],
      ...(useSearch ? { tool_choice: "required" } : {}),
      input
    })
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error?.message || "AI request failed.");
  }

  const text = (data.output || [])
    .filter(item => item.type === "message")
    .flatMap(item => item.content || [])
    .filter(item => item.type === "output_text")
    .map(item => item.text || "")
    .join("\n");

  const citations = (data.output || [])
    .filter(item => item.type === "message")
    .flatMap(item => item.content || [])
    .flatMap(item => item.annotations || [])
    .filter(item => item.type === "url_citation")
    .map(item => ({
      title: item.title || item.url,
      url: item.url
    }))
    .filter(item => item.url);

  if (!text) throw new Error("No text returned.");

  return { text, citations };
}

function researchPrompt(trip) {
  return `
You are TripEase's live destination research agent.

Research this trip using live web search.

Destination: ${trip.destination}
Duration: ${trip.duration} days
Currency: ${trip.currency}
Interests: ${trip.interests.join(", ")}

Find and research:
- Real attractions and landmarks
- Real museums, parks, cultural sites and activities
- Genuine restaurants and food areas
- Neighborhoods and geographic clusters
- Transport options and connections
- Admission fees and prices where available
- Opening hours and closure information where available
- Official tourism and attraction websites
- Credible travel information and booking links

Requirements:
1. Prefer official websites and tourism authorities.
2. Verify that each place exists and is in the requested destination.
3. Do not invent businesses, attractions, addresses or prices.
4. Identify the source for important factual claims.
5. Search geographic relationships between attractions.
6. Provide enough candidate places to build a complete itinerary.
7. Clearly identify uncertain, unavailable or unverified details.
8. Do not claim live availability unless actually confirmed.

Return detailed organized research notes with source URLs.
`;
}

function itineraryPrompt(trip, research) {
  const budget = trip.budgetMode === "suggest"
    ? "Recommend a reasonable total budget per person."
    : `The user's TOTAL trip budget is ${trip.budget} ${trip.currency} per person.`;

  return `
You are TripEase, an expert travel planner.

Create a complete, detailed, realistic, ready-to-use itinerary.

TRIP DETAILS
Destination: ${trip.destination}
Duration: ${trip.duration} days
Currency: ${trip.currency}
Budget: ${budget}
Interests: ${trip.interests.join(", ")}

RESEARCH:
${research}

STRICT REQUIREMENTS:
- Use real, named places supported by research.
- Do not use generic placeholders.
- Do not invent attractions, restaurants, fees, hours or routes.
- Do not fabricate official booking links.
- Group attractions geographically to minimize backtracking.
- Make travel times realistic and identify them as estimates when necessary.
- Include breaks, meals, queues and reasonable walking time.
- Do not schedule known-closed attractions.
- Clearly mark uncertain prices and operating information.
- Do not claim reservations have been made.
- Assume one traveler and state this assumption.
- If exact dates are missing, explain that hours must be checked.
- Use the selected currency consistently.

OUTPUT:

# Trip Overview
Destination, duration, best area to stay, traveler assumptions,
budget feasibility and important limitations.

# Before You Go
Transport advice, booking priorities, accommodation area recommendations,
official travel information and useful links.

# Complete Day-by-Day Itinerary

Include EVERY day from Day 1 to Day ${trip.duration}.

For each day include:

- Day theme and geographic area
- Morning schedule with times
- Specific real attractions and landmarks
- Why each attraction is worth visiting
- Transport between each stop
- Estimated travel duration
- Lunch at a real restaurant or verified food area
- Afternoon activities
- Dinner recommendation
- Evening options
- Rest and break periods
- Individual activity costs
- Meal cost estimates
- Transport costs
- Daily estimated total
- Useful source links

Make the sequence practical and geographically logical.

# Complete Budget

Provide estimated per-person costs for:
- Accommodation
- Meals
- Local transportation
- Attractions
- Activities
- Miscellaneous
- Emergency contingency
- Grand total

Check the arithmetic.
Avoid double counting.
Distinguish estimated prices from confirmed prices.
State what is excluded.

# Practical Travel Guide
Include:
- Local transportation tips
- Safety and etiquette
- Booking recommendations
- Packing and weather considerations when supported
- Affordable alternatives
- Rainy-day or closure alternatives
- Useful official links

# Sources
Cite sources and provide clickable URLs.

FINAL QUALITY CHECK:
- Exactly ${trip.duration} days.
- Every day has named real places.
- Each day has a complete schedule.
- Routes are geographically sensible.
- Meals and transportation are addressed.
- Costs are included and calculated consistently.
- No generic placeholders.
- Unsupported facts are removed or qualified.
- Do not falsely claim live verification.

Write a substantial, detailed itinerary suitable for actual trip planning.
`;
}

function reviewPrompt(trip, draft) {
  return `
You are an independent travel itinerary quality reviewer.

Destination: ${trip.destination}
Duration: ${trip.duration} days
Currency: ${trip.currency}

Review and correct this itinerary for:
- Missing days
- Generic or unnamed activities
- Unrealistic schedules
- Poor geographic routing
- Missing transportation details
- Missing meals or breaks
- Budget arithmetic errors
- Double-counted expenses
- Unsupported prices and opening hours
- Invented-looking places or links
- Missing practical information

Do not invent facts to fill gaps.
Preserve source URLs.
Mark estimates clearly.
Remove unsupported claims or qualify them.
Return the COMPLETE corrected itinerary in Markdown.
Do not return a summary.

DRAFT:
${draft}
`;
}

module.exports = async function handler(req, res) {
  const allowedOrigin =
    "https://mazeekeen19-ship-it.github.io";

  const origin = req.headers.origin;

  if (origin === allowedOrigin) {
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
      error: "Only POST requests are allowed."
    });
  }

  if (!process.env.OPENAI_API_KEY) {
    return res.status(500).json({
      error: "Missing OPENAI_API_KEY environment variable."
    });
  }

  try {
    const body = req.body || {};

    const trip = {
      destination: String(body.destination || "").trim(),
      currency: body.currency,
      budgetMode: body.budgetMode,
      budget: Number(body.budget),
      duration: Number(body.duration),
      interests: body.interests
    };

    if (
      trip.destination.length < 2 ||
      trip.destination.length > 160
    ) {
      return res.status(400).json({
        error: "Enter a valid destination."
      });
    }

    if (!ALLOWED_CURRENCIES.includes(trip.currency)) {
      return res.status(400).json({
        error: "Unsupported currency."
      });
    }

    if (
      !Number.isInteger(trip.duration) ||
      trip.duration < 1 ||
      trip.duration > 14
    ) {
      return res.status(400).json({
        error: "Duration must be between 1 and 14 days."
      });
    }

    if (
      !Array.isArray(trip.interests) ||
      trip.interests.length === 0
    ) {
      return res.status(400).json({
        error: "Choose at least one interest."
      });
    }

    if (
      trip.budgetMode === "specified" &&
      (!Number.isFinite(trip.budget) || trip.budget <= 0)
    ) {
      return res.status(400).json({
        error: "Enter a valid budget."
      });
    }

    const research = await callOpenAI({
      input: researchPrompt(trip),
      useSearch: true
    });

    const draft = await callOpenAI({
      input: itineraryPrompt(trip, research.text),
      useSearch: true
    });

    const reviewed = await callOpenAI({
      input: reviewPrompt(trip, draft.text),
      useSearch: false
    });

    const sources = Array.from(
      new Map(
        [...research.citations, ...draft.citations]
          .filter(source => /^https?:\/\//i.test(source.url))
          .map(source => [source.url, source])
      ).values()
    );

    let itinerary = reviewed.text;

    if (sources.length) {
      itinerary += "\n\n## Research Sources\n";
      itinerary += sources
        .map(source => `- [${source.title}](${source.url})`)
        .join("\n");
    }

    return res.status(200).json({
      itinerary,
      sources,
      researched: true,
      reviewed: true
    });
  } catch (error) {
    console.error("TripEase error:", error);

    return res.status(500).json({
      error: error.message || "Unable to generate itinerary."
    });
  }
};
