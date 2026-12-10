local Oxy = require 'configs.oxy'
local OxyrunCooldown = {}
local RegisteredVehicle = {}
local cacheVehicle = {}
local cachePlayerDrops = {}
local cachePlayerMaxDrops = {}
local cachePlayerStarted = {}

for k,v in pairs(Oxy.vehicles) do
	RegisteredVehicle[GetHashKey(v)] = true
end

RegisterNetEvent('cfx-cs-sidejobs:oxy:start', function(oxMaxDrops)
	local src = source
	local xPlayer = ESX.GetPlayerFromId(src)
	local dirtyMoney = ox_inventory:Search(xPlayer.source, 'count', 'black_money')
	if cachePlayerStarted[src] then return end
	if dirtyMoney < Oxy.start.price then
        TriggerClientEvent('esx:Notify', xPlayer.source, 'OXY', ('You must have %s dirty money.'):format(ESX.Math.GroupDigits(Oxy.start.price)), 'error', 5000)
		return
	end
	if OxyrunCooldown[xPlayer.identifier] ~= nil and (os.time() - OxyrunCooldown[xPlayer.identifier]) < Oxy.runCooldown  then
		TriggerClientEvent('esx:Notify', xPlayer.source, 'OXY', 'We do not have any clients yet.!', 'error', 5000)
		return
	end
	if not cachePlayerDrops[src] then cachePlayerDrops[src] = 0 end
	if not cachePlayerMaxDrops[src] then cachePlayerMaxDrops[src] = oxMaxDrops end
	cachePlayerStarted[src] = true
	TriggerClientEvent("cfx-cs-work:oxy:SyncClient", xPlayer.source)
	ox_inventory:RemoveItem(xPlayer.source, 'black_money', Oxy.start.price)
	OxyrunCooldown[xPlayer.identifier] = os.time()
	lib.logger(src, 'cfx-cs-sidejobs-oxy', ('%s [%s] oxy run started! | Price: %s | os.time: %s'):format(xPlayer.name, xPlayer.source, Oxy.start.price, OxyrunCooldown[xPlayer.identifier]))
end)

local function FormatLogs(xPlayer, oxyIndex, vehicle, reason)
	local vehicleNetworked = NetworkGetEntityFromNetworkId(vehicle) or false
	local targetCoords = Oxy.DropOffs[oxyIndex].xyz
	local playerCoords = xPlayer.getCoords(true)
    local text = {
        ('SENTRY DETECTION FOR OXY RUN'),
        ('Player: %s [%s]'):format(xPlayer.name, xPlayer.source),
        ('stNet: %s'):format(vehicle),
        ('Vehicle Model: %s'):format(vehicleNetworked and GetEntityModel(vehicleNetworked) or 'Unknown'),
        ('Reason: %s'):format(reason),
        ('Distance: %s'):format(#(playerCoords - targetCoords)),
		('Player Coords: %s'):format('vec3('..playerCoords.x..', '..playerCoords.y..', '..playerCoords.z..')')
    }
    return table.concat(text, ' | ')
end

local function checkValidation(xPlayer, oxyIndex, stNet)
	local vehicleNetworked = NetworkGetEntityFromNetworkId(stNet)
	if vehicleNetworked == nil or vehicleNetworked == nil then
        return false, 'VEHICLE DOES NOT EXIST'
    end
    if vehicleNetworked == 0 or vehicleNetworked == 0 then
        return false, 'VEHICLE DOES NOT EXIST'
    end
	local stModel = GetEntityModel(vehicleNetworked)
	if not RegisteredVehicle[stModel] then
		return false, 'INVALID VEHICLE (NOT REGISTERED)'
	end
	local playerCoords = xPlayer.getCoords(true)
	local targetCoords = Oxy.DropOffs[oxyIndex].xyz
	if #(targetCoords - playerCoords) > 5.0 then
        return false, 'OUT OF RANGE'
    end
	if not cacheVehicle[xPlayer.source] then
		return false, 'PLAYER VEHICLE CHECK'
	end
	if cachePlayerDrops[xPlayer.source] > cachePlayerMaxDrops[xPlayer.source] then
		return false, 'MAXIMUM DROP OFF'
	end
	return true
end

RegisterNetEvent('cfx-cs-sidejobs:oxy:reward', function(oxyIndex, vehicle)
	local src = source
	local xPlayer = ESX.GetPlayerFromId(src)
	local success, reason = checkValidation(xPlayer, oxyIndex, vehicle)
	if not success then
		lib.logger(xPlayer.source, 'cfx-cs-sentry', FormatLogs(xPlayer, oxyIndex, vehicle, reason), 'ERROR')
        print(("^0[^3cfx-cs-sidejobs^0] OXY: Validation failed for %s: %s"):format(xPlayer.name, reason or 'No reason provided'))
        -- DropPlayer(xPlayer.source, ('%s: %s'):format('cfx-cs-sidejobs-oxy', reason))
		return
	end
	cachePlayerDrops[src] += 1
	local dirtyAmount = math.random(Oxy.moneyReward.min, Oxy.moneyReward.max)
	local oxyAmount = math.random(Oxy.oxyReward.min, Oxy.oxyReward.max)
	if math.random(100) > 65 then
		if ox_inventory:CanCarryItem(xPlayer.source, 'oxy', oxyAmount) then
			ox_inventory:AddItem(xPlayer.source, 'oxy', oxyAmount)
			lib.logger(xPlayer.source, 'cfx-cs-sidejobs-oxy', ('%s [%s] received %sx oxy from oxy run'):format(xPlayer.name, xPlayer.source, ESX.Math.GroupDigits(oxyAmount)))
		else
			TriggerClientEvent('esx:Notify', xPlayer.source, 'OXY', 'Your inventory is full.', 'error', 5000)
		end
	end
	ox_inventory:AddItem(xPlayer.source, 'black_money', dirtyAmount)
	lib.logger(xPlayer.source, 'cfx-cs-sidejobs-oxy', ('%s [%s] received %sx dirty money from oxy run'):format(xPlayer.name, xPlayer.source, ESX.Math.GroupDigits(dirtyAmount)))
	if cachePlayerDrops[src] == cachePlayerMaxDrops[src] then
		cacheVehicle[src] = nil
		cachePlayerDrops[src] = nil
		cachePlayerMaxDrops[src] = nil
		cachePlayerStarted[src] = nil
	end
end)

AddEventHandler('entityCreating', function(entity)
    local src = NetworkGetEntityOwner(entity)
    local sourceEntity = tonumber(src)
    if sourceEntity == -1 or sourceEntity == 0 then return end
 	local entityModel = GetEntityModel(entity)
	if RegisteredVehicle[entityModel] and cachePlayerStarted[sourceEntity] then
		local entityCoords = GetEntityCoords(entity)
		if not cacheVehicle[sourceEntity] then cacheVehicle[sourceEntity] = {stNet = 0} end
		if #(entityCoords - Oxy.vehicleSpawn.xyz) < 2.0 then
			cacheVehicle[sourceEntity].stNet = true
		end
	end
end)

AddEventHandler('playerDropped', function()
    local src = source
    if cacheVehicle[src] ~= nil then cacheVehicle[src] = nil end
	if cachePlayerDrops[src] ~= nil then cachePlayerDrops[src] = nil end
	if cachePlayerMaxDrops[src] ~= nil then cachePlayerMaxDrops[src] = nil end
	if cachePlayerStarted[src] ~= nil then cachePlayerStarted[src] = nil end
end)
