
"use strict";

document.addEventListener("DOMContentLoaded", () => {
  const destinationForm = document.getElementById("destinationForm");
  const detailsForm = document.getElementById("detailsForm");
  const destinationInput = document.getElementById("destination");
  const selectedDestination = document.getElementById("selectedDestination");
  const changeDestination = document.getElementById("changeDestination");
  const results = document.getElementById("results");
  const planner = document.getElementById("planner");

  const currencySymbols = {
    PHP: "₱", USD: "$", EUR: "€", GBP: "£", JPY: "¥",
    SGD: "S$", AUD: "A$", CAD: "C$", INR: "₹", THB: "฿"
  };

  // Illustrative planning rates, not live exchange rates or local quotations.
  const dailyRates = {
    PHP: 2500, USD: 50, EUR: 46, GBP: 40, JPY: 7500,
    SGD: 67, AUD: 78, CAD: 69, INR: 4200, THB: 1750
  };

  let destination = "";

  function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, character => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;",
      '"': "&quot;", "'": "&#039;"
    })[character]);
  }

  function money(amount, currency) {
    const symbol = currencySymbols[currency] || "";
    const rounded = Math.round(amount);
    return `${symbol}${rounded.toLocaleString("en-US")} ${currency}`;
  }

  function selectedInterests() {
    return [...document.querySelectorAll('input[name="interest"]:checked')]
      .map(input => input.value);
  }

  function chooseTheme(interests) {
    if (interests.includes("Combination")) return "a balanced mix of experiences";
    if (interests.length === 0) return "a balanced mix of sightseeing, food, and leisure";
    return interests.join(", ").toLowerCase();
  }

  function getActivityPlan(interests) {
    const plans = [];

    const add = (condition, entries) => {
      if (condition) plans.push(...entries);
    };

    add(interests.includes("Relaxation and leisure"), [
      { time: "8:00 AM", title: "Slow morning and breakfast", description: "Enjoy breakfast at a locally recommended café or accommodation restaurant. Keep the morning relaxed.", cost: .08 },
      { time: "2:00 PM", title: "Leisure and relaxation time", description: "Choose a verified public leisure area, spa, garden, or relaxing activity available near your destination.", cost: .16 }
    ]);

    add(interests.includes("Adventure and outdoor activities"), [
      { time: "8:00 AM", title: "Outdoor adventure", description: "Choose a locally available guided outdoor activity, trail, water activity, or adventure experience. Check safety requirements first.", cost: .20 }
    ]);

    add(interests.includes("Food and cultural exploration"), [
      { time: "11:00 AM", title: "Local food discovery", description: "Visit a well-reviewed local eatery or public food market and try regional specialties.", cost: .13 },
      { time: "3:00 PM", title: "Culture and heritage experience", description: "Explore a verified local museum, heritage district, cultural center, or community-led experience.", cost: .10 }
    ]);

    add(interests.includes("Nature and sightseeing"), [
      { time: "9:00 AM", title: "Nature and sightseeing", description: "Visit a verified local viewpoint, nature area, park, waterfront, or scenic attraction.", cost: .16 }
    ]);

    add(interests.includes("Shopping and entertainment"), [
      { time: "4:00 PM", title: "Shopping and local entertainment", description: "Explore a local shopping district, market, craft center, or family-friendly entertainment venue.", cost: .12 }
    ]);

    add(interests.includes("Romantic getaway"), [
      { time: "5:00 PM", title: "Relaxed scenic experience", description: "Choose a verified scenic spot, sunset viewpoint, or quiet dining experience suitable for couples.", cost: .13 }
    ]);

    add(interests.includes("Family-friendly activities"), [
      { time: "10:00 AM", title: "Family-friendly discovery", description: "Choose a verified family-friendly park, interactive attraction, or easy-paced sightseeing activity.", cost: .14 }
    ]);

    if (plans.length === 0) {
      plans.push(
        { time: "9:00 AM", title: "Explore the destination", description: "Start with a verified major local attraction, public park, or central sightseeing area.", cost: .12 },
        { time: "1:00 PM", title: "Discover local food", description: "Have lunch at a locally recommended restaurant and sample a regional dish.", cost: .12 },
        { time: "3:00 PM", title: "Local culture and scenery", description: "Explore a verified cultural site, public market, museum, or scenic area.", cost: .12 }
      );
    }

    return plans;
  }

  function buildDayActivities(dayNumber, plans, dailyBudget, currency) {
    const start = (dayNumber - 1) % plans.length;
    const rotated = plans.slice(start).concat(plans.slice(0, start));
    const baseActivities = [
      {
        time: "7:30 AM",
        title: "Breakfast and preparation",
        description: "Have breakfast, check the day's weather, and prepare water, essentials, and transport.",
        cost: .10
      },
      ...rotated.slice(0, 3),
      {
        time: "6:00 PM",
        title: "Dinner and evening at leisure",
        description: "Enjoy dinner at a locally recommended restaurant. Return to your accommodation or choose a verified evening activity.",
        cost: .18
      }
    ];

    const activityBudget = dailyBudget * .70;
    const eachCost = activityBudget / baseActivities.length;

    return baseActivities.map((activity, index) => {
      const amount = index === 0 ? dailyBudget * .10 :
        index === baseActivities.length - 1 ? dailyBudget * .18 :
        eachCost;
      return { ...activity, amount, currency };
    });
  }

  function generateItinerary(data) {
    const { place, days, travelers, currency, budget, interests } = data;
    const rate = dailyRates[currency] || dailyRates.PHP;
    const suggestedBudget = rate * days * travelers;
    const totalBudget = budget > 0 ? budget : suggestedBudget;
    const perDay = totalBudget / days;
    const theme = chooseTheme(interests);
    const plans = getActivityPlan(interests);

    document.getElementById("itineraryTitle").textContent = `${place} travel itinerary`;
    document.getElementById("itinerarySubtitle").textContent =
      `${days} days · ${travelers} traveler${travelers === 1 ? "" : "s"} · ${theme}`;

    const notice = document.getElementById("planningNotice");
    notice.textContent = budget > 0
      ? "Your budget has been used as the planning limit. Costs are illustrative allocations, not confirmed local prices. Check venue availability, transportation, and fees before booking."
      : `No budget was entered, so TripEase used a sample planning allowance of ${money(suggestedBudget, currency)}. Adjust this amount to match the actual cost of your destination. This is not a live destination-specific quotation.`;

    const accommodation = totalBudget * .30;
    const food = totalBudget * .25;
    const transport = totalBudget * .20;
    const activities = totalBudget * .20;
    const extra = totalBudget * .05;

    document.getElementById("budgetSummary").innerHTML = `
      <div class="budget-card"><span>Suggested / entered budget</span><strong>${money(totalBudget, currency)}</strong></div>
      <div class="budget-card"><span>Estimated daily budget</span><strong>${money(perDay, currency)}</strong></div>
      <div class="budget-card total"><span>Estimated total for ${travelers} traveler${travelers === 1 ? "" : "s"}</span><strong>${money(totalBudget, currency)}</strong></div>
      <div class="budget-breakdown">
        <div class="breakdown-item"><span>Accommodation</span><strong>${money(accommodation, currency)}</strong></div>
        <div class="breakdown-item"><span>Food</span><strong>${money(food, currency)}</strong></div>
        <div class="breakdown-item"><span>Transport</span><strong>${money(transport, currency)}</strong></div>
        <div class="breakdown-item"><span>Activities</span><strong>${money(activities, currency)}</strong></div>
        <div class="breakdown-item"><span>Other / buffer</span><strong>${money(extra, currency)}</strong></div>
      </div>
    `;

    const daysContainer = document.getElementById("itineraryDays");
    daysContainer.innerHTML = "";

    for (let day = 1; day <= days; day++) {
      const dailyActivities = buildDayActivities(day, plans, perDay, currency);
      const dailyMarkup = dailyActivities.map(activity => `
        <div class="activity">
          <div class="activity-time">${escapeHTML(activity.time)}</div>
          <div>
            <h4>${escapeHTML(activity.title)}</h4>
            <p>${escapeHTML(activity.description)}</p>
          </div>
          <div class="activity-cost">${money(activity.amount, currency)}</div>
        </div>
      `).join("");

      const card = document.createElement("article");
      card.className = "day-card";
      card.innerHTML = `
        <div class="day-header">
          <div class="day-number">${String(day).padStart(2, "0")}</div>
          <div><h3>Day ${day} · ${escapeHTML(place)}</h3><p>A suggested schedule for your trip</p></div>
          <div class="day-cost">${money(perDay, currency)}<br><small>daily allowance</small></div>
        </div>
        <div class="activity-list">${dailyMarkup}</div>
      `;
      daysContainer.appendChild(card);
    }

    document.getElementById("travelTips").textContent =
      `Before travelling in ${place}, confirm the exact attraction names and addresses, opening days, entrance fees, local transport routes, and accommodation prices. Consider travel time between locations, weather, local customs, accessibility, and safety. Keep part of your budget for unexpected expenses. The itinerary is a planning template and does not confirm that suggested venue types exist at your destination.`;

    results.classList.remove("hidden");
    results.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  destinationForm.addEventListener("submit", event => {
    event.preventDefault();
    const entered = destinationInput.value.trim();
    if (!entered) {
      destinationInput.focus();
      return;
    }

    destination = entered;
    selectedDestination.textContent = destination;
    destinationForm.classList.add("hidden");
    detailsForm.classList.remove("hidden");
    detailsForm.scrollIntoView({ behavior: "smooth", block: "center" });
  });

  changeDestination.addEventListener("click", () => {
    detailsForm.classList.add("hidden");
    destinationForm.classList.remove("hidden");
    destinationInput.value = destination;
    destinationInput.focus();
  });

  detailsForm.addEventListener("submit", event => {
    event.preventDefault();

    const days = Number(document.getElementById("duration").value);
    const travelers = Number(document.getElementById("travelers").value);
    const budgetValue = document.getElementById("budget").value;
    const budget = budgetValue === "" ? 0 : Number(budgetValue);
    const currency = document.getElementById("currency").value;
    const interests = selectedInterests();

    if (!Number.isInteger(days) || days < 1 || days > 30) {
      alert("Please enter a trip duration from 1 to 30 days.");
      document.getElementById("duration").focus();
      return;
    }

    if (!Number.isInteger(travelers) || travelers < 1 || travelers > 20) {
      alert("Please enter between 1 and 20 travelers.");
      document.getElementById("travelers").focus();
      return;
    }

    if (!Number.isFinite(budget) || budget < 0) {
      alert("Please enter a valid budget or leave it blank.");
      document.getElementById("budget").focus();
      return;
    }

    generateItinerary({
      place: destination,
      days,
      travelers,
      currency,
      budget,
      interests
    });
  });

  document.getElementById("printButton").addEventListener("click", () => {
    window.print();
  });

  document.getElementById("newTripButton").addEventListener("click", () => {
    detailsForm.reset();
    destinationForm.reset();
    detailsForm.classList.add("hidden");
    destinationForm.classList.remove("hidden");
    results.classList.add("hidden");
    destination = "";
    document.getElementById("duration").value = 3;
    document.getElementById("travelers").value = 1;
    document.getElementById("currency").value = "PHP";
    planner.scrollIntoView({ behavior: "smooth", block: "center" });
    destinationInput.focus();
  });
});
