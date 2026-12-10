local helpers = require 'helpers.game'
local Oxy = require 'configs.oxy'
local timeoutDrop = 5 * 60000
local IsRunning = false
local oxyVehicle = 0
local oxySales = 0
local oxyClient = false
local oxyPed = 0
local oxyBlip = 0
local oxyIndex = nil
local oxyMaxDrops = math.random(Oxy.maxDrops.min, Oxy.maxDrops.max)


local function nearbyOxy(point)
    DrawMarker(2, point.coords.x, point.coords.y, point.coords.z, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.3, 0.2, 0.15, 255, 0, 0, 255, false, true, 2, false, nil, nil, false)
    if Oxy.start.distance.interact < point.currentDistance then
        if point.isTextUI then
            point.isTextUI = false
            lib.hideTextUI()
        end
        return
    end
    if not point.isTextUI then
        point.isTextUI = true
        local prompt = ('[E] Oxy Run - %s'):format(ESX.Math.GroupDigits(Oxy.start.price))
        helpers.createTextUI(prompt)
    end
    if IsControlJustPressed(0, 38) and not IsRunning then
        local success = lib.skillCheck({'easy', 'easy', 'easy'}, {'q', 'w', 'e'})
        if success then
            TriggerServerEvent('cfx-cs-sidejobs:oxy:start', oxyMaxDrops)
        end
    end
end

CreateThread(function()
    lib.points.new({
        coords = Oxy.start.coords,
        distance = Oxy.start.distance.marker,
        nearby = nearbyOxy
    })
end)

