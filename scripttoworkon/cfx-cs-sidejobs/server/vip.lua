local vipCache = {}
local VIP_CACHE_TIME = 10000
local apiWarningShown = false
local configWarningShown = false

local function getDiscordIdentifier(source)
    for _, identifier in ipairs(GetPlayerIdentifiers(source)) do
        if identifier:sub(1, 8) == 'discord:' then
            return identifier:sub(9)
        end
    end
    return nil
end

local function resolveForCurrentSession(source, playerToken, callback, multiplier)
    if not GetPlayerName(source) or GetPlayerToken(source, 0) ~= playerToken then return end
    callback(multiplier)
end

function CfxSidejobsGetVipItemMultiplier(source, callback)
    local playerToken = GetPlayerToken(source, 0)
    local discordId = getDiscordIdentifier(source)
    if not discordId then
        resolveForCurrentSession(source, playerToken, callback, 1.0)
        return
    end

    local cached = vipCache[discordId]
    if cached and cached.expiresAt > GetGameTimer() then
        resolveForCurrentSession(source, playerToken, callback, cached.multiplier)
        return
    end

    local apiUrl = GetConvar('vip_api_url', '')
    local apiKey = GetConvar('vip_api_key', '')
    if apiUrl == '' or apiKey == '' then
        if not configWarningShown then
            configWarningShown = true
            print('[cfx-cs-sidejobs] VIP bonuses are inactive because vip_api_url or vip_api_key is missing. Standard x1.00 rewards will be used.')
        end
        resolveForCurrentSession(source, playerToken, callback, 1.0)
        return
    end

    PerformHttpRequest(apiUrl .. '/api/v1/players/' .. discordId .. '/vip', function(status, body)
        local multiplier = 1.0

        if status == 200 then
            local ok, response = pcall(json.decode, body)
            if ok and response then
                apiWarningShown = false
                configWarningShown = false
                multiplier = math.min(5.0, math.max(1.0, tonumber(response.itemMultiplier) or 1.0))
            elseif not apiWarningShown then
                apiWarningShown = true
                print('[cfx-cs-sidejobs] VIP service returned an unreadable response. Standard x1.00 rewards will be used.')
            end
        elseif status == 404 then
            apiWarningShown = false
        elseif not apiWarningShown then
            apiWarningShown = true
            print(('[cfx-cs-sidejobs] VIP service is unavailable (HTTP %s). Standard x1.00 rewards will be used.'):format(tostring(status)))
        end

        vipCache[discordId] = {
            multiplier = multiplier,
            expiresAt = GetGameTimer() + VIP_CACHE_TIME
        }
        resolveForCurrentSession(source, playerToken, callback, multiplier)
    end, 'GET', '', { ['Authorization'] = 'Bearer ' .. apiKey })
end

function CfxSidejobsMultiplyItemAmount(baseAmount, multiplier)
    return math.max(baseAmount, math.floor((baseAmount * multiplier) + 0.5))
end
