local collectCooldown = {}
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

local function getVipItemMultiplier(source, callback)
    local discordId = getDiscordIdentifier(source)
    if not discordId then
        callback(1.0)
        return
    end

    local cached = vipCache[discordId]
    if cached and cached.expiresAt > GetGameTimer() then
        callback(cached.multiplier)
        return
    end

    local apiUrl = GetConvar('vip_api_url', '')
    local apiKey = GetConvar('vip_api_key', '')
    if apiUrl == '' or apiKey == '' then
        if not configWarningShown then
            configWarningShown = true
            print('[cfx-cs-autofarm] VIP bonuses are inactive because vip_api_url or vip_api_key is missing. Standard x1.00 rewards will be used.')
        end
        callback(1.0)
        return
    end

    PerformHttpRequest(apiUrl .. '/api/v1/players/' .. discordId .. '/vip', function(status, body)
        local multiplier = 1.0

        if status == 200 then
            local ok, response = pcall(json.decode, body)
            if ok and response then
                apiWarningShown = false
                configWarningShown = false
                multiplier = math.max(1.0, tonumber(response.itemMultiplier) or 1.0)
            elseif not apiWarningShown then
                apiWarningShown = true
                print('[cfx-cs-autofarm] VIP service returned an unreadable response. Standard x1.00 rewards will be used.')
            end
        elseif status == 404 then
            apiWarningShown = false
        elseif not apiWarningShown then
            apiWarningShown = true
            print(('[cfx-cs-autofarm] VIP service is unavailable (HTTP %s). Standard x1.00 rewards will be used.'):format(tostring(status)))
        end

        vipCache[discordId] = {
            multiplier = multiplier,
            expiresAt = GetGameTimer() + VIP_CACHE_TIME
        }
        callback(multiplier)
    end, 'GET', '', { ['Authorization'] = 'Bearer ' .. apiKey })
end

local function multiplyItemAmount(baseAmount, multiplier)
    return math.max(baseAmount, math.floor((baseAmount * multiplier) + 0.5))
end

local function printMessage(name, playerId, reason)
    local text = {
        'SENTRY DETECTION FOR AUTO FARM SYSTEM',
        ('Player: %s [%s]'):format(name, playerId),
        ('Reason: %s'):format(reason)
    }

    return table.concat(text, ' | ')
end

local function validateAutoFarm(xPlayer, coordsIndex, farmIndex)
    local config = AutofarmConfig[farmIndex]
    if not config then
        return false, 'Invalid Auto Farm Index'
    end

    if not config.coords[coordsIndex] then
        return false, 'Invalid Auto Farm Coords Index'
    end

    local targetCoords = config.coords[coordsIndex].position.xyz
    local playerCoords = xPlayer.getCoords(true)
    local dist = #(playerCoords - targetCoords)

    if dist > 10.0 then
        return false, 'Invalid Distance (Too far)'
    end

    local cooldown = collectCooldown[xPlayer.source]
    local duration = config.collect.duration / 1000

    if cooldown and os.time() - cooldown < duration then
        return false, 'Event on cooldown (possible cheater)'
    end

    collectCooldown[xPlayer.source] = os.time()
    return true
end

lib.callback.register('cfx-cs-autofarm:UsedItem', function(source, item)
    local itemData = exports.ox_inventory:GetItem(source, item, nil, true)

    if itemData and itemData > 0 then
        return true
    end

    return false
end)

--OLD
--lib.callback.register('cfx-cs-autofarm:UsedItem', function(source, item)
--    local itemData = exports.ox_inventory:GetItem(source, item, nil, true)

 --   if itemData and itemData > 0 then
 --       return true
--    end

--    return false
-- end)

RegisterNetEvent('cfx-cs-autofarm:collectItem', function(coordsIndex, farmIndex)
    local src = source
    local xPlayer = ESX.GetPlayerFromId(src)

    if not xPlayer then return end

    local result, reason = validateAutoFarm(xPlayer, coordsIndex, farmIndex)
    if not result then
        return lib.print.error(printMessage(xPlayer.name, xPlayer.source, reason))
    end

    local config = AutofarmConfig[farmIndex]
    local itemName = config.collect.item
    local baseAmount = math.random(config.collect.amount.min, config.collect.amount.max)
    local playerToken = GetPlayerToken(src, 0)

    getVipItemMultiplier(src, function(multiplier)
        if not GetPlayerName(src) or GetPlayerToken(src, 0) ~= playerToken then return end

        local itemAmount = multiplyItemAmount(baseAmount, multiplier)
        local canCarry = exports.ox_inventory:CanCarryItem(src, itemName, itemAmount)
        if not canCarry then
            return TriggerClientEvent('esx:Notify', src, 'AUTO FARM', 'Your inventory is full.', 'error', 5000)
        end

        exports.ox_inventory:AddItem(src, itemName, itemAmount)
    end)
end)
