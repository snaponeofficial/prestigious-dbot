Config = {}

-- Legacy local entries still work as a fallback. New VIP assets are loaded from
-- the Discord bot API using server-only convars (see README.md).
Config.ApiCacheTime = 60000

Config.WelcomeData = {
    ["discord:1128020540792242179"] = { 
        message = "DAWHO?", 
        badge = "KUPAL",
        image = "chungg.png", 
        sound = "chungg.mp3" 
    },
}

-- How long the notification stays on screen (in milliseconds)
Config.DisplayTime = 15000 
-- Delay before showing the welcome message on join (in milliseconds)
Config.JoinDelay = 50000
