return {
    require = {
        item = 'pickaxe',
        metadata = true
    },

    collectDuration = 4000,
    washingDuration = 6000,
    processingDuration = 5000,
    skillCheck = {
    collect = { 'easy', 'easy' },
    process = { 'easy', 'easy' }
    },
    rewardDelay = {
    collect = 1000, -- 1 second
    process = 2500  -- 1.5 seconds
}   ,

    MiningData = {
        [1] = {text = '[E] Mining', pos = vec3(2998.7927, 2795.2737, 44.9126), heading = 295.16, dict = 'melee@hatchet@streamed_core', anim = 'plyr_rear_takedown_b', addItem = 'rocks', addCount = {min = 3, max = 10}},
        [2] = {text = '[E] Mining', pos = vec3(2998.7927, 2795.2737, 44.9126), heading = 288.14, dict = 'melee@hatchet@streamed_core', anim = 'plyr_rear_takedown_b', addItem = 'rocks', addCount = {min = 3, max = 10}},
        [3] = {text = '[E] Mining', pos = vec3(3004.0515, 2784.9968, 44.5942), heading = 286.57, dict = 'melee@hatchet@streamed_core', anim = 'plyr_rear_takedown_b', addItem = 'rocks', addCount = {min = 3, max = 10}},
        [4] = {text = '[E] Mining', pos = vec3(3005.5479, 2780.2239, 43.6869), heading = 258.44, dict = 'melee@hatchet@streamed_core', anim = 'plyr_rear_takedown_b', addItem = 'rocks', addCount = {min = 3, max = 10}},
        [5] = {text = '[E] Mining', pos = vec3(3005.6223, 2770.2295, 42.9069), heading = 268.28, dict = 'melee@hatchet@streamed_core', anim = 'plyr_rear_takedown_b', addItem = 'rocks', addCount = {min = 3, max = 10}},
        [6] = {text = '[E] Mining', pos = vec3(3004.8054, 2765.1604, 43.4246), heading = 254.23, dict = 'melee@hatchet@streamed_core', anim = 'plyr_rear_takedown_b', addItem = 'rocks', addCount = {min = 3, max = 10}},
        [7] = {text = '[E] Mining', pos = vec3(3004.2485, 2762.0347, 43.5369), heading = 251.95, dict = 'melee@hatchet@streamed_core', anim = 'plyr_rear_takedown_b', addItem = 'rocks', addCount = {min = 3, max = 10}},
        [8] = {text = '[E] Mining', pos = vec3(3001.4319, 2757.1379, 43.6282), heading = 229.55, dict = 'melee@hatchet@streamed_core', anim = 'plyr_rear_takedown_b', addItem = 'rocks', addCount = {min = 3, max = 10}},
        [9] = {text = '[E] Mining', pos = vec3(2999.9143, 2753.6436, 44.0086), heading = 237.60, dict = 'melee@hatchet@streamed_core', anim = 'plyr_rear_takedown_b', addItem = 'rocks', addCount = {min = 3, max = 10}},
        [10] = {text = '[E] Mining', pos = vec3(2997.5486, 2750.2253, 44.5170), heading = 205.13, dict = 'melee@hatchet@streamed_core', anim = 'plyr_rear_takedown_b', addItem = 'rocks', addCount = {min = 3, max = 10}},
        [11] = {text = '[E] Mining', pos = vec3(2985.9426, 2751.6174, 43.2093), heading = 183.44, dict = 'melee@hatchet@streamed_core', anim = 'plyr_rear_takedown_b', addItem = 'rocks', addCount = {min = 3, max = 10}},
        [12] = {text = '[E] Mining', pos = vec3(2977.3928, 2741.5842, 44.6084), heading = 253.04, dict = 'melee@hatchet@streamed_core', anim = 'plyr_rear_takedown_b', addItem = 'rocks', addCount = {min = 3, max = 10}},
        [13] = {text = '[E] Mining', pos = vec3(2985.7307, 2816.9026, 45.9102), heading = 298.35, dict = 'melee@hatchet@streamed_core', anim = 'plyr_rear_takedown_b', addItem = 'rocks', addCount = {min = 3, max = 10}},
        [14] = {text = '[E] Mining', pos = vec3(2982.5776, 2822.4312, 45.6599), heading = 311.56, dict = 'melee@hatchet@streamed_core', anim = 'plyr_rear_takedown_b', addItem = 'rocks', addCount = {min = 3, max = 10}},
        [15] = {text = '[E] Mining', pos = vec3(2978.3391, 2831.1897, 46.4924), heading = 293.74, dict = 'melee@hatchet@streamed_core', anim = 'plyr_rear_takedown_b', addItem = 'rocks', addCount = {min = 3, max = 10}},
        [16] = {text = '[E] Mining', pos = vec3(2973.0654, 2839.9863, 46.0334), heading = 279.15, dict = 'melee@hatchet@streamed_core', anim = 'plyr_rear_takedown_b', addItem = 'rocks', addCount = {min = 3, max = 10}},
        [17] = {text = '[E] Mining', pos = vec3(2969.4963, 2847.2495, 46.9799), heading = 325.61, dict = 'melee@hatchet@streamed_core', anim = 'plyr_rear_takedown_b', addItem = 'rocks', addCount = {min = 3, max = 10}},
        [18] = {text = '[E] Mining', pos = vec3(2960.2036, 2850.8687, 47.5231), heading = 323.15, dict = 'melee@hatchet@streamed_core', anim = 'plyr_rear_takedown_b', addItem = 'rocks', addCount = {min = 3, max = 10}},
        [19] = {text = '[E] Mining', pos = vec3(2951.5850, 2853.4197, 49.4732), heading = 352.95, dict = 'melee@hatchet@streamed_core', anim = 'plyr_rear_takedown_b', addItem = 'rocks', addCount = {min = 3, max = 10}}
    },

    RemoveRocks = 10,
    AddWashedRocks = 10,
    ProcessData = {
        [1] = {label = 'Process Rocks', scenario = 'WORLD_HUMAN_BUM_WASH', requirements = '10x Rocks'}
    },
    MiningProcessingData = {
        [1] = {text = '[E] Mining Processing', pos = vec3(39.7635, 888.0076, 197.0)},
        [2] = {text = '[E] Mining Processing', pos = vec3(38.3835, 884.2210, 197.0)},
        [3] = {text = '[E] Mining Processing', pos = vec3(39.4317, 892.2984, 197.0)},
        [4] = {text = '[E] Mining Processing', pos = vec3(35.9026, 879.6220, 197.0)}
    },

    ProcessingReward = {'emerald', 'gold', 'copper', 'stone', 'diamond'},
    RewardCount = {min = 5, max = 5},
    RemoveProcessingCount = 10,
    ProcessingWashedRocksData = {
        [1] = {text = '[E] Washed Rocks Processing', pos = vec3(1109.99, -2008.23, 31.06), heading = 242.2469, scenario = 'PROP_HUMAN_BUM_BIN', removeItem = 'washed_rocks', removeCount = 10}
    },

    distance = {
        marker = 5.0,
        interact = 1.2
    },

    blips = {
        mining = {enable = true, name = 'Mining', sprite = 354, scale = 0.7, color = 46, coords = vec3(2998.7927, 2795.2737, 44.9126)},
        washing = {enable = true, name = 'Rock Washing', sprite = 467, scale = 0.7, color = 47, coords = vec3(39.7635, 888.0076, 197.0)},
        processing = {enable = true, name = 'Washed Rock Processing', sprite = 436, scale = 0.7, color = 46, coords = vec3(1109.8118, -2008.3181, 31.0588)}
    }
}
