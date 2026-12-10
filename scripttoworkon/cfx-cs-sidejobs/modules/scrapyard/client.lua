local scrapyard = require 'configs.scrapyard'
local ESX = exports['es_extended']:getSharedObject()

local ScrapMetal = {
    isBusy = false,
    inZone = false,
    currentPoint = nil
}

local function notify(msgType, msg)
    if lib and lib.notify then
        lib.notify({
            title = 'Scrapyard',
            description = msg,
            type = msgType or 'inform'
        })
    else
        ESX.ShowNotification(msg)
    end
end

local function onEnterScrapMetal()
    ScrapMetal.inZone = true
    LocalPlayer.state:set('IsInScrapMetalZone', true, true)
end

local function onExitScrapMetal()
    ScrapMetal.inZone = false
    ScrapMetal.currentPoint = nil
    LocalPlayer.state:set('IsInScrapMetalZone', false, true)
end

local function HarvestScrapMetal(data)
    if ScrapMetal.isBusy then return end
    if not ScrapMetal.inZone then
        notify('error', 'You are not inside the scrapyard area.')
        return
    end

    local targetCoords = data and data.zoneCoords
    if targetCoords then
        local dist = #(GetEntityCoords(cache.ped) - vec3(targetCoords.x, targetCoords.y, targetCoords.z))
        if dist > scrapyard.interactDistance then
            notify('error', 'You are too far away.')
            return
        end
    end

    local hasItem = lib.callback.await('cfx-cs-sidejobs:scrapyard:hasRequiredItem', false, scrapyard.require)
    if not hasItem then
        notify('error', ('You need 1x %s to do this.'):format(scrapyard.require))
        return
    end

    ScrapMetal.isBusy = true

    local passedSkillCheck = lib.skillCheck(scrapyard.skillCheck.difficulty, scrapyard.skillCheck.inputs)
    if not passedSkillCheck then
        ScrapMetal.isBusy = false
        notify('error', scrapyard.skillCheck.failedMessage or 'You failed the skill check.')
        return
    end

    local success = lib.progressCircle({
        duration = scrapyard.progress.duration,
        label = scrapyard.progress.label,
        position = 'bottom',
        useWhileDead = false,
        canCancel = true,
        disable = {
            move = true,
            car = true,
            combat = true,
            mouse = false
        },
        anim = scrapyard.animation
    })

    ClearPedTasks(cache.ped)
    ScrapMetal.isBusy = false

    if not success then
        notify('error', 'Cancelled.')
        return
    end

    TriggerServerEvent('cfx-cs-sidejobs:scrapyard:collect', targetCoords)
end

CreateThread(function()
    LocalPlayer.state:set('IsInScrapMetalZone', false, true)

    if scrapyard.blip then
        local blip = AddBlipForCoord(scrapyard.blip.coords)
        SetBlipSprite(blip, scrapyard.blip.sprite)
        SetBlipScale(blip, scrapyard.blip.scale)
        SetBlipColour(blip, scrapyard.blip.color)
        SetBlipAsShortRange(blip, true)
        BeginTextCommandSetBlipName('STRING')
        AddTextComponentString(scrapyard.blip.label)
        EndTextCommandSetBlipName(blip)
    end

    lib.zones.poly({
        name = 'scrapyard_zone',
        points = scrapyard.zone.points,
        thickness = scrapyard.zone.thickness,
        debug = scrapyard.debug,
        onEnter = onEnterScrapMetal,
        onExit = onExitScrapMetal
    })
end)

CreateThread(function()
    while true do
        local sleep = 1000
        local ped = cache.ped
        local playerCoords = GetEntityCoords(ped)
        local closestIndex, closestCoords, closestDistance

        if ScrapMetal.inZone and not ScrapMetal.isBusy then
            for i = 1, #scrapyard.coords do
                local coords = scrapyard.coords[i].xyz
                local dist = #(playerCoords - coords)

                if dist <= scrapyard.drawDistance then
                    sleep = 0
                    DrawMarker(
                        scrapyard.marker.type,
                        coords.x, coords.y, coords.z - scrapyard.marker.offset,
                        0.0, 0.0, 0.0,
                        0.0, 0.0, 0.0,
                        scrapyard.marker.size.x, scrapyard.marker.size.y, scrapyard.marker.size.z,
                        scrapyard.marker.color.r, scrapyard.marker.color.g, scrapyard.marker.color.b, scrapyard.marker.color.a,
                        false, true, 2, false, nil, nil, false
                    )
                end

                if not closestDistance or dist < closestDistance then
                    closestDistance = dist
                    closestCoords = coords
                    closestIndex = i
                end
            end

            if closestDistance and closestDistance <= scrapyard.interactDistance then
                ScrapMetal.currentPoint = closestIndex
                lib.showTextUI(('[E] %s'):format(scrapyard.interactLabel))

                if IsControlJustReleased(0, 38) then
                    lib.hideTextUI()
                    ScrapMetal.currentPoint = nil
                    HarvestScrapMetal({ zoneCoords = closestCoords })
                end
            else
                if ScrapMetal.currentPoint then
                    lib.hideTextUI()
                    ScrapMetal.currentPoint = nil
                end
            end
        else
            if ScrapMetal.currentPoint then
                lib.hideTextUI()
                ScrapMetal.currentPoint = nil
            end
        end

        Wait(sleep)
    end
end)
