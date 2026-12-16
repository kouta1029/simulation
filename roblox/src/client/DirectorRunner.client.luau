--!strict
-- Roblox Studio で「プレイ（F5）」を押すと自動で第1話のタイムライン演出を開始するランナー。
-- 録画前に ASPECT_MODE を "short"（9:16）または "wide"（16:9）に切り替えて実行する。
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Engine = ReplicatedStorage:WaitForChild("TownEngine")
local Director = require(Engine:WaitForChild("Director"))

local EPISODE_FOLDER_NAME = "ep01_shared_letter"
local ASPECT_MODE: "short" | "wide" = "short" -- "short" | "wide"
local SHOW_SAFE_GUIDE = false -- 1パス16:9撮影で9:16枠を確認したい時のみ true（本番録画は false）

local episodes = ReplicatedStorage:WaitForChild("Episodes")
local epFolder = episodes:WaitForChild(EPISODE_FOLDER_NAME)

task.wait(1)
Director.run({
	episodeModule = epFolder:WaitForChild("SceneScript") :: ModuleScript,
	timelineModule = epFolder:WaitForChild("Timeline") :: ModuleScript,
	aspectMode = ASPECT_MODE,
	countdownSec = 3,
	showSafeGuide = SHOW_SAFE_GUIDE,
})