local function createOxyVehicle()
    if DoesEntityExist(oxyVehicle) then
        DeleteEntity(oxyVehicle)
    end
    local car = GetHashKey(Oxy.vehicles[math.random(1, #Oxy.vehicles)])
    RequestModel(car)
    while not HasModelLoaded(car) do Wait(0) end
    oxyVehicle = CreateVehicle(car, Oxy.vehicleSpawn.x, Oxy.vehicleSpawn.y, Oxy.vehicleSpawn.z, Oxy.vehicleSpawn.w, true, false)
    SetVehicleNumberPlateText(oxyVehicle, "TAW"..math.random(10000, 99999))
	Entity(oxyVehicle).state.fuel = 100
	SetVehicleFixed(oxyVehicle)
    SetPedIntoVehicle(cache.ped, oxyVehicle, -1)
    lib.hideTextUI()
end

RegisterNetEvent('cfx-cs-work:oxy:SyncClient', function()
    if source ~= 65535 then return end
    IsRunning = true
    oxySales = 0
    createOxyVehicle()
end)

local function DeleteClientPed()
    if DoesEntityExist(oxyPed) then
        FreezeEntityPosition(oxyPed, false)
        SetPedKeepTask(oxyPed, false)
        TaskSetBlockingOfNonTemporaryEvents(oxyPed, false)
        ClearPedTasks(oxyPed)
        TaskWanderStandard(oxyPed, 10.0, 10)
        SetPedAsNoLongerNeeded(oxyPed)
        Wait(20000)
        DeletePed(oxyPed)
    end
end

local function CreateClientPed()
    local hashKey = `a_m_y_stwhi_01`
    local pedType = 5
    lib.requestModel(hashKey, 10000)
    oxyPed = CreatePed(pedType, hashKey, Oxy.DropOffs[oxyIndex].x,Oxy.DropOffs[oxyIndex].y,Oxy.DropOffs[oxyIndex].z, Oxy.DropOffs[oxyIndex].w, true, false)
    ClearPedTasks(oxyPed)
    ClearPedSecondaryTask(oxyPed)
    TaskSetBlockingOfNonTemporaryEvents(oxyPed, true)
    SetPedFleeAttributes(oxyPed, 0, 0)
    SetPedCombatAttributes(oxyPed, 17, 1)
    SetPedSeeingRange(oxyPed, 0.0)
    SetPedHearingRange(oxyPed, 0.0)
    SetPedAlertness(oxyPed, 0)
    SetPedKeepTask(oxyPed, true)
    Wait(1000)
    FreezeEntityPosition(oxyPed, true)
end


local function RemoveDrugBlip()
    if DoesBlipExist(oxyBlip) then
        RemoveBlip(oxyBlip)
    end
end

function CreateDrugBlip()
    RemoveDrugBlip()
    SetNewWaypoint(Oxy.DropOffs[oxyIndex].x, Oxy.DropOffs[oxyIndex].y)
    oxyBlip = AddBlipForCoord(Oxy.DropOffs[oxyIndex].x, Oxy.DropOffs[oxyIndex].y, Oxy.DropOffs[oxyIndex].z)
    SetBlipSprite(oxyBlip, 514)
    SetBlipScale(oxyBlip, 1.0)
    SetBlipAsShortRange(oxyBlip, false)
    BeginTextCommandSetBlipName("STRING")
    AddTextComponentString("OXY - Drop Off")
    EndTextCommandSetBlipName(oxyBlip)
end


CreateThread(function()
    while true do
        Wait(1)
        if IsRunning then
            if not DoesEntityExist(oxyVehicle) or GetVehicleEngineHealth(oxyVehicle) <= 100.0 then
                IsRunning = false
                oxyClient = false
                DeleteClientPed()
                ESX.Notify('OXY', 'Ey! What the fuck did you do to the car? I cancelled your delivery idiot.', 'error', 10000)
            else
                if oxyClient then
                    Wait(30 * 1000)
                else
                    TriggerEvent("cfx-cs-work:oxy:startClient")
                    if oxySales == oxyMaxDrops then
                        IsRunning = false
                        oxyClient = false
                    end
                end
            end
        else
            Wait(2000)
        end
    end
end)

local function Dropoff()
    local success = true
    Wait(1000)
    local vehicle = NetworkGetNetworkIdFromEntity(oxyVehicle)
    PlayAmbientSpeech1(oxyPed, "Chat_State", "Speech_Params_Force")
    if DoesEntityExist(oxyPed) then
        if IsEntityDead(oxyPed) then
            IsRunning = false
            oxyClient = false
            DeleteClientPed()
            ESX.Notify('OXY', 'The customer is dead, Oxy run cancelled.', 'error', 10000)
            return
        end
        lib.requestAnimDict('mp_safehouselost@', timeoutDrop)
        TaskPlayAnim(cache.ped, "mp_safehouselost@", "package_dropoff", 8.0, 1.0, -1, 16, 0, false, false, false)
        Wait(2000)
        if IsEntityPlayingAnim(oxyPed, "mp_safehouselost@", "package_dropoff", 3) then
			TaskPlayAnim(oxyPed, "mp_safehouselost@", "package_dropoff", 8.0, 1.0, -1, 16, 0, false, false, false)
		else
			TaskPlayAnim(oxyPed, "mp_safehouselost@", "package_dropoff", 8.0, 1.0, -1, 16, 0, false, false, false)
		end
        Wait(2000)
    else
        success = false
    end
    Wait(200)
    RemoveDrugBlip()
    if success then
        oxySales = oxySales + 1
        PlayAmbientSpeech1(oxyPed, "Generic_Thanks", "Speech_Params_Force_Shouted_Critical")
        TriggerServerEvent('cfx-cs-sidejobs:oxy:reward', oxyIndex, vehicle)
        oxyIndex = nil
        if oxySales < oxyMaxDrops then
			ESX.Notify('OXY', 'Great! I have received a call from our buyer that the delivery was on time, wait for the new location.', 'info', 10000)
        else
            IsRunning = false
            oxyClient = false
			ESX.Notify('OXY', 'Aight! That\'s the last drop off for now, hope to see you again soon.', 'info', 10000)
        end
    else
        ESX.Notify('OXY', 'You failed to do the drop off.', 'error', 5000)
    end
    DeleteClientPed()
end

AddEventHandler('cfx-cs-work:oxy:startClient', function()
    if oxyClient then return end
    oxyIndex = math.random(1, #Oxy.DropOffs)
    CreateDrugBlip()
    local clientCreated = false
    oxyClient = true
    local started = GetGameTimer()
    while oxyClient do
        Wait(1)
        local ped = cache.ped
        local pedCoords = GetEntityCoords(ped)
        local dropoff_dist = #(pedCoords - Oxy.DropOffs[oxyIndex].xyz)
        local vehCoords = GetEntityCoords(oxyVehicle)
        local drugveh_dist = #(pedCoords - vehCoords)
        local curVeh = GetVehiclePedIsIn(ped, false)

        if dropoff_dist <= 40.0 and not clientCreated and (oxyVehicle == curVeh or drugveh_dist <= 25.0) then
            clientCreated = true
            DeleteClientPed()
            CreateClientPed()
            ESX.Notify('OXY', 'You are close to the drop off.', 'info', 5000)
        end
        if  (GetGameTimer() - started) > timeoutDrop  then
            oxyClient = false
            IsRunning = false
            DeleteClientPed()
            RemoveDrugBlip()
            ESX.Notify('OXY', 'It took you so long to deliver the drugs, delivery has been cancelled.', 'error', 5000)
        end
        if dropoff_dist <= 1.5 and clientCreated and not cache.vehicle then
            ESX.DrawText3D(Oxy.DropOffs[oxyIndex].x, Oxy.DropOffs[oxyIndex].y, Oxy.DropOffs[oxyIndex].z, '[~y~E~w~] to deliver drugs')
            if IsControlJustReleased(0, 38) then
                local playerCoords = GetEntityCoords(cache.ped)
                local uniqueId = ('oxy_%s_%s'):format(GetPlayerServerId(PlayerId()), GetGameTimer())

                TriggerServerEvent('cfx-cs-dispatch:AddNotification', {
                    job_table = {'police', 'sheriff'},
                    coords = vector3(playerCoords.x, playerCoords.y, playerCoords.z),
                    title = '10-13 - Illegal Activity',
                    message = 'Suspicious Handoff',
                    flash = 1,
                    unique_id = uniqueId,
                    sound = 1,
                    blip = {
                        sprite = 161,
                        scale = 1.2,
                        colour = 1,
                        flashes = true,
                        text = '10-13 Illegal Activity',
                        time = 10,
                        radius = 0,
                    }
                })
                local success = lib.skillCheck({'easy', 'easy', 'easy'}, {'q', 'w', 'e'})
                if success then
                    TaskTurnPedToFaceEntity(oxyPed, ped, 1.0)
                    Wait(1500)
                    PlayAmbientSpeech1(oxyPed, "Generic_Hi", "Speech_Params_Force")
                    Dropoff()
                    oxyClient = false
                else
                    ESX.Notify('OXY', 'Failed.', 'error', 5000)
                end
            end
        end
    end
end)