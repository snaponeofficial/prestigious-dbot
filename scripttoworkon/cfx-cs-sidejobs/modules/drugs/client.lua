---@diagnostic disable: missing-parameter
local Drugs = require 'configs.drugs'
local helpers = require 'helpers.game'
local points = lib.points
local _CreateThread = CreateThread

local function playActionAnim(anim)
    if not anim or not anim.dict or not anim.clip then return end

    lib.requestAnimDict(anim.dict)

    TaskPlayAnim(
        cache.ped,
        anim.dict,
        anim.clip,
        8.0,
        -8.0,
        -1,
        anim.flag or 1,
        0,
        false,
        false,
        false
    )
end

local function stopActionAnim()
    ClearPedTasks(cache.ped)
end

local function runSkillCheck()
    return lib.skillCheck({ 'easy', 'easy', 'easy' }, { 'q', 'w', 'e' })
end

local function startHarvest(harvestItem, harvestData, harvestIndex)
    local harvestItemData = ox_items[harvestItem]
    if not harvestItemData then
        print(('[DRUG] Missing ox_item for harvest item: %s'):format(tostring(harvestItem)))
        return
    end

    local harvestCoords = harvestData.coords[harvestIndex]
    if not harvestCoords then
        print(('[DRUG] Missing harvest coords for %s index %s'):format(tostring(harvestItem), tostring(harvestIndex)))
        return
    end

    local harvestItemLabel = harvestItemData.label

    SetEntityCoords(cache.ped, harvestCoords.x, harvestCoords.y, harvestCoords.z - 1.0)
    SetEntityHeading(cache.ped, harvestCoords.w)

    playActionAnim(harvestData.anim)

    local success = runSkillCheck()
    if not success then
        stopActionAnim()
        ESX.Notify(('[DRUG]: %s'):format(harvestItemLabel), ('You failed to harvest %s'):format(harvestItemLabel), 'error', 5000)
        return
    end

    local progress = {
        label = ('Harvesting %s . . .'):format(harvestItemLabel),
        duration = harvestData.duration or 5000,
        useWhileDead = false,
        canCancel = true,
        disable = { car = true, move = true },
        anim = harvestData.anim
    }

    local status = lib.progressBar(progress)

    stopActionAnim()

    if not status then
        ESX.Notify(('[DRUG]: %s'):format(harvestItemLabel), ('You failed to harvest %s'):format(harvestItemLabel), 'error', 5000)
        return
    end

    TriggerServerEvent('cfx-cs-sidejobs:drug:harvest', harvestItem, harvestIndex, harvestItemLabel)
end

local function nearbyHarvestZone(point)
    DrawMarker(
        2,
        point.coords.x, point.coords.y, point.coords.z,
        0.0, 0.0, 0.0,
        0.0, 0.0, 0.0,
        0.3, 0.2, 0.15,
        0, 255, 0, 255,
        false, true, 2, false, nil, nil, false
    )

    if point.currentDistance > point.harvestData.distance.harvest then
        if point.isTextUI then
            point.isTextUI = false
            lib.hideTextUI()
        end
        return
    end

    if not point.isTextUI then
        point.isTextUI = true
        local itemData = ox_items[point.harvestItem]
        local prompt = ('[E] Harvest - %s'):format(itemData and itemData.label or point.harvestItem)
        helpers.createTextUI(prompt)
    end

    if IsControlJustPressed(0, 38) then
        local req = point.harvestData.require
        local hasRequirement = req and next(req) ~= nil and req.item and req.item ~= ''

        if not hasRequirement then
            startHarvest(point.harvestItem, point.harvestData, point.harvestIndex)
            return
        end

        local hasRequiredItem = false

        if req.metadata then
            hasRequiredItem = oxCb.await('cfx-cs-sidejobs:UsedItem', false, req.item)
        else
            hasRequiredItem = ox_inventory:Search('count', req.item) > 0
        end

        local requiredItemData = ox_items[req.item]
        local harvestItemData = ox_items[point.harvestItem]

        local requiredItemLabel = requiredItemData and requiredItemData.label or req.item
        local harvestItemLabel = harvestItemData and harvestItemData.label or point.harvestItem

        if not hasRequiredItem then
            ESX.Notify(
                ('[DRUG]: %s'):format(harvestItemLabel),
                ('You must have 1 %s to proceed with this action or check your %s durability.'):format(requiredItemLabel, requiredItemLabel),
                'error',
                5000
            )
            return
        end

        startHarvest(point.harvestItem, point.harvestData, point.harvestIndex)
    end
end

