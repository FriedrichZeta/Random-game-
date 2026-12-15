--!strict
-- Delivery jobs (plan Task 6).
--
-- * Remotes.TakeParcel at the depot (within DEPOT_REACH studs, alive, no parcel yet)
--   starts a job to a drop at least job.minM (120) m away (Delivery.pickDrop).
-- * Arriving within job.reachStuds (15) of the drop, in a car or on foot, pays
--   Economy.deliveryPay(metres). Every friend who rode in the job holder's car for
--   most of the trip (Delivery.rideEarned, job.rideShare 60%) gets
--   job.passengerShare (50%) of it on top (co-op bonus, not taken from the pay).
-- * Arriving sooner than Delivery.minTripS (the straight line at the car's top
--   speed, x0.6) is refused and the job cancelled: positions come from the client,
--   so this stops a teleport loop.
-- * A job lasts job.limitS (4 min); then it is cancelled with a toast.
-- * The job survives death; it ends when the player leaves.
--
-- Remotes.Job (server -> client): (state, target, endsAt) as in Remotes. The same
-- is mirrored on the player as attributes JobState, JobTarget, JobEndsAt, so a
-- client that starts late still knows the job.

local HttpService = game:GetService("HttpService")
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local ServerScriptService = game:GetService("ServerScriptService")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Balance = require(Shared:WaitForChild("Balance"))
local Delivery = require(Shared:WaitForChild("Logic"):WaitForChild("Delivery"))
local Economy = require(Shared:WaitForChild("Logic"):WaitForChild("Economy"))
local Remotes = require(Shared:WaitForChild("Remotes"))
local Coins = require(ServerScriptService:WaitForChild("Server"):WaitForChild("Coins"))

local DEPOT_REACH = 20 -- the client shows TAKE within 15; a little slack for lag
local CHECK_S = 0.25
local TAKE_COOLDOWN = 1

local cityData = workspace:WaitForChild("CityData")

local depot: Vector3
do
	local v = cityData:GetAttribute("depot")
	while typeof(v) ~= "Vector3" do
		task.wait(0.5)
		v = cityData:GetAttribute("depot")
	end
	depot = v :: Vector3
end

local drops: { Vector3 } = {}
do
	local raw = cityData:GetAttribute("drops")
	while type(raw) ~= "string" do
		task.wait(0.5)
		raw = cityData:GetAttribute("drops")
	end
	local ok, decoded = pcall(function()
		return HttpService:JSONDecode(raw :: string)
	end)
	if ok and type(decoded) == "table" then
		for _, p in decoded do
			table.insert(drops, Vector3.new(p.x, p.y, p.z))
		end
	end
	if #drops == 0 then
		warn("[Deliveries] no drop points in CityData; no deliveries")
	end
end

local function plain(v: Vector3)
	return { x = v.X, y = v.Y, z = v.Z }
end

type Job = {
	drop: Vector3,
	meters: number,
	startedAt: number,
	endsAt: number,
	ride: { [Player]: number }, -- seconds each friend sat in the job holder's car
}

local jobs: { [Player]: Job } = {}
local lastTake: { [Player]: number } = {}
local rng = Random.new()

local function send(player: Player, state: string, target: Vector3?, endsAt: number?)
	player:SetAttribute("JobState", state)
	player:SetAttribute("JobTarget", target)
	player:SetAttribute("JobEndsAt", endsAt)
	Remotes.Job:FireClient(player, state, target, endsAt)
end

local function toPickup(player: Player)
	jobs[player] = nil
	send(player, "pickup", depot, nil)
end

local function rootOf(player: Player): (Humanoid?, BasePart?)
	local char = player.Character
	local hum = char and char:FindFirstChildOfClass("Humanoid")
	local root = char and char:FindFirstChild("HumanoidRootPart") :: BasePart?
	if not hum or not root or hum.Health <= 0 then
		return nil, nil
	end
	return hum, root
end

local function flat(a: Vector3, b: Vector3): number
	return Vector2.new(a.X - b.X, a.Z - b.Z).Magnitude
end

