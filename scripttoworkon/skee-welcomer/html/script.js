window.addEventListener("message", function (event) {
    if (event.data.type === "show") {
        const box = document.getElementById("welcomeBox");
        const message = document.getElementById("welcomeMessage");
        const badge = document.getElementById("badgeName"); 
        const audio = document.getElementById("welcomeAudio");
        const duration = event.data.duration || 13000; // Fallback to 13s

        box.style.backgroundImage = `url('${event.data.image}')`;
        message.innerText = event.data.message;
        badge.innerText = event.data.badge; 
        
        box.style.display = "flex";

        if (event.data.sound) {
            audio.src = event.data.sound;
            audio.play().catch(() => { /* ignore play errors */ });
        }

        setTimeout(() => {
            box.style.display = "none";
            if (event.data.sound) {
                audio.pause();
                audio.currentTime = 0;
            }
        }, duration);
    }
});