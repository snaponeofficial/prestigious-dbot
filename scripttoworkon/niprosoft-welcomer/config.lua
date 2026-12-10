Config = {}

-- Legacy local entries still work as a fallback. New VIP assets are loaded from
-- the Discord bot API using server-only convars (see README.md).
-- Keep API results briefly so newly approved media is visible quickly.
Config.ApiCacheTime = 10000

Config.WelcomeData = {
    ["discord:"] = { 
        message = "DAWHO?", 
        badge = "KUPAL",
        image = "chungg.png", 
        sound = "chungg.mp3" 
    },
}

-- How long the card stays on screen and its audio is allowed to play.
Config.DisplayTime = 15000 
-- Welcome audio settings. Volume is from 0.0 to 1.0.
Config.WelcomeVolume = 0.35
Config.AudioFadeIn = 1000
Config.AudioFadeOut = 800
-- Delay after the player's client is loaded before showing the welcome message.
Config.JoinDelay = 3000
