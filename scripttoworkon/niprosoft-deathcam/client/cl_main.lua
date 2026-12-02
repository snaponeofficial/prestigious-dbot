local damages = {}
local isUIVisible = false
local deathCam = nil
local deathTargetEntity = nil
local deathCamRequestId = 0

RegisterNetEvent("gameEventTriggered", function(eventName, args)
    if eventName == "CEventNetworkEntityDamage" then
        local victimEntity, attackEntity, isFatal, damage, weaponUsed, isMelee =
            args[1], args[2], args[6] == 1, args[3], args[7], args[10]

        damage = string.pack("i4", damage)
        damage = string.unpack("f", damage)

        if victimEntity ~= PlayerPedId() then return end
        if not DoesEntityExist(attackEntity) or not IsEntityAPed(attackEntity) then return end

        damages.hit = damages.hit and (damages.hit + 1) or 1

        if GetPedArmour(victimEntity) > 0 then
            damages.apdamage = damages.apdamage and (damages.apdamage + damage) or damage
        else
            damages.hpdamage = damages.hpdamage and (damages.hpdamage + damage) or damage
        end

        if isFatal then
            showDeathCam(attackEntity, weaponUsed)
            damages = {}
        end
    end
end)

Citizen.CreateThread(function()
    while true do
        Wait(Config.resetDamageTime)
        if damages.hit then
            damages = {}
        end
    end
end)

function showDeathCam(attackEntity, weaponUsed)
    deathCamRequestId = deathCamRequestId + 1
    local requestId = deathCamRequestId
    deathTargetEntity = attackEntity
    local cam = CreateCam("DEFAULT_SCRIPTED_CAMERA", true)
    deathCam = cam
    local targetPlayer = NetworkGetPlayerIndexFromPed(attackEntity)
    local isPlayerTarget = targetPlayer ~= -1
    local targetId = isPlayerTarget and GetPlayerServerId(targetPlayer) or 0
    local targetName = isPlayerTarget and GetPlayerName(targetPlayer) or "Unknown"
    local targetHp = rangePercent(100, GetPedMaxHealth(attackEntity), GetEntityHealth(attackEntity))
    local targetArmor = GetPedArmour(attackEntity)
    if targetId > 0 then
        CreateThread(function()
            local targetData = TriggerCallback("niprosoft-deathcam:server:getPlayerPP", targetId)
            if type(targetData) ~= "table" then return end
            SendNUIMessage({
                type = "setavatar",
                avatar = targetData.avatar,
                requestId = requestId,
            })
            SendNUIMessage({
                type = "setjoblabel",
                jobLabel = targetData.jobLabel,
                requestId = requestId,
            })
        end)

        CreateThread(function()
            local targetData = TriggerCallback("niprosoft-deathcam:server:getDeathcamAssets", targetId)
            if type(targetData) ~= "table" then return end
            SendNUIMessage({
                type = "setmedia",
                background = targetData.background,
                sound = targetData.sound,
                platinum = targetData.platinum,
                duration = Config.duration,
                requestId = requestId,
            })
        end)
    end
    local configWep = Config.WeaponNames[weaponUsed]
    SendNUIMessage({
        type = "show",
        weaponName = configWep or weaponUsed,
        name = targetName,
        health = targetHp,
        armor = targetArmor,
        hpDamage = damages.hpdamage or 0,
        apDamage = damages.apdamage or 0,
        hit = damages.hit or 0,
        background = Config.defaultBackground,
        requestId = requestId,
    })
    isUIVisible = true

    AttachCamToEntity(cam, attackEntity, 0.0, 2.8, 0.6, true)
    SetCamFov(cam, 50.0)
    PointCamAtEntity(cam, attackEntity, 0.0, 0.0, 0.0, true)

    CreateThread(function()
        while cam do
            if not DoesEntityExist(attackEntity) then
                DestroyCam(cam, false)
                cam = nil
                RenderScriptCams(false, false, 0, true, true)
                return
            end
            Wait(100)
        end
    end)

    CreateThread(function()
        Wait(Config.duration)
        if isUIVisible then
            SendNUIMessage({ type = "hide" })
            isUIVisible = false
            if deathCam then
                DestroyCam(deathCam, false)
                deathCam = nil
                RenderScriptCams(false, false, 0, true, true)
            end
        end
    end)

    RenderScriptCams(true, true, 350, true, true)
end

Citizen.CreateThread(function()
    while true do
        Wait(0)
        if IsControlJustPressed(0, 73) then 
            if isUIVisible then
                SendNUIMessage({ type = "hide" })
                isUIVisible = false
                if deathCam then
                    DestroyCam(deathCam, false)
                    deathCam = nil
                    RenderScriptCams(false, false, 0, true, true)
                end
            else
                if IsEntityDead(PlayerPedId()) and deathTargetEntity and DoesEntityExist(deathTargetEntity) then
                    showDeathCam(deathTargetEntity, GetSelectedPedWeapon(deathTargetEntity))
                end
            end
        end
    end
end)

function TriggerCallback(name, ...)
    local id = GetRandomIntInRange(0, 999999)
    local eventName = "niprosoft-deathcam:triggerCallback:" .. id
    local promise = promise:new()
    local eventHandler
    RegisterNetEvent(eventName)
    eventHandler = AddEventHandler(eventName, function(...)
        promise:resolve(...)
    end)

    SetTimeout(15000, function()
        promise:resolve("timeout")
        RemoveEventHandler(eventHandler)
    end)
    local args = {...}
    TriggerServerEvent(name, id, args)

    local result = Citizen.Await(promise)
    RemoveEventHandler(eventHandler)
    return result
end

function rangePercent(min, max, amt)
    if max <= min then return 0 end
    local percent = ((amt - min) * 100) / (max - min)
    return math.max(0, math.min(100, percent))
end
