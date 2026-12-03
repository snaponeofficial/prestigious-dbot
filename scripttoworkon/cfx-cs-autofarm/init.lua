ESX = exports['es_extended']:getSharedObject()
ox_inventory = exports.ox_inventory
ox_items = ox_inventory:Items()
AutofarmConfig = require 'shared.config'

if IsDuplicityVersion() then
    lib.callback.register('cfx-cs-autofarm:UsedItem', function(source, item, remove)
        local src = source
        local xPlayer = ESX.GetPlayerFromId(src)
        local theReturnData = false
        local theItems = ox_inventory:Search(xPlayer.source, 'slots', item)
        local toRemove = remove or 1
        if type(theItems) == 'table' and next(theItems) then
            for i = 1, #theItems do
                local data = theItems[i]
                if data.metadata.health and data.metadata.health > 0 then
                    data.metadata.health -= toRemove
                    data.metadata.description = data.label..' Durability: '..data.metadata.health
                    ox_inventory:SetMetadata(xPlayer.source, data.slot, data.metadata)
                    theReturnData = true
                    break
                end
            end
        end
        return theReturnData
    end)
end