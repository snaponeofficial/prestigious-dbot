let hideTimer;
let finishTimer;
let fadeOutTimer;
let audioFadeFrame;

function stopAudioFade() {
    if (!audioFadeFrame) return;
    cancelAnimationFrame(audioFadeFrame);
    audioFadeFrame = undefined;
}

function fadeAudio(audio, targetVolume, duration) {
    stopAudioFade();
    const startVolume = audio.volume;
    const startedAt = performance.now();

    if (duration <= 0) {
        audio.volume = targetVolume;
        return;
    }

    const step = (now) => {
        const progress = Math.min(1, (now - startedAt) / duration);
        const eased = 1 - Math.pow(1 - progress, 3);
        audio.volume = startVolume + ((targetVolume - startVolume) * eased);
        if (progress < 1) {
            audioFadeFrame = requestAnimationFrame(step);
        } else {
            audioFadeFrame = undefined;
        }
    };

    audioFadeFrame = requestAnimationFrame(step);
}

function stopAudio(audio) {
    stopAudioFade();
    audio.pause();
    audio.currentTime = 0;
}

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
    const targetVolume = Math.min(1, Math.max(0, Number(event.data.volume ?? 0.35)));
    const fadeInDuration = Math.max(0, Number(event.data.audioFadeIn ?? 1000));
    const fadeOutDuration = Math.max(0, Number(event.data.audioFadeOut ?? 800));
    const tier = getTier(event.data);

    clearTimeout(hideTimer);
    clearTimeout(finishTimer);
    clearTimeout(fadeOutTimer);
    box.className = `vip-card tier-${tier}`;
    box.style.backgroundImage = event.data.image ? `url(${JSON.stringify(event.data.image)})` : "none";
    message.textContent = event.data.message || "Welcome to the city";
    badge.textContent = event.data.badge || `${tier.toUpperCase()} VIP`;
    playerName.textContent = event.data.name || "VIP Guest";
    box.setAttribute("aria-hidden", "false");

    // Force the entrance transition to restart for repeated welcomes.
    void box.offsetWidth;
    requestAnimationFrame(() => box.classList.add("is-visible"));

    stopAudio(audio);
    if (event.data.sound) {
        audio.src = event.data.sound;
        audio.volume = 0;
        audio.load();
        audio.play()
            .then(() => fadeAudio(audio, targetVolume, fadeInDuration))
            .catch(() => stopAudio(audio));
    }

    fadeOutTimer = setTimeout(() => {
        if (!audio.paused) fadeAudio(audio, 0, fadeOutDuration);
    }, Math.max(0, duration - fadeOutDuration));

    hideTimer = setTimeout(() => {
        // Audio and card share one lifetime, controlled by Config.DisplayTime.
        stopAudio(audio);
        box.classList.add("is-leaving");
        box.classList.remove("is-visible");
        box.setAttribute("aria-hidden", "true");

        finishTimer = setTimeout(() => {
            box.classList.remove("is-leaving");
        }, 650);
    }, duration);
});
