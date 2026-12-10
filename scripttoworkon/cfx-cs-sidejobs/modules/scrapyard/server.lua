local scrapyard = require 'configs.scrapyard'
local ESX = exports['es_extended']:getSharedObject()
local collectCooldown = {}

local function debugPrint(msg)
    if scrapyard.debug then
        print(('[SCRAPYARD DEBUG] %s'):format(msg))
    end
end

local function hasItem(source, itemName)
    local count = exports.ox_inventory:Search(source, 'count', itemName)
    return count and count > 0
end

local function isInsideMainZone(src)
    local ped = GetPlayerPed(src)
    if ped == 0 then return false end

    local coords = GetEntityCoords(ped)
    local dist = #(coords - scrapyard.zone.center)

    return dist <= scrapyard.zone.radius
end

local function isNearValidTarget(src, targetCoords)
    if not targetCoords then return false end

    local ped = GetPlayerPed(src)
    if ped == 0 then return false end

    local playerCoords = GetEntityCoords(ped)
    local sentCoords = vec3(targetCoords.x, targetCoords.y, targetCoords.z)

    if #(playerCoords - sentCoords) > 5.0 then
        debugPrint(('Player %s too far from sent target'):format(src))
        return false
    end

    for i = 1, #scrapyard.coords do
        local valid = scrapyard.coords[i].xyz
        if #(valid - sentCoords) <= 2.0 and #(playerCoords - valid) <= 5.0 then
            return true
        end
    end

    return false
end

lib.callback.register('cfx-cs-sidejobs:scrapyard:hasRequiredItem', function(source, itemName)
    return hasItem(source, itemName)
end)

RegisterNetEvent('cfx-cs-sidejobs:scrapyard:collect', function(targetCoords)
    local src = source
    local xPlayer = ESX.GetPlayerFromId(src)
    if not xPlayer then return end

    local now = GetGameTimer()
    if collectCooldown[src] and now < collectCooldown[src] then
        return
    end
    collectCooldown[src] = now + 3000

    if not isInsideMainZone(src) then
        debugPrint(('Player %s tried reward outside zone'):format(src))
        return
    end

    if not isNearValidTarget(src, targetCoords) then
        debugPrint(('Player %s tried invalid target reward'):format(src))
        return
    end

    if scrapyard.require and not hasItem(src, scrapyard.require) then
        TriggerClientEvent('ox_lib:notify', src, {
            title = 'Scrapyard',
            description = 'You do not have the required tool.',
            type = 'error'
        })
        return
    end

    local totalRolls = math.random(scrapyard.rewardCount.min, scrapyard.rewardCount.max)
    CfxSidejobsGetVipItemMultiplier(src, function(multiplier)
        local givenItems = {}

        for i = 1, totalRolls do
            local itemData = scrapyard.rewards[math.random(1, #scrapyard.rewards)]
            local baseRewardCount = math.random(itemData.min, itemData.max)
            local rewardCount = CfxSidejobsMultiplyItemAmount(baseRewardCount, multiplier)

            if exports.ox_inventory:CanCarryItem(src, itemData.name, rewardCount) then
                local added = exports.ox_inventory:AddItem(src, itemData.name, rewardCount)
                if added then
                    givenItems[#givenItems + 1] = ('%sx %s'):format(rewardCount, itemData.name)
                end
            end
        end

        if #givenItems > 0 then
            TriggerClientEvent('ox_lib:notify', src, {
                title = 'Scrapyard',
                description = 'You found: ' .. table.concat(givenItems, ', '),
                type = 'success'
            })
        else
            TriggerClientEvent('ox_lib:notify', src, {
                title = 'Scrapyard',
                description = 'Inventory full or reward failed.',
                type = 'error'
            })
        end
    end)
end)

AddEventHandler('playerDropped', function()
    collectCooldown[source] = nil
end)
