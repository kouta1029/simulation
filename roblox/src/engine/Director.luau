--!strict
-- Audio-First で確定した Timeline.luau の秒数通りに全カットを自動再生する監督モジュール
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Engine = ReplicatedStorage:WaitForChild("TownEngine")
local ActorRig = require(Engine:WaitForChild("ActorRig"))
local BadgeUI = require(Engine:WaitForChild("BadgeUI"))
local CameraRig = require(Engine:WaitForChild("CameraRig"))
local LightingPresets = require(Engine:WaitForChild("LightingPresets"))
local SafeFrameGuide = require(Engine:WaitForChild("SafeFrameGuide"))

local Director = {}

export type RunOptions = {
	episodeModule: ModuleScript,
	timelineModule: ModuleScript,
	aspectMode: "short" | "wide",
	countdownSec: number?,
	showSafeGuide: boolean?,
}

local function setActiveStage(stageName: string)
	local stages = workspace:FindFirstChild("Stages")
	if not stages then
		return
	end
	for _, child in ipairs(stages:GetChildren()) do
		if child:IsA("Model") or child:IsA("Folder") then
			child:SetAttribute("Active", child.Name == stageName)
		end
	end
end

function Director.run(opts: RunOptions)
	local sceneScript = require(opts.episodeModule)
	local timeline = require(opts.timelineModule)

	SafeFrameGuide.hideCoreGui()
	SafeFrameGuide.setGuideVisible(opts.showSafeGuide == true)
	CameraRig.setup(opts.aspectMode)

	local countdown = opts.countdownSec or 3
	print(
		string.format(
			"[TownDirector] Episode=%s | Mode=%s | Cuts=%d | Total=%.2fs",
			timeline.episodeId,
			opts.aspectMode,
			#timeline.cuts,
			timeline.totalSeconds
		)
	)
	print(string.format("[TownDirector] Starting playback in %d seconds — press OBS Record now!", countdown))
	for i = countdown, 1, -1 do
		print(string.format("[TownDirector] ... %d", i))
		task.wait(1)
	end

	local episodeStart = os.clock()
	print("[TownDirector] >>> RECORDING START (t=0.00s) <<<")

	for idx, cutMeta in ipairs(timeline.cuts) do
		local cutSpec = sceneScript.cuts[cutMeta.cutId]
		ActorRig.resetAll()

		if cutSpec then
			if cutSpec.stage then
				setActiveStage(cutSpec.stage)
			end
			if cutSpec.lighting then
				LightingPresets.apply(cutSpec.lighting, cutSpec.lightingTransitionSec or 0)
			end
			if cutSpec.camera then
				CameraRig.playShot(
					cutSpec.camera.from,
					cutSpec.camera.to,
					cutMeta.durationSec,
					cutSpec.camera.easing
				)
			end
			if cutSpec.actors then
				for _, a in ipairs(cutSpec.actors) do
					local model = ActorRig.placeAndAnimate(
						a.name,
						a.fromPos,
						a.lookAt,
						a.pose or "idle",
						cutMeta.durationSec,
						a.toPos
					)
					if model and a.badge then
						BadgeUI.attach(model, a.badge.label, a.badge.state, a.badge.highlight)
					end
				end
			end
			if cutSpec.onEnter then
				cutSpec.onEnter(cutMeta.durationSec)
			end
		else
			warn("[TownDirector] No SceneScript definition for cutId:", cutMeta.cutId)
		end

		print(
			string.format(
				"[TownDirector] Cut %02d/%02d (%s) start=%.2fs dur=%.2fs",
				idx,
				#timeline.cuts,
				cutMeta.cutId,
				cutMeta.startSec,
				cutMeta.durationSec
			)
		)

		-- 累積ドリフトを防ぐため、開始時刻からの絶対目標時刻まで待機
		local targetEnd = episodeStart + cutMeta.startSec + cutMeta.durationSec
		while os.clock() < targetEnd do
			task.wait(0.01)
		end
	end

	ActorRig.resetAll()
	print(string.format("[TownDirector] >>> RECORDING COMPLETE (elapsed=%.2fs) <<<", os.clock() - episodeStart))
end

return Director
