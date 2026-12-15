--!strict
-- SaveService (docs/superpowers/specs/2026-12-15-rpg-save-system.md): loads each player's save on join, autosaves,
-- saves on leaving and on shutdown. Every decision about the record (versions, validation, the session lock)
-- is in Logic/SaveData. A save is written only after that player's load succeeded, so a failed load never
-- overwrites real data. With no DataStore (Studio without API access) everyone plays on defaults.
local Players = game:GetService("Players")
local DataStoreService = game:GetService("DataStoreService")
local HttpService = game:GetService("HttpService")
local RunService = game:GetService("RunService")

local Shared = game:GetService("ReplicatedStorage"):WaitForChild("Shared")
local SaveData = require(Shared.Logic.SaveData)
local Progression = require(Shared.Logic.Progression)
local Shop = require(Shared.Logic.Shop)
local Weapons = require(Shared.Logic.Weapons)
local Skills = require(Shared.Logic.Skills)
local Quests = require(Shared.Logic.Quests)
local Net = require(script.Parent.Net)
local Progress = require(script.Parent.Progress)
local Fighters = require(script.Parent.Fighters)

local SaveService = {}

local RULES = SaveData.rules(Shop, Weapons, Skills, Quests)
local IS_STUDIO = RunService:IsStudio()
-- the lock's owner: this server (Studio's JobId is empty, so a fresh id per test)
local JOB = if game.JobId ~= "" then game.JobId else SaveData.STUDIO_PREFIX .. HttpService:GenerateGUID(false)
local LOCK_WAITS = 6 -- tries while another server still holds the save (about 23 s in all)

type Session = {
	canSave: boolean, -- the load succeeded and this server holds the lock
	saving: boolean,
	released: boolean,
}

local sessions: { [Player]: Session } = {}
local leaving: { [number]: boolean } = {} -- user ids whose last save on this server is still being written
local store: DataStore? = nil
local storeDown = false -- a fatal error: stop calling the store for the rest of this server

local function warnOnce(msg: string)
	if not storeDown then
		storeDown = true
		warn("[Save] " .. msg)
	end
end

local function getStore(): DataStore?
	if storeDown then
		return nil
	end
	if store then
		return store
	end
	local ok, result = pcall(function()
		return DataStoreService:GetDataStore(if IS_STUDIO then SaveData.STUDIO_STORE else SaveData.STORE)
	end)
	if not ok then
		warnOnce("DataStore unavailable, progress will NOT be saved on this server: " .. tostring(result)
			.. (if IS_STUDIO then " (publish the place and turn on Game Settings > Security > Enable Studio Access to API Services)" else ""))
		return nil
	end
	store = result
	return store
end

-- UpdateAsync with retries and backoff. `transform` gets the stored value and returns the value to write (nil
-- writes nothing). Returns true once a call went through, false when every try failed or the store is down.
local function update(key: string, transform: (any) -> any): boolean
	for attempt = 1, SaveData.ATTEMPTS do
		local ds = getStore()
		if not ds then
			return false
		end
		local ok, err = pcall(function()
			(ds :: DataStore):UpdateAsync(key, function(old)
				return transform(old)
			end)
		end)
		if ok then
			return true
		end
		if SaveData.fatal(err) then
			warnOnce("DataStore refused the request, progress will NOT be saved on this server: " .. tostring(err)
				.. (if IS_STUDIO then " (publish the place and turn on Game Settings > Security > Enable Studio Access to API Services)" else ""))
			return false
		end
		warn(string.format("[Save] %s failed (try %d of %d): %s", key, attempt, SaveData.ATTEMPTS, tostring(err)))
		if attempt < SaveData.ATTEMPTS then
			task.wait(SaveData.backoff(attempt))
		end
	end
	return false
end

local function notice(player: Player, msg: string)
	if player.Parent then
		Net.Notice:FireClient(player, msg)
	end
end

---------------------------------------------------------------------------- load

