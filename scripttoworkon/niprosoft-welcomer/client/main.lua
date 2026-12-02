RegisterNetEvent("welcomer:client:show", function(playerName, data)
    SendNUIMessage({
        type = "show",
        name = playerName,
        message = data.message,
        image = data.image,
        badge = data.badge,
        sound = data.sound,
        duration = Config.DisplayTime 
    })
end)