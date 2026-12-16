--!strict
-- カット割り・横ドリー・肩越し・俯瞰を滑らかに補間するカメラ制御
local TweenService = game:GetService("TweenService")

export type CamKeyframe = {
	pos: Vector3,
	lookAt: Vector3,
	fov: number?,
}

local CameraRig = {}
local activeTweens: { Tween } = {}

local function clearTweens()
	for _, tw in ipairs(activeTweens) do
		tw:Cancel()
	end
	table.clear(activeTweens)
end

function CameraRig.setup(aspectMode: "short" | "wide")
	local cam = workspace.CurrentCamera
	cam.CameraType = Enum.CameraType.Scriptable
	cam:SetAttribute("TownAspectMode", aspectMode)
end

local function adjustFov(baseFov: number?): number
	local cam = workspace.CurrentCamera
	local fov = baseFov or 52
	-- 9:16 縦長ビューポートでは左右が見切れやすいのでFOVを自動で少し広げる
	if cam:GetAttribute("TownAspectMode") == "short" then
		return math.clamp(fov + 12, 35, 80)
	end
	return fov
end

function CameraRig.playShot(
	fromShot: CamKeyframe,
	toShot: CamKeyframe?,
	durationSec: number,
	easing: Enum.EasingStyle?
)
	clearTweens()
	local cam = workspace.CurrentCamera
	cam.CameraType = Enum.CameraType.Scriptable

	local fromCF = CFrame.lookAt(fromShot.pos, fromShot.lookAt)
	local fromFov = adjustFov(fromShot.fov)
	cam.CFrame = fromCF
	cam.FieldOfView = fromFov

	if not toShot or durationSec <= 0.05 then
		return
	end

	local toCF = CFrame.lookAt(toShot.pos, toShot.lookAt)
	local toFov = adjustFov(toShot.fov or fromShot.fov)
	local info = TweenInfo.new(
		durationSec,
		easing or Enum.EasingStyle.Sine,
		Enum.EasingDirection.InOut
	)
	local tw = TweenService:Create(cam, info, {
		CFrame = toCF,
		FieldOfView = toFov,
	})
	table.insert(activeTweens, tw)
	tw:Play()
end

return CameraRig
