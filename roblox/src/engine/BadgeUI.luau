--!strict
-- 頭上のひらがな名前バッジ（BillboardGui）制御：通常 / 赤警報 / 金色クリア / 共通文字ハイライト
local BadgeUI = {}

export type BadgeState = "normal" | "danger" | "gold" | "hidden"

local COLORS = {
	normal = { bg = Color3.fromRGB(20, 26, 44), stroke = Color3.fromRGB(210, 224, 255), text = "#FFFFFF" },
	danger = { bg = Color3.fromRGB(95, 16, 26), stroke = Color3.fromRGB(255, 72, 92), text = "#FFD4D8" },
	gold = { bg = Color3.fromRGB(88, 66, 16), stroke = Color3.fromRGB(255, 214, 90), text = "#FFF6D1" },
}

local function buildRichText(name: string, highlightChars: { string }?, baseHex: string): string
	if not highlightChars or #highlightChars == 0 then
		return string.format('<font color="%s">%s</font>', baseHex, name)
	end
	local set: { [string]: boolean } = {}
	for _, ch in ipairs(highlightChars) do
		set[ch] = true
	end
	local parts = {}
	for _, code in utf8.codes(name) do
		local ch = utf8.char(code)
		if set[ch] then
			table.insert(parts, string.format('<font color="#FF4D5E"><b>%s</b></font>', ch))
		else
			table.insert(parts, string.format('<font color="%s">%s</font>', baseHex, ch))
		end
	end
	return table.concat(parts)
end

function BadgeUI.attach(character: Model, label: string, state: BadgeState?, highlightChars: { string }?)
	local head = character:FindFirstChild("Head") :: BasePart?
	if not head then
		return
	end

	local existing = head:FindFirstChild("TownNameBadge") :: BillboardGui?
	if state == "hidden" then
		if existing then
			existing.Enabled = false
		end
		return
	end

	local gui = existing
	if not gui then
		gui = Instance.new("BillboardGui")
		gui.Name = "TownNameBadge"
		gui.Adornee = head
		gui.Size = UDim2.fromOffset(190, 62)
		gui.StudsOffset = Vector3.new(0, 2.35, 0)
		gui.AlwaysOnTop = true
		gui.MaxDistance = 80
		gui.Parent = head

		local frame = Instance.new("Frame")
		frame.Name = "Card"
		frame.Size = UDim2.fromScale(1, 1)
		frame.BackgroundTransparency = 0.14
		frame.Parent = gui

		local corner = Instance.new("UICorner")
		corner.CornerRadius = UDim.new(0, 14)
		corner.Parent = frame

		local stroke = Instance.new("UIStroke")
		stroke.Name = "Border"
		stroke.Thickness = 3
		stroke.Parent = frame

		local textLabel = Instance.new("TextLabel")
		textLabel.Name = "NameText"
		textLabel.Size = UDim2.fromScale(1, 1)
		textLabel.BackgroundTransparency = 1
		textLabel.RichText = true
		textLabel.Font = Enum.Font.GothamBold
		textLabel.TextScaled = true
		textLabel.Parent = frame

		local pad = Instance.new("UIPadding")
		pad.PaddingTop = UDim.new(0, 6)
		pad.PaddingBottom = UDim.new(0, 6)
		pad.PaddingLeft = UDim.new(0, 12)
		pad.PaddingRight = UDim.new(0, 12)
		pad.Parent = textLabel
	end

	gui.Enabled = true
	local mode = (state or "normal") :: "normal" | "danger" | "gold"
	local palette = COLORS[mode] or COLORS.normal
	local frame = gui:FindFirstChild("Card") :: Frame
	local stroke = frame:FindFirstChild("Border") :: UIStroke
	local textLabel = frame:FindFirstChild("NameText") :: TextLabel

	frame.BackgroundColor3 = palette.bg
	stroke.Color = palette.stroke
	textLabel.Text = buildRichText(label, highlightChars, palette.text)
end

return BadgeUI
