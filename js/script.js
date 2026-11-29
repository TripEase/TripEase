
document.addEventListener("DOMContentLoaded", () => {
    // ==========================================
    // TRIPEASE AI - CHATBOT FUNCTIONALITY
    // ==========================================

    const chatMessages = document.getElementById("chatMessages");
    const chatForm = document.getElementById("chatForm");
    const chatInput = document.getElementById("chatInput");
    const welcomeSection = document.getElementById("welcomeSection");
    const newTripButton = document.getElementById("newTripButton");
    const progressSteps = document.querySelectorAll(".progress-step");
    const progressFill = document.getElementById("progressFill");
    const stepCounter = document.getElementById("stepCounter");
    const suggestionButtons = document.querySelectorAll("[data-interest]");

    if (!chatMessages || !chatForm || !chatInput) {
        console.error("TripEase: Required chat elements are missing.");
        return;
    }

    const questions = [
        {
            key: "destination",
            question: "Where would you like to travel? You can enter a city, province, or country."
        },
        {
            key: "dates",
            question: "When are you planning to travel? Enter your travel dates or how many days you would like to stay."
        },
        {
            key: "budget",
            question: "What is your estimated total budget? For example, ₱8,000 or $200."
        },
        {
            key: "interests",
            question: "What activities or experiences do you enjoy? For example, beaches, local food, nature, shopping, adventure, or cultural attractions."
        },
        {
            key: "travelers",
            question: "How many people will be traveling? Please include adults and children if applicable."
        }
    ];

    let tripDetails = {};
    let currentStep = 0;
    let conversationStarted = false;
    let activeQuestions = [...questions];

    // ==========================================
    // HELPER FUNCTIONS
    // ==========================================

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

    function addMessage(message, sender = "bot") {
        const messageElement = document.createElement("div");

        messageElement.className =
            sender === "user"
                ? "message user-message"
                : "message bot-message";

        const content = document.createElement("div");
        content.className = "message-content";
        content.innerHTML = escapeHTML(message).replace(/\n/g, "<br>");

        messageElement.appendChild(content);
        chatMessages.appendChild(messageElement);

        scrollToBottom();

        return messageElement;
    }

    function scrollToBottom() {
        chatMessages.scrollTop = chatMessages.scrollHeight;
        window.scrollTo({
            top: document.body.scrollHeight,
            behavior: "smooth"
        });
    }

    function updateProgress() {
        const completed = currentStep;
        const total = questions.length;
        const percentage = (completed / total) * 100;

        if (progressFill) {
            progressFill.style.width = `${percentage}%`;
        }

        if (stepCounter) {
            stepCounter.textContent = `${completed} / ${total}`;
        }

        progressSteps.forEach((step, index) => {
            step.classList.toggle("active", index === completed);
            step.classList.toggle("completed", index < completed);
        });

        if (completed >= total) {
            progressSteps.forEach(step => {
                step.classList.remove("active");
                step.classList.add("completed");
            });
        }
    }

    function extractBudget(value) {
        const cleaned = value.replace(/,/g, "");
        const match = cleaned.match(/\d+(?:\.\d{1,2})?/);

        if (!match) return null;

        const amount = Number(match[0]);

        return Number.isFinite(amount) && amount > 0
            ? amount
            : null;
    }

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

    function formatCurrency(amount, currency = "PHP") {
        try {
            return new Intl.NumberFormat("en", {
                style: "currency",
                currency,
                maximumFractionDigits: 0
            }).format(amount);
        } catch {
            return `${currency} ${amount.toLocaleString()}`;
        }
    }

    // ==========================================
    // CONVERSATION
    // ==========================================

    function startConversation() {
        if (conversationStarted) return;

        conversationStarted = true;

        if (welcomeSection) {
            welcomeSection.style.display = "none";
        }

        addMessage(
            "Hello! Welcome to TripEase. ✈️ I'm your travel planning assistant. Let's create a trip that matches your interests and budget!"
        );

        askCurrentQuestion();
    }

    function askCurrentQuestion() {
        if (currentStep < activeQuestions.length) {
            addMessage(activeQuestions[currentStep].question);
        }

        updateProgress();
    }

    function handleUserMessage(message) {
        const value = message.trim();

        if (!value) return;

        startConversation();

        addMessage(value, "user");

        const currentQuestion = activeQuestions[currentStep];

        if (!currentQuestion) return;

        // Validate budget before saving
        if (currentQuestion.key === "budget") {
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
        } else {
            tripDetails[currentQuestion.key] = value;
        }

        currentStep++;

        updateProgress();

        if (currentStep < activeQuestions.length) {
            askCurrentQuestion();
        } else {
            finishConversation();
        }
    }

    function finishConversation() {
        addMessage(
            "Thank you! I have all your travel details. 🌍 Let me prepare a sample itinerary based on your preferences."
        );

        updateProgress();
        generateItinerary();
    }

    // ==========================================
    // SAMPLE ITINERARY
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

        const totalBudget = budget;
        const accommodation = totalBudget * 0.35;
        const food = totalBudget * 0.25;
        const transportation = totalBudget * 0.20;
        const activities = totalBudget * 0.15;
        const extra = totalBudget * 0.05;

        const itinerary = document.createElement("div");
        itinerary.className = "itinerary-preview";

        itinerary.innerHTML = `
            <div class="itinerary-header">
                <span class="itinerary-label">YOUR TRIP PREVIEW</span>
                <h3>${escapeHTML(destination)}</h3>
                <p>A sample travel plan inspired by your preferences.</p>
            </div>

            <div class="itinerary-details">
                <div class="detail-item">
                    <span>📅 Travel dates</span>
                    <strong>${escapeHTML(dates)}</strong>
                </div>

                <div class="detail-item">
                    <span>💰 Total budget</span>
                    <strong>${escapeHTML(formatCurrency(totalBudget, currency))}</strong>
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
                        <p>Arrive at ${escapeHTML(destination)}, settle into your accommodation, and explore nearby attractions and local food spots.</p>
                    </div>
                </div>

                <div class="itinerary-day">
                    <span class="day-number">DAY 2</span>
                    <div>
                        <strong>Discover and Experience</strong>
                        <p>Enjoy activities related to ${escapeHTML(interests)}, discover local attractions, and experience the destination's culture.</p>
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
                    <strong>${escapeHTML(formatCurrency(totalBudget, currency))}</strong>
                </div>
            </div>

            <p class="itinerary-note">
                💡 This is an illustrative 3-day sample itinerary and budget allocation. It is not based on live destination research, actual prices, or booking availability. Verify costs and travel details before making reservations.
            </p>
        `;

        chatMessages.appendChild(itinerary);
        scrollToBottom();

        addMessage(
            "Your sample trip preview is ready! ✨ You can start another trip anytime using the New Trip button."
        );
    }

    // ==========================================
    // RESET AND START A NEW TRIP
    // ==========================================

    function resetConversation() {
        currentStep = 0;
        tripDetails = {};
        conversationStarted = false;
        activeQuestions = [...questions];

        chatMessages.innerHTML = "";

        if (welcomeSection) {
            welcomeSection.style.display = "flex";
        }

        updateProgress();

        chatInput.value = "";
        chatInput.focus();
    }

    // ==========================================
    // EVENT LISTENERS
    // ==========================================

    // Send messages
    chatForm.addEventListener("submit", event => {
        event.preventDefault();

        const message = chatInput.value.trim();

        if (!message) return;

        chatInput.value = "";
        chatInput.style.height = "auto";

        handleUserMessage(message);
        chatInput.focus();
    });

    // New trip button
    if (newTripButton) {
        newTripButton.addEventListener("click", resetConversation);
    }

    // Suggested interests
    suggestionButtons.forEach(button => {
        button.addEventListener("click", () => {
            const selectedInterest = button.dataset.interest;

            if (!selectedInterest) return;

            resetConversation();

            // Store the selected suggestion as the travel interest.
            // The traveler will not need to answer the interests question again.
            tripDetails.interests = selectedInterest;

            activeQuestions = questions.filter(
                question => question.key !== "interests"
            );

            startConversation();
            chatInput.focus();
        });
    });

    // Enter sends; Shift + Enter creates a new line
    chatInput.addEventListener("keydown", event => {
        if (event.key === "Enter" && !event.shiftKey) {
            event.preventDefault();
            chatForm.requestSubmit();
        }
    });

    // Automatically grow the message input
    chatInput.addEventListener("input", () => {
        chatInput.style.height = "auto";
        chatInput.style.height = `${Math.min(chatInput.scrollHeight, 130)}px`;
    });

    // ==========================================
    // INITIALIZE
    // ==========================================

    updateProgress();

    console.log("TripEase AI chatbot is ready!");
});
