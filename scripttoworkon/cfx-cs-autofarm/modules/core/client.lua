local points = lib.points
local collecting = false
local cacheBlips = {}
local farmProps = {}

local BUSH_MODEL = `prop_bush_med_02`

----------------------------------------------------------------
-- Load Model
----------------------------------------------------------------
local function loadModel(model)
    if not HasModelLoaded(model) then
        RequestModel(model)
        while not HasModelLoaded(model) do
            Wait(0)
        end
    end
end

----------------------------------------------------------------
-- Spawn Bush Indicator
----------------------------------------------------------------
local function spawnBush(coords)
    loadModel(BUSH_MODEL)

    local obj = CreateObject(
        BUSH_MODEL,
        coords.x,
        coords.y,
        coords.z - 1.0,
        false,
        false,
        false
    )

    PlaceObjectOnGroundProperly(obj)
    FreezeEntityPosition(obj, true)
    SetEntityAsMissionEntity(obj, true, true)

    farmProps[#farmProps + 1] = obj
end

----------------------------------------------------------------
-- Cancel Thread
----------------------------------------------------------------
local function startCancelThread()
    CreateThread(function()
        while collecting do
            Wait(0)

            if IsControlJustPressed(0, 73) then -- X key
                if lib.progressActive() then
                    lib.cancelProgress()
                end

                collecting = false
                ESX.Notify('AUTO FARM', 'Collection cancelled', 'error', 5000)
            end
        end
    end)
end

----------------------------------------------------------------
-- Collecting Logic
----------------------------------------------------------------
local function startCollecting(requireItem, collectData, coordsIndex, farmIndex)
    local label = ox_items[collectData.item] and ox_items[collectData.item].label or collectData.item

    if collecting then return end

    collecting = true
    startCancelThread()
    lib.showTextUI('[X] - Cancel Collection')

    while collecting do
        if requireItem and requireItem.item ~= '' then
            local reqLabel = ox_items[requireItem.item] and ox_items[requireItem.item].label or requireItem.item

            if not lib.callback.await('cfx-cs-autofarm:UsedItem', false, requireItem.item) then
                ESX.Notify(
                    'AUTO FARM',
                    ('You must have 1x %s to proceed.'):format(reqLabel),
                    'error',
                    5000
                )
                break
            end
        end

        local success = lib.progressCircle({
            duration = collectData.duration,
            label = ('Collecting %s . . .'):format(label),
            position = 'bottom',
            useWhileDead = false,
            canCancel = true,
            disable = {
                car = true,
                move = true,
                combat = true
            },
            anim = {
                dict = 'amb@world_human_gardener_plant@male@enter',
                clip = 'enter'
            },
        })

        if not success or not collecting then break end

        TriggerServerEvent('cfx-cs-autofarm:collectItem', coordsIndex, farmIndex)
        Wait(500)
    end

    collecting = false
    lib.hideTextUI()
end

----------------------------------------------------------------
-- Create Farm Blips
----------------------------------------------------------------
local function createFarmBlips(name, blip)
    local createdBlip = AddBlipForCoord(blip.coords.x, blip.coords.y, blip.coords.z)

    SetBlipAsShortRange(createdBlip, true)
    SetBlipSprite(createdBlip, blip.sprite)
    SetBlipColour(createdBlip, blip.color)
    SetBlipScale(createdBlip, blip.scale)
    SetBlipDisplay(createdBlip, 6)

    BeginTextCommandSetBlipName('STRING')
    AddTextComponentString(name)
    EndTextCommandSetBlipName(createdBlip)

    cacheBlips[#cacheBlips + 1] = createdBlip
end

----------------------------------------------------------------
-- Create Auto Farm Zones
----------------------------------------------------------------
local function createAutoFarmZones()
    for farmIndex = 1, #AutofarmConfig do
        local farm = AutofarmConfig[farmIndex]

        if farm.blips and next(farm.blips) then
            createFarmBlips(farm.name, farm.blips)
        end

        for coordsIndex = 1, #farm.coords do
            local coords = farm.coords[coordsIndex]

            spawnBush(coords.position)

            exports.ox_target:addSphereZone({
                coords = coords.position.xyz,
                radius = coords.distance.interact,
                debug = false,

                options = {
                    {
                        label = ('Collect %s'):format(
                            ox_items[farm.collect.item] and ox_items[farm.collect.item].label or farm.collect.item
                        ),
                        icon = 'fa-solid fa-hand',

                        canInteract = function()
                            if collecting then return false end

                            if farm.groups and not ESX.HasGroup(farm.groups) then
                                return false
                            end

                            return true
                        end,

                        onSelect = function()
                            if collecting then return end

                            SetEntityCoords(
                                cache.ped,
                                coords.position.x,
                                coords.position.y,
                                coords.position.z - 1.0,
                                false,
                                false,
                                false,
                                false
                            )

                            SetEntityHeading(cache.ped, coords.position.w)

                            startCollecting(
                                farm.require,
                                farm.collect,
                                coordsIndex,
                                farmIndex
                            )
                        end
                    }
                }
            })
        end
    end
end

----------------------------------------------------------------
-- Resource Stop Cleanup
----------------------------------------------------------------
AddEventHandler('onResourceStop', function(name)
    if name ~= GetCurrentResourceName() then return end

    for i = 1, #cacheBlips do
        if DoesBlipExist(cacheBlips[i]) then
            RemoveBlip(cacheBlips[i])
        end
    end

    for i = 1, #farmProps do
        if DoesEntityExist(farmProps[i]) then
            DeleteEntity(farmProps[i])
        end
    end
end)

----------------------------------------------------------------
-- Start Thread
----------------------------------------------------------------
CreateThread(createAutoFarmZones)
