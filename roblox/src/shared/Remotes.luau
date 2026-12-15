--!strict
-- RemoteEvents shared by server and client, in a ReplicatedStorage.Remotes folder.
-- On the server, requiring this creates the folder and every event (once). On the
-- client it waits for them. Use: `Remotes.Toast:FireClient(player, title, body, s)`.
--
-- Events:
--   Toast (server -> client): (title: string, body: string, seconds: number)
--   Fire (client -> server): (gunId: string, origin: Vector3, aimPoint: Vector3)
--   Reload (client -> server): (gunId: string?) reloads the equipped gun
--   Tracer (server -> other clients): (gunId: string, from: Vector3, to: Vector3,
--       normal: Vector3?, hit: Instance?) another player's (or a cop's, gunId
--       "pistol") shot: from the muzzle to where it ended; normal and hit when it hit
--       something
--   Hit (server -> shooter): (isHead: boolean) the shot hit someone (crosshair flash)
--   SpawnCar (client -> server): () a car at the car point within 20 studs; one per
--       player, a new one replaces the old
--   EnterCar (client -> server): () sit in the nearest car's free seat (driver first)
--   TakeParcel (client -> server): () take a delivery job at the depot
--   Job (server -> client): (state: "none" | "pickup" | "dropoff", target: Vector3?,
--       endsAt: number?) the delivery target; endsAt is the deadline in server time
--       (workspace:GetServerTimeNow()) while carrying a parcel

local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")

local NAMES = { "Toast", "Fire", "Reload", "Tracer", "Hit", "SpawnCar", "EnterCar", "TakeParcel", "Job" }

local Remotes = {} :: { [string]: RemoteEvent }

if RunService:IsServer() then
	local folder = ReplicatedStorage:FindFirstChild("Remotes")
	if not folder then
		folder = Instance.new("Folder")
		folder.Name = "Remotes"
		folder.Parent = ReplicatedStorage
	end
	for _, name in NAMES do
		local ev = folder:FindFirstChild(name)
		if not ev then
			ev = Instance.new("RemoteEvent")
			ev.Name = name
			ev.Parent = folder
		end
		Remotes[name] = ev :: RemoteEvent
	end
else
	local folder = ReplicatedStorage:WaitForChild("Remotes")
	for _, name in NAMES do
		Remotes[name] = folder:WaitForChild(name) :: RemoteEvent
	end
end

return Remotes
