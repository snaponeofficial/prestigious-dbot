local helpers = {
    createBlip = function(self)
        local blip = AddBlipForCoord(self.coords.x, self.coords.y, self.coords.z)
        SetBlipSprite(blip, self.sprite)
        SetBlipDisplay(blip, 4)
        SetBlipScale(blip, self.scale)
        SetBlipColour(blip, self.color)
        SetBlipAsShortRange(blip, true)
        BeginTextCommandSetBlipName("STRING")
        AddTextComponentSubstringPlayerName(self.name)
        EndTextCommandSetBlipName(blip)
    end,
    createTextUI = function(text, position, icon)
        local pos = position or 'bottom-center'
        local con = icon or 'fa-solid fa-briefcase'
        lib.showTextUI(text, {
            position = pos,
            icon = con,
            style = {
                backgroundColor = '#2a2a2a',
                color = '#f0f0f0',
                padding = '16px 20px',
                fontSize = '15px',
                fontWeight = '500',
                fontFamily = 'Segoe UI, sans-serif',
                borderRadius = '13px',
                boxShadow = '8px 8px 15px rgba(0,0,0,0.4), -4px -4px 10px rgba(255,255,255,0.05)',
                border = '1px solid rgba(255, 255, 255, 0.05)',
                ['.description'] = {
                    color = '#d0d0d0',
                    fontSize = '13px',
                    marginTop = '6px'
                }
            }
        })
    end,
    HasItem = function(data)
        if next(data.require) then
            for i = 1, #data.require do
                local requireData = data.require[i]
                local itemCount = ox_inventory:Search('count', requireData.item)
                local itemData = ox_items[requireData.item]
                if itemCount < requireData.amount then
                    ESX.Notify('[CHECKER]', ('You must have %sx %s to proceed with this action.'):format(requireData.amount, itemData?.label or 'NO LABEL'), 'error', 5000)
                    return false
                end
            end
        end
        return true
    end,
    createProp = function(data, freeze, synced)
        lib.requestModel(data.prop, 10000)
        props = CreateObject(data.prop, data.coords.x, data.coords.y, data.coords.z-1.03, synced or 0, synced or 0, 0)
        SetEntityHeading(props, data.coords.w-180.0)
        FreezeEntityPosition(props, freeze or 0)
        return props
    end,
    LoadDrillSound = function()
        RequestAmbientAudioBank("DLC_HEIST_FLEECA_SOUNDSET", false)
        RequestAmbientAudioBank("DLC_MPHEIST\\HEIST_FLEECA_DRILL", false)
        RequestAmbientAudioBank("DLC_MPHEIST\\HEIST_FLEECA_DRILL_2", false)
    end,
    UnloadDrillSound = function()
        ReleaseAmbientAudioBank("DLC_HEIST_FLEECA_SOUNDSET")
        ReleaseAmbientAudioBank("DLC_MPHEIST\\HEIST_FLEECA_DRILL")
        ReleaseAmbientAudioBank("DLC_MPHEIST\\HEIST_FLEECA_DRILL_2")
    end,
    DestroyProp = function(entity)
        SetEntityAsMissionEntity(entity)
        Wait(5)
        DetachEntity(entity, true, true)
        Wait(5)
        DeleteObject(entity)
    end
}

return helpers
