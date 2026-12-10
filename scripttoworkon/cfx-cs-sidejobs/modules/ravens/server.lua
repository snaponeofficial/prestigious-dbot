local ravens = require 'configs.ravens'

local ServerCooldown = {
    Harvest = {},
    Process = {},
    Packaging = {}
}


local function getCooldownTable(_type)
    return ServerCooldown[_type]
end

local function validateRavens(xPlayer, _type, index)
    local config = ravens[_type]
    if not config then return false end
    local required = config.require
    if required and next(required) then
        if required.item and required.item ~= '' then
            local count = ox_inventory:Search(xPlayer.source, required.metadata and 'slots' or 'count', required.item)
            if required.metadata then
                if count == nil or not count[1] then
                    return false
                end
            elseif count <= 0 then
                return false
            end
        else
            for i = 1, #required do
                local data = required[i]
                local inventory = ox_inventory:Search(xPlayer.source, 'count', data.item)
                if inventory < data.amount then
                    return false
                end
            end
        end
    end
    local targetCoords = config.coords[index].xyz
    local playerCoords = xPlayer.getCoords(true)
    if #(playerCoords - targetCoords) > config.distance.interact + 5.0 then return false end
    local cooldowns = getCooldownTable(_type)
    local now = os.time()
    local duration = (config.duration or 3000) / 1000
    if cooldowns[xPlayer.source] and (now - cooldowns[xPlayer.source]) < duration then
        return false
    end
    cooldowns[xPlayer.source] = now
    return true
end

RegisterNetEvent('cfx-cs-sidejobs:ravens:action', function(_type, index)
    local src = source
    local xPlayer = ESX.GetPlayerFromId(src)
    local config = ravens[_type]
    if not validateRavens(xPlayer, _type, index) then return end
    if _type ~= 'Harvest' then
        for i = 1, #config.require do
            local data = config.require[i]
            ox_inventory:RemoveItem(xPlayer.source, data.item, data.amount)
        end
    end
    local baseAmount = math.random(config.reward.amount.min, config.reward.amount.max)
    if _type ~= 'Harvest' then
        if not ox_inventory:CanCarryItem(xPlayer.source, config.reward.item, baseAmount) then
            return TriggerClientEvent('esx:Notify', xPlayer.source, 'RAVENS', 'Your inventory is full.', 'error', 5000)
        end
        ox_inventory:AddItem(xPlayer.source, config.reward.item, baseAmount)
        return
    end

    CfxSidejobsGetVipItemMultiplier(src, function(multiplier)
        local amount = CfxSidejobsMultiplyItemAmount(baseAmount, multiplier)
        if not ox_inventory:CanCarryItem(xPlayer.source, config.reward.item, amount) then
            return TriggerClientEvent('esx:Notify', xPlayer.source, 'RAVENS', 'Your inventory is full.', 'error', 5000)
        end
        ox_inventory:AddItem(xPlayer.source, config.reward.item, amount)
    end)
end)
