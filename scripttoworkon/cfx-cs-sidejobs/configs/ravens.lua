return{
    Harvest = {
        access = 'all',
        reward = {
            item = 'meat',
            amount = {min = 2, max = 3}
        },
        require = {
            item = 'gloves',
            metadata = true
        },
        duration = 6500,
        distance = {marker = 5.0, interact = 0.5},
        coords = {
            vec4(987.213, -2167.382, 29.470, 355.202),
            vec4(975.569, -2170.778, 29.476, 83.58),
            vec4(972.273, -2169.543, 29.470, 268.89),
            vec4(984.779, -2161.320, 29.476, 175.562),
            vec4(997.789, -2154.519, 29.476, 267.659),
            vec4(994.737, -2158.595, 29.476, 268.252)
        },
    },
    Process = {
        access = 'all',
        reward = {
            item = 'processed_meat',
            amount = {min = 5, max = 5}
        },
        require = {
            {item = 'meat', amount = 5}
        },
        duration = 6500,
        distance = {marker = 5.0, interact = 0.5},
        coords = {
            vec4(988.442, -2145.376, 29.476, 82.416),
            vec4(988.792, -2141.573, 29.510, 85.386),
            vec4(989.149, -2137.776, 29.475, 82.692),
            vec4(984.383, -2137.277, 29.475, 262.101),
            vec4(983.660, -2145.005, 29.475, 263.095)
        }
    },
    Packaging = {
        access = 'all',
        reward = {
            item = 'packed_meat',
            amount = {min = 5, max = 5}
        },
        require = {
            {item = 'processed_meat', amount = 5}
        },
        duration = 6500,
        distance = {marker = 5.0, interact = 0.5},
        coords = {
            vec4(981.849, -2115.540, 30.749, 263.365),
            vec4(981.391, -2118.223, 30.729, 264.956),
            vec4(985.970, -2117.611, 30.756, 84.133),
            vec4(985.527, -2121.489, 30.475, 86.126),
            vec4(985.280, -2123.872, 30.475, 87.577)
        }
    }
}