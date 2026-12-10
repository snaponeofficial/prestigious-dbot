local mining = require 'configs.mining'
local points = lib.points
local helpers = require 'helpers.game'

local actionState = {
    collect = false,
    wash = false,
    process = false
}

local function consumeActionState(action)
    local state = actionState[action]
    actionState[action] = false
    return state
end

local function playMiningAnimation(data)
    lib.requestAnimDict(data.dict, 10000)
    TaskPlayAnim(cache.ped, data.dict, data.anim, 2.0, 2.0, -1, 1, 0, false, false, false)
end

local function stopMiningAnimation(data)
    StopAnimTask(cache.ped, data.dict, data.anim, 1.0)
    RemoveAnimDict(data.dict)
    ClearPedTasks(cache.ped)
end

local function faceLocation(data)
    SetEntityHeading(cache.ped, data.heading or GetEntityHeading(cache.ped))
end

local function getItemLabel(itemName)
    if not itemName then return 'Unknown Item' end

    if GetResourceState('ox_inventory') == 'started' then
        local ok, itemData = pcall(function()
            return exports.ox_inventory:Items(itemName)
        end)

        if ok and itemData and itemData.label then
            return itemData.label
        end
    end

    return itemName
end

local function doCollect(index)
    local data = mining.MiningData[index]
    if not data then return end

    if mining.require and mining.require.item then
        local reqLabel = getItemLabel(mining.require.item)
        local used = oxCb.await('cfx-cs-sidejobs:UsedItem', false, mining.require.item)

        if not used then
            return ESX.Notify('MINING', ('You must have 1 %s to mine or check its durability.'):format(reqLabel), 'error', 5000)
        end
    end

    faceLocation(data)
    playMiningAnimation(data)

    if mining.skillCheck and mining.skillCheck.collect then
        local passed = lib.skillCheck(mining.skillCheck.collect)

        if not passed then
            stopMiningAnimation(data)
            return ESX.Notify('MINING', 'You failed the mining skill check.', 'error', 3000)
        end
    end

    local rewardDelay = mining.rewardDelay and mining.rewardDelay.collect or 3000
    Wait(rewardDelay)

    actionState.collect = true
    TriggerServerEvent('cfx-cs-sidejobs:mining:collect', index)

    stopMiningAnimation(data)
end

local function doWash(index)
    local data = mining.MiningProcessingData[index]
    if not data then return end

    local process = mining.ProcessData[1]
    TaskStartScenarioInPlace(cache.ped, process.scenario, 0, true)

    local success = lib.progressCircle({
        duration = mining.washingDuration,
        position = 'bottom',
        label = process.label,
        useWhileDead = false,
        canCancel = true,
        disable = {
            car = true,
            move = true,
            combat = true
        }
    })

    ClearPedTasks(cache.ped)

    if not success then return end

    actionState.wash = true
    TriggerServerEvent('cfx-cs-sidejobs:mining:wash', index)
end

local function doProcess(index)
    local data = mining.ProcessingWashedRocksData[index]
    if not data then return end

    TaskStartScenarioInPlace(cache.ped, data.scenario, 0, true)
    faceLocation(data)

    if mining.skillCheck and mining.skillCheck.process then
        local passed = lib.skillCheck(mining.skillCheck.process)

        if not passed then
            ClearPedTasks(cache.ped)
            return ESX.Notify('MINING', 'You failed the processing skill check.', 'error', 3000)
        end
    end

    local rewardDelay = mining.rewardDelay and mining.rewardDelay.process or 3000
    Wait(rewardDelay)

    actionState.process = true
    TriggerServerEvent('cfx-cs-sidejobs:mining:process', index)

    ClearPedTasks(cache.ped)
end

local function nearbyMining(point)
    DrawMarker(2, point.coords.x, point.coords.y, point.coords.z + 0.1, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.25, 0.2, 0.15, 122, 249, 176, 255, false, true, 2, false, nil, nil, false)

    if point.currentDistance > mining.distance.interact then
        if point.isTextUI then
            point.isTextUI = false
            lib.hideTextUI()
        end
        return
    end

    if not point.isTextUI then
        point.isTextUI = true
        helpers.createTextUI(mining.MiningData[point.zoneIndex].text, 'right-center', 'fa-solid fa-hammer')
    end

    if IsControlJustPressed(0, 38) then
        doCollect(point.zoneIndex)
    end
end

local function nearbyWash(point)
    DrawMarker(2, point.coords.x, point.coords.y, point.coords.z + 0.1, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.25, 0.2, 0.15, 71, 154, 255, 255, false, true, 2, false, nil, nil, false)

    if point.currentDistance > mining.distance.interact then
        if point.isTextUI then
            point.isTextUI = false
            lib.hideTextUI()
        end
        return
    end

    if not point.isTextUI then
        point.isTextUI = true
        helpers.createTextUI(mining.MiningProcessingData[point.zoneIndex].text, 'right-center', 'fa-solid fa-water')
    end

    if IsControlJustPressed(0, 38) then
        doWash(point.zoneIndex)
    end
end

local function nearbyProcess(point)
    DrawMarker(2, point.coords.x, point.coords.y, point.coords.z + 0.1, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.25, 0.2, 0.15, 255, 98, 71, 255, false, true, 2, false, nil, nil, false)

    if point.currentDistance > mining.distance.interact then
        if point.isTextUI then
            point.isTextUI = false
            lib.hideTextUI()
        end
        return
    end

    if not point.isTextUI then
        point.isTextUI = true
        helpers.createTextUI(mining.ProcessingWashedRocksData[point.zoneIndex].text, 'right-center', 'fa-solid fa-fire')
    end

    if IsControlJustPressed(0, 38) then
        doProcess(point.zoneIndex)
    end
end

local function createZones()
    for i = 1, #mining.MiningData do
        local entry = mining.MiningData[i]
        points.new({
            coords = entry.pos,
            distance = mining.distance.marker,
            zoneIndex = i,
            nearby = nearbyMining
        })
    end

    for i = 1, #mining.MiningProcessingData do
        local entry = mining.MiningProcessingData[i]
        points.new({
            coords = entry.pos,
            distance = mining.distance.marker,
            zoneIndex = i,
            nearby = nearbyWash
        })
    end

    for i = 1, #mining.ProcessingWashedRocksData do
        local entry = mining.ProcessingWashedRocksData[i]
        points.new({
            coords = entry.pos,
            distance = mining.distance.marker,
            zoneIndex = i,
            nearby = nearbyProcess
        })
    end
end

local function createBlips()
    for _, blipData in pairs(mining.blips or {}) do
        if blipData.enable then
            helpers.createBlip(blipData)
        end
    end
end

CreateThread(function()
    createZones()
    createBlips()
end)

lib.callback.register('cfx-cs-sidejobs:mining:consumeAction', function(action)
    return consumeActionState(action)
end)