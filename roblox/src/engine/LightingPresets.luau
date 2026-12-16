--!strict
-- 時間帯・ムード別のライティングプリセット（Future Lighting / Atmosphere / Bloom）
local Lighting = game:GetService("Lighting")
local TweenService = game:GetService("TweenService")

export type PresetName = "dawn" | "morning" | "day" | "sunset" | "night" | "registry_dark"

local LightingPresets = {}

local PRESETS: { [PresetName]: { [string]: any } } = {
	dawn = {
		ClockTime = 5.6,
		Brightness = 1.6,
		Ambient = Color3.fromRGB(48, 56, 86),
		OutdoorAmbient = Color3.fromRGB(92, 102, 138),
		FogColor = Color3.fromRGB(70, 78, 110),
		FogEnd = 420,
		ExposureCompensation = -0.1,
		BloomIntensity = 0.45,
		TintColor = Color3.fromRGB(235, 238, 255),
	},
	morning = {
		ClockTime = 7.8,
		Brightness = 2.4,
		Ambient = Color3.fromRGB(95, 102, 118),
		OutdoorAmbient = Color3.fromRGB(145, 152, 168),
		FogColor = Color3.fromRGB(205, 218, 238),
		FogEnd = 650,
		ExposureCompensation = 0.05,
		BloomIntensity = 0.3,
		TintColor = Color3.fromRGB(255, 250, 245),
	},
	day = {
		ClockTime = 13.5,
		Brightness = 2.7,
		Ambient = Color3.fromRGB(108, 112, 122),
		OutdoorAmbient = Color3.fromRGB(155, 162, 175),
		FogColor = Color3.fromRGB(215, 226, 242),
		FogEnd = 800,
		ExposureCompensation = 0.0,
		BloomIntensity = 0.22,
		TintColor = Color3.fromRGB(255, 255, 255),
	},
	sunset = {
		ClockTime = 17.65,
		Brightness = 2.1,
		Ambient = Color3.fromRGB(110, 72, 62),
		OutdoorAmbient = Color3.fromRGB(186, 116, 88),
		FogColor = Color3.fromRGB(228, 146, 108),
		FogEnd = 520,
		ExposureCompensation = 0.05,
		BloomIntensity = 0.55,
		TintColor = Color3.fromRGB(255, 224, 202),
	},
	night = {
		ClockTime = 22.5,
		Brightness = 0.7,
		Ambient = Color3.fromRGB(24, 30, 48),
		OutdoorAmbient = Color3.fromRGB(36, 44, 68),
		FogColor = Color3.fromRGB(20, 26, 44),
		FogEnd = 360,
		ExposureCompensation = -0.2,
		BloomIntensity = 0.65,
		TintColor = Color3.fromRGB(210, 222, 255),
	},
	registry_dark = {
		ClockTime = 23.5,
		Brightness = 0.35,
		Ambient = Color3.fromRGB(18, 20, 32),
		OutdoorAmbient = Color3.fromRGB(22, 24, 38),
		FogColor = Color3.fromRGB(14, 16, 26),
		FogEnd = 220,
		ExposureCompensation = -0.25,
		BloomIntensity = 0.8,
		TintColor = Color3.fromRGB(220, 228, 255),
	},
}

local function ensureEffect(className: string, name: string): Instance
	local existing = Lighting:FindFirstChild(name)
	if existing and existing.ClassName == className then
		return existing
	end
	local inst = Instance.new(className)
	inst.Name = name
	inst.Parent = Lighting
	return inst
end

function LightingPresets.apply(name: PresetName, transitionSec: number?)
	local cfg = PRESETS[name] or PRESETS.day
	local bloom = ensureEffect("BloomEffect", "TownBloom") :: BloomEffect
	local cc = ensureEffect("ColorCorrectionEffect", "TownColorCorrection") :: ColorCorrectionEffect
	bloom.Threshold = 0.9
	bloom.Size = 24
	cc.Saturation = -0.05
	cc.Contrast = 0.06

	local dur = transitionSec or 0
	if dur <= 0 then
		Lighting.ClockTime = cfg.ClockTime
		Lighting.Brightness = cfg.Brightness
		Lighting.Ambient = cfg.Ambient
		Lighting.OutdoorAmbient = cfg.OutdoorAmbient
		Lighting.FogColor = cfg.FogColor
		Lighting.FogEnd = cfg.FogEnd
		Lighting.ExposureCompensation = cfg.ExposureCompensation
		bloom.Intensity = cfg.BloomIntensity
		cc.TintColor = cfg.TintColor
	else
		local info = TweenInfo.new(dur, Enum.EasingStyle.Sine, Enum.EasingDirection.InOut)
		TweenService:Create(Lighting, info, {
			ClockTime = cfg.ClockTime,
			Brightness = cfg.Brightness,
			Ambient = cfg.Ambient,
			OutdoorAmbient = cfg.OutdoorAmbient,
			FogColor = cfg.FogColor,
			FogEnd = cfg.FogEnd,
			ExposureCompensation = cfg.ExposureCompensation,
		}):Play()
		TweenService:Create(bloom, info, { Intensity = cfg.BloomIntensity }):Play()
		TweenService:Create(cc, info, { TintColor = cfg.TintColor }):Play()
	end
end

return LightingPresets
