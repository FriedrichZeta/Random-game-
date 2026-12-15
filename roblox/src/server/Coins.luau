--!strict
-- Server-owned coins, saved in the DataStore "DuskCoins_v1" under "u_" .. userId.
--
--   Coins.get(player) -> number
--   Coins.add(player, n, why)   n may be negative; the total never drops below 0;
--                               a non-number, NaN or infinite n is ignored
--   Coins.loaded(player) -> boolean   true once the saved total loaded
--
-- Safe to call before the player's data has loaded: changes made meanwhile are kept
-- as a delta and applied to the loaded total. A no-op for players who have left.
--
-- A load that fails after its retries leaves the player on in-memory coins starting
-- at 0 with loaded = false; SaveGuard then never saves them this session, so their
-- real total is never overwritten.
--
-- CoinsService.server.luau calls Coins.start(); other server scripts just require
-- this module.

local DataStoreService = game:GetService("DataStoreService")
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Balance = require(Shared:WaitForChild("Balance"))
local SaveGuard = require(Shared:WaitForChild("Logic"):WaitForChild("SaveGuard"))
local Economy = require(Shared:WaitForChild("Logic"):WaitForChild("Economy"))
local Remotes = require(Shared:WaitForChild("Remotes"))

local STORE_NAME = "DuskCoins_v1"
local RETRIES = 3 -- after the first try
local BACKOFF_S = 2
local AUTOSAVE_S = 60
local CLOSE_WAIT_S = 25

type State = {
	coins: number, -- the in-memory total (what get() returns)
	pending: number, -- delta added before the load finished
	loaded: boolean, -- the saved total loaded (or a new player was set up)
	loadDone: boolean, -- the load attempt finished, either way
	dirty: boolean, -- changed since the last good save
	changes: number, -- bumped on every change, to tell if a save is still current
	saving: boolean,
	left: boolean,
	stat: IntValue?,
}

local Coins = {}

local states: { [Player]: State } = {}
local activeSaves = 0
local started = false

local store: DataStore? = nil
do
	local ok, result = pcall(function()
		return DataStoreService:GetDataStore(STORE_NAME)
	end)
	if ok then
		store = result
	else
		warn("[Coins] DataStore unavailable: " .. tostring(result))
	end
end

local function key(player: Player): string
	return "u_" .. player.UserId
end

local function show(player: Player, s: State)
	if s.stat then
		s.stat.Value = s.coins
	end
	player:SetAttribute("Coins", s.coins)
end

local function stateOf(player: Player): State?
	local s = states[player]
	if s then
		return if s.left then nil else s
	end
	-- Not set up yet (Coins.add called before PlayerAdded ran): set up now if the
	-- player is still in the game.
	if player.Parent ~= Players then
		return nil
	end
	s = {
		coins = 0,
		pending = 0,
		loaded = false,
		loadDone = false,
		dirty = false,
		changes = 0,
		saving = false,
		left = false,
		stat = nil,
	}
	states[player] = s
	return s
end

-- Runs fn up to 1 + RETRIES times, BACKOFF_S apart. Returns (ok, result).
local function withRetries(what: string, fn: () -> any): (boolean, any)
	local ok, result = false, nil
	for attempt = 1, 1 + RETRIES do
		ok, result = pcall(fn)
		if ok then
			return true, result
		end
		warn(string.format("[Coins] %s failed (try %d): %s", what, attempt, tostring(result)))
		if attempt <= RETRIES then
			task.wait(BACKOFF_S)
		end
	end
	return false, result
end

local function readCoins(data: any): number?
	if type(data) == "table" and type(data.coins) == "number" then
		return math.max(0, math.floor(data.coins))
	elseif type(data) == "number" then
		return math.max(0, math.floor(data))
	end
	return nil
end