local function startProcess(processItem, processData, processIndex)
    local processItemData = ox_items[processItem]
    if not processItemData then
        print(('[DRUG] Missing ox_item for process item: %s'):format(tostring(processItem)))
        return
    end

    local processCoords = processData.coords[processIndex]
    if not processCoords then
        print(('[DRUG] Missing process coords for %s index %s'):format(tostring(processItem), tostring(processIndex)))
        return
    end

    local processItemLabel = processItemData.label

    SetEntityCoords(cache.ped, processCoords.x, processCoords.y, processCoords.z - 1.0)
    SetEntityHeading(cache.ped, processCoords.w)

    playActionAnim(processData.anim)

    local success = runSkillCheck()
    if not success then
        stopActionAnim()
        ESX.Notify(('[DRUG]: %s'):format(processItemLabel), ('You failed to process %s'):format(processItemLabel), 'error', 5000)
        return
    end

    local progress = {
        label = ('Processing %s . . .'):format(processItemLabel),
        duration = processData.duration or 5000,
        useWhileDead = false,
        canCancel = true,
        disable = { car = true, move = true },
        anim = processData.anim
    }

    local status = lib.progressBar(progress)

    stopActionAnim()

    if not status then
        ESX.Notify(('[DRUG]: %s'):format(processItemLabel), ('You failed to process %s'):format(processItemLabel), 'error', 5000)
        return
    end

    TriggerServerEvent('cfx-cs-sidejobs:drug:process', processItem, processIndex, processItemLabel)
end

local function nearbyProcessZone(point)
    DrawMarker(
        2,
        point.coords.x, point.coords.y, point.coords.z,
        0.0, 0.0, 0.0,
        0.0, 0.0, 0.0,
        0.3, 0.2, 0.15,
        255, 0, 0, 255,
        false, true, 2, false, nil, nil, false
    )

    if point.currentDistance > point.processData.distance.process then
        if point.isTextUI then
            point.isTextUI = false
            lib.hideTextUI()
        end
        return
    end

    if not point.isTextUI then
        point.isTextUI = true
        local itemData = ox_items[point.processItem]
        local prompt = ('[E] Process - %s'):format(itemData and itemData.label or point.processItem)
        helpers.createTextUI(prompt)
    end

    if IsControlJustPressed(0, 38) then
        local requiredItems = point.processData.require
        local hasRequirements = false

        if type(requiredItems) == 'table' then
            hasRequirements = next(requiredItems) ~= nil
        else
            hasRequirements = requiredItems ~= nil
        end

        if not hasRequirements then
            startProcess(point.processItem, point.processData, point.processIndex)
            return
        end

        local hasItems = helpers.HasItem(point.processData)
        if not hasItems then
            return
        end

        startProcess(point.processItem, point.processData, point.processIndex)
    end
end

local function createHarvestZones()
    for harvestItem, harvestData in pairs(Drugs.Harvest) do
        if harvestData.blip and harvestData.blip.enable then
            helpers.createBlip(harvestData.blip)
        end

        for harvestIndex, harvestCoords in ipairs(harvestData.coords) do
            points.new({
                coords = harvestCoords,
                distance = harvestData.distance.marker,
                harvestItem = harvestItem,
                harvestData = harvestData,
                harvestIndex = harvestIndex,
                nearby = nearbyHarvestZone
            })
        end
    end
end

local function createProcessZones()
    for processItem, processData in pairs(Drugs.Process) do
        if processData.blip and processData.blip.enable then
            helpers.createBlip(processData.blip)
        end

        for processIndex, processCoords in ipairs(processData.coords) do
            points.new({
                coords = processCoords,
                distance = processData.distance.marker,
                processItem = processItem,
                processData = processData,
                processIndex = processIndex,
                nearby = nearbyProcessZone
            })
        end
    end
end

_CreateThread(function()
    createHarvestZones()
    createProcessZones()
end)

CreateThread(function()
    local cocaineInt = GetInteriorAtCoordsWithType(2536.508, 4118.2700, 31.460, "int_stock")
    local cocaineIntProps = {
        "coke_app",
        "coke_staff_01",
        "coke_staff_02",
        "coke_stock"
    }

    RefreshInterior(cocaineInt)
    for _, v in pairs(cocaineIntProps) do
        EnableInteriorProp(cocaineInt, v)
    end

    local weedInt = GetInteriorAtCoordsWithType(2224.127, 5577.015, 53.850, "int_stock")
    local weedIntProps = {
        "weed_app",
        "weed_staff_01",
        "weed_staff_02",
        "weed_update_lamp",
        "weed_fan_update",
        "weed_stock",
        "weed_plant_v8"
    }

    RefreshInterior(weedInt)
    for _, v in pairs(weedIntProps) do
        EnableInteriorProp(weedInt, v)
    end

    local methInt = GetInteriorAtCoordsWithType(-41.5310, 6453.3046, 24.329, "int_stock")
    local methIntProps = {
        "light_stock",
        "meth_app",
        "meth_staff_01",
        "meth_staff_02",
        "meth_update_lab_01",
        "meth_update_lab_02",
        "meth_update_lab_01_2",
        "meth_update_lab_02_2",
        "meth_stock"
    }

    RefreshInterior(methInt)
    for _, v in pairs(methIntProps) do
        EnableInteriorProp(methInt, v)
    end
end)