
// TRIPEASE AI - BASIC INTERACTIONS

const chatInput = document.querySelector(".chat-input input");
const sendButton = document.querySelector(".chat-input button");
const newChatButton = document.querySelector(".new-chat");
const suggestionCards = document.querySelectorAll(".suggestion-card");
const welcomeSection = document.querySelector(".welcome-section");

// Create a chat messages area
const messages = document.createElement("div");
messages.className = "messages";
messages.style.textAlign = "left";
messages.style.marginTop = "25px";

welcomeSection.insertBefore(
    messages,
    document.querySelector(".chat-input")
);

// Select a travel suggestion
suggestionCards.forEach((card) => {
    card.addEventListener("click", () => {
        const title = card.querySelector("strong").textContent;
        chatInput.value = "I want a " + title.toLowerCase() + ".";
        chatInput.focus();
    });
});

// Send a message
function sendMessage() {
    const message = chatInput.value.trim();

    if (message === "") {
        alert("Please tell me about your dream trip!");
        return;
    }

    const messageBubble = document.createElement("p");
    messageBubble.textContent = message;

    messageBubble.style.background = "#4169e1";
    messageBubble.style.color = "white";
    messageBubble.style.padding = "14px";
    messageBubble.style.borderRadius = "15px";
    messageBubble.style.marginBottom = "12px";

    messages.appendChild(messageBubble);

    chatInput.value = "";
    chatInput.focus();
}

// Send button
sendButton.addEventListener("click", sendMessage);

// Press Enter to send
chatInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
        sendMessage();
    }
});

// Start a new chat
newChatButton.addEventListener("click", () => {
    messages.innerHTML = "";
    chatInput.value = "";
    chatInput.focus();
});
