fx_version 'cerulean'
game 'gta5'
lua54 'yes'

author 'Skeeworkz'
description 'Deathcam Premium'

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

lua54 "yes"