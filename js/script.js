
/* =================================
   TRIPEASE AI
   Basic trip planner interaction
================================= */

const plannerForm = document.getElementById("quickPlannerForm");
const destinationInput = document.getElementById("destinationInput");

if (plannerForm && destinationInput) {
    plannerForm.addEventListener("submit", function (event) {
        event.preventDefault();

        const destination = destinationInput.value.trim();

        if (!destination) {
            destinationInput.focus();
            return;
        }

        alert(
            `Great choice! Your trip to ${destination} is ready to plan. More trip-planning features are coming soon!`
        );
    });
}
