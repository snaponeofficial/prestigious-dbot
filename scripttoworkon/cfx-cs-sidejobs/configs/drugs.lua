return {
    Harvest = {
        coca_leaf = {
            duration = 2000,
            anim = {
                dict = 'amb@world_human_gardener_plant@male@enter',
                clip = 'enter',
                flag = 10,
            },
           reward = { item = 'coca_leaf', min = 1, max = 5 },
            require = {},
            distance = {
                marker = 4.0,
                harvest = 1.5
            },
            coords = {
                vec4(-69.05, 2734.35, 67.85, 64.19),
                vec4(-73.22, 2736.69, 67.41, 49.97),
                vec4(-77.9, 2732.95, 66.85, 181.63),
                vec4(-74.77, 2727.01, 67.83, 307.66)

            }
        },
        sodium_benzoate = {
            duration = 5000,
            anim = {clip = 'fixing_a_player', dict = 'mini@repair'},
            reward = {min = 2, max = 3},
            require = {},
            distance = {
                marker = 4.0,
                harvest = 1.5
            },
            coords = {
                vec4(-41.513, 6444.496, 24.335, 133.019),
                vec4(-44.400, 6447.577, 24.335, 132.827),
            }
        },
        ammonia = {
            duration = 5000,
            anim = {clip = 'fixing_a_player', dict = 'mini@repair'},
            reward = {min = 2, max = 3},
            require = {},
            distance = {
                marker = 4.0,
                harvest = 1.5
            },
            coords = {
                vec4(-49.851, 6453.140, 24.335, 134.846),
                vec4(-46.828, 6449.997, 24.335, 133.958),

            }
        },
        weed_bud = {
            duration = 2000,
            anim = {
                dict = 'anim@amb@business@coc@coc_unpack_cut@',
                clip = 'fullcut_cycle_v6_cokecutter',
                flag = 1,
            },
            reward = { item = 'weed_bud', min = 1, max = 5 },
            require = {},
            distance = {
                marker = 4.0,
                harvest = 1.5
            },
            coords = {
                vec4(2233.48, 5578.4, 54.11, 322.12),
                vec4(2230.0, 5577.08, 53.92, 189.45),
                vec4(2227.81, 5574.68, 53.81, 138.11),
                vec4(2225.64, 5578.73, 53.89, 35.86)
            }
        }
    },
    Process = {
        cocaine = {
            duration = 3500,
            exchange = {
                item = 'cocaine',
                min = 5,
                max = 5
            },
            require = { 
                {item = 'coca_leaf', amount = 5},
            },
            anim = {
                dict = 'anim@amb@business@coc@coc_unpack_cut@',
                clip = 'fullcut_cycle_v6_cokecutter'
            },
            distance = {
                marker = 3.0,
                process = 1.5
            },
            coords = {
                vec4(-102.42, 2807.31, 53.16, 333.78),
                vec4(-104.94, 2808.41, 53.16, 333.64)
            }
        },
        processed_cocaine = {
            duration = 3500,
            exchange = {
                item = 'processed_cocaine',
                min = 5,
                max = 5
            },
            require = { 
                {item = 'cocaine', amount = 5},
            },
            anim = {
                dict = 'anim@amb@business@coc@coc_unpack_cut@',
                clip = 'fullcut_cycle_v6_cokecutter'
            },
            distance = {
                marker = 3.0,
                process = 1.5
            },
            coords = {
                vec4(-112.77, 2812.2, 53.16, 332.11)
            }
        },
        cocaine_packaged = {
            duration = 3500,
            exchange = {
                item = 'cocaine_packaged',
                min = 5,
                max = 5
            },
            require = { 
                {item = 'processed_cocaine', amount = 5},
                {item = 'plastic_bag', amount = 5},
            },
            anim = {
                dict = 'anim@amb@business@coc@coc_unpack_cut@',
                clip = 'fullcut_cycle_v6_cokecutter'
            },
            distance = {
                marker = 3.0,
                process = 1.5
            },
            coords = {
                vec4(-109.93, 2810.97, 53.16, 332.9)
            }
        },
        cocaine_rolled = {
            duration = 3500,
            exchange = {
                item = 'cocaine_rolled',
                min = 5,
                max = 5
            },
            require = { 
                {item = 'cocaine_packaged', amount = 5},
                {item = 'rolling_paper', amount = 5},
            },
            anim = {
                dict = 'anim@amb@business@coc@coc_unpack_cut@',
                clip = 'fullcut_cycle_v6_cokecutter'
            },
            distance = {
                marker = 3.0,
                process = 1.5
            },
            coords = {
                vec4(-126.52, 2788.81, 53.11, 185.18),
            }
        },
        stoned_meth = {
            duration = 10000,
            exchange = {
                min = 5,
                max = 5
            },
            require = { 
                {item = 'sodium_benzoate', amount = 5},
                {item = 'ammonia', amount = 5}
            },
            anim = {
                dict = 'anim@amb@business@coc@coc_unpack_cut@',
                clip = 'fullcut_cycle_v6_cokecutter'
            },
            distance = {
                marker = 3.0,
                process = 1.5
            },
            coords = {
                vec4(-39.277, 6460.034, 24.831, 47.451),
                vec4(-39.513, 6450.534, 24.844, 224.023)
            }
        },
        cracked_meth = {
            duration = 10000,
            exchange = {
                min = 5,
                max = 5
            },
            require = { 
                {item = 'stoned_meth', amount = 5}
            },
            anim = {
                dict = 'anim@amb@business@coc@coc_unpack_cut@',
                clip = 'fullcut_cycle_v6_cokecutter'
            },
            distance = {
                marker = 3.0,
                process = 1.5
            },
            coords = {
                vec4(-37.708, 6446.688, 24.335, 227.049),
                vec4(-39.518, 6444.969, 24.335, 224.53)
            }
        },
        packed_meth = {
            duration = 10000,
            exchange = {
                min = 5,
                max = 5
            },
            require = { 
                {item = 'zipper_bag', amount = 5},
                {item = 'cracked_meth', amount = 5}
            },
            anim = {
                dict = 'anim@amb@business@coc@coc_unpack_cut@',
                clip = 'fullcut_cycle_v6_cokecutter'
            },
            distance = {
                marker = 3.0,
                process = 1.5
            },
            coords = {
                vec4(-33.246, 6451.013, 24.335, 224.603),
                vec4(-35.222, 6449.164, 24.335, 224.55)
            }
        },
        meth = {
            duration = 10000,
            exchange = {
                min = 5,
                max = 5
            },
            require = { 
                {item = 'zipper_bag', amount = 5},
                {item = 'cracked_meth', amount = 5}
            },
            anim = {
                dict = 'anim@amb@business@coc@coc_unpack_cut@',
                clip = 'fullcut_cycle_v6_cokecutter'
            },
            distance = {
                marker = 3.0,
                process = 1.5
            },
            coords = {
                vec4(-30.989, 6453.180, 24.335, 226.297),
                vec4(-29.227, 6454.918, 24.335, 224.989)
            }
        },
        trimmed_weed = {
            duration = 3500,
            exchange = {
                item = 'trimmed_weed',
                min = 5,
                max = 5
            },
            require = {
                { item = 'weed_bud', amount = 5 },
            },
            anim = {
                dict = 'anim@amb@business@coc@coc_unpack_cut@',
                clip = 'fullcut_cycle_v6_cokecutter',
                flag = 1
            },
            distance = {
                marker = 3.0,
                process = 1.5
            },
            coords = {
                vec4(2191.05, 5595.54, 53.76, 71.52),
                vec4(2191.81, 5598.52, 53.73, 59.19)
            }
        },
        packaged_weed = {
            duration = 3500,
            exchange = {
                item = 'packaged_weed',
                min = 5,
                max = 5
            },
            require = {
                { item = 'plastic_bag', amount = 5 },
                { item = 'trimmed_weed', amount = 5 }
            },
            anim = {
                dict = 'anim@amb@business@coc@coc_unpack_cut@',
                clip = 'fullcut_cycle_v6_cokecutter',
                flag = 1
            },
            distance = {
                marker = 3.0,
                process = 1.5
            },
            coords = {
                vec4(2199.2, 5609.06, 53.44, 256.63),
                vec4(2194.28, 5602.13, 53.63, 263.75)
            }
        },
        joint = {
            duration = 3500,
            exchange = {
                item = 'joint',
                min = 5,
                max = 5
            },
            require = {
                { item = 'packaged_weed', amount = 5 },
                { item = 'rolling_paper', amount = 5 },
                { item = 'black_money', amount = 1000 }
                
            },
            anim = {
                dict = 'anim@amb@business@coc@coc_unpack_cut@',
                clip = 'fullcut_cycle_v6_cokecutter',
                flag = 1
            },
            distance = {
                marker = 3.0,
                process = 1.5
            },
            coords = {
                vec4(2221.88, 5614.76, 54.9, 286.11)
            }
        },
    },
}