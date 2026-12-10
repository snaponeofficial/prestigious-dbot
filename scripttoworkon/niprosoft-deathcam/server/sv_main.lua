local json = json or require "json"
local ESX = exports['es_extended']:getSharedObject()
local resName = GetCurrentResourceName()
local deathcamAssetCache = {}
local apiWarningShown = false
local avatarWarningShown = false

function GetDiscordIdentifier(source)
    for _, v in ipairs(GetPlayerIdentifiers(source)) do
        if v:sub(1, 8) == "discord:" then
            return v:sub(9)
        end
    end
    return nil
end

function FetchDiscordAvatar(discordId, cb)
    if not discordId then
        cb("https://cdn.discordapp.com/embed/avatars/0.png")
        return
    end

    local botToken = GetConvar("vip_discord_bot_token", GetConvar("deathcam_discord_bot_token", ""))
    if botToken == "" then
        if not avatarWarningShown then
            avatarWarningShown = true
            print("[niprosoft-deathcam] Discord avatar lookup is inactive because vip_discord_bot_token is missing. Default avatars will be used.")
        end
        cb("https://cdn.discordapp.com/embed/avatars/0.png")
        return
    end

    PerformHttpRequest(
        ("https://discord.com/api/v10/users/%s"):format(discordId),
        function(status, body, headers)
            if status == 200 and body then
                local ok, user = pcall(json.decode, body)
                if ok and user then
                    avatarWarningShown = false
                    if user.avatar then
                        local ext = user.avatar:sub(1, 2) == "a_" and "gif" or "png"
                        local url = ("https://cdn.discordapp.com/avatars/%s/%s.%s?size=256"):format(discordId, user.avatar, ext)
                        cb(url)
                        return
                    else
                        -- default avatar fallback
                        local discriminator = tonumber(user.discriminator) or 0
                        local defaultIndex = discriminator % 5
                        cb(("https://cdn.discordapp.com/embed/avatars/%s.png"):format(defaultIndex))
                        return
                    end
                end
            end

            if not avatarWarningShown then
                avatarWarningShown = true
                print(("[niprosoft-deathcam] Discord avatar service is unavailable (HTTP %s). Default avatars will be used."):format(tostring(status)))
            end

            cb("https://cdn.discordapp.com/embed/avatars/0.png")
        end,
        "GET",
        "",
        {
            ["Authorization"] = "Bot " .. botToken,
            ["Content-Type"] = "application/json"
        }
    )
end

function GrabDiscordPP(source, cb)
    local discordId = GetDiscordIdentifier(source)
    if discordId then
        FetchDiscordAvatar(discordId, function(url)
            cb(url)
        end)
    else
        cb("https://cdn.discordapp.com/embed/avatars/0.png")
    end
end

function GetPlayerJobLabel(source)
    local xPlayer = ESX.GetPlayerFromId(source)
    if xPlayer and xPlayer.job and xPlayer.job.label then
        return xPlayer.job.label
    end
    return "Unemployed"
end

function GetPlayerBackground(discordId)
    if discordId and Config.PlayerBackgrounds[discordId] then
        return Config.PlayerBackgrounds[discordId]
    end
    return Config.defaultBackground
end

function FetchDeathcamAssets(discordId, cb)
    local fallback = {
        background = GetPlayerBackground(discordId),
        sound = nil,
        platinum = false
    }

    if not discordId then
        cb(fallback)
        return
    end

    local cached = deathcamAssetCache[discordId]
    if cached and cached.expiresAt > GetGameTimer() then
        cb(cached.data)
        return
    end

    local apiUrl = GetConvar("vip_api_url", GetConvar("deathcam_api_url", GetConvar("welcomer_api_url", "")))
    local apiKey = GetConvar("vip_api_key", GetConvar("deathcam_api_key", GetConvar("welcomer_api_key", "")))
    if apiUrl == "" or apiKey == "" then
        cb(fallback)
        return
    end

    PerformHttpRequest(apiUrl .. "/api/v1/players/" .. discordId .. "/deathcam", function(status, body)
        local result = fallback
        if status == 200 then
            local ok, response = pcall(json.decode, body)
            if ok and response and response.tier == "platinum" then
                apiWarningShown = false
                result = {
                    background = response.backgroundUrl or fallback.background,
                    sound = response.audioUrl,
                    platinum = true
                }
            elseif not apiWarningShown then
                apiWarningShown = true
                print("[niprosoft-deathcam] VIP service returned an unreadable response. Default deathcam media will be used.")
            end
        elseif status == 404 then
            apiWarningShown = false
        elseif not apiWarningShown then
            apiWarningShown = true
            print(("[niprosoft-deathcam] VIP service is unavailable (HTTP %s). Default deathcam media will be used."):format(tostring(status)))
        end

        deathcamAssetCache[discordId] = {
            data = result,
            expiresAt = GetGameTimer() + (Config.apiCacheTime or 10000)
        }
        cb(result)
    end, "GET", "", { ["Authorization"] = "Bearer " .. apiKey })
end

function RegisterCallback(name, cb)
    RegisterNetEvent(name, function(id, args)
        local src = source
        local eventName = "niprosoft-deathcam:triggerCallback:" .. id
        CreateThread(function()
            local result = cb(src, table.unpack(args))
            TriggerClientEvent(eventName, src, result)
        end)
    end)
end

RegisterCallback("niprosoft-deathcam:server:getPlayerPP", function(source, targetId)
    local avatarPromise = promise:new()

    GrabDiscordPP(targetId, function(avatar)
        avatarPromise:resolve(avatar)
    end)

    return {
        avatar = Citizen.Await(avatarPromise),
        jobLabel = GetPlayerJobLabel(targetId)
    }
end)

RegisterCallback("niprosoft-deathcam:server:getDeathcamAssets", function(source, targetId)
    local discordId = GetDiscordIdentifier(targetId)
    local assetPromise = promise:new()

    FetchDeathcamAssets(discordId, function(assets)
        assetPromise:resolve(assets)
    end)

    return Citizen.Await(assetPromise)
end)
