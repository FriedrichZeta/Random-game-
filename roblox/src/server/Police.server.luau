--!strict
-- Police, Busted and Wasted (plan Task 7).
--
-- * One wanted level for the server (Logic/Wanted), published as the
--   ReplicatedStorage attribute "Stars" (0..5) for the HUD. Crime "kill" adds
--   heatKill; "copKill" adds heatCop and takes it to at least copKillMin. The player
--   who did it is "wanted": cars and officers go after the nearest wanted player.
--   With no wanted player left in the server (they left), nobody is chased: the
--   police drive off and the level decays on its own.
-- * Ticked every 0.5 s: `seen` when a cop (a police car or an officer) is within
--   police.seenR (150) studs of a player with a clear line. Unseen for 10 s, the
--   level decays. No players: reset.
-- * Cars (CopAI): 1 to 2 stars, one car; from 3 stars, stars - 1 cars (at most
--   police.maxCars, 3, manned; crewless wrecks don't count, but there are never
--   more than police.hardCars, 5, in all) of two officers each, at most footMax (6)
--   on foot. A new car
--   comes from a road out of the players' sight, 200 to 450 studs away. Extra cars
--   pick their officers up and drive off when the level falls.
-- * Busted: at 1 to 2 stars, a cop within police.bustR (6) studs of a wanted
--   player on foot (or the police car within 10) for 2 s. Fine Economy.bustedFine, back to
--   the city centre, the level resets, a "BUSTED" card.
-- * Wasted: a wanted player dying while stars > 0 loses Economy.wastedLoss, gets a
--   "WASTED" card and respawns at the city centre. If they were the last wanted
--   player alive, the level resets (no chase waiting at the respawn). Deaths at
--   0 stars cost nothing.

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local ServerScriptService = game:GetService("ServerScriptService")
local ServerStorage = game:GetService("ServerStorage")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Balance = require(Shared:WaitForChild("Balance"))
local Remotes = require(Shared:WaitForChild("Remotes"))
local Logic = Shared:WaitForChild("Logic")
local Wanted = require(Logic:WaitForChild("Wanted"))
local Economy = require(Logic:WaitForChild("Economy"))
local RoadRoute = require(Logic:WaitForChild("RoadRoute"))
local Server = ServerScriptService:WaitForChild("Server")
local Coins = require(Server:WaitForChild("Coins"))

local C = Balance.crime
local P = Balance.police
local TICK = 0.5
local CAR_BUST_R = 10 -- studs from the police car's centre (half its length + a bit)
local SPAWN_GAP = 3 -- s between new police cars
local CARD_S = 3.5 -- fade in 0.3 + hold 2.6 + fade out 0.6 (look notes 7.5)

-- Townsfolk must be listening before cops are registered with it
local RegisterNpc = ServerStorage:WaitForChild("RegisterNpc") :: BindableEvent
while RegisterNpc:GetAttribute("Ready") ~= true do
	RegisterNpc:GetAttributeChangedSignal("Ready"):Wait()
end
local Crime = ServerStorage:WaitForChild("Crime") :: BindableEvent
workspace:WaitForChild("City")
local cityData = workspace:WaitForChild("CityData")

local CopAI = require(Server:WaitForChild("CopAI"))

local W = Wanted.new(Balance)
local stars = 0
local wantedBy: { [Player]: boolean } = {} -- players who committed a crime this chase
local bustT: { [Player]: number } = {}
local warnedAt: { [Player]: number } = {}
local toCentre: { [Player]: boolean } = {}
local lastSpawn = -math.huge
local lines = RoadRoute.lines(Balance.city)

ReplicatedStorage:SetAttribute("Stars", 0)

local function centre(): Vector3
	local c = cityData:GetAttribute("centre")
	return if typeof(c) == "Vector3" then c else Vector3.zero
end

local function commas(n: number): string
	local s = tostring(math.floor(math.abs(n)))
	local out = s:reverse():gsub("(%d%d%d)", "%1,"):reverse()
	if out:sub(1, 1) == "," then
		out = out:sub(2)
	end
	return out
end

local function toastAll(title: string, body: string, seconds: number)
	Remotes.Toast:FireAllClients(title, body, seconds)
end

