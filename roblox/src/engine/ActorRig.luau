--!strict
-- R6 アバターの配置・移動・基本ポーズ（idle/walk/run/sit/slideNote/shock/cry/lantern）を制御
local TweenService = game:GetService("TweenService")

export type PoseName =
	"idle"
	| "walk"
	| "run"
	| "sit"
	| "slideNote"
	| "reachOut"
	| "shock"
	| "cry"
	| "lantern"

local ActorRig = {}
local activeConnections: { RBXScriptConnection } = {}
local activeTweens: { Tween } = {}

function ActorRig.resetAll()
	for _, conn in ipairs(activeConnections) do
		conn:Disconnect()
	end
	table.clear(activeConnections)
	for _, tw in ipairs(activeTweens) do
		tw:Cancel()
	end
	table.clear(activeTweens)
end

local function findActor(actorName: string): Model?
	local folder = workspace:FindFirstChild("Actors")
	if folder then
		local found = folder:FindFirstChild(actorName)
		if found and found:IsA("Model") then
			return found
		end
	end
	local direct = workspace:FindFirstChild(actorName)
	if direct and direct:IsA("Model") then
		return direct
	end
	return nil
end

local function setMotorOffset(torso: BasePart, jointName: string, offset: CFrame)
	local motor = torso:FindFirstChild(jointName)
	if motor and motor:IsA("Motor6D") then
		motor.Transform = offset
	end
end

function ActorRig.applyPose(actor: Model, pose: PoseName, elapsed: number)
	local torso = actor:FindFirstChild("Torso") :: BasePart?
	if not torso then
		return
	end

	-- まず基本姿勢にリセット
	setMotorOffset(torso, "Right Shoulder", CFrame.identity)
	setMotorOffset(torso, "Left Shoulder", CFrame.identity)
	setMotorOffset(torso, "Right Hip", CFrame.identity)
	setMotorOffset(torso, "Left Hip", CFrame.identity)
	setMotorOffset(torso, "Neck", CFrame.identity)

	if pose == "idle" then
		local breath = math.sin(elapsed * 2.2) * 0.03
		setMotorOffset(torso, "Right Shoulder", CFrame.Angles(0, 0, -breath))
		setMotorOffset(torso, "Left Shoulder", CFrame.Angles(0, 0, breath))
	elseif pose == "walk" or pose == "run" then
		local freq = if pose == "run" then 11.5 else 6.8
		local amp = if pose == "run" then 0.78 else 0.45
		local swing = math.sin(elapsed * freq) * amp
		setMotorOffset(torso, "Right Shoulder", CFrame.Angles(0, 0, swing))
		setMotorOffset(torso, "Left Shoulder", CFrame.Angles(0, 0, swing))
		setMotorOffset(torso, "Right Hip", CFrame.Angles(0, 0, -swing))
		setMotorOffset(torso, "Left Hip", CFrame.Angles(0, 0, -swing))
	elseif pose == "sit" then
		setMotorOffset(torso, "Right Hip", CFrame.Angles(0, 0, math.rad(82)))
		setMotorOffset(torso, "Left Hip", CFrame.Angles(0, 0, math.rad(-82)))
		setMotorOffset(torso, "Right Shoulder", CFrame.Angles(0, 0, math.rad(14)))
		setMotorOffset(torso, "Left Shoulder", CFrame.Angles(0, 0, math.rad(-14)))
	elseif pose == "slideNote" then
		local push = math.clamp(elapsed / 0.8, 0, 1)
		setMotorOffset(torso, "Right Hip", CFrame.Angles(0, 0, math.rad(82)))
		setMotorOffset(torso, "Left Hip", CFrame.Angles(0, 0, math.rad(-82)))
		setMotorOffset(torso, "Right Shoulder", CFrame.Angles(0, 0, math.rad(68 * push)))
	elseif pose == "reachOut" then
		local reach = math.clamp(elapsed / 0.7, 0, 1)
		setMotorOffset(torso, "Right Shoulder", CFrame.Angles(0, 0, math.rad(85 * reach)))
	elseif pose == "shock" then
		setMotorOffset(torso, "Right Shoulder", CFrame.Angles(0, 0, math.rad(115)))
		setMotorOffset(torso, "Left Shoulder", CFrame.Angles(0, 0, math.rad(-115)))
		setMotorOffset(torso, "Neck", CFrame.Angles(math.rad(-12), 0, 0))
	elseif pose == "cry" then
		local shiver = math.sin(elapsed * 14) * 0.03
		setMotorOffset(torso, "Neck", CFrame.Angles(math.rad(24), shiver, 0))
		setMotorOffset(torso, "Right Shoulder", CFrame.Angles(0, 0, math.rad(35)))
		setMotorOffset(torso, "Left Shoulder", CFrame.Angles(0, 0, math.rad(-35)))
	elseif pose == "lantern" then
		local sway = math.sin(elapsed * 1.8) * 0.05
		setMotorOffset(torso, "Right Shoulder", CFrame.Angles(0, 0, math.rad(62) + sway))
	end
end

function ActorRig.placeAndAnimate(
	actorName: string,
	fromPos: Vector3,
	lookAtPos: Vector3,
	pose: PoseName,
	durationSec: number,
	toPos: Vector3?
): Model?
	local actor = findActor(actorName)
	if not actor then
		warn("[ActorRig] Missing actor model in workspace.Actors:", actorName)
		return nil
	end

	local root = actor.PrimaryPart or (actor:FindFirstChild("HumanoidRootPart") :: BasePart?)
	if not root then
		warn("[ActorRig] Missing HumanoidRootPart:", actorName)
		return nil
	end
	root.Anchored = true

	local startCF = CFrame.lookAt(fromPos, Vector3.new(lookAtPos.X, fromPos.Y, lookAtPos.Z))
	actor:PivotTo(startCF)

	if toPos and durationSec > 0.05 then
		local endCF = CFrame.lookAt(toPos, Vector3.new(lookAtPos.X, toPos.Y, lookAtPos.Z))
		local tw = TweenService:Create(
			root,
			TweenInfo.new(durationSec, Enum.EasingStyle.Linear),
			{ CFrame = endCF }
		)
		table.insert(activeTweens, tw)
		tw:Play()
	end

	local startClock = os.clock()
	local RunService = game:GetService("RunService")
	local conn = RunService.RenderStepped:Connect(function()
		ActorRig.applyPose(actor, pose, os.clock() - startClock)
	end)
	table.insert(activeConnections, conn)
	return actor
end

return ActorRig