local function load(player: Player)
	local key = SaveData.key(player.UserId)
	local session: Session = { canSave = false, saving = false, released = false }
	sessions[player] = session
	-- a quick rejoin on this server waits for the leaving save, so it loads the newest data
	local waitUntil = os.clock() + 30
	while leaving[player.UserId] and os.clock() < waitUntil do
		task.wait(0.2)
	end
	local data: SaveData.Data? = nil
	local status = "failed"
	for try = 1, LOCK_WAITS do
		local claimed: string? = nil
		local raw: any = nil
		local ok = update(key, function(old)
			raw = old
			local rec, st = SaveData.claim(old, JOB, os.time(), RULES)
			claimed = st
			return rec
		end)
		if not ok then
			break
		end
		status = claimed or "failed"
		if status ~= "locked" then
			data = SaveData.load(raw, RULES)
			break
		end
		if try < LOCK_WAITS then
			task.wait(SaveData.backoff(try))
		end
	end

	if status == "locked" then
		warn("[Save] " .. key .. " is still held by another server; asking the player to rejoin")
		sessions[player] = nil
		if player.Parent then
			player:Kick("Your save is still in use on another server. Please rejoin in a moment.")
		end
		return
	end

	local prof = Progression.newProfile()
	if data and (status == "ok" or status == "new") then
		SaveData.toProfile(data, prof)
		session.canSave = true
	elseif data and status == "newer" then
		SaveData.toProfile(data, prof)
		warn("[Save] " .. key .. " was written by a newer version of the game; it is loaded but won't be saved here")
		notice(player, "This server is out of date: progress won't be saved this session.")
	else
		warn("[Save] could not load " .. key .. "; playing on default data with saving OFF so the real save is kept")
		notice(player, "Couldn't load your save: progress won't be saved this session.")
	end

	if not player.Parent then
		-- left while loading: give the lock back without changing the save
		if session.canSave and data then
			update(key, function(old)
				local rec = SaveData.commit(old, JOB, os.time(), data :: SaveData.Data, true)
				return rec
			end)
		end
		sessions[player] = nil
		return
	end
	Progress.setProfile(player, prof)
	Fighters.applyWeapon(player) -- the saved weapon in hand
end

---------------------------------------------------------------------------- save

-- Writes the player's profile. `release` gives the lock back (leaving, shutting down); nothing is written
-- after that. One save per player at a time.
local function save(player: Player, release: boolean)
	local session = sessions[player]
	local prof = Progress.profile(player)
	if not session or not session.canSave or session.released or not prof then
		return
	end
	while session.saving do
		task.wait(0.1)
	end
	if session.released or not session.canSave then
		return
	end
	session.saving = true
	if release then
		session.released = true
	end
	local key = SaveData.key(player.UserId)
	local data = SaveData.fromProfile(prof, RULES) -- taken now, before any wait
	local result = "failed"
	update(key, function(old)
		local rec, st = SaveData.commit(old, JOB, os.time(), data, release)
		result = st
		return rec
	end)
	if result == "lost" or result == "newer" then
		session.canSave = false
		warn("[Save] " .. key .. ": another server took this save over (" .. result .. "); this server stops saving it")
	elseif result ~= "ok" then
		warn("[Save] " .. key .. ": save failed after retries; the next autosave will try again")
		if release then
			session.released = false -- not written: let the shutdown pass try once more
		end
	end
	session.saving = false
end

function SaveService.save(player: Player)
	save(player, false)
end

---------------------------------------------------------------------------- init

function SaveService.init()
	getStore() -- warns once now if there is no DataStore; the loads then fall back to defaults
	Players.PlayerAdded:Connect(function(p)
		load(p)
	end)
	for _, p in Players:GetPlayers() do
		task.spawn(load, p)
	end
	Players.PlayerRemoving:Connect(function(p)
		leaving[p.UserId] = true
		save(p, true)
		sessions[p] = nil
		Progress.forget(p)
		leaving[p.UserId] = nil
	end)
	task.spawn(function()
		while true do
			task.wait(SaveData.AUTOSAVE)
			for p in sessions do
				task.spawn(save, p, false)
			end
		end
	end)
	game:BindToClose(function()
		local pending = 0
		for p in sessions do
			pending += 1
			task.spawn(function()
				save(p, true)
				pending -= 1
			end)
		end
		local deadline = os.clock() + 25
		while pending > 0 and os.clock() < deadline do
			task.wait(0.1)
		end
	end)
end

return SaveService