local function alive(player: Player): (Model?, Humanoid?, BasePart?)
	local char = player.Character
	if not char then
		return nil, nil, nil
	end
	local hum = char:FindFirstChildOfClass("Humanoid")
	local root = char:FindFirstChild("HumanoidRootPart") :: BasePart?
	if not hum or hum.Health <= 0 or not root then
		return nil, nil, nil
	end
	return char, hum, root
end

---------------------------------------------------------------------------
-- Targets

local function anyWantedAlive(): boolean
	for p in wantedBy do
		if p.Parent == Players and alive(p) then
			return true
		end
	end
	return false
end

-- The nearest wanted player to pos. Nil when no wanted player is left in the
-- server: the police then drive off and the level decays on its own. A friend who
-- committed no crime is never chased.
local function target(pos: Vector3): (Player?, Model?, BasePart?)
	local best: Player?, bestChar: Model?, bestRoot: BasePart? = nil, nil, nil
	local bestD = math.huge
	for _, p in Players:GetPlayers() do
		if not wantedBy[p] then
			continue
		end
		local char, _, root = alive(p)
		if char and root then
			local d = (root.Position - pos).Magnitude
			if d < bestD then
				best, bestChar, bestRoot, bestD = p, char, root, d
			end
		end
	end
	return best, bestChar, bestRoot
end

CopAI.init({
	stars = function()
		return stars
	end,
	target = target,
})

---------------------------------------------------------------------------
-- Level changes

local function publish()
	local was = stars
	stars = Wanted.stars(W)
	ReplicatedStorage:SetAttribute("Stars", stars)
	if stars == was then
		return
	end
	local row = string.rep("★", stars)
	if was == 0 and stars > 0 then
		toastAll("The police are after you!", row, 2.5)
	elseif stars > was then
		toastAll("Wanted level " .. stars, row, 2.5)
	elseif stars == 0 then
		toastAll("You lost the police", "Wanted level cleared", 2.6)
	end
	if stars == 0 then
		table.clear(wantedBy)
	end
end

local function reset()
	Wanted.reset(W)
	table.clear(wantedBy)
	table.clear(bustT)
	stars = 0
	ReplicatedStorage:SetAttribute("Stars", 0)
	for _, car in table.clone(CopAI.cars) do
		CopAI.leave(car)
	end
end

Crime.Event:Connect(function(player: any, kind: any, _pos: any)
	if typeof(player) ~= "Instance" or not player:IsA("Player") or player.Parent ~= Players then
		return
	end
	if kind == "kill" then
		Wanted.add(W, C.heatKill)
	elseif kind == "copKill" then
		Wanted.add(W, C.heatCop, C.copKillMin)
	else
		return
	end
	wantedBy[player] = true
	publish()
end)

---------------------------------------------------------------------------
-- Sending cars

local function playerRoots(): { BasePart }
	local out = {}
	for _, p in Players:GetPlayers() do
		local _, _, root = alive(p)
		if root then
			table.insert(out, root)
		end
	end
	return out
end

-- A lane spot on an intersection 200 to 450 studs from `near`, out of every
-- player's sight and clear of other cars, facing toward `near`.
local function spawnSpot(near: Vector3): CFrame?
	local roots = playerRoots()
	local carsFolder = workspace:FindFirstChild("Cars")
	local policeFolder = workspace:FindFirstChild("PoliceCars")
	local overlap = OverlapParams.new()
	overlap.FilterType = Enum.RaycastFilterType.Include
	local inc = {}
	for _, f in { carsFolder, policeFolder } do
		if f then
			table.insert(inc, f)
		end
	end
	overlap.FilterDescendantsInstances = inc
	local candidates: { { cf: CFrame, hidden: boolean, d: number } } = {}
	for _, x in lines do
		for _, z in lines do
			local node = Vector3.new(x, 0, z)
			local d = (Vector3.new(near.X, 0, near.Z) - node).Magnitude
			if d >= 200 and d <= 450 then
				-- start on the lane heading toward the target along the longer axis
				local dx, dz = near.X - x, near.Z - z
				local dir = if math.abs(dx) >= math.abs(dz)
					then Vector3.new(math.sign(dx), 0, 0)
					else Vector3.new(0, 0, math.sign(dz))
				local right = Vector3.new(-dir.Z, 0, dir.X)
				local pos = node + dir * 26 + right * 7
				local cf = CFrame.lookAt(pos, pos + dir)
				local blocked = #workspace:GetPartBoundsInBox(cf * CFrame.new(0, 3.5, 0), Vector3.new(10, 6, 20), overlap) > 0
				if not blocked then
					local hidden = true
					for _, r in roots do
						local eye = r.Position + Vector3.new(0, 1.5, 0)
						if (eye - pos).Magnitude < 400 and CopAI.lineClear(eye, pos + Vector3.new(0, 4, 0)) then
							hidden = false
							break
						end
					end
					table.insert(candidates, { cf = cf, hidden = hidden, d = d })
				end
			end
		end
	end
	local pick = nil
	for _, c in candidates do
		if c.hidden and (not pick or c.d < pick.d) then
			pick = c
		end
	end
	if not pick then
		for _, c in candidates do
			if not pick or c.d > pick.d then
				pick = c
			end
		end
	end
	return if pick then pick.cf else nil
