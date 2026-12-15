--!strict
-- Game sounds on the client (sound note). Every Sound is made here once, when the client starts: a few voices for
-- each 3D sound, on attachments in Terrain that move to where the sound plays; the flat sounds (UI, pickups,
-- potions) in SoundService; and the two ambience beds, which cross-fade as you walk in and out of town.
-- A sound whose id in SoundConfig is still 0 gets no voices and plays nothing, so the game runs silent until
-- tools/upload_sfx.sh has uploaded the files.
local Players = game:GetService("Players")
local RunService = game:GetService("RunService")
local SoundService = game:GetService("SoundService")
local TweenService = game:GetService("TweenService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local SoundConfig = require(Shared.Logic.SoundConfig)
local TownLayout = require(Shared.Logic.TownLayout)

local player = Players.LocalPlayer
local terrain = workspace:WaitForChild("Terrain")

local Audio = {}

type Pool = { sounds: { Sound }, atts: { Attachment }, i: number }
local pools: { [string]: Pool } = {}

local folder = Instance.new("Folder")
folder.Name = "Sfx"
folder.Parent = SoundService

local silent = 0
for _, name in SoundConfig.names() do
	local cfg = SoundConfig.get(name) :: SoundConfig.Sound
	local asset = SoundConfig.assetId(name)
	if not asset then
		silent += 1
		continue
	end
	local pool: Pool = { sounds = {}, atts = {}, i = 0 }
	for v = 1, cfg.voices do
		local s = Instance.new("Sound")
		s.Name = name .. v
		s.SoundId = asset
		s.Volume = if cfg.loop then 0 else cfg.volume -- the beds fade in
		s.Looped = cfg.loop
		if cfg.spatial then
			s.RollOffMode = Enum.RollOffMode.InverseTapered
			s.RollOffMinDistance = SoundConfig.MIN_DISTANCE
			s.RollOffMaxDistance = cfg.range
			local att = Instance.new("Attachment")
			att.Name = "Sfx_" .. name .. v
			att.Parent = terrain
			s.Parent = att
			pool.atts[v] = att
		else
			s.Parent = folder
		end
		pool.sounds[v] = s
	end
	pools[name] = pool
end
if silent > 0 and RunService:IsStudio() then
	print(string.format("[Sfx] %d of %d sounds have no asset id yet and stay silent (run tools/upload_sfx.sh).", silent, #SoundConfig.names()))
end

-- Plays sound `name` once: from `pos` for a 3D sound (the camera when pos is nil), flat otherwise.
-- Unknown names and sounds without an id do nothing.
function Audio.play(name: string, pos: Vector3?)
	local pool = pools[name]
	if not pool then
		return
	end
	local cfg = SoundConfig.get(name) :: SoundConfig.Sound
	if cfg.loop then
		return -- the beds are driven by the zone below
	end
	pool.i = pool.i % #pool.sounds + 1
	local s = pool.sounds[pool.i]
	local att = pool.atts[pool.i]
	if att then
		att.WorldPosition = pos or workspace.CurrentCamera.CFrame.Position
	end
	s.PlaybackSpeed = SoundConfig.speed(name, math.random())
	s.TimePosition = 0
	s:Play()
end

-- Plays sound `name` after `delay` seconds (to line up with an effect that starts later).
function Audio.playIn(delay: number, name: string, pos: Vector3?)
	if not pools[name] then
		return
	end
	if delay <= 0 then
		Audio.play(name, pos)
	else
		task.delay(delay, Audio.play, name, pos)
	end
end

---------------------------------------------------------------------------- ambience

local zone: string? = nil
local fades: { [Sound]: Tween } = {}

local function fadeTo(name: string, target: number)
	local pool = pools[name]
	if not pool then
		return
	end
	local s = pool.sounds[1]
	local old = fades[s]
	if old then
		old:Cancel()
	end
	if target > 0 and not s.IsPlaying then
		s:Play()
	end
	local tw = TweenService:Create(s, TweenInfo.new(SoundConfig.FADE, Enum.EasingStyle.Sine), { Volume = target })
	fades[s] = tw
	tw.Completed:Connect(function(state)
		if state == Enum.PlaybackState.Completed and target == 0 then
			s:Stop()
		end
	end)
	tw:Play()
end

local function setZone(z: string)
	if z == zone then
		return
	end
	if zone then
		fadeTo(SoundConfig.bed(zone), 0)
	end
	zone = z
	local bed = SoundConfig.bed(z)
	fadeTo(bed, (SoundConfig.get(bed) :: SoundConfig.Sound).volume)
end

if pools.ambience_town or pools.ambience_arena then
	task.spawn(function()
		while true do
			local char = player.Character
			local root = char and char:FindFirstChild("HumanoidRootPart") :: BasePart?
			if root then
				local p = root.Position
				setZone(SoundConfig.zone(p.X, p.Z, TownLayout.RECT, zone))
			end
			task.wait(0.5)
		end
	end)
end

return Audio