local function load(player: Player, s: State)
	local ok, saved = false, nil
	if store then
		local ds = store :: DataStore
		ok, saved = withRetries("load " .. key(player), function()
			local seen: any = nil
			-- Read through UpdateAsync; returning nil cancels the write.
			ds:UpdateAsync(key(player), function(old)
				seen = old
				return nil
			end)
			return seen
		end)
	end

	if ok then
		local base = readCoins(saved)
		s.loaded = true
		if base == nil then
			base = Balance.startCoins
			s.dirty = true -- a new player: write the starting total
		end
		if s.pending ~= 0 then
			s.dirty = true
		end
		s.coins = math.max(0, base + s.pending)
	else
		s.loaded = false
		s.coins = math.max(0, s.pending)
		if not s.left then
			Remotes.Toast:FireClient(player, "Coins", "Couldn't load your coins. Progress won't save this session.", 8)
		end
	end
	s.pending = 0
	s.loadDone = true
	if not s.left then
		player:SetAttribute("CoinsLoaded", s.loaded)
		show(player, s)
	end
end

-- Saves one player's coins if SaveGuard allows. Waits for a save already running
-- for that player, so saves never overlap.
local function save(player: Player, s: State)
	while s.saving do
		task.wait(0.1)
	end
	if not SaveGuard.shouldSave(s) or not store then
		return
	end
	local ds = store :: DataStore
	s.saving = true
	activeSaves += 1
	local snapshot = s.changes
	local value = s.coins
	local ok = withRetries("save " .. key(player), function()
		ds:UpdateAsync(key(player), function(_old)
			return { coins = value }
		end)
	end)
	if ok and s.changes == snapshot then
		s.dirty = false
	end
	activeSaves -= 1
	s.saving = false
end

function Coins.get(player: Player): number
	local s = stateOf(player)
	if not s then
		return 0
	end
	if not s.loadDone then
		return math.max(0, s.pending)
	end
	return s.coins
end

function Coins.loaded(player: Player): boolean
	local s = stateOf(player)
	return s ~= nil and s.loaded
end

function Coins.add(player: Player, n: number, why: string)
	local s = stateOf(player)
	-- NaN and +-inf are refused: an infinite total can't be stored or saved
	if not s or not Economy.validAmount(n) then
		return
	end
	n = math.round(n)
	if n == 0 then
		return
	end
	if not s.loadDone then
		s.pending += n
		return
	end
	local before = s.coins
	s.coins = math.max(0, s.coins + n)
	if s.coins ~= before then
		s.dirty = true
		s.changes += 1
		show(player, s)
	end
	local _ = why -- the reason, for future logging
end

local function onPlayerAdded(player: Player)
	local s = stateOf(player)
	if not s or s.stat then
		return
	end
	local folder = Instance.new("Folder")
	folder.Name = "leaderstats"
	local stat = Instance.new("IntValue")
	stat.Name = "Coins"
	stat.Value = 0
	stat.Parent = folder
	folder.Parent = player
	s.stat = stat
	load(player, s)
end

local function onPlayerRemoving(player: Player)
	local s = states[player]
	if not s then
		return
	end
	s.left = true
	activeSaves += 1 -- keep BindToClose waiting while the load finishes
	while not s.loadDone do
		task.wait(0.1)
	end
	activeSaves -= 1
	save(player, s)
	states[player] = nil
end

function Coins.start()
	if started then
		return
	end
	started = true

	Players.PlayerAdded:Connect(onPlayerAdded)
	Players.PlayerRemoving:Connect(onPlayerRemoving)
	for _, player in Players:GetPlayers() do
		task.spawn(onPlayerAdded, player)
	end

	task.spawn(function()
		while true do
			task.wait(AUTOSAVE_S)
			for player, s in states do
				if s.loadDone and not s.left then
					task.spawn(save, player, s)
				end
			end
		end
	end)

	game:BindToClose(function()
		local closing = 0
		for player, s in states do
			closing += 1
			task.spawn(function()
				while not s.loadDone do
					task.wait(0.1)
				end
				save(player, s)
				closing -= 1
			end)
		end
		local deadline = os.clock() + CLOSE_WAIT_S
		while (closing > 0 or activeSaves > 0) and os.clock() < deadline do
			task.wait(0.2)
		end
	end)
end

return Coins
