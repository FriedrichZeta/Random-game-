--!strict
-- The low-poly palette (docs/superpowers/specs/2026-12-15-rpg-lowpoly-style.md, 1.1). Pure data: every part
-- colour in the map, the rigs, the weapons, the loot and the HUD is one of the 30 colours in C, exactly (no
-- jitter); LIGHT holds the lighting-only colours, never used on a part. Colours are { r, g, b } for
-- Color3.fromRGB. Looking up a name that is not here is an error, so a typo fails the specs instead of
-- painting a part black.
--
-- Logic modules load it with
--   local Palette = if script then require(script.Parent.Palette) else (require :: any)("./Palette")
-- (an Instance require in Roblox, a path require under Lune).

local Palette = {}

-- In the guide's order (1 to 30).
Palette.NAMES = {
	"PATH", "SAND", "GRASS_LOW", "GRASS_MID", "GRASS_HIGH", "LEAF", "LEAF_DARK", "SNOW", "STONE_LIGHT", "STONE",
	"STONE_DARK", "PLASTER", "WOOD_LIGHT", "WOOD", "WOOD_DARK", "ROOF_RED", "SLATE_BLUE", "WATER", "FIRE",
	"EMBER", "IRON", "STEEL", "GOLD", "CLOTH_RED", "CLOTH_CREAM", "SKIN_LIGHT", "SKIN_MID", "SKIN_DARK",
	"HAIR_BROWN", "INK",
}

Palette.C = {
	PATH = { 206, 174, 128 }, -- road and camp dirt (Terrain Mud)
	SAND = { 232, 214, 166 }, -- lake shore, yard floor, straw, spawn pads
	GRASS_LOW = { 112, 164, 82 }, -- low meadow (Terrain Grass)
	GRASS_MID = { 138, 180, 86 }, -- mid ground, oak top crowns, flower bases, EXP bar
	GRASS_HIGH = { 178, 186, 100 }, -- hills and road verges, birch leaves
	LEAF = { 84, 144, 72 }, -- oak crowns, upper pine tier, meadow bushes
	LEAF_DARK = { 58, 112, 74 }, -- pine cones, forest bushes, archer cloth, RUN button
	SNOW = { 242, 244, 248 }, -- peaks, white hair and beards
	STONE_LIGHT = { 190, 184, 172 }, -- copings, merlons, yard roads, kerbs, top rocks
	STONE = { 148, 144, 140 }, -- walls, rocks, cliffs
	STONE_DARK = { 100, 100, 106 }, -- plinths, pit floors, big rock bases, chimneys
	PLASTER = { 238, 226, 200 }, -- house walls, birch bark
	WOOD_LIGHT = { 196, 148, 96 }, -- planks, crates, sign boards, rails, decks
	WOOD = { 146, 98, 62 }, -- trunks, posts, barrels, handles, leather armour
	WOOD_DARK = { 94, 64, 46 }, -- beams, doors, leather, pine trunks, boots
	ROOF_RED = { 194, 94, 70 }, -- roofs, tower cones, autumn oaks, POTION button
	SLATE_BLUE = { 84, 98, 128 }, -- slate roofs, bandit tunics, the elder's robe, DODGE button
	WATER = { 84, 168, 196 }, -- Terrain water, well water, mana bar
	FIRE = { 255, 176, 72 }, -- flames, lanterns, windows (Neon only)
	EMBER = { 255, 98, 50 }, -- coals, pit glow, enemy eyes and visor (Neon only), warnings
	IRON = { 72, 76, 86 }, -- dark metal
	STEEL = { 200, 208, 218 }, -- blades, pauldrons, spear heads
	GOLD = { 232, 186, 74 }, -- trims, guards, crowns, keystones, coins, stamina bar
	CLOTH_RED = { 184, 60, 60 }, -- banners, shields, tabards, grunts, health bar, ATTACK button
	CLOTH_CREAM = { 236, 222, 190 }, -- tents, aprons, awning stripes, all UI text
	SKIN_LIGHT = { 244, 204, 168 },
	SKIN_MID = { 214, 160, 120 },
	SKIN_DARK = { 150, 102, 74 }, -- also the Brute's bare arms
	HAIR_BROWN = { 120, 74, 46 },
	INK = { 40, 36, 46 }, -- eyes, masks, black hair, UI panels, invisible parts
}

-- Lighting only, never on a part (1.1, 1.3).
Palette.LIGHT = {
	SUN_TOP = { 255, 232, 200 },
	SHADE_BOTTOM = { 96, 104, 132 },
	AMBIENT = { 104, 100, 116 },
	OUTDOOR = { 150, 144, 156 },
	HAZE = { 214, 224, 236 },
	HAZE_DECAY = { 168, 180, 212 },
	CC_TINT = { 255, 250, 242 },
	TORCH_LIGHT = { 255, 180, 110 },
	CLOUD = { 255, 250, 244 },
}

-- The only part materials (1.2): SmoothPlastic, and Neon for things that give light.
Palette.MATERIALS = { SmoothPlastic = true, Neon = true }

-- The palette name of an exact colour, or nil.
function Palette.nameOf(c: { number }): string?
	for _, name in Palette.NAMES do
		local p = Palette.C[name]
		if p[1] == c[1] and p[2] == c[2] and p[3] == c[3] then
			return name
		end
	end
	return nil
end

local function strict(t: { [string]: any }, what: string)
	setmetatable(t, {
		__index = function(_, k)
			error(string.format("Palette: no %s named %s", what, tostring(k)), 2)
		end,
	})
end
strict(Palette.C, "colour")
strict(Palette.LIGHT, "light colour")

return Palette
