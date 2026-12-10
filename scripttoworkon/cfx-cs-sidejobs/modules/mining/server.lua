local mining = require 'configs.mining'

local cooldowns = {
    collect = {},
    wash = {},
    process = {}
}

local function notify(src, message)
    TriggerClientEvent('esx:showNotification', src, message)
end

local function checkDistance(player, coords, maxDistance)
    local playerCoords = player.getCoords(true)
    return #(playerCoords - coords) <= maxDistance
end

local function hasActionProof(source, action)
    return lib.callback.await('cfx-cs-sidejobs:mining:consumeAction', source, action)
end

local function onCooldown(store, source, seconds)
    local last = store[source]
    if last and (os.time() - last) < seconds then
        return true
    end
    store[source] = os.time()
    return false
end

local function validatePlayer(src)
    local xPlayer = ESX.GetPlayerFromId(src)
    if not xPlayer then return nil end
    return xPlayer
end

RegisterNetEvent('cfx-cs-sidejobs:mining:collect', function(index)
    local src = source
    local xPlayer = validatePlayer(src)
    local data = mining.MiningData[index]
    if not xPlayer or not data then return end

    if not hasActionProof(src, 'collect') then
        return lib.print.error(('^0[^3SENTRY^0] MINING COLLECT: [%s] %s Reason: missing client proof'):format(src, xPlayer.name))
    end

    if onCooldown(cooldowns.collect, src, 2) then
        return
    end

    if mining.require and mining.require.item then
        local itemSlots = ox_inventory:Search(src, 'slots', mining.require.item)
        if itemSlots == nil or not itemSlots[1] then
            return lib.print.error(('^0[^3SENTRY^0] MINING COLLECT: [%s] %s Reason: missing required item'):format(src, xPlayer.name))
        end
    end

    if not checkDistance(xPlayer, data.pos, 10.0) then
        return lib.print.error(('^0[^3SENTRY^0] MINING COLLECT: [%s] %s Reason: too far from node'):format(src, xPlayer.name))
    end

    local baseRewardCount = math.random(data.addCount.min, data.addCount.max)
    CfxSidejobsGetVipItemMultiplier(src, function(multiplier)
        local rewardCount = CfxSidejobsMultiplyItemAmount(baseRewardCount, multiplier)
        if not ox_inventory:CanCarryItem(src, data.addItem, rewardCount) then
            return notify(src, 'You cannot carry more rocks.')
        end

        ox_inventory:AddItem(src, data.addItem, rewardCount)
    end)
end)

RegisterNetEvent('cfx-cs-sidejobs:mining:wash', function(index)
    local src = source
    local xPlayer = validatePlayer(src)
    local data = mining.MiningProcessingData[index]
    if not xPlayer or not data then return end

    if not hasActionProof(src, 'wash') then
        return lib.print.error(('^0[^3SENTRY^0] MINING WASH: [%s] %s Reason: missing client proof'):format(src, xPlayer.name))
    end

    if onCooldown(cooldowns.wash, src, 2) then
        return
    end

    if not checkDistance(xPlayer, data.pos, 10.0) then
        return lib.print.error(('^0[^3SENTRY^0] MINING WASH: [%s] %s Reason: too far from wash'):format(src, xPlayer.name))
    end

    local rockCount = ox_inventory:Search(src, 'count', 'rocks') or 0
    if rockCount < mining.RemoveRocks then
        return notify(src, ('You need %sx rocks.'):format(mining.RemoveRocks))
    end

    if not ox_inventory:CanCarryItem(src, 'washed_rocks', mining.AddWashedRocks) then
        return notify(src, 'You cannot carry more washed rocks.')
    end

    ox_inventory:RemoveItem(src, 'rocks', mining.RemoveRocks)
    ox_inventory:AddItem(src, 'washed_rocks', mining.AddWashedRocks)
end)

RegisterNetEvent('cfx-cs-sidejobs:mining:process', function(index)
    local src = source
    local xPlayer = validatePlayer(src)
    local data = mining.ProcessingWashedRocksData[index]
    if not xPlayer or not data then return end

    if not hasActionProof(src, 'process') then
        return lib.print.error(('^0[^3SENTRY^0] MINING PROCESS: [%s] %s Reason: missing client proof'):format(src, xPlayer.name))
    end

    if onCooldown(cooldowns.process, src, 2) then
        return
    end

    if not checkDistance(xPlayer, data.pos, 10.0) then
        return lib.print.error(('^0[^3SENTRY^0] MINING PROCESS: [%s] %s Reason: too far from processor'):format(src, xPlayer.name))
    end

    local washedCount = ox_inventory:Search(src, 'count', data.removeItem) or 0
    if washedCount < data.removeCount then
        return notify(src, ('You need %sx %s.'):format(data.removeCount, data.removeItem))
    end

    local rewardName = mining.ProcessingReward[math.random(1, #mining.ProcessingReward)]
    local rewardCount = math.random(mining.RewardCount.min, mining.RewardCount.max)

    if not ox_inventory:CanCarryItem(src, rewardName, rewardCount) then
        return notify(src, ('You cannot carry more %s.'):format(rewardName))
    end

    ox_inventory:RemoveItem(src, data.removeItem, data.removeCount)
    ox_inventory:AddItem(src, rewardName, rewardCount)
end)
