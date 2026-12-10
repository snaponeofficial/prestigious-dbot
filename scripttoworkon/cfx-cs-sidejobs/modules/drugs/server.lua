local Drugs = require 'configs.drugs'
local HarvestCooldowns = {}
local ProcessCooldowns = {}

local ErrorCodes = {
    INVALID_ITEM = { CODE = 'E001', LABEL = 'INVALID ITEM' },
    OUT_OF_RANGE = { CODE = 'E002', LABEL = 'OUT OF RANGE' },
    INVALID_LABEL = { CODE = 'E003', LABEL = 'LABEL MISMATCH' },
    COOLDOWN_ACTIVE = { CODE = 'E004', LABEL = 'ON COOLDOWN' },
    NO_REQUIRED_ITEM = { CODE = 'E005', LABEL = 'NO REQUIRED ITEM' }
}

local function FormatLogs(name, playerId, item, index, label, code, reason, coords, _type)
    local config = Drugs[_type] and Drugs[_type][item]
    if not config or not config.coords or not config.coords[index] then
        return ('SENTRY DETECTION FOR DRUG SYSTEM | Player: %s [%s] | Drug Item: %s | Drug Index: %s | Item Label Provided: %s | Failure Code: %s | Reason: %s'):format(
            tostring(name), tostring(playerId), tostring(item), tostring(index), tostring(label), tostring(code), tostring(reason)
        )
    end

    local targetCoords = config.coords[index].xyz
    local text = {
        'SENTRY DETECTION FOR DRUG SYSTEM',
        ('Player: %s [%s]'):format(name, playerId),
        ('Drug Item: %s'):format(item),
        ('Drug Index: %s'):format(index),
        ('Item Label Provided: %s'):format(label),
        ('Failure Code: %s'):format(code),
        ('Reason: %s'):format(reason),
        ('Coords: %s'):format(('vec3(%s, %s, %s)'):format(coords.x, coords.y, coords.z)),
        ('Distance: %s'):format(#(coords - targetCoords))
    }

    return table.concat(text, ' | ')
end

local function getCooldownTable(_type)
    return _type == 'Harvest' and HarvestCooldowns or ProcessCooldowns
end

local function checkValidation(xPlayer, item, index, label, _type)
    if not xPlayer then
        return false, 'E000', 'PLAYER NOT FOUND'
    end

    local playerId = xPlayer.source
    local itemLabel = ox_items[item] and ox_items[item].label
    local config = Drugs[_type] and Drugs[_type][item]

    if not config then
        return false, ErrorCodes.INVALID_ITEM.CODE, ErrorCodes.INVALID_ITEM.LABEL
    end

    if not config.coords or not config.coords[index] then
        return false, 'E006', 'COORDS INDEX MISMATCH'
    end

    local playerCoords = xPlayer.getCoords(true)
    local targetCoords = config.coords[index].xyz

    if #(targetCoords - playerCoords) > 10.0 then
        return false, ErrorCodes.OUT_OF_RANGE.CODE, ErrorCodes.OUT_OF_RANGE.LABEL
    end

    if not itemLabel or itemLabel ~= label then
        return false, ErrorCodes.INVALID_LABEL.CODE, ErrorCodes.INVALID_LABEL.LABEL
    end

    local required = config.require
    if required and next(required) then
        if required.item and required.item ~= '' then
            local count = ox_inventory:Search(playerId, required.metadata and 'slots' or 'count', required.item)

            if required.metadata then
                if count == nil or not count[1] then
                    return false, ErrorCodes.NO_REQUIRED_ITEM.CODE, ErrorCodes.NO_REQUIRED_ITEM.LABEL
                end
            elseif (count or 0) <= 0 then
                return false, ErrorCodes.NO_REQUIRED_ITEM.CODE, ErrorCodes.NO_REQUIRED_ITEM.LABEL
            end
        else
            for i = 1, #required do
                local data = required[i]
                local inventory = ox_inventory:Search(playerId, 'count', data.item) or 0
                if inventory < (data.amount or 1) then
                    return false, ErrorCodes.NO_REQUIRED_ITEM.CODE, ErrorCodes.NO_REQUIRED_ITEM.LABEL
                end
            end
        end
    end

    local cooldowns = getCooldownTable(_type)
    local now = os.time()
    local duration = math.ceil((config.duration or 3000) / 1000)

    if cooldowns[playerId] and (now - cooldowns[playerId]) < duration then
        return false, ErrorCodes.COOLDOWN_ACTIVE.CODE, ErrorCodes.COOLDOWN_ACTIVE.LABEL
    end

    cooldowns[playerId] = now
    return true
end

RegisterNetEvent('cfx-cs-sidejobs:drug:harvest', function(harvestItem, harvestIndex, harvestItemLabel)
    local src = source
    local xPlayer = ESX.GetPlayerFromId(src)
    if not xPlayer then return end

    local success, code, reason = checkValidation(xPlayer, harvestItem, harvestIndex, harvestItemLabel, 'Harvest')
    if not success then
        lib.logger(
            xPlayer.source,
            'cfx-cs-sentry',
            FormatLogs(xPlayer.name, xPlayer.source, harvestItem, harvestIndex, harvestItemLabel, code, reason, xPlayer.getCoords(true), 'Harvest'),
            'ERROR'
        )
        print(("^0[^3cfx-cs-sidejobs^0] [DRUGS]: Validation failed for %s: [^1%s^0] %s"):format(xPlayer.name, code, reason or 'No reason provided'))
        return
    end

    local config = Drugs.Harvest[harvestItem]
    if not config or not config.reward or not config.reward.item then
        print(('[DRUGS] Missing reward config for harvest item: %s'):format(tostring(harvestItem)))
        return
    end

    local rewardItem = config.reward.item
    local rewardItemLabel = ox_items[rewardItem] and ox_items[rewardItem].label or rewardItem
    local amount = math.random(config.reward.min or 1, config.reward.max or 1)

    if xPlayer.getLevel then
        local level = xPlayer.getLevel()
        if level and level > 0 then
            amount = amount * (level + 1)
        end
    end

    local canCarry = ox_inventory:CanCarryItem(xPlayer.source, rewardItem, amount)
    if not canCarry then
        TriggerClientEvent('esx:showNotification', xPlayer.source, ('Inventory full for %s'):format(rewardItemLabel))
        return
    end

    local added = ox_inventory:AddItem(xPlayer.source, rewardItem, amount)
    if not added then
        print(('[DRUGS] Failed to add reward item %s x%s to %s'):format(rewardItem, amount, xPlayer.name))
        return
    end

    lib.logger(xPlayer.source, 'cfx-cs-sidejobs-drugs', xPlayer.name .. ' received ' .. amount .. 'x ' .. rewardItemLabel .. ' from drug harvest.')
    TriggerClientEvent('esx:showNotification', xPlayer.source, ('You harvested %sx %s'):format(amount, rewardItemLabel))
end)

RegisterNetEvent('cfx-cs-sidejobs:drug:process', function(processItem, processIndex, processItemLabel)
    local src = source
    local xPlayer = ESX.GetPlayerFromId(src)
    if not xPlayer then return end

    local success, code, reason = checkValidation(xPlayer, processItem, processIndex, processItemLabel, 'Process')
    if not success then
        lib.logger(
            xPlayer.source,
            'cfx-cs-sentry',
            FormatLogs(xPlayer.name, xPlayer.source, processItem, processIndex, processItemLabel, code, reason, xPlayer.getCoords(true), 'Process'),
            'ERROR'
        )
        print(("^0[^3cfx-cs-sidejobs^0] [DRUGS]: Validation failed for %s: [^1%s^0] %s"):format(xPlayer.name, code, reason or 'No reason provided'))
        return
    end

    local config = Drugs.Process[processItem]
    if not config then return end

    local rewardData = config.exchange or config.reward
    if not rewardData or not rewardData.item then
        print(('[DRUGS] Missing exchange/reward config for process item: %s'):format(tostring(processItem)))
        return
    end

    local rewardItem = rewardData.item
    local rewardItemLabel = ox_items[rewardItem] and ox_items[rewardItem].label or rewardItem
    local amount = math.random(rewardData.min or 1, rewardData.max or 1)

    local canCarry = ox_inventory:CanCarryItem(xPlayer.source, rewardItem, amount)
    if not canCarry then
        TriggerClientEvent('esx:showNotification', xPlayer.source, ('Inventory full for %s'):format(rewardItemLabel))
        return
    end

    if config.require and type(config.require) == 'table' then
        for i = 1, #config.require do
            local data = config.require[i]
            local itemCount = ox_inventory:Search(xPlayer.source, 'count', data.item) or 0
            if itemCount < (data.amount or 1) then
                TriggerClientEvent('esx:showNotification', xPlayer.source, ('Missing required item: %s'):format(data.item))
                return
            end
        end
    end

    if config.require and type(config.require) == 'table' then
        for i = 1, #config.require do
            local data = config.require[i]
            ox_inventory:RemoveItem(xPlayer.source, data.item, data.amount or 1)
        end
    end

    local added = ox_inventory:AddItem(xPlayer.source, rewardItem, amount)
    if not added then
        print(('[DRUGS] Failed to add processed item %s x%s to %s'):format(rewardItem, amount, xPlayer.name))
        return
    end

    lib.logger(xPlayer.source, 'cfx-cs-sidejobs-drugs', xPlayer.name .. ' received ' .. amount .. 'x ' .. rewardItemLabel .. ' from drug process.')
    TriggerClientEvent('esx:showNotification', xPlayer.source, ('You processed %sx %s'):format(amount, rewardItemLabel))
end)