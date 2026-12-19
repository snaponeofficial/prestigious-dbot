const TIERS = {
  bronze: {
    label: "Bronze VIP",
    price: "₱500/month",
    itemMultiplier: 1.25,
    assets: ["welcomeBanner"],
  },
  gold: {
    label: "Gold VIP",
    price: "₱1,500/month",
    itemMultiplier: 1.75,
    respawnSeconds: 90,
    assets: ["welcomeBanner", "welcomeAudio"],
  },
  platinum: {
    label: "Platinum VIP",
    price: "₱2,500/month",
    itemMultiplier: 2.25,
    respawnSeconds: 50,
    assets: ["welcomeBanner", "welcomeAudio", "deathcamBanner", "deathcamAudio"],
  },
};

const ASSETS = {
  welcomeBanner: { label: "Welcome GIF Banner", kind: "banner", maxBytes: 12 * 1024 * 1024 },
  welcomeAudio: { label: "Welcome Audio", kind: "audio", maxBytes: 5 * 1024 * 1024 },
  deathcamBanner: { label: "Deathcam GIF Banner", kind: "banner", maxBytes: 12 * 1024 * 1024 },
  deathcamAudio: { label: "Deathcam Audio", kind: "audio", maxBytes: 5 * 1024 * 1024 },
};

module.exports = { TIERS, ASSETS };
