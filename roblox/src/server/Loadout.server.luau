-- Every player spawns with a Pistol in hand; the chest adds guns through LoadoutApi.grant
-- (called from Chest.server.luau, where the roll is decided, so no client is trusted).
-- Dying clears every gun and the next spawn starts with a Pistol again.

local Players = game:GetService("Players")

local LoadoutApi = require(script.Parent.LoadoutApi)

Players.PlayerAdded:Connect(LoadoutApi.watch)
for _, player in Players:GetPlayers() do
	LoadoutApi.watch(player)
end
