fx_version 'cerulean'
game 'gta5'
lua54 'yes'

author 'Niprosoft'
description 'Deathcam Premium with Niprosoft Platinum VIP integration'
version '2.0.0'

shared_scripts {
    'config.lua',
}

server_scripts {
    'server/sv_main.lua',
}

client_scripts {
	'client/cl_main.lua',
}

files {
    "html/index.html",
    "html/*.png",
    "html/*.svg",
    "html/*.css",
}

ui_page "html/index.html"
