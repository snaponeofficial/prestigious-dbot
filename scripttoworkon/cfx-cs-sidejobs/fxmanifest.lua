fx_version 'cerulean'

games {'gta5'}
author 'clxsx'
description 'cfx-cs-sidejobs'
version '2.0.0'
lua54 'yes'

shared_scripts{
    '@ox_lib/init.lua',
    'init.lua'
}

files {
    'configs/*.lua',
    'helpers/*.lua'
}

client_scripts{
    'modules/**/client.lua'
}

server_scripts{
    'server/vip.lua',
    'modules/**/server.lua'
}

dependency 'es_extended'
dependency 'ox_lib'
dependency 'ox_inventory'

escrow_ignore{
    'configs/*.lua',
    'helpers/*.lua',
    'modules/**/server.lua',
}
