-- Checks the gun sound ids: every key the client references exists in SoundIds, every
-- non-empty id has the form rbxassetid://<digits>, and the client helper treats a
-- missing or empty key as "no sound" (it cannot be loaded under Lune, which has no
-- Roblox services, so its lookup is checked from its source).

local fs = require("@lune/fs")
local SoundIds = require("../src/shared/SoundIds")
local Guns = require("../src/shared/Guns")

local CLIENT_FILES = { "GunClient.client.luau", "GunHud.client.luau", "GunFx.luau" }

local function referencedKeys(): { [string]: string }
	local keys: { [string]: string } = {}
	for _, id in Guns.ORDER do
		local s = Guns[id].sounds
		for _, field in { "shot", "reload", "empty", "equip" } do
			keys[s[field]] = "Guns." .. id .. ".sounds." .. field
		end
	end
	for _, file in CLIENT_FILES do
		local src = fs.readFile("src/client/" .. file)
		for _, call in { "play2D", "play3D", "loop" } do
			for key in string.gmatch(src, "GunSound%." .. call .. '%("([%w_]+)"') do
				keys[key] = file .. " " .. call
			end
		end
	end
	return keys
end

return function(t)
	local describe, it, expect = t.describe, t.it, t.expect

	describe("SoundIds", function()
		it("has every key the client references", function()
			local n = 0
			for key, where in referencedKeys() do
				n += 1
				if type(SoundIds[key]) ~= "string" then
					error("missing key " .. key .. " (" .. where .. ")")
				end
			end
			expect(n >= 20).toBe(true)
		end)

		it("has the 25 notes keys and no others", function()
			local n = 0
			for _ in SoundIds do
				n += 1
			end
			expect(n).toBe(25)
		end)

		it("uses the form rbxassetid://<digits> or an empty string", function()
			for key, id in SoundIds do
				if id ~= "" and string.match(id, "^rbxassetid://%d+$") == nil then
					error("bad id for " .. key .. ": " .. id)
				end
			end
		end)

		it("is silent without error for a missing key (helper lookup)", function()
			expect(SoundIds["no_such_sound"]).toBe(nil)
			local src = fs.readFile("src/client/GunSound.luau")
			expect(string.find(src, 'v == nil or v == ""', 1, true) ~= nil).toBe(true)
			expect(string.find(src, "if not id then", 1, true) ~= nil).toBe(true)
		end)
	end)
end
