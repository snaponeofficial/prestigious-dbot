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
    ["discord:488884757938307083"] = {
        message = "Snorlax",
        badge = "ADMIN",
        image = "cassy.png",
        sound = "cassy.mp3"        
    },
    ["discord:381361356080939010"] = {
        message = "Popol the Great",
        badge = "SECRET",
        image = "popol.png",
        sound = "popol.mp3"
    },
    ["discord:1106098068526481480"] = {
        message = "Cardo Pisut",
        badge = "Pisut",
        image = "arayko.png",
        sound = "arayko.mp3"
    },
    ["discord:406969187169206295"] = {
        message = "Alejandro",
        badge = "ADMIN",
        image = "allen.png",
        sound = "allen.mp3"
    },
}

-- How long the notification stays on screen (in milliseconds)
Config.DisplayTime = 15000 
-- Delay before showing the welcome message on join (in milliseconds)
Config.JoinDelay = 50000
