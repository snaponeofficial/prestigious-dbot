return {
    debug = false,
    require = 'blowtorch',
    drawDistance = 12.0,
    interactDistance = 2.0,
    interactLabel = 'Harvest Scrap Metal',

    marker = {
        type = 2,
        offset = 0.15,
        size = vec3(0.2, 0.2, 0.2),
        color = {
            r = 255,
            g = 255,
            b = 255,
            a = 180
        }
    },

    skillCheck = {
        difficulty = { 'easy', 'easy' },
        inputs = { 'q', 'w', 'e' },
        failedMessage = 'You failed to salvage the scrap properly.'
    },

    animation = {
        scenario = 'WORLD_HUMAN_WELDING'
    },

    blip = {
        coords = vec3(2402.28, 3108.3, 48.14),
        sprite = 380,
        scale = 0.6,
        color = 1,
        label = 'Scrapyard'
    },

    zone = {
        center = vec3(2402.28, 3108.3, 48.14),
        radius = 120.0,
        thickness = 100.0,
        points = {
            vec3(2435.8, 3026.2, 60.9),
            vec3(2435.6, 3161.05, 60.9),
            vec3(2328.25, 3161.0, 60.9),
            vec3(2328.25, 3025.45, 60.9)
        }
    },

    progress = {
        duration = 3500,
        label = 'Harvesting Scrap Metal...'
    },

    coords = {
        vec4(2416.7178, 3114.0928, 48.1817, 0.0),
        vec4(2408.6528, 3115.5769, 48.2151, 0.0),
        vec4(2405.8340, 3118.0261, 48.1943, 0.0),
        vec4(2411.0000, 3118.0886, 48.3217, 0.0),
        vec4(2409.6753, 3123.5623, 48.2646, 0.0),
        vec4(2415.8857, 3126.3069, 48.1956, 0.0),
        vec4(2399.8391, 3095.2402, 48.1536, 0.0),
        vec4(2399.6843, 3090.6455, 48.1529, 0.0),
        vec4(2399.6167, 3080.2988, 49.2844, 0.0)
    },

    rewards = {
        --{ name = 'metalscrap', min = 1, max = 3 },
        { name = 'aluminum', min = 1, max = 3 },
        { name = 'bulletcasing', min = 5, max = 10 },
        { name = 'gunpowder', min = 5, max = 10 },
        --{ name = 'screw', min = 1, max = 3 },
        { name = 'steel', min = 1, max = 3 },
        { name = 'battery', min = 1, max = 3 }
        --{ name = 'pistol_blueprint', min = 1, max = 1 }
    },

    rewardCount = {
        min = 1,
        max = 3
    }
}
