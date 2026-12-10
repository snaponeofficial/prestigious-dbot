local recycle = require 'configs.recycle'
local helpers = require 'helpers.game'
local RecycleObjects = {
    [1] = "prop_boxpile_05a",
    [2] = "prop_boxpile_04a",
    [3] = "prop_boxpile_06b",
    [4] = "prop_boxpile_02c",
    [5] = "prop_boxpile_02b",
    [6] = "prop_boxpile_01a",
    [7] = "prop_boxpile_08a",
}
local IsInRecycling = false
local RegisteredEntity = {}
local packageCoords = vec3(0.0, 0.0, 0.0)
local pickupZone = {}
local recyclingId = 0


function DestroyPackupTarget()
    pickupZone:remove()
    pickupZone = {}
end


local function GetRecyclingPackage()
    recyclingId = math.random(1, #recycle.PickupLocations)
    packageCoords = recycle.ObjectLocations[recyclingId].coords.xyz
    RegisterPickupTarget()
end


local function PickUpPackage()
    if not next(pickupZone) then return end
    TaskStartScenarioInPlace(cache.ped, 'PROP_HUMAN_BUM_BIN', 0, false)
    local success = lib.skillCheck({'easy', 'easy', 'easy'}, {'q', 'w', 'e'})
    lib.progressBar({
        duration = 3000,
        position = 'bottom',
        label = 'Loading . . .',
        useWhileDead = false,
        canCancel = false,
        disable = {move = true},
    })
    ClearPedTasks(cache.ped)
    if success then
        lib.hideTextUI()
        TriggerServerEvent('cfx-cs-sidejobs:recycle:GetReward', recyclingId)
        packageCoords = vec3(0.0, 0.0, 0.0)
        recyclingId = 0
        DestroyPackupTarget()
        GetRecyclingPackage()
    end
end


local function nearbyPickUp(point)
    if IsInRecycling and recyclingId ~= 0 then
        DrawMarker(2, point.coords.x, point.coords.y, point.coords.z + 0.1, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.3, 0.2, 0.15, 255, 255, 255, 155, false, true, 2, true, nil, nil, false)
        if point.interact < point.currentDistance then
            if point.isTextUI then
                point.isTextUI = false
                lib.hideTextUI()
            end
            return
        end
        if not point.isTextUI then
            point.isTextUI = true
            local prompt = ('[E] Get Package')
            helpers.createTextUI(prompt)
        end
        if IsControlJustPressed(0, 38) then
            SetEntityCoords(cache.ped, point.coords.x, point.coords.y, point.coords.z - 1.0)
            SetEntityHeading(cache.ped, point.heading)
            PickUpPackage()
        end
    end
end

function RegisterPickupTarget()
    if recyclingId == 0 then return end
    local config = recycle.PickupLocations[recyclingId]
    pickupZone = lib.points.new({
        coords = config.coords.xyz,
        distance = config.marker,
        interact = config.interact,
        heading = config.coords.w,
        nearby = nearbyPickUp
    })
end

local function LoadInteriorDesign()
    for i = 1, #recycle.ObjectLocations do
        local pickuploc = recycle.ObjectLocations[i].coords
        local model = GetHashKey(RecycleObjects[math.random(1, #RecycleObjects)])
        RequestModel(model)
        while not HasModelLoaded(model) do
            Wait(0)
        end
        local obj = CreateObject(model, pickuploc.x, pickuploc.y, pickuploc.z, false, true, true)
        PlaceObjectOnGroundProperly(obj)
        FreezeEntityPosition(obj, true)
        RegisteredEntity[#RegisteredEntity + 1] = obj
    end
end

local function UnloadInteriorDesign()
    if next(RegisteredEntity) then
        for i = 1, #RegisteredEntity do
            DeleteEntity(RegisteredEntity[i])
        end
        RegisteredEntity = {}
    end
end

function EnterRecycling()
    local moneyCount = ox_inventory:Search('count', 'money')
    if moneyCount < recycle.entranceFee then
        return ESX.Notify('RECYCLE', ('You must have $%s to proceed with this action.'):format(ESX.Math.GroupDigits(recycle.entranceFee)), 'error', 5000)
    end
    TriggerServerEvent('cfx-cs-sidejob:recycle:pay')
    if IsInRecycling then return end
    IsInRecycling = true
    FreezeEntityPosition(cache.ped, true)
    DoScreenFadeOut(500)
    while not IsScreenFadedOut() do
        Wait(10)
    end
    SetEntityCoords(cache.ped, recycle.Exit.coords.x, recycle.Exit.coords.y, recycle.Exit.coords.z - 1.0)
    LoadInteriorDesign()
    DoScreenFadeIn(500)
    lib.progressBar({
        duration = 5000,
        label = 'Loading Recycling Interior . . .',
        position = 'bottom',
        useWhileDead = false,
    })
    FreezeEntityPosition(cache.ped, false)
    GetRecyclingPackage()
end

function ExitRecycling()
    if not IsInRecycling then return end
    IsInRecycling = false
    UnloadInteriorDesign()
    DoScreenFadeOut(500)
    while not IsScreenFadedOut() do
        Wait(10)
    end
    SetEntityCoords(cache.ped, recycle.Enter.coords.x, recycle.Enter.coords.y, recycle.Enter.coords.z)
    DoScreenFadeIn(500)
    DestroyPackupTarget()
    packageCoords = vec3(0.0, 0.0, 0.0)
    recyclingId = 0
end

local function nearbyEntrance(point)
    if not IsInRecycling then 
        DrawMarker(2, point.coords.x, point.coords.y, point.coords.z + 0.1, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.3, 0.2, 0.15, 0, 255, 0, 155, false, true, 2, true, nil, nil, false)
        if recycle.Enter.distance.interact < point.currentDistance then
            if point.isTextUI then
                point.isTextUI = false
                lib.hideTextUI()
            end
            return
        end
        if not point.isTextUI then
            point.isTextUI = true
            local prompt = ('[E] Enter Recycling')
            helpers.createTextUI(prompt)
        end
        if IsControlJustPressed(0, 38) then
            EnterRecycling()
        end
    end
end

local function nearbyExit(point)
    if IsInRecycling then 
        DrawMarker(2, point.coords.x, point.coords.y, point.coords.z + 0.1, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.3, 0.2, 0.15, 255, 0, 0, 155, false, true, 2, true, nil, nil, false)
        if recycle.Exit.distance.interact < point.currentDistance then
            if point.isTextUI then
                point.isTextUI = false
                lib.hideTextUI()
            end
            return
        end
        if not point.isTextUI then
            point.isTextUI = true
            local prompt = ('[E] Exit Recycling')
            helpers.createTextUI(prompt)
        end
        if IsControlJustPressed(0, 38) then
            ExitRecycling()
        end
    end
end

local function LoadJob()
    lib.points.new({
        coords = recycle.Enter.coords,
        distance = recycle.Enter.distance.marker,
        nearby = nearbyEntrance
    })
    lib.points.new({
        coords = recycle.Exit.coords,
        distance = recycle.Exit.distance.marker,
        nearby = nearbyExit
    })
    lib.zones.box({
        coords = vec3(1060.7, -3102.7, -39.0),
        size = vec3(26.1, 18.15, 5),
        rotation = 0.0,
        onExit = function ()
            if IsInRecycling then
                SetEntityCoords(cache.ped, recycle.Exit.coords.x, recycle.Exit.coords.y, recycle.Exit.coords.z - 1.0)
            end
        end
    })
end

local function DrawPackageLocationBlip()
    DrawMarker(2, packageCoords.x, packageCoords.y, (packageCoords.z + 3), 0, 0, 0, 180.0, 0, 0, 0.5, 0.5, 0.5, 255, 255, 0, 100, false, false, 2, true, nil, nil, false)
end

CreateThread(function()
    while true do
        local sleep = 500
        if packageCoords and next(pickupZone) then
            sleep = 0
            DrawPackageLocationBlip()
        end
        Wait(sleep)
    end
end)


local isLoaded = false
AddEventHandler('ESX:Client:PlayerLoaded', function ()
    if isLoaded then return end
    isLoaded = true
    LoadJob()
end)

AddEventHandler('onResourceStart', function(resource)
	if resource ~= GetCurrentResourceName() then return end
    Wait(1000)
    LoadJob()
end)

AddEventHandler('onResourceStop', function(resource)
	if resource ~= GetCurrentResourceName() then return end
    UnloadInteriorDesign()
end)