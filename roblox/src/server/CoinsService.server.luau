--!strict
-- Starts the coin service: leaderstats, loading, and saving on leave, every 60 s and
-- on server shutdown. Other server scripts require the Coins module directly.

local Coins = require(script.Parent:WaitForChild("Coins"))

Coins.start()
