local apiCache = {}
local announcedPlayers = {}
local apiWarningShown = false
local configWarningShown = false

local function warnApiOnce(message)
    if apiWarningShown then return end
    apiWarningShown = true
    print(("[niprosoft-welcomer] VIP service unavailable: %s Default/local welcome data will be used."):format(message))
end

local function warnConfigOnce()
    if configWarningShown then return end
    configWarningShown = true
    print("[niprosoft-welcomer] VIP integration is inactive because vip_api_url or vip_api_key is missing. Default/local welcome data will be used.")
end

local function getDiscordId(source)
    for _, identifier in ipairs(GetPlayerIdentifiers(source)) do
        local discordId = identifier:match("^discord:(%d+)$")
        if discordId then return discordId end
    end
    return nil
end

local function getLocalWelcome(source)
    for _, identifier in ipairs(GetPlayerIdentifiers(source)) do
        if Config.WelcomeData[identifier] then return Config.WelcomeData[identifier] end
    end
    return nil
end

local function tierBadge(tier)
    if tier == "platinum" then return "PLATINUM VIP" end
    if tier == "gold" then return "GOLD VIP" end
    return "BRONZE VIP"
end

local function fetchWelcome(source, callback)
    local discordId = getDiscordId(source)
    local fallback = getLocalWelcome(source)
    if not discordId then
        callback(fallback, fallback and nil or "FiveM did not provide a Discord identifier. Open Discord before joining FiveM.")
        return
    end

    local cached = apiCache[discordId]
    if cached and cached.expiresAt > GetGameTimer() then callback(cached.data, nil) return end

    local apiUrl = GetConvar("vip_api_url", GetConvar("welcomer_api_url", ""))
    local apiKey = GetConvar("vip_api_key", GetConvar("welcomer_api_key", ""))
    if apiUrl == "" or apiKey == "" then
        warnConfigOnce()
        callback(fallback, fallback and nil or "VIP integration is not configured on this server.")
        return
    end

    PerformHttpRequest(apiUrl .. "/api/v1/players/" .. discordId .. "/welcome", function(status, body)
        if status == 404 then
            apiWarningShown = false
            callback(fallback, fallback and nil or "You do not have an active VIP welcome asset.")
            return
        end
        if status ~= 200 then
            warnApiOnce(("HTTP %s."):format(tostring(status)))
            callback(fallback, fallback and nil or "VIP service is temporarily unavailable. Please try again later.")
            return
        end
        local ok, response = pcall(json.decode, body)
        if not ok or not response then
            warnApiOnce("The response could not be read.")
            callback(fallback, fallback and nil or "VIP service is temporarily unavailable. Please try again later.")
            return
        end
        apiWarningShown = false
        configWarningShown = false
        if not response.bannerUrl then
            callback(fallback, fallback and nil or "The active subscription has no approved Welcome Banner.")
            return
        end

        local data = {
            message = "Welcome",
            badge = tierBadge(response.tier),
            tier = response.tier,
            image = response.bannerUrl,
            sound = response.audioUrl
        }
        apiCache[discordId] = { data = data, expiresAt = GetGameTimer() + Config.ApiCacheTime }
        callback(data, nil)
    end, "GET", "", { ["Authorization"] = "Bearer " .. apiKey })
end

RegisterCommand("welcome", function(source)
    if source == 0 then return end
    fetchWelcome(source, function(matched, errorReason)
        if matched then
            local playerName = GetPlayerName(source)
            TriggerClientEvent("welcomer:client:show", -1, playerName, matched)
        else
            TriggerClientEvent("chat:addMessage", source, {
                args = { "^3[WELCOME]", errorReason or "You do not have an active VIP welcome asset." }
            })
        end
    end)
end, false)

RegisterNetEvent("welcomer:server:playerReady", function()
    local src = source
    if announcedPlayers[src] then return end
    announcedPlayers[src] = true

    local name = GetPlayerName(src) or "Player"
    fetchWelcome(src, function(matched, errorReason)
        if matched then
            SetTimeout(Config.JoinDelay, function()
                TriggerClientEvent("welcomer:client:show", -1, name, matched)
            end)
        end
    end)
end)

AddEventHandler("playerDropped", function()
    announcedPlayers[source] = nil
end)
