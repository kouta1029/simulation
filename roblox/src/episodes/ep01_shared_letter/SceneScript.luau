--!strict
-- 第1話「名前に1文字でも同じ文字があると、絶対に付き合えない町」演出スクリプト
-- ステージ原点目安（TownStudio.rbxl の配置標準）:
--   TownStreet     : Vector3.new(0, 0, 0)
--   SchoolHallway  : Vector3.new(200, 0, 0)
--   ParkBench      : Vector3.new(400, 0, 0)   -- ベンチ中心 (400, 2, 0)、左右端 X=396.5 / X=403.5（約2m相当）
--   CeremonySquare : Vector3.new(600, 0, 0)
--   RegistryRoom   : Vector3.new(800, 0, 0)

local STREET = Vector3.new(0, 3, 0)
local HALL = Vector3.new(200, 3, 0)
local PARK = Vector3.new(400, 3, 0)
local CEREMONY = Vector3.new(600, 3, 0)
local REGISTRY = Vector3.new(800, 3, 0)

return {
	episodeId = "ep01-shared-letter",
	cuts = {
		-- Beat 1: ルール宣言フック（案内人ノア＋背景のさくら・りく）
		cut01 = {
			stage = "TownStreet",
			lighting = "dawn",
			camera = {
				from = { pos = STREET + Vector3.new(0, 3.2, 8.5), lookAt = STREET + Vector3.new(0, 2.2, 0), fov = 46 },
				to = { pos = STREET + Vector3.new(1.2, 3.8, 13.5), lookAt = STREET + Vector3.new(0, 2.2, -3), fov = 50 },
			},
			actors = {
				{
					name = "Noah",
					fromPos = STREET + Vector3.new(0, 0, 1.5),
					lookAt = STREET + Vector3.new(0, 0, 10),
					pose = "lantern",
					badge = { label = "", state = "hidden" },
				},
				{
					name = "MobSakura",
					fromPos = STREET + Vector3.new(-4, 0, -7),
					lookAt = STREET + Vector3.new(2, 0, -7),
					pose = "idle",
					badge = { label = "さくら", state = "danger", highlight = { "く" } },
				},
				{
					name = "MobRiku",
					fromPos = STREET + Vector3.new(3, 0, -7),
					lookAt = STREET + Vector3.new(-3, 0, -7),
					pose = "idle",
					badge = { label = "りく", state = "danger", highlight = { "く" } },
				},
			},
		},

		-- Beat 2: 世界観とルール実演（横ドリー）
		cut02 = {
			stage = "TownStreet",
			lighting = "day",
			camera = {
				from = { pos = STREET + Vector3.new(-7, 4.2, 9), lookAt = STREET + Vector3.new(0, 2.2, -7), fov = 48 },
				to = { pos = STREET + Vector3.new(7, 4.2, 9), lookAt = STREET + Vector3.new(0, 2.2, -7), fov = 48 },
			},
			actors = {
				{
					name = "MobSakura",
					fromPos = STREET + Vector3.new(-4.5, 0, -7),
					toPos = STREET + Vector3.new(-2.0, 0, -7),
					lookAt = STREET + Vector3.new(4, 0, -7),
					pose = "shock",
					badge = { label = "さくら", state = "danger", highlight = { "く" } },
				},
				{
					name = "MobRiku",
					fromPos = STREET + Vector3.new(4.5, 0, -7),
					toPos = STREET + Vector3.new(2.0, 0, -7),
					lookAt = STREET + Vector3.new(-4, 0, -7),
					pose = "shock",
					badge = { label = "りく", state = "danger", highlight = { "く" } },
				},
			},
		},

		-- Beat 2: 伏線提示（地下の改名機へゆっくり寄り）
		cut03 = {
			stage = "RegistryRoom",
			lighting = "registry_dark",
			camera = {
				from = { pos = REGISTRY + Vector3.new(0, 4.0, 12), lookAt = REGISTRY + Vector3.new(0, 2.5, -2), fov = 50 },
				to = { pos = REGISTRY + Vector3.new(0, 3.2, 6.5), lookAt = REGISTRY + Vector3.new(0, 2.5, -2), fov = 44 },
			},
			actors = {},
		},

		-- Beat 3: 主人公はると幼馴染はるか（廊下肩越し）
		cut04 = {
			stage = "SchoolHallway",
			lighting = "morning",
			camera = {
				from = { pos = HALL + Vector3.new(-4.5, 3.4, 7.5), lookAt = HALL + Vector3.new(3.5, 2.4, -4), fov = 48 },
				to = { pos = HALL + Vector3.new(-3.2, 3.4, 5.5), lookAt = HALL + Vector3.new(3.5, 2.4, -4), fov = 46 },
			},
			actors = {
				{
					name = "Haru",
					fromPos = HALL + Vector3.new(-3, 0, 2),
					lookAt = HALL + Vector3.new(3.5, 0, -4),
					pose = "idle",
					badge = { label = "はる", state = "danger", highlight = { "は", "る" } },
				},
				{
					name = "Haruka",
					fromPos = HALL + Vector3.new(3.5, 0, -4),
					lookAt = HALL + Vector3.new(-3, 0, 2),
					pose = "idle",
					badge = { label = "はるか", state = "danger", highlight = { "は", "る" } },
				},
			},
		},

		-- Beat 3: 真上俯瞰で「2mの距離」を強調
		cut05 = {
			stage = "SchoolHallway",
			lighting = "day",
			camera = {
				from = { pos = HALL + Vector3.new(0, 16, 2), lookAt = HALL + Vector3.new(0, 1, 0), fov = 46 },
				to = { pos = HALL + Vector3.new(0, 14, 1), lookAt = HALL + Vector3.new(0, 1, 0), fov = 46 },
			},
			actors = {
				{
					name = "Haru",
					fromPos = HALL + Vector3.new(-6, 0, -1),
					toPos = HALL + Vector3.new(-3.8, 0, -1),
					lookAt = HALL + Vector3.new(4, 0, 1),
					pose = "walk",
					badge = { label = "はる", state = "danger", highlight = { "は", "る" } },
				},
				{
					name = "Haruka",
					fromPos = HALL + Vector3.new(6, 0, 1),
					toPos = HALL + Vector3.new(3.8, 0, 1),
					lookAt = HALL + Vector3.new(-4, 0, -1),
					pose = "walk",
					badge = { label = "はるか", state = "danger", highlight = { "は", "る" } },
				},
			},
		},

		-- Beat 4: 夕焼けの公園ベンチ（端と端で折り紙メモを滑らせる）
		cut06 = {
			stage = "ParkBench",
			lighting = "sunset",
			camera = {
				from = { pos = PARK + Vector3.new(0, 3.2, 10.5), lookAt = PARK + Vector3.new(0, 2.0, 0), fov = 50 },
				to = { pos = PARK + Vector3.new(2.2, 3.0, 9.5), lookAt = PARK + Vector3.new(0, 2.0, 0), fov = 48 },
			},
			actors = {
				{
					name = "Haru",
					fromPos = PARK + Vector3.new(-3.6, 0, 0),
					lookAt = PARK + Vector3.new(3.6, 0, 0),
					pose = "slideNote",
					badge = { label = "はる", state = "normal" },
				},
				{
					name = "Haruka",
					fromPos = PARK + Vector3.new(3.6, 0, 0),
					lookAt = PARK + Vector3.new(-3.6, 0, 0),
					pose = "sit",
					badge = { label = "はるか", state = "normal" },
				},
			},
		},

		-- Beat 4: 100通の折り紙メモ（ベンチ中央クローズアップ＋Remotion側カウンター連動）
		cut07 = {
			stage = "ParkBench",
			lighting = "sunset",
			camera = {
				from = { pos = PARK + Vector3.new(-3, 2.8, 5.2), lookAt = PARK + Vector3.new(0, 1.8, 0), fov = 44 },
				to = { pos = PARK + Vector3.new(3, 2.8, 5.2), lookAt = PARK + Vector3.new(0, 1.8, 0), fov = 44 },
			},
			actors = {
				{
					name = "Haru",
					fromPos = PARK + Vector3.new(-3.6, 0, 0),
					lookAt = PARK + Vector3.new(3.6, 0, 0),
					pose = "sit",
					badge = { label = "はる", state = "normal" },
				},
				{
					name = "Haruka",
					fromPos = PARK + Vector3.new(3.6, 0, 0),
					lookAt = PARK + Vector3.new(-3.6, 0, 0),
					pose = "sit",
					badge = { label = "はるか", state = "normal" },
				},
			},
		},

		-- Beat 5: 16歳の相性判定式（はるか × れん 公式マッチ）
		cut08 = {
			stage = "CeremonySquare",
			lighting = "day",
			camera = {
				from = { pos = CEREMONY + Vector3.new(0, 5.0, 14), lookAt = CEREMONY + Vector3.new(0, 2.5, -2), fov = 50 },
				to = { pos = CEREMONY + Vector3.new(-3.5, 3.8, 10), lookAt = CEREMONY + Vector3.new(0, 2.5, -2), fov = 46 },
			},
			actors = {
				{
					name = "Haruka",
					fromPos = CEREMONY + Vector3.new(-1.5, 0, -2),
					lookAt = CEREMONY + Vector3.new(0, 0, 8),
					pose = "idle",
					badge = { label = "はるか", state = "gold" },
				},
				{
					name = "Ren",
					fromPos = CEREMONY + Vector3.new(1.5, 0, -2),
					lookAt = CEREMONY + Vector3.new(0, 0, 8),
					pose = "idle",
					badge = { label = "れん", state = "gold" },
				},
				{
					name = "Haru",
					fromPos = CEREMONY + Vector3.new(-4.5, 0, 5),
					lookAt = CEREMONY + Vector3.new(-1.5, 0, -2),
					pose = "idle",
					badge = { label = "はる", state = "normal" },
				},
			},
		},

		-- Beat 5: 夜の公園で1人決意し、町役場へ走るはる
		cut09 = {
			stage = "ParkBench",
			lighting = "night",
			camera = {
				from = { pos = PARK + Vector3.new(-6, 4.5, 9), lookAt = PARK + Vector3.new(-2, 2.0, 0), fov = 48 },
				to = { pos = PARK + Vector3.new(2, 4.0, 10), lookAt = PARK + Vector3.new(5, 2.0, 0), fov = 50 },
			},
			actors = {
				{
					name = "Haru",
					fromPos = PARK + Vector3.new(-3.2, 0, 0),
					toPos = PARK + Vector3.new(6.0, 0, 0),
					lookAt = PARK + Vector3.new(12, 0, 0),
					pose = "run",
					badge = { label = "はる", state = "normal" },
				},
			},
		},

		-- Beat 5: 改名機の前（23:30）赤いスイッチに手を伸ばす
		cut10 = {
			stage = "RegistryRoom",
			lighting = "registry_dark",
			camera = {
				from = { pos = REGISTRY + Vector3.new(4.5, 3.6, 5.5), lookAt = REGISTRY + Vector3.new(0, 2.4, -1.5), fov = 46 },
				to = { pos = REGISTRY + Vector3.new(2.2, 3.1, 3.8), lookAt = REGISTRY + Vector3.new(0, 2.4, -1.5), fov = 42 },
			},
			actors = {
				{
					name = "Haru",
					fromPos = REGISTRY + Vector3.new(0, 0, 2.2),
					lookAt = REGISTRY + Vector3.new(0, 0, -2),
					pose = "reachOut",
					badge = { label = "はる → そら", state = "normal" },
				},
			},
		},

		-- Beat 6: 深夜0時・白フラッシュ（Remotion側で白フラッシュ演出を重ねる）
		cut11 = {
			stage = "RegistryRoom",
			lighting = "registry_dark",
			camera = {
				from = { pos = REGISTRY + Vector3.new(0, 3.5, 6), lookAt = REGISTRY + Vector3.new(0, 3.0, -2), fov = 48 },
				to = { pos = REGISTRY + Vector3.new(0, 3.5, 4.2), lookAt = REGISTRY + Vector3.new(0, 3.0, -2), fov = 44 },
			},
			actors = {
				{
					name = "Haru",
					fromPos = REGISTRY + Vector3.new(0, 0, 2.2),
					lookAt = REGISTRY + Vector3.new(0, 0, -2),
					pose = "idle",
					badge = { label = "そら", state = "normal" },
				},
			},
		},

		-- Beat 6 第1転: 翌朝の廊下、赤の他人としてすれ違う「そら」と「みお」
		cut12 = {
			stage = "SchoolHallway",
			lighting = "morning",
			camera = {
				from = { pos = HALL + Vector3.new(0, 3.5, 10), lookAt = HALL + Vector3.new(0, 2.2, 0), fov = 48 },
				to = { pos = HALL + Vector3.new(1.5, 3.5, 9), lookAt = HALL + Vector3.new(0, 2.2, 0), fov = 48 },
			},
			actors = {
				{
					name = "Haru",
					fromPos = HALL + Vector3.new(-7, 0, -1),
					toPos = HALL + Vector3.new(6, 0, -1),
					lookAt = HALL + Vector3.new(12, 0, -1),
					pose = "walk",
					badge = { label = "そら", state = "normal" },
				},
				{
					name = "Haruka",
					fromPos = HALL + Vector3.new(7, 0, 1.2),
					toPos = HALL + Vector3.new(-6, 0, 1.2),
					lookAt = HALL + Vector3.new(-12, 0, 1.2),
					pose = "walk",
					badge = { label = "みお", state = "normal" },
				},
			},
		},

		-- Beat 6: 夕焼けのベンチで同じ箱を抱える「みお」を見つける「そら」
		cut13 = {
			stage = "ParkBench",
			lighting = "sunset",
			camera = {
				from = { pos = PARK + Vector3.new(-8.5, 3.6, 7.5), lookAt = PARK + Vector3.new(2.0, 2.0, 0), fov = 48 },
				to = { pos = PARK + Vector3.new(-4.5, 3.2, 6.5), lookAt = PARK + Vector3.new(2.0, 2.0, 0), fov = 46 },
			},
			actors = {
				{
					name = "Haru",
					fromPos = PARK + Vector3.new(-6.5, 0, 2.5),
					toPos = PARK + Vector3.new(-2.2, 0, 1.2),
					lookAt = PARK + Vector3.new(2.5, 0, 0),
					pose = "walk",
					badge = { label = "そら", state = "normal" },
				},
				{
					name = "Haruka",
					fromPos = PARK + Vector3.new(2.5, 0, 0),
					lookAt = PARK + Vector3.new(2.5, 0, 6),
					pose = "cry",
					badge = { label = "みお", state = "normal" },
				},
			},
		},

		-- Beat 6 第2転: 2m以内へ踏み込み、警報が鳴らず金色バッジ点灯
		cut14 = {
			stage = "ParkBench",
			lighting = "sunset",
			camera = {
				from = { pos = PARK + Vector3.new(0, 3.0, 8.2), lookAt = PARK + Vector3.new(0.8, 2.2, 0), fov = 46 },
				to = { pos = PARK + Vector3.new(0.8, 3.2, 6.4), lookAt = PARK + Vector3.new(0.8, 2.2, 0), fov = 44 },
			},
			actors = {
				{
					name = "Haru",
					fromPos = PARK + Vector3.new(-1.5, 0, 0.8),
					toPos = PARK + Vector3.new(0.4, 0, 0),
					lookAt = PARK + Vector3.new(2.2, 0, 0),
					pose = "walk",
					badge = { label = "そら", state = "gold" },
				},
				{
					name = "Haruka",
					fromPos = PARK + Vector3.new(2.0, 0, 0),
					lookAt = PARK + Vector3.new(0.4, 0, 0),
					pose = "sit",
					badge = { label = "みお", state = "gold" },
				},
			},
		},

		-- Beat 6 セリフA（そら）
		cut15a = {
			stage = "ParkBench",
			lighting = "sunset",
			camera = {
				from = { pos = PARK + Vector3.new(1.2, 2.8, 6.2), lookAt = PARK + Vector3.new(1.2, 2.1, 0), fov = 42 },
				to = { pos = PARK + Vector3.new(1.2, 2.9, 6.8), lookAt = PARK + Vector3.new(1.2, 2.1, 0), fov = 44 },
			},
			actors = {
				{
					name = "Haru",
					fromPos = PARK + Vector3.new(0.4, 0, 0),
					lookAt = PARK + Vector3.new(2.0, 0, 0),
					pose = "sit",
					badge = { label = "そら", state = "gold" },
				},
				{
					name = "Haruka",
					fromPos = PARK + Vector3.new(2.0, 0, 0),
					lookAt = PARK + Vector3.new(0.4, 0, 0),
					pose = "sit",
					badge = { label = "みお", state = "gold" },
				},
			},
		},

		-- Beat 6 セリフB（みお・ゆっくり引く）
		cut15b = {
			stage = "ParkBench",
			lighting = "sunset",
			camera = {
				from = { pos = PARK + Vector3.new(1.2, 2.9, 6.8), lookAt = PARK + Vector3.new(1.2, 2.1, 0), fov = 44 },
				to = { pos = PARK + Vector3.new(1.2, 4.2, 12.0), lookAt = PARK + Vector3.new(1.2, 2.1, 0), fov = 50 },
			},
			actors = {
				{
					name = "Haru",
					fromPos = PARK + Vector3.new(0.4, 0, 0),
					lookAt = PARK + Vector3.new(2.0, 0, 0),
					pose = "sit",
					badge = { label = "そら", state = "gold" },
				},
				{
					name = "Haruka",
					fromPos = PARK + Vector3.new(2.0, 0, 0),
					lookAt = PARK + Vector3.new(0.4, 0, 0),
					pose = "sit",
					badge = { label = "みお", state = "gold" },
				},
			},
		},

		-- Beat 7: 案内人ノアのアウトロ＋コメント誘導
		cut16 = {
			stage = "TownStreet",
			lighting = "night",
			camera = {
				from = { pos = STREET + Vector3.new(0, 3.2, 9.0), lookAt = STREET + Vector3.new(0, 2.2, 0), fov = 46 },
				to = { pos = STREET + Vector3.new(0, 3.6, 11.5), lookAt = STREET + Vector3.new(0, 2.2, 0), fov = 48 },
			},
			actors = {
				{
					name = "Noah",
					fromPos = STREET + Vector3.new(0, 0, 1.5),
					lookAt = STREET + Vector3.new(0, 0, 10),
					pose = "lantern",
					badge = { label = "", state = "hidden" },
				},
			},
		},
	},
}
