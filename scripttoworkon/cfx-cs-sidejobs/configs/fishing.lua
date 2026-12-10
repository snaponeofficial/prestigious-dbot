return {
    settings = {
        bite = {
            time = 5 * 1000
        },
        rod = {
            breakChance = 50,
            skill = {'easy', 'easy', 'easy', 'easy'}
        },
        items = {
            ['anchovy'] = {min = 2, max = 3, chance = 100},
            ['haddock'] = {min = 2, max = 3, chance = 220},
            ['salmon'] = {min = 2, max = 3, chance = 320},
            ['trout'] = {min = 2, max = 3, chance = 430},
            ['tuna'] = {min = 2, max = 3, chance = 500},
            ['grouper'] = {min = 2, max = 3, chance = 700},
            ['shark'] = {min = 2, max = 3, chance = 1000},
        }
    },
    spot = {
        {
            coords = vec3(-1494.8, -1486.95, 3.75),
            size = vec3(77.6, 11.85, 20.15),
            rotation = 297.0,
        },
        {
            coords = vec3(-273.6, 6633.3, 8.05),
            size = vec3(14.0, 26.7, 14.75),
            rotation = 315.0,
        }
    }
}