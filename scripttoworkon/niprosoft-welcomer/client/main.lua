RegisterNetEvent("welcomer:client:show", function(playerName, data)
    SendNUIMessage({
        type = "show",
        name = playerName,
        message = data.message,
        image = data.image,
        badge = data.badge,
        tier = data.tier,
        sound = data.sound,
        duration = Config.DisplayTime,
        volume = Config.WelcomeVolume,
        audioFadeIn = Config.AudioFadeIn,
        audioFadeOut = Config.AudioFadeOut
    })
end)

local readySent = false

local function notifyServerWhenReady()
    if readySent then return end
    readySent = true
    TriggerServerEvent("welcomer:server:playerReady")
end

-- Covers normal joins after the framework/player has spawned.
AddEventHandler("playerSpawned", function()
    notifyServerWhenReady()
end)

-- Also covers restarting this resource while a player is already connected.
CreateThread(function()
    while not NetworkIsPlayerActive(PlayerId()) do
        Wait(500)
    end
    Wait(1000)
    notifyServerWhenReady()
end)
