
/* =================================
   YOUR STUDIO
   The place that matches your heartbeat.
================================= */

// Wait until the page is ready
document.addEventListener("DOMContentLoaded", function () {

    // Studio navigation
    function openStudio(page) {
        window.location.href = page;
    }

    // Manual Studio
    const manualButton = document.getElementById("manualBtn");

    if (manualButton) {
        manualButton.addEventListener("click", function () {
            openStudio("manual-studio.html");
        });
    }

    // AI Studio
    const aiButton = document.getElementById("aiBtn");

    if (aiButton) {
        aiButton.addEventListener("click", function () {
            openStudio("ai-studio.html");
        });
    }

    // Vocal Studio
    const vocalButton = document.getElementById("vocalBtn");

    if (vocalButton) {
        vocalButton.addEventListener("click", function () {
            openStudio("vocal-studio.html");
        });
    }

    // Instrument Library
    const instrumentButton = document.getElementById("instrumentBtn");

    if (instrumentButton) {
        instrumentButton.addEventListener("click", function () {
            openStudio("instrument-library.html");
        });
    }

    // Instrument interaction
    const instruments = document.querySelectorAll(".instrument");

    instruments.forEach(function (instrument) {

        instrument.addEventListener("click", function () {

            const instrumentName = instrument.textContent.trim();

            showStatus(
                instrumentName + " selected! Your musical journey begins."
            );

        });

    });

    // Status message
    function showStatus(message) {

        let status = document.querySelector(".status");

        if (status) {
            status.textContent = message;
        }

    }

    console.log("YOUR STUDIO is ready!");
});
