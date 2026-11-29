
document.addEventListener("DOMContentLoaded", function () {

    const chatForm = document.getElementById("chatForm");
    const messageInput = document.getElementById("messageInput");
    const messagesContainer = document.getElementById("messagesContainer");
    const welcomeScreen = document.getElementById("welcomeScreen");
    const sendButton = document.getElementById("sendButton");

    const newChatButton = document.getElementById("newChatButton");
    const mobileNewChat = document.getElementById("mobileNewChat");
    const sidebar = document.getElementById("sidebar");
    const openSidebar = document.getElementById("openSidebar");
    const closeSidebar = document.getElementById("closeSidebar");

    // ADD A MESSAGE TO THE CHAT
    function addMessage(message, sender) {
        const messageRow = document.createElement("div");
        messageRow.className = "chat-message " + sender;

        if (sender === "assistant") {
            const avatar = document.createElement("div");
            avatar.className = "message-avatar";
            avatar.textContent = "✧";
            messageRow.appendChild(avatar);
        }

        const content = document.createElement("div");
        content.className = "message-content";

        // textContent prevents user messages from being interpreted as HTML.
        content.textContent = message;

        messageRow.appendChild(content);
        messagesContainer.appendChild(messageRow);

        const chatContent = document.getElementById("chatContent");
        chatContent.scrollTop = chatContent.scrollHeight;
    }

    // DEMONSTRATION TRAVEL RESPONSES
    function generateResponse(message) {
        const text = message.toLowerCase();

        if (text.includes("palawan")) {
            return "Palawan is a wonderful destination! You can explore El Nido, Coron, and Puerto Princesa. For a 4-day trip, consider island hopping, visiting beautiful beaches, enjoying local seafood, and allowing time to relax. Tell me your budget and travel dates so I can help organize your itinerary.";
        }

        if (text.includes("boracay")) {
            return "Boracay is famous for its beautiful White Beach and island activities. You could spend your mornings enjoying the beach, afternoons exploring water activities, and evenings experiencing local restaurants and sunsets. How many days are you planning to stay?";
        }

        if (text.includes("cebu")) {
            return "Cebu offers a mix of beaches, waterfalls, heritage attractions, and delicious local food. You could explore Cebu City, visit nearby natural attractions, and discover local experiences. What's your estimated travel budget?";
        }

        if (text.includes("bohol")) {
            return "Bohol is a great choice for nature and culture lovers! Consider visiting the Chocolate Hills, exploring the Loboc River, discovering local heritage, and enjoying Panglao's beaches. How long will your trip be?";
        }

        if (text.includes("siargao")) {
            return "Siargao is perfect for island adventures and relaxing scenery. You can explore Cloud 9, visit island attractions, discover lagoons, and try local food. Would you prefer an adventure-focused or relaxing itinerary?";
        }

        if (
            text.includes("budget") ||
            text.includes("cheap") ||
            text.includes("affordable") ||
            text.includes("money")
        ) {
            return "I'd be happy to help you plan an affordable trip! A good starting point is to divide your budget among transportation, accommodation, meals, activities, and emergency expenses. Which destination are you considering, and how much would you like to spend?";
        }

        if (
            text.includes("itinerary") ||
            text.includes("plan my trip") ||
            text.includes("travel plan") ||
            text.includes("schedule")
        ) {
            return "Let's organize your adventure! I can help suggest a day-by-day travel schedule. First, tell me your destination, travel dates, number of travelers, estimated budget, and the experiences you enjoy.";
        }

        if (
            text.includes("recommend") ||
            text.includes("destination") ||
            text.includes("where should")
        ) {
            return "Here are some Philippine destinations worth exploring: Palawan for island hopping, Boracay for beautiful beaches, Cebu for adventure and heritage, Bohol for nature, and Siargao for island life. What kind of experience are you looking for?";
        }

        if (
            text.includes("hello") ||
            text.includes("hi") ||
            text.includes("hey")
        ) {
            return "Hello, traveler! Welcome to TripEase. ✧ I'm here to help you discover destinations, organize travel plans, and make the most of your budget. Where would you like to go?";
        }

        if (
            text.includes("family") ||
            text.includes("children") ||
            text.includes("kids")
        ) {
            return "For a family trip, I recommend choosing comfortable accommodation, manageable travel schedules, and activities suitable for everyone. Tell me your destination, number of travelers, and budget so we can plan together.";
        }

        if (
            text.includes("accessible") ||
            text.includes("wheelchair") ||
            text.includes("pwd") ||
            text.includes("senior")
        ) {
            return "Accessible travel planning is important! We can consider wheelchair-friendly attractions, accessible transportation, comfortable schedules, and suitable facilities. Which destination are you planning to visit? Remember to confirm accessibility details directly with each venue.";
        }

        return "I'd love to help you with that! I'm your TripEase travel planning assistant. I can help with destinations, itineraries, travel budgets, local experiences, and travel preferences. Could you tell me a little more about your travel plans?";
    }

    // SEND A MESSAGE
    function sendMessage(message) {
        const cleanMessage = message.trim();

        if (!cleanMessage) return;

        welcomeScreen.style.display = "none";

        addMessage(cleanMessage, "user");

        messageInput.value = "";
        messageInput.style.height = "auto";
        sendButton.disabled = true;

        // Demo response. A real AI service will replace this later.
        setTimeout(function () {
            const response = generateResponse(cleanMessage);

            addMessage(response, "assistant");
            sendButton.disabled = false;
            messageInput.focus();
        }, 650);
    }

    // FORM SUBMISSION
    chatForm.addEventListener("submit", function (event) {
        event.preventDefault();
        sendMessage(messageInput.value);
    });

    // ENTER TO SEND, SHIFT + ENTER FOR A NEW LINE
    messageInput.addEventListener("keydown", function (event) {
        if (event.key === "Enter" && !event.shiftKey) {
            event.preventDefault();
            chatForm.requestSubmit();
        }
    });

    // AUTOMATIC TEXTAREA HEIGHT
    messageInput.addEventListener("input", function () {
        this.style.height = "auto";
        this.style.height = Math.min(this.scrollHeight, 150) + "px";
    });

    // SUGGESTED PROMPTS
    document.querySelectorAll(".suggestion-card").forEach(function (card) {
        card.addEventListener("click", function () {
            const prompt = this.dataset.prompt;
            sendMessage(prompt);
        });
    });

    // START A NEW CONVERSATION
    function startNewChat() {
        messagesContainer.innerHTML = "";
        welcomeScreen.style.display = "";
        messageInput.value = "";
        messageInput.style.height = "auto";
        sendButton.disabled = false;
        messageInput.focus();
        sidebar.classList.remove("open");
    }

    newChatButton.addEventListener("click", startNewChat);
    mobileNewChat.addEventListener("click", startNewChat);

    // MOBILE SIDEBAR
    openSidebar.addEventListener("click", function () {
        sidebar.classList.add("open");
    });

    closeSidebar.addEventListener("click", function () {
        sidebar.classList.remove("open");
    });

});
