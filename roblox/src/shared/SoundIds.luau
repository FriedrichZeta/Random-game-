-- Asset ids of the gun sounds, written by tools/sounds/upload_sounds.py (25 files).
-- An empty string means "no sound": the client helper (src/client/GunSound.luau)
-- plays nothing for it, with no error. Keys are the file names from the notes, section 4.
-- A new upload stays silent in game until Roblox moderation approves it.

local SoundIds: { [string]: string } = {
	-- shots
	pistol_shot = "rbxassetid://111995400777167",
	revolver_shot = "rbxassetid://94521173659285",
	smg_shot = "rbxassetid://121080995398789",
	shotgun_shot = "rbxassetid://88319624988582",
	ar_shot = "rbxassetid://83372476275286",
	sniper_shot = "rbxassetid://123145582427430",
	plasma_shot = "rbxassetid://96228301497341",
	rocket_launch = "rbxassetid://110787049161579",
	rocket_explode = "rbxassetid://109561244981053",
	rocket_loop = "rbxassetid://86453760429944",
	-- reloads (each as long as the gun's reload time)
	reload_pistol = "rbxassetid://137162632688897",
	reload_revolver = "rbxassetid://79407806428142",
	reload_smg = "rbxassetid://139398444005590",
	reload_shotgun = "rbxassetid://86240664782123",
	reload_ar = "rbxassetid://82197505080248",
	reload_sniper = "rbxassetid://93204178117683",
	reload_plasma = "rbxassetid://109967376789621",
	reload_rocket = "rbxassetid://126372102298830",
	-- other
	empty_click = "rbxassetid://121498266029095",
	equip_light = "rbxassetid://98149664313811",
	equip_heavy = "rbxassetid://96446522978668",
	equip_plasma = "rbxassetid://120241664433464",
	hit_tick = "rbxassetid://104143983753700",
	hit_head = "rbxassetid://71206162336649",
	impact_concrete = "rbxassetid://131726491017648",
}

return SoundIds
