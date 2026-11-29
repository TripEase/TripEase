
document.addEventListener("DOMContentLoaded", () => {
    // ==========================================
    // TRIPEASE AI - CHATBOT JAVASCRIPT
    // ==========================================

    // Get page elements
    const chatMessages = document.getElementById("chatMessages");
    const chatForm = document.getElementById("chatForm");
    const chatInput = document.getElementById("chatInput");
    const sendButton = document.getElementById("sendButton");
    const newTripButton = document.getElementById("newTripButton");
    const startOverButton = document.getElementById("startOverButton");
    const progressSteps = document.querySelectorAll(".progress-step");

    // Check whether the required chat elements exist
    if (!chatMessages || !chatForm || !chatInput) {
        console.error("TripEase: Required chat elements were not found.");
        return;
    }

    // Conversation questions
    const questions = [
        "Where would you like to travel? You can enter a city, province, or country.",
        "When are you planning to travel? Enter your travel dates or how many days you would like to stay.",
        "What is your estimated total budget? For example, ₱8,000 or $200.",
        "What activities or experiences do you enjoy? For example, beaches, local food, nature, shopping, adventure, or cultural attractions.",
        "How many people will be traveling? Please include adults and children if applicable."
    ];

    // Trip information
    let currentStep = 0;
    let tripDetails = {};
    let conversationStarted = false;

    // ==========================================
    // HELPER FUNCTIONS
    // ==========================================

    // Prevent user input from being interpreted as HTML
    function escapeHTML(value) {
        return String(value).replace(/[&<>"']/g, character => {
            const replacements = {
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#039;"
            };

            return replacements[character];
        });
    }

    // Add a message to the conversation
    function addMessage(message, sender = "bot") {
        const messageElement = document.createElement("div");

        messageElement.className =
            sender === "user" ? "message user-message" : "message bot-message";

        messageElement.innerHTML = `
            <div class="message-content">
                ${escapeHTML(message).replace(/\n/g, "<br>")}
            </div>
        `;

        chatMessages.appendChild(messageElement);
        scrollToBottom();

        return messageElement;
    }

    // Scroll chat to the newest message
    function scrollToBottom() {
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }

    // Update planning progress
    function updateProgress() {
        progressSteps.forEach((step, index) => {
            step.classList.toggle("active", index === currentStep);
            step.classList.toggle("completed", index < currentStep);
        });
    }

    // Display the next question
    function askCurrentQuestion() {
        if (currentStep < questions.length) {
            addMessage(questions[currentStep]);
            updateProgress();
        }
    }

    // Extract a numeric budget from the user's response
    function extractBudget(value) {
        const cleaned = value.replace(/,/g, "");
        const match = cleaned.match(/\d+(?:\.\d{1,2})?/);

        if (!match) {
            return null;
        }

        const amount = Number(match[0]);

        return Number.isFinite(amount) && amount > 0
            ? amount
            : null;
    }

    // Format currency for the itinerary
    function formatCurrency(amount, currency) {
        const currencyCodes = {
            peso: "PHP",
            php: "PHP",
            dollar: "USD",
            usd: "USD",
            euro: "EUR",
            eur: "EUR",
            pound: "GBP",
            gbp: "GBP",
            yen: "JPY",
            jpy: "JPY"
        };

        const normalized = (currency || "PHP").toLowerCase();
        const code = currencyCodes[normalized] || "PHP";

        try {
            return new Intl.NumberFormat("en", {
                style: "currency",
                currency: code,
                maximumFractionDigits: 0
            }).format(amount);
        } catch {
            return `${code} ${amount.toLocaleString()}`;
        }
    }

    // Identify the currency entered by the traveler
    function detectCurrency(value) {
        const text = value.toLowerCase();

        if (text.includes("$") || text.includes("usd") || text.includes("dollar")) {
            return "USD";
        }

        if (text.includes("€") || text.includes("eur") || text.includes("euro")) {
            return "EUR";
        }

        if (text.includes("£") || text.includes("gbp") || text.includes("pound")) {
            return "GBP";
        }

        if (text.includes("¥") || text.includes("jpy") || text.includes("yen")) {
            return "JPY";
        }

        return "PHP";
    }

    // ==========================================
    // CONVERSATION FUNCTIONS
    // ==========================================

    function startConversation() {
        if (conversationStarted) return;

        conversationStarted = true;

        addMessage(
            "Hello! Welcome to TripEase. ✈️ I'm your travel planning assistant. Let's create a trip that matches your interests and budget!"
        );

        askCurrentQuestion();
    }

    function handleUserMessage(message) {
        const value = message.trim();

        if (!value) return;

        startConversation();

        addMessage(value, "user");

        // Save destination
        if (currentStep === 0) {
            tripDetails.destination = value;
        }

        // Save travel dates
        else if (currentStep === 1) {
            tripDetails.dates = value;
        }

        // Validate and save budget
        else if (currentStep === 2) {
            const amount = extractBudget(value);

            if (!amount) {
                addMessage(
                    "I couldn't identify a valid budget amount. Please enter a number, such as ₱8,000 or $200."
                );

                chatInput.focus();
                return;
            }

            tripDetails.budget = amount;
            tripDetails.currency = detectCurrency(value);
        }

        // Save travel interests
        else if (currentStep === 3) {
            tripDetails.interests = value;
        }

        // Save number of travelers
        else if (currentStep === 4) {
            tripDetails.travelers = value;
        }

        currentStep++;

        updateProgress();

        if (currentStep < questions.length) {
            askCurrentQuestion();
        } else {
            addMessage(
                "Thank you! I have all your travel details. 🌍 Let me prepare a sample itinerary based on your preferences."
            );

            generateItinerary();
        }
    }

    // ==========================================
    // ITINERARY GENERATION
    // ==========================================

    function generateItinerary() {
        const {
            destination,
            dates,
            budget,
            currency,
            interests,
            travelers
        } = tripDetails;

        const formattedBudget = formatCurrency(budget, currency);

        // Illustrative budget distribution
        const accommodation = budget * 0.35;
        const food = budget * 0.25;
        const transportation = budget * 0.20;
        const activities = budget * 0.15;
        const extra = budget * 0.05;

        const itinerary = document.createElement("div");
        itinerary.className = "itinerary-preview";

        itinerary.innerHTML = `
            <div class="itinerary-header">
                <span class="itinerary-label">YOUR TRIP PREVIEW</span>
                <h3>${escapeHTML(destination)}</h3>
                <p>Here's a sample travel plan based on your preferences.</p>
            </div>

            <div class="itinerary-details">
                <div class="detail-item">
                    <span>📅 Travel dates</span>
                    <strong>${escapeHTML(dates)}</strong>
                </div>

                <div class="detail-item">
                    <span>💰 Total budget</span>
                    <strong>${escapeHTML(formattedBudget)}</strong>
                </div>

                <div class="detail-item">
                    <span>👥 Travelers</span>
                    <strong>${escapeHTML(travelers)}</strong>
                </div>

                <div class="detail-item">
                    <span>❤️ Interests</span>
                    <strong>${escapeHTML(interests)}</strong>
                </div>
            </div>

            <div class="itinerary-section">
                <h4>Suggested Travel Experience</h4>

                <div class="itinerary-day">
                    <span class="day-number">DAY 1</span>
                    <div>
                        <strong>Arrival and Exploration</strong>
                        <p>Arrive at your destination, settle into your accommodation, and explore nearby attractions and local food spots.</p>
                    </div>
                </div>

                <div class="itinerary-day">
                    <span class="day-number">DAY 2</span>
                    <div>
                        <strong>Discover and Experience</strong>
                        <p>Enjoy activities related to your interests, discover local attractions, and experience the destination's culture.</p>
                    </div>
                </div>

                <div class="itinerary-day">
                    <span class="day-number">DAY 3</span>
                    <div>
                        <strong>Relax and Departure</strong>
                        <p>Visit a nearby attraction or local market, enjoy your remaining time, and prepare for departure.</p>
                    </div>
                </div>
            </div>

            <div class="budget-section">
                <h4>Estimated Budget Breakdown</h4>

                <div class="budget-row">
                    <span>Accommodation</span>
                    <strong>${escapeHTML(formatCurrency(accommodation, currency))}</strong>
                </div>

                <div class="budget-row">
                    <span>Food and dining</span>
                    <strong>${escapeHTML(formatCurrency(food, currency))}</strong>
                </div>

                <div class="budget-row">
                    <span>Transportation</span>
                    <strong>${escapeHTML(formatCurrency(transportation, currency))}</strong>
                </div>

                <div class="budget-row">
                    <span>Activities and attractions</span>
                    <strong>${escapeHTML(formatCurrency(activities, currency))}</strong>
                </div>

                <div class="budget-row">
                    <span>Extra expenses</span>
                    <strong>${escapeHTML(formatCurrency(extra, currency))}</strong>
                </div>

                <div class="budget-row budget-total">
                    <span>Total estimated budget</span>
                    <strong>${escapeHTML(formattedBudget)}</strong>
                </div>
            </div>

            <p class="itinerary-note">
                💡 This is an illustrative 3-day sample itinerary and budget allocation, not a live AI-generated travel recommendation. Actual costs and availability may vary.
            </p>
        `;

        chatMessages.appendChild(itinerary);
        scrollToBottom();

        addMessage(
            "Your sample trip preview is ready! ✨ You can start another trip anytime using the New Trip button."
        );

        updateProgress();
    }

    // ==========================================
    // RESET CONVERSATION
    // ==========================================

    function resetConversation() {
        currentStep = 0;
        tripDetails = {};
        conversationStarted = false;

        chatMessages.innerHTML = "";

        updateProgress();

        addMessage(
            "Welcome back to TripEase! ✈️ Let's plan another adventure."
        );

        conversationStarted = true;

        askCurrentQuestion();

        chatInput.value = "";
        chatInput.focus();
    }

    // ==========================================
    // EVENT LISTENERS
    // ==========================================

    // Send message using the send button or Enter key
    chatForm.addEventListener("submit", event => {
        event.preventDefault();

        const message = chatInput.value.trim();

        if (!message) return;

        chatInput.value = "";

        handleUserMessage(message);
        chatInput.focus();
    });

    // Start a new trip
    if (newTripButton) {
        newTripButton.addEventListener("click", resetConversation);
    }

    // Start over
    if (startOverButton) {
        startOverButton.addEventListener("click", resetConversation);
    }

    // Welcome suggestion buttons
    document.querySelectorAll("[data-prompt]").forEach(button => {
        button.addEventListener("click", () => {
            const prompt = button.getAttribute("data-prompt");

            if (!prompt) return;

            // Suggestions are used as the traveler's interest.
            startConversation();

            if (currentStep === 0) {
                addMessage(prompt, "user");
                tripDetails.destination = prompt;
                currentStep = 1;
                updateProgress();
                askCurrentQuestion();
            } else {
                handleUserMessage(prompt);
            }

            chatInput.focus();
        });
    });

    // Allow Enter to send and Shift + Enter to create a new line
    chatInput.addEventListener("keydown", event => {
        if (event.key === "Enter" && !event.shiftKey) {
            event.preventDefault();
            chatForm.requestSubmit();
        }
    });

    // ==========================================
    // INITIALIZE TRIPEASE
    // ==========================================

    updateProgress();

    console.log("TripEase chatbot initialized successfully.");
});
