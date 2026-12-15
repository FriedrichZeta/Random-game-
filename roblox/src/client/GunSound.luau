-- Plays gun sounds by key (the file names in SoundIds). A key whose id is empty plays
-- nothing and raises no error, so the game runs silent until Task 4 fills the ids in.
-- Sound objects are made lazily on the first play with a real id and then reused: no
-- Instance is created per shot afterwards. Notes: section 4.9.

local ReplicatedStorage = game:GetService("ReplicatedStorage")
local SoundService = game:GetService("SoundService")

local SoundIds = require(ReplicatedStorage:WaitForChild("Shared"):WaitForChild("SoundIds"))

local GunSound = {}

local group: SoundGroup? = nil
local terrain = workspace:WaitForChild("Terrain")

local function soundGroup(): SoundGroup
	if group then
		return group
	end
	local g = SoundService:FindFirstChild("Guns")
	if not g then
		g = Instance.new("SoundGroup")
		g.Name = "Guns"
		g.Volume = 1
		g.Parent = SoundService
	end
	group = g :: SoundGroup
	return group
end

-- "rbxassetid://123" from an id string, or nil when the key has no sound yet
local function assetId(key: string): string?
	local v = SoundIds[key]
	if v == nil or v == "" then
		return nil
	end
	if tonumber(v) then
		return "rbxassetid://" .. v
	end
	return v
end

function GunSound.has(key: string): boolean
	return assetId(key) ~= nil
end

local function rand(a: number, b: number): number
	return a + (b - a) * math.random()
end

-- per-second start budgets, so a crowd of guns cannot flood the mixer
local windows: { [string]: { start: number, n: number } } = {}
function GunSound.allow(bucket: string, perSecond: number): boolean
	local now = os.clock()
	local w = windows[bucket]
	if not w or now - w.start >= 1 then
		w = { start = now, n = 0 }
		windows[bucket] = w
	end
	if w.n >= perSecond then
		return false
	end
	w.n += 1
	return true
end

local function makeSound(parent: Instance): Sound
	local s = Instance.new("Sound")
	s.SoundGroup = soundGroup()
	s.Parent = parent
	return s
end

-- 2D pool per key: `voices` Sounds used in turn (a held auto gun overlaps its own tail)
local pools2D: { [string]: { sounds: { Sound }, next: number } } = {}

function GunSound.play2D(key: string, volume: number, speedMin: number?, speedMax: number?, voices: number?)
	local id = assetId(key)
	if not id then
		return nil
	end
	local pool = pools2D[key]
	if not pool then
		pool = { sounds = {}, next = 1 }
		pools2D[key] = pool
	end
	local n = voices or 1
	local s = pool.sounds[pool.next]
	if not s then
		s = makeSound(SoundService)
		pool.sounds[pool.next] = s
	end
	pool.next = pool.next % n + 1
	s.SoundId = id
	s.Volume = volume
	s.PlaybackSpeed = rand(speedMin or 1, speedMax or speedMin or 1)
	s.TimePosition = 0
	s:Play()
	return s
end

function GunSound.stop2D(key: string)
	local pool = pools2D[key]
	if pool then
		for _, s in pool.sounds do
			s:Stop()
		end
	end
end

-- 3D pool (shared by remote shots, impacts, explosions, others' reloads): each Sound
-- sits on its own Attachment in Terrain that moves to the source.
local pool3D: { { sound: Sound, att: Attachment } } = {}
local next3D = 1
local POOL3D = 14

function GunSound.play3D(
	key: string,
	position: Vector3,
	volume: number,
	rolloffMin: number,
	rolloffMax: number,
	speedMin: number?,
	speedMax: number?
)
	local id = assetId(key)
	if not id then
		return nil
	end
	local entry = pool3D[next3D]
	if not entry then
		local att = Instance.new("Attachment")
		att.Parent = terrain
		entry = { sound = makeSound(att), att = att }
		entry.sound.RollOffMode = Enum.RollOffMode.InverseTapered
		pool3D[next3D] = entry
	end
	next3D = next3D % POOL3D + 1
	local s = entry.sound
	entry.att.WorldPosition = position
	s.SoundId = id
	s.Volume = volume
	s.RollOffMinDistance = rolloffMin
	s.RollOffMaxDistance = rolloffMax
	s.PlaybackSpeed = rand(speedMin or 1, speedMax or speedMin or 1)
	s.TimePosition = 0
	s:Play()
	return s
end

-- a looping sound on a part or attachment (the rocket in flight); nil without an id
function GunSound.loop(key: string, parent: Instance, volume: number, rolloffMin: number, rolloffMax: number): Sound?
	local id = assetId(key)
	if not id then
		return nil
	end
	local s = makeSound(parent)
	s.SoundId = id
	s.Looped = true
	s.Volume = volume
	s.RollOffMode = Enum.RollOffMode.InverseTapered
	s.RollOffMinDistance = rolloffMin
	s.RollOffMaxDistance = rolloffMax
	s:Play()
	return s
end

return GunSound
