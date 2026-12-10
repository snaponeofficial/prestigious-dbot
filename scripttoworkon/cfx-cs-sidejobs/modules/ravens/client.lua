local ravens = require 'configs.ravens'
local helpers = require 'helpers.game'

local function startAction(_type, index)
    local ped = cache.ped
    local config = ravens[_type]
    if config.require.item == nil and not helpers.HasItem(config) then return end
    if config.require.item then
        if not oxCb.await('cfx-cs-sidejobs:UsedItem', false, config.require.item) then
            local label = ox_items[config.require.item].label or 'NO LABEL'
            return ESX.Notify('RAVENS', ('You must have 1 %s to proceed with this action or check your %s durability.'):format(label, label), 'error', 5000)
        end
    end
    SetEntityCoords(ped, config.coords[index].x, config.coords[index].y, config.coords[index].z - 1.0)
    SetEntityHeading(ped, config.coords[index].w)
    if _type ~= 'Packaging' then
        if _type == 'Harvest' then
            TaskStartScenarioInPlace(ped, 'PROP_HUMAN_BUM_BIN', 0, false)
        elseif _type == 'Process' then
            TaskStartScenarioInPlace(ped, 'PROP_HUMAN_PARKING_METER', 0, false)
        end
        local success = lib.skillCheck({'easy', 'easy', 'easy', 'easy'}, {'q', 'w', 'e'})
        lib.progressBar({
            duration = config.duration,
            position = 'bottom',
            label = 'Loading . . .',
            useWhileDead = false,
            canCancel = false,
            disable = {move = true},
        })
        ClearPedTasks(cache.ped)
        if not success then
            return ESX.Notify('RAVENS', 'Failed.', 'error', 5000)
        end
    else
        local success = lib.progressBar({
            duration = config.duration,
            label = 'Packaging Meat . . .',
            useWhileDead = false,
            canCancel = false,
            disable = {move = true},
            anim = {
                dict = 'anim@heists@ornate_bank@grab_cash_heels',
                clip = 'grab',
                flag = 0
            },
            prop = {
                {model = `prop_cs_steak`, pos = vec3(0.15, 0.0, 0.01), rot = vec3(0.0, 0.0, 0.0), bone = 0x49D9},
                {model = `prop_cs_clothes_box`, pos = vec3(0.13, 0.0, -0.16), rot = vec3(250.0, -30.0, 0.0), bone = 57005}
            }
        })
        if not success then return end
    end
    TriggerServerEvent('cfx-cs-sidejobs:ravens:action', _type, index)
end

local function nearbyHarvest(point)
    DrawMarker(2, point.coords.x, point.coords.y, point.coords.z + 0.1, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.3, 0.2, 0.15, 255, 0, 0, 155, false, true, 2, true, nil, nil, false)
    if ravens.Harvest.distance.interact < point.currentDistance then
        if point.isTextUI then
            point.isTextUI = false
            lib.hideTextUI()
        end
        return
    end
    if not point.isTextUI then
        point.isTextUI = true
        local prompt = ('[E] Harvest Meat')
        helpers.createTextUI(prompt)
    end
    if IsControlJustPressed(0, 38) then
        if ESX.HasGroup(point.access) or point.access == 'all' then
            startAction(point.action, point.harvestIndex)
        else
            ESX.Notify('RAVENS', 'You don\'t have access.', 'error', 5000)
        end
    end
end

local function nearbyProcess(point)
    DrawMarker(2, point.coords.x, point.coords.y, point.coords.z + 0.1, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.3, 0.2, 0.15, 0, 255, 0, 155, false, true, 2, true, nil, nil, false)
    if ravens.Process.distance.interact < point.currentDistance then
        if point.isTextUI then
            point.isTextUI = false
            lib.hideTextUI()
        end
        return
    end
    if not point.isTextUI then
        point.isTextUI = true
        local prompt = ('[E] Process Meat')
        helpers.createTextUI(prompt)
    end
    if IsControlJustPressed(0, 38) then
        if ESX.HasGroup(point.access) or point.access == 'all' then
            startAction(point.action, point.processIndex)
        else
            ESX.Notify('RAVENS', 'You don\'t have access.', 'error', 5000)
        end
    end
end

local function nearbyPackaging(point)
    DrawMarker(2, point.coords.x, point.coords.y, point.coords.z + 0.1, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.3, 0.2, 0.15, 0, 0, 255, 155, false, true, 2, true, nil, nil, false)
    if ravens.Packaging.distance.interact < point.currentDistance then
        if point.isTextUI then
            point.isTextUI = false
            lib.hideTextUI()
        end
        return
    end
    if not point.isTextUI then
        point.isTextUI = true
        local prompt = ('[E] Package Meat')
        helpers.createTextUI(prompt)
    end
    if IsControlJustPressed(0, 38) then
        if ESX.HasGroup(point.access) or point.access == 'all' then
            startAction(point.action, point.packagingIndex)
        else
            ESX.Notify('RAVENS', 'You don\'t have access.', 'error', 5000)
        end
    end
end

local function createZone()
    if next(ravens.Harvest.coords) then
        for index, coord in pairs(ravens.Harvest.coords) do
            lib.points.new({
                coords = coord,
                distance = ravens.Harvest.distance.marker,
                access = ravens.Harvest.access,
                harvestIndex = index,
                action = 'Harvest',
                nearby = nearbyHarvest
            })
        end
    end
    if next(ravens.Process.coords) then
        for index, coord in pairs(ravens.Process.coords) do
            lib.points.new({
                coords = coord,
                distance = ravens.Process.distance.marker,
                access = ravens.Process.access,
                processIndex = index,
                action = 'Process',
                nearby = nearbyProcess
            })
        end
    end
    if next(ravens.Packaging.coords) then
        for index, coord in pairs(ravens.Packaging.coords) do
            lib.points.new({
                coords = coord,
                distance = ravens.Packaging.distance.marker,
                packagingIndex = index,
                access = ravens.Packaging.access,
                action = 'Packaging',
                nearby = nearbyPackaging
            })
        end
    end
end


CreateThread(function()
    createZone()
end)