let hideTimer;
let finishTimer;

function getTier(data) {
    const tier = String(data.tier || "").toLowerCase();
    if (["bronze", "gold", "platinum"].includes(tier)) return tier;

    const badge = String(data.badge || "").toLowerCase();
    if (badge.includes("platinum")) return "platinum";
    if (badge.includes("gold")) return "gold";
    return "bronze";
}

window.addEventListener("message", (event) => {
    if (event.data.type !== "show") return;

    const box = document.getElementById("welcomeBox");
    const message = document.getElementById("welcomeMessage");
    const badge = document.getElementById("badgeName");
    const playerName = document.getElementById("playerName");
    const audio = document.getElementById("welcomeAudio");
    const duration = event.data.duration || 13000;
    const tier = getTier(event.data);

    clearTimeout(hideTimer);
    clearTimeout(finishTimer);
    box.className = `vip-card tier-${tier}`;
    box.style.backgroundImage = event.data.image ? `url(${JSON.stringify(event.data.image)})` : "none";
    message.textContent = event.data.message || "Welcome to the city";
    badge.textContent = event.data.badge || `${tier.toUpperCase()} VIP`;
    playerName.textContent = event.data.name || "VIP Guest";
    box.setAttribute("aria-hidden", "false");

    // Force the entrance transition to restart for repeated welcomes.
    void box.offsetWidth;
    requestAnimationFrame(() => box.classList.add("is-visible"));

    audio.pause();
    audio.currentTime = 0;
    if (event.data.sound) {
        audio.src = event.data.sound;
        audio.volume = 0.8;
        audio.load();
        audio.play().catch((error) => console.warn("Welcome audio could not play:", error));
    }

    hideTimer = setTimeout(() => {
        // Audio and card share one lifetime, controlled by Config.DisplayTime.
        audio.pause();
        audio.currentTime = 0;
        box.classList.add("is-leaving");
        box.classList.remove("is-visible");
        box.setAttribute("aria-hidden", "true");

        finishTimer = setTimeout(() => {
            box.classList.remove("is-leaving");
        }, 650);
    }, duration);
});