local function fmtTime(s: number): string
	s = math.max(0, math.floor(s))
	return string.format("%d:%02d", s // 60, s % 60)
end

Remotes.TakeParcel.OnServerEvent:Connect(function(player: Player)
	local now = os.clock()
	if now - (lastTake[player] or -math.huge) < TAKE_COOLDOWN then
		return
	end
	lastTake[player] = now
	if jobs[player] or #drops == 0 then
		return
	end
	local _, root = rootOf(player)
	if not root or flat(root.Position, depot) > DEPOT_REACH then
		return
	end
	local list = {}
	for _, d in drops do
		table.insert(list, plain(d))
	end
	local idx, meters = Delivery.pickDrop(list, plain(depot), function()
		return rng:NextNumber()
	end, Balance)
	local job: Job = {
		drop = drops[idx],
		meters = meters,
		startedAt = now,
		endsAt = workspace:GetServerTimeNow() + Balance.job.limitS,
		ride = {},
	}
	jobs[player] = job
	send(player, "dropoff", job.drop, job.endsAt)
	Remotes.Toast:FireClient(
		player,
		"Parcel",
		string.format(
			"Take it to the blue marker: %d m, %s to go. Pays %d.",
			math.floor(meters + 0.5),
			fmtTime(Balance.job.limitS),
			Economy.deliveryPay(meters, Balance)
		),
		4
	)
end)

-- Players riding in the same car as `player` (not `player`).
local function ridersWith(player: Player, hum: Humanoid): { Player }
	local out: { Player } = {}
	local seat = hum.SeatPart
	local car = seat and seat.Parent
	if not car or not car:IsA("Model") or car:GetAttribute("Car") ~= true then
		return out
	end
	for _, d in car:GetChildren() do
		if d:IsA("Seat") or d:IsA("VehicleSeat") then
			local occ = d.Occupant
			local other = occ and Players:GetPlayerFromCharacter(occ.Parent)
			if other and other ~= player then
				table.insert(out, other)
			end
		end
	end
	return out
end

local function deliver(player: Player, job: Job, now: number)
	local pay = Economy.deliveryPay(job.meters, Balance)
	Coins.add(player, pay, "delivery")
	Remotes.Toast:FireClient(player, "Delivered", string.format("+%d coins. Back to the depot for another.", pay), 3)
	local bonus = Delivery.passengerBonus(pay, Balance)
	local trip = now - job.startedAt
	if bonus > 0 then
		for friend, seated in job.ride do
			if friend.Parent ~= Players or not Delivery.rideEarned(seated, trip, Balance) then
				continue
			end
			Coins.add(friend, bonus, "delivery bonus")
			Remotes.Toast:FireClient(
				friend,
				"Ride-along bonus",
				string.format("+%d coins for helping %s deliver.", bonus, player.DisplayName),
				3
			)
		end
	end
	toPickup(player)
end

task.spawn(function()
	local last = os.clock()
	while true do
		task.wait(CHECK_S)
		local now = os.clock()
		local dt = math.min(now - last, 1)
		last = now
		for player, job in jobs do
			if player.Parent ~= Players then
				jobs[player] = nil
				continue
			end
			if Delivery.expired(job.startedAt, now, Balance) then
				Remotes.Toast:FireClient(player, "Too late", "The parcel job ran out of time. Get a new one at the depot.", 4)
				toPickup(player)
				continue
			end
			local hum, root = rootOf(player)
			if hum then
				for _, friend in ridersWith(player, hum) do
					job.ride[friend] = (job.ride[friend] or 0) + dt
				end
			end
			if hum and root and Delivery.arrived(plain(root.Position), plain(job.drop), Balance) then
				if Delivery.tooQuick(job.startedAt, now, job.meters, Balance) then
					warn(string.format("[Deliveries] %s arrived too fast; job refused", player.Name))
					Remotes.Toast:FireClient(player, "Delivery refused", "That was too fast. Get a new parcel at the depot.", 4)
					toPickup(player)
				else
					deliver(player, job, now)
				end
			end
		end
	end
end)

local function onPlayer(player: Player)
	if not jobs[player] then
		toPickup(player)
	end
end
Players.PlayerAdded:Connect(onPlayer)
for _, p in Players:GetPlayers() do
	task.spawn(onPlayer, p)
end
Players.PlayerRemoving:Connect(function(player)
	jobs[player] = nil
	lastTake[player] = nil
end)
