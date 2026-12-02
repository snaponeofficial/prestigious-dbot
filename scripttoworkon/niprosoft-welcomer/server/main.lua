local apiCache = {}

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
    if not discordId then callback(fallback) return end

    local cached = apiCache[discordId]
    if cached and cached.expiresAt > GetGameTimer() then callback(cached.data) return end

    local apiUrl = GetConvar("welcomer_api_url", "")
    local apiKey = GetConvar("welcomer_api_key", "")
    if apiUrl == "" or apiKey == "" then callback(fallback) return end

    PerformHttpRequest(apiUrl .. "/api/v1/players/" .. discordId .. "/welcome", function(status, body)
        if status ~= 200 then callback(fallback) return end
        local ok, response = pcall(json.decode, body)
        if not ok or not response or not response.bannerUrl then callback(fallback) return end

        local data = {
            message = "Welcome",
            badge = tierBadge(response.tier),
            image = response.bannerUrl,
            sound = response.audioUrl
        }
        apiCache[discordId] = { data = data, expiresAt = GetGameTimer() + Config.ApiCacheTime }
        callback(data)
    end, "GET", "", { ["Authorization"] = "Bearer " .. apiKey })
end

RegisterCommand("welcome", function(source)
    if source == 0 then return end
    fetchWelcome(source, function(matched)
        if matched then
            local playerName = GetPlayerName(source)
            TriggerClientEvent("welcomer:client:show", -1, playerName, matched)
        else
            TriggerClientEvent("chat:addMessage", source, {
                args = { "^1[WELCOME]", "You do not have an active VIP welcome asset." }
            })
        end
    end)
end, false)

AddEventHandler('playerConnecting', function(name, setKickReason, deferrals)
    local src = source
    deferrals.defer()
    Wait(100)
    fetchWelcome(src, function(matched)
        deferrals.done()
        if matched then
            SetTimeout(Config.JoinDelay, function()
                TriggerClientEvent("welcomer:client:show", -1, name, matched)
            end)
        end
    end)
end)
