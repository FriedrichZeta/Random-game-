-- Where the target dummies stand (pure data, no Roblox APIs; tested with Lune in
-- tests/DummyPlan.spec.luau against the generated map). They are static test targets
-- for the guns: 150 HP, tagged Zombie, respawning 5 s after death.
--
-- Rules the test checks: outside the SpawnLocation (r 9) and ZombieSpawn (r 8) clearance
-- zones, at least WALL_CLEAR studs from every wall and prop, away from the chest and
-- the walk lines.

local DummyPlan = {}

DummyPlan.HEALTH = 150
DummyPlan.RESPAWN = 5 -- seconds after death
DummyPlan.WALL_CLEAR = 6 -- studs from any collidable wall or prop
DummyPlan.CHEST_CLEAR = 8
DummyPlan.WALK_CLEAR = 8 -- from the zombie walk lines (the avenues)

-- x and z in studs (the base plaza is the square +-20 around the origin; the north-east
-- and north lots next to it are the open ground the notes' firing tests need).
DummyPlan.list = {
	{ name = "Dummy1", x = 10, z = -28 },
	{ name = "Dummy2", x = 26, z = -18 },
	{ name = "Dummy3", x = 30, z = -14 },
	{ name = "Dummy4", x = -12, z = -24 },
}

return DummyPlan
