local recycle = require 'configs.recycle'
local HarvestCooldown = {}

local function LogPutanginaka(name, playerId, coords, recyclingId, reason)
    lib.print.warn(('Validation failed for %s [%s] | Recycling ID: %s | Reason: %s | Coords: %s'):format(name, playerId, recyclingId, reason, coords))
end

RegisterNetEvent('cfx-cs-sidejobs:recycle:GetReward', function(recyclingId)
    local src = source
    local xPlayer = ESX.GetPlayerFromId(src)
    if not recycle.PickupLocations[recyclingId] then return LogPutanginaka(xPlayer.name, xPlayer.source, xPlayer.getCoords(true), recyclingId, 'RECYCLING ID MISMATCH') end
    local targetCoords = recycle.PickupLocations[recyclingId].coords.xyz
    if #(xPlayer.getCoords(true) - targetCoords) > 10.0 then return LogPutanginaka(xPlayer.name, xPlayer.source, xPlayer.getCoords(true), recyclingId, 'OUT OF RAGE') end
    local cooldown = HarvestCooldown[xPlayer.source]
    local duration = 10
    if cooldown and os.time() - cooldown < duration then return LogPutanginaka(xPlayer.name, xPlayer.source, xPlayer.getCoords(true), recyclingId, 'ON COOLDOWN') end
    HarvestCooldown[xPlayer.source] = os.time()
    CfxSidejobsGetVipItemMultiplier(src, function(multiplier)
        for i = 1, recycle.MaxItemsReceived do
            local randItem = recycle.ItemTable[math.random(1, #recycle.ItemTable)]
            local baseAmount = math.random(randItem.min, randItem.max)
            local amount = CfxSidejobsMultiplyItemAmount(baseAmount, multiplier)
            if ox_inventory:CanCarryItem(xPlayer.source, randItem.item, amount) then
                ox_inventory:AddItem(xPlayer.source, randItem.item, amount)
                TriggerClientEvent('esx:Notify', xPlayer.source, 'RECYCLE', ('You received x%s %s'):format(amount, ox_items[randItem.item].label), 'success', 5000)
            end
        end
    end)
end)


RegisterNetEvent('cfx-cs-sidejob:recycle:pay' , function()
    local src = source
    local xPlayer = ESX.GetPlayerFromId(src)
    if ox_inventory:Search(xPlayer.source, 'count', 'money') < recycle.entranceFee then return end
    ox_inventory:RemoveItem(xPlayer.source, 'money', recycle.entranceFee)
end)
