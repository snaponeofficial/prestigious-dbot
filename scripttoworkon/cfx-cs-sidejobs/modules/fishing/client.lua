local fishing = require 'configs.fishing'
local helpers = require 'helpers.game'
local isInZone = 0
local isFishing = false

local function onEnter(zone)
    isInZone = zone.id
end

local function onExit()
    isInZone = 0
    isFishing = false
end

oxCb.register('cfx-cs-sidejobs:fishing:check', function()
    return isInZone
end)

local function createFishingZone()
    for i = 1, #fishing.spot do
        local zone = fishing.spot[i]
        zone.onEnter = onEnter
        zone.onExit = onExit
        zone.id = i
        if zone.thickness then
            lib.zones.poly(zone)
        elseif zone.radius then
            lib.zones.sphere(zone)
        else
            lib.zones.box(zone)
        end
    end
end

CreateThread(function()
    createFishingZone()
end)

RegisterNetEvent('cfx-cs-sidejobs:fishing:start', function()
    if source ~= 65535 then return end
    if cache.vehicle or IsPedSwimming(cache.ped) then
        return ESX.Notify('FISHING', 'You cannot do this right now', 'error', 5000)
    end
    if not isFishing then
        isFishing = true
        local model = `prop_fishing_rod_01`
        lib.requestModel(model, 10000)
        local pole = CreateObject(model, GetEntityCoords(cache.ped), true, false, false)
        AttachEntityToEntity(pole, cache.ped, GetPedBoneIndex(cache.ped, 18905), 0.1, 0.05, 0, 80.0, 120.0, 160.0, true, true, false, true, 1, true)
        SetModelAsNoLongerNeeded(model)
        lib.requestAnimDict('mini@tennis', 1000)
        lib.requestAnimDict('amb@world_human_stand_fishing@idle_a', 1000)
        TaskPlayAnim(cache.ped, 'mini@tennis', 'forehand_ts_md_far', 1.0, -1.0, 1.0, 48, 0, 0, 0, 0)
        Wait(3000)
        TaskPlayAnim(cache.ped, 'amb@world_human_stand_fishing@idle_a', 'idle_c', 1.0, -1.0, 1.0, 11, 0, 0, 0, 0)
        helpers.createTextUI('CANCEL FISHING [BACKSPACE]', 'top-center')
        while isFishing do
            Wait(0)
            local unarmed = `WEAPON_UNARMED`
            SetCurrentPedWeapon(cache.ped, unarmed)
            DisableControlAction(0, 24, true)
            if IsDisabledControlJustReleased(0, 24) then
                TaskPlayAnim(cache.ped, 'mini@tennis', 'forehand_ts_md_far', 1.0, -1.0, 1.0, 48, 0, 0, 0, 0)
                ESX.Notify('FISHING', 'Please wait for a fish to bite your hook', 'info', 5000)
                Wait(fishing.settings.bite.time)
                ESX.Notify('FISHING', 'Your pole has a fish on the line, get ready!', 'success', 5000)
                Wait(1000)
                if lib.skillCheck(fishing.settings.rod.skill) then 
                    if ox_inventory:Search('count', 'fishbait') > 0 then
                        ClearPedTasks(cache.ped)
                        TriggerServerEvent('cfx-cs-sidejobs:fishing:catch', isInZone)
                        TaskPlayAnim(cache.ped, 'amb@world_human_stand_fishing@idle_a', 'idle_c', 1.0, -1.0, 1.0, 11, 0, 0, 0, 0)
                    else
                        ESX.Notify('FISHING', 'You must have fishing bait', 'error', 5000)
                    end
                else
                    ESX.Notify('FISHING', 'Failed.', 'error', 5000)
                    local breakChance = math.random(1,100)
                    if breakChance < fishing.settings.rod.breakChance then
                        ESX.Notify('FISHING', 'You pulled to hard and your fishing rod snapped!', 'error', 5000)
                        TriggerServerEvent('cfx-cs-sidejobs:fishing:break')
                        ClearPedTasks(cache.ped)
                        isFishing = false
                        break
                    end
                end
            elseif IsControlJustReleased(0, 194) then
                TriggerServerEvent('cfx-cs-sidejobs:fishing:cancel')
                ClearPedTasks(cache.ped)
                break
            end
        end
        lib.hideTextUI()
        isFishing = false
        DeleteObject(pole)
        RemoveAnimDict('mini@tennis')
        RemoveAnimDict('amb@world_human_stand_fishing@idle_a')
    end
end)