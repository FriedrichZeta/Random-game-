--!strict
-- Game sounds (docs/superpowers/specs/2026-12-15-rpg-sound.md).
local fs = require("@lune/fs")
local SoundConfig = require("../src/shared/Logic/SoundConfig")
local Weapons = require("../src/shared/Logic/Weapons")
local Skills = require("../src/shared/Logic/Skills")
local TownLayout = require("../src/shared/Logic/TownLayout")

local SOURCE = "src/shared/Logic/SoundConfig.luau"
local ASSETS = "assets/sfx"

return function(t)
	local describe, it, expect = t.describe, t.it, t.expect

	describe("SoundConfig", function()
		it("has exactly one entry per file in assets/sfx", function()
			local files = {}
			for _, f in fs.readDir(ASSETS) do
				local name = string.match(f, "^(.+)%.mp3$")
				expect(name ~= nil).toBe(true)
				files[name :: string] = true
			end
			for name in files do
				expect(SoundConfig.get(name) ~= nil).toBe(true)
			end
			for _, name in SoundConfig.names() do
				expect(files[name] == true).toBe(true)
			end
			expect(#SoundConfig.names()).toBe(20)
		end)

		it("keeps each entry on one line in the form upload_sfx.sh rewrites", function()
			local text = fs.readFile(SOURCE)
			for _, name in SoundConfig.names() do
				local _, n = string.gsub(text, "\n\t" .. name .. " = { id = %d+, ", "")
				expect(n).toBe(1)
			end
		end)

		it("skips a sound with id 0 (before the upload) and gives an asset url once it has one", function()
			for _, name in SoundConfig.names() do
				local id = (SoundConfig.get(name) :: SoundConfig.Sound).id
				expect(id >= 0 and id == math.floor(id)).toBe(true)
				expect(SoundConfig.assetId(name) == nil).toBe(id == 0)
			end
		end)

		it("turns a real id into an asset url and skips bad ones", function()
			local s = SoundConfig.get("ui_click") :: SoundConfig.Sound
			local old = s.id
			s.id = 1234567890123
			expect(SoundConfig.assetId("ui_click")).toBe("rbxassetid://1234567890123")
			s.id = -5
			expect(SoundConfig.assetId("ui_click")).toBe(nil)
			s.id = 1.5
			expect(SoundConfig.assetId("ui_click")).toBe(nil)
			s.id = old
			expect(SoundConfig.assetId("no_such_sound")).toBe(nil)
		end)

		it("has sane settings for every sound", function()
			for _, name in SoundConfig.names() do
				local s = SoundConfig.get(name) :: SoundConfig.Sound
				expect(s.volume).toBeBetween(0.05, 1)
				expect(s.vary).toBeBetween(0, 0.2)
				expect(s.voices >= 1 and s.voices <= 8 and s.voices == math.floor(s.voices)).toBe(true)
				expect(s.loop).toBe(string.sub(name, 1, 9) == "ambience_")
				if s.spatial then
					expect(s.range).toBeBetween(SoundConfig.MIN_DISTANCE + 10, 200)
				end
				if s.loop then
					expect(s.voices).toBe(1)
					expect(s.spatial).toBe(false)
				end
			end
		end)

		it("varies pitch only within each sound's range", function()
			expect(SoundConfig.speed("sword_swing", 0)).toBeNear(0.92, 1e-9)
			expect(SoundConfig.speed("sword_swing", 0.5)).toBeNear(1, 1e-9)
			expect(SoundConfig.speed("sword_swing", 1)).toBeNear(1.08, 1e-9)
			expect(SoundConfig.speed("level_up", 0.9)).toBe(1)
			expect(SoundConfig.speed("nope", 0.9)).toBe(1)
		end)

		it("has a swing and a hit for every weapon", function()
			for _, id in Weapons.ORDER do
				expect(SoundConfig.get(SoundConfig.swing(id)) ~= nil).toBe(true)
				expect(SoundConfig.get(SoundConfig.hit(id)) ~= nil).toBe(true)
			end
			expect(SoundConfig.swing("Axe")).toBe("axe_swing")
			expect(SoundConfig.hit("Dagger")).toBe("sword_hit")
			expect(SoundConfig.swing(nil)).toBe("sword_swing")
		end)

		it("has a sound for every skill", function()
			local n = 0
			for _, s in Skills.LIST do
				local name = SoundConfig.skill(s.id)
				expect(name ~= nil and SoundConfig.get(name :: string) ~= nil).toBe(true)
				n += 1
			end
			expect(n).toBe(3)
			expect(SoundConfig.skill("Nope")).toBe(nil)
		end)

		it("picks the town bed inside the walls and the arena bed outside, with no flicker at the edge", function()
			local r = TownLayout.RECT
			local midX, midZ = (r.x1 + r.x2) / 2, (r.z1 + r.z2) / 2
			expect(SoundConfig.zone(midX, midZ, r, nil)).toBe("town")
			expect(SoundConfig.zone(midX, r.z1 - 20, r, "town")).toBe("arena")
			-- two studs past the wall: still town if you were in town, still arena if you were outside
			expect(SoundConfig.zone(midX, r.z1 - 2, r, "town")).toBe("town")
			expect(SoundConfig.zone(midX, r.z1 - 2, r, "arena")).toBe("arena")
			expect(SoundConfig.bed("town")).toBe("ambience_town")
			expect(SoundConfig.bed("arena")).toBe("ambience_arena")
		end)
	end)
end
