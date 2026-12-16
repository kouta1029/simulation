--!strict
-- 録画前にRoblox標準UIを一括非表示にし、必要時のみ9:16中央セーフ枠ガイドを表示する
local Players = game:GetService("Players")
local StarterGui = game:GetService("StarterGui")

local SafeFrameGuide = {}

function SafeFrameGuide.hideCoreGui()
	pcall(function()
		StarterGui:SetCoreGuiEnabled(Enum.CoreGuiType.All, false)
	end)
	local lp = Players.LocalPlayer
	if lp and lp.Character then
		for _, part in ipairs(lp.Character:GetDescendants()) do
			if part:IsA("BasePart") or part:IsA("Decal") then
				part.Transparency = 1
			end
		end
	end
end

function SafeFrameGuide.setGuideVisible(visible: boolean)
	local lp = Players.LocalPlayer
	if not lp then
		return
	end
	local pg = lp:WaitForChild("PlayerGui")
	local existing = pg:FindFirstChild("TownSafeFrameGuide") :: ScreenGui?

	if not visible then
		if existing then
			existing.Enabled = false
		end
		return
	end

	local gui = existing
	if not gui then
		gui = Instance.new("ScreenGui")
		gui.Name = "TownSafeFrameGuide"
		gui.IgnoreGuiInset = true
		gui.ResetOnSpawn = false
		gui.Parent = pg

		-- 16:9画面上で中央の9:16クロップ領域を可視化する枠
		local frame = Instance.new("Frame")
		frame.Name = "CenterShortFrame"
		frame.AnchorPoint = Vector2.new(0.5, 0.5)
		frame.Position = UDim2.fromScale(0.5, 0.5)
		frame.Size = UDim2.fromScale(0.3164, 1) -- (9/16) / (16/9)
		frame.BackgroundTransparency = 1
		frame.Parent = gui

		local stroke = Instance.new("UIStroke")
		stroke.Color = Color3.fromRGB(255, 220, 90)
		stroke.Thickness = 2
		stroke.Transparency = 0.25
		stroke.Parent = frame
	end
	gui.Enabled = true
end

return SafeFrameGuide
