-- Developed by clxsx999 - C-Scripts --
fx_version "cerulean"
game "gta5"
lua54 "yes"
name "cfx-cs-autofarm"
author "clxsx999"
version "0.0.1"

dependencies {
    'es_extended',
    'ox_lib',
    'ox_inventory',
    'ox_target'
}

shared_scripts {
    '@ox_lib/init.lua',
    'init.lua'
}

client_scripts {
    'modules/**/client.lua'
}

server_scripts {
    'modules/**/server.lua'
}

files{
    'shared/*.lua'
}