end

local function manageCars(now: number)
	local want = Wanted.force(stars, Balance)
	local active = {}
	for _, car in CopAI.cars do
		if car.state ~= "leave" and CopAI.manned(car) then
			table.insert(active, car)
		end
	end
	-- too many: the farthest ones go home
	if #active > want then
		local _, _, root = target(Vector3.zero)
		table.sort(active, function(a, b)
			if not root then
				return false
			end
			return (a.base.Position - root.Position).Magnitude < (b.base.Position - root.Position).Magnitude
		end)
		for i = want + 1, #active do
			CopAI.leave(active[i])
		end
		return
	end
	local manned, total = 0, 0
	for _, car in CopAI.cars do
		if not car.dead then
			total += 1
			if CopAI.manned(car) then
				manned += 1
			end
		end
	end
	if Wanted.canSpawnCar(#active, want, manned, total, Balance) and now - lastSpawn >= SPAWN_GAP then
		local _, _, root = target(Vector3.zero)
		if root then
			local cf = spawnSpot(root.Position)
			if cf then
				lastSpawn = now
				CopAI.spawnCar(cf)
			end
		end
	end
end

---------------------------------------------------------------------------
-- Seen, Busted

local function copEyes(): { Vector3 }
	local eyes = {}
	for _, cop in CopAI.cops do
		if not cop.dead and cop.state ~= "return" then
			table.insert(eyes, cop.head.Position)
		end
	end
	for _, car in CopAI.cars do
		if not car.dead and CopAI.manned(car) and car.state ~= "leave" then
			table.insert(eyes, car.base.Position + Vector3.new(0, 4, 0))
		end
	end
	return eyes
end

local function seenNow(): boolean
	local eyes = copEyes()
	for _, p in Players:GetPlayers() do
		local _, _, root = alive(p)
		if root then
			local at = root.Position + Vector3.new(0, 1.5, 0)
			for _, eye in eyes do
				if (eye - at).Magnitude <= P.seenR and CopAI.lineClear(eye, at) then
					return true
				end
			end
		end
	end
	return false
end

local function bust(player: Player)
	local char, hum, root = alive(player)
	if not char or not hum or not root or not wantedBy[player] then
		return
	end
	local fine = Economy.bustedFine(Coins.get(player), stars, Balance)
	if fine > 0 then
		Coins.add(player, -fine, "busted")
	end
	-- (only players on foot are busted) released in the city centre
	local spot = centre() + Vector3.new(math.random(-6, 6), 4, math.random(-6, 6))
	task.defer(function()
		if char.Parent then
			char:PivotTo(CFrame.new(spot))
			root.AssemblyLinearVelocity = Vector3.zero
		end
	end)
	Remotes.Toast:FireClient(player, "BUSTED", "Fine: " .. commas(fine) .. " coins", CARD_S)
	for _, p in Players:GetPlayers() do
		if p ~= player then
			Remotes.Toast:FireClient(p, "Busted", player.DisplayName .. " was arrested. Wanted level cleared", 2.6)
		end
	end
	reset()
end

local function bustCheck()
	for _, p in Players:GetPlayers() do
		local char, hum, root = alive(p)
		local near = false
		-- only a player who committed a crime this chase is arrested
		if wantedBy[p] and char and hum and root and hum.SeatPart == nil then
			for _, cop in CopAI.cops do
				if not cop.dead and cop.state ~= "return" and (cop.root.Position - root.Position).Magnitude <= P.bustR then
					near = true
					break
				end
			end
			if not near then
				for _, car in CopAI.cars do
					if not car.dead and CopAI.manned(car) and car.state ~= "leave" then
						local d = car.base.Position - root.Position
						if Vector3.new(d.X, 0, d.Z).Magnitude <= CAR_BUST_R then
							near = true
							break
						end
					end
				end
			end
		end
		local t, busted = Wanted.bustStep(bustT[p] or 0, TICK, near, stars, Balance)
		if t > 0 and (bustT[p] or 0) == 0 then
			local now = os.clock()
			if now - (warnedAt[p] or -math.huge) > 5 then
				warnedAt[p] = now
				Remotes.Toast:FireClient(p, "POLICE! STOP!", "You are being arrested", 2)
			end
		end
		bustT[p] = t
		if busted then
			bust(p)
			return -- the level reset: nobody else is busted this tick
		end
	end
end

---------------------------------------------------------------------------
-- Wasted, respawn at the centre

local function onDied(player: Player)
	-- only a wanted player (one who committed a crime this chase) is Wasted; a friend
	-- caught by a stray shot respawns as normal, free
	if stars <= 0 or player.Parent ~= Players or not wantedBy[player] then
		return
	end
	local loss = Economy.wastedLoss(Coins.get(player), Balance)
	if loss > 0 then
		Coins.add(player, -loss, "wasted")
	end
	toCentre[player] = true
	Remotes.Toast:FireClient(player, "WASTED", "-" .. commas(loss) .. " coins", CARD_S)
	wantedBy[player] = nil
	bustT[player] = nil
	if not anyWantedAlive() then
		reset()
	end
end

-- characters already hooked (weak keys): CharacterAdded and the startup scan can
-- both hand over the same character, and Died must be hooked (and charged) once
local hooked: { [Model]: boolean } = setmetatable({}, { __mode = "k" }) :: any

local function onCharacter(player: Player, char: Model)
	if hooked[char] then
		return
	end
	hooked[char] = true
	local hum = char:WaitForChild("Humanoid", 10) :: Humanoid?
	if not hum then
		return
	end
	local done = false
	hum.Died:Connect(function()
		if done then
			return
		end
		done = true
		onDied(player)
	end)
	if toCentre[player] then
		toCentre[player] = nil
		local root = char:WaitForChild("HumanoidRootPart", 10) :: BasePart?
		if root then
			task.wait(0.1) -- after the spawn pad has placed the character
			if char.Parent then
				char:PivotTo(CFrame.new(centre() + Vector3.new(math.random(-6, 6), 4, math.random(-6, 6))))
			end
		end
	end
end

local function onPlayer(player: Player)
	player.CharacterAdded:Connect(function(char)
		onCharacter(player, char)
	end)
	if player.Character then
		task.spawn(onCharacter, player, player.Character)
	end
end
Players.PlayerAdded:Connect(onPlayer)
for _, p in Players:GetPlayers() do
	task.spawn(onPlayer, p)
end

Players.PlayerRemoving:Connect(function(player)
	wantedBy[player] = nil
	bustT[player] = nil
	warnedAt[player] = nil
	toCentre[player] = nil
	if #Players:GetPlayers() <= 1 then
		reset()
		CopAI.clear()
	end
end)

---------------------------------------------------------------------------
-- Main tick

task.spawn(function()
	while true do
		task.wait(TICK)
		local ok, e = pcall(function()
			if #Players:GetPlayers() == 0 then
				if Wanted.heat(W) > 0 or #CopAI.cars > 0 then
					reset()
					CopAI.clear()
				end
				return
			end
			Wanted.tick(W, TICK, stars > 0 and seenNow())
			publish()
			manageCars(os.clock())
			if stars > 0 then
				bustCheck()
			end
		end)
		if not ok then
			warn("[Police] " .. tostring(e))
		end
	end
end)
