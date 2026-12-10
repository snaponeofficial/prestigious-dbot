math.randomseed(os.time())
local fishing = require 'configs.fishing'
local usingFishingRod = {}
local currentPlayerZone = {}
local cachePlayerKeys = {}
local cacheCooldown = {}

exports('fishingrod', function(event, item, inventory, slot, data)
    if event == 'usedItem' then
        local result = oxCb.await('cfx-cs-sidejobs:fishing:check', inventory.id)
        if not fishing.spot[result] then return false end
        usingFishingRod[inventory.id] = true
        currentPlayerZone[inventory.id] = result
        cachePlayerKeys[inventory.id] = math.random(0xdeadbea7)
        TriggerClientEvent('cfx-cs-sidejobs:fishing:start', inventory.id)
        return true
    end
end)

local function validateRod(playerId, zoneId)
    local xPlayer = ESX.GetPlayerFromId(playerId)
    if not usingFishingRod[playerId] then
        return false
    end
    if not currentPlayerZone[playerId] then
        return false
    end
    if not cachePlayerKeys[playerId] then
        return false
    end
    if not zoneId then
        return false
    end
    local itemCount = ox_inventory:Search(playerId, 'count', 'fishingrod')
    if itemCount < 1 then
        return false
    end
    if #(xPlayer.getCoords(true) - fishing.spot[zoneId].coords) > 20.0 then
        return false
    end
    return true
end


local function eventCooldown(playerId)
    local cooldown = cacheCooldown[playerId]
    local duration = (fishing.settings.bite.time / 1000) + 1.0
    if cooldown and os.time() - cooldown < duration then
        return false
    end
    cacheCooldown[playerId] = os.time()
    return true
end

local function pickOneItem()
    local eligibleItems = {}
    for name, data in pairs(fishing.settings.items) do
        local roll = math.random(1, 100)
        if roll <= data.chance then
            eligibleItems[#eligibleItems + 1] = {name = name, data = data}
        end
    end
    if #eligibleItems == 0 then
        return nil
    end
    local picked = eligibleItems[math.random(1, #eligibleItems)]
    local amount = math.random(picked.data.min, picked.data.max)
    return picked.name, amount
end

RegisterNetEvent('cfx-cs-sidejobs:fishing:catch', function(zoneId)
    local src = source
    local xPlayer = ESX.GetPlayerFromId(src)
    if not validateRod(src, zoneId) then return end
    if not eventCooldown(src) then return end
    if ox_inventory:Search(src, 'count', 'fishbait') < 1 then
        return
    end
    local item, baseCount = pickOneItem()
    if not item or not baseCount then return end

    CfxSidejobsGetVipItemMultiplier(src, function(multiplier)
        if ox_inventory:Search(src, 'count', 'fishbait') < 1 then return end
        local count = CfxSidejobsMultiplyItemAmount(baseCount, multiplier)
        if not ox_inventory:CanCarryItem(src, item, count) then
            return TriggerClientEvent('esx:Notify', src, 'Your inventory is full.', 'error', 5000)
        end
        ox_inventory:RemoveItem(src, 'fishbait', 1)
        ox_inventory:AddItem(src, item, count)
    end)
end)

AddEventHandler('playerDropped', function()
    local src = source
    if usingFishingRod[src] ~= nil then usingFishingRod[src] = nil end
    if currentPlayerZone[src] ~= nil then currentPlayerZone[src] = nil end
    if cachePlayerKeys[src] ~= nil then cachePlayerKeys[src] = nil end
    if cacheCooldown[src] ~= nil then cacheCooldown[src] = nil end
end)


RegisterNetEvent('cfx-cs-sidejobs:fishing:break', function()
    local src = source
    if not validateRod(src, currentPlayerZone[src]) then return end
    usingFishingRod[src] = nil
    currentPlayerZone[src] = nil
    cachePlayerKeys[src] = nil
    ox_inventory:RemoveItem(src, 'fishingrod', 1)
end)

RegisterNetEvent('cfx-cs-sidejobs:fishing:cancel', function()
    local src = source
    if not validateRod(src, currentPlayerZone[src]) then return end
    usingFishingRod[src] = nil
    currentPlayerZone[src] = nil
    cachePlayerKeys[src] = nil
end)
