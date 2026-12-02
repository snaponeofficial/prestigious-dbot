const TIERS = {
  bronze: {
    label: "Bronze VIP",
    price: "₱1,500/month",
    assets: ["welcomeBanner"],
  },
  gold: {
    label: "Gold VIP",
    price: "₱2,500/month",
    assets: ["welcomeBanner", "welcomeAudio"],
  },
  platinum: {
    label: "Platinum VIP",
    price: "₱3,500/month",
    assets: ["welcomeBanner", "welcomeAudio", "deathcamBanner", "deathcamAudio"],
  },
};

const ASSETS = {
  welcomeBanner: { label: "Welcome GIF Banner", kind: "banner", maxBytes: 12 * 1024 * 1024 },
  welcomeAudio: { label: "5-Second Welcome Audio", kind: "audio", maxBytes: 5 * 1024 * 1024 },
  deathcamBanner: { label: "Deathcam GIF Banner", kind: "banner", maxBytes: 12 * 1024 * 1024 },
  deathcamAudio: { label: "Deathcam Audio", kind: "audio", maxBytes: 5 * 1024 * 1024 },
};

module.exports = { TIERS, ASSETS };
