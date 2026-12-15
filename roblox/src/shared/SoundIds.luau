-- Asset ids of the gun sounds (Task 4 uploads the 25 files and fills these in).
-- An empty string means "no sound yet": the client helper (src/client/GunSound.luau)
-- plays nothing for it, with no error. Keys are the file names from the notes, section 4
-- (rbxassetid://<number> once uploaded; a bare number is accepted too).

local SoundIds: { [string]: string } = {
	-- shots
	pistol_shot = "",
	revolver_shot = "",
	smg_shot = "",
	shotgun_shot = "",
	ar_shot = "",
	sniper_shot = "",
	plasma_shot = "",
	rocket_launch = "",
	rocket_explode = "",
	rocket_loop = "",
	-- reloads (each as long as the gun's reload time)
	reload_pistol = "",
	reload_revolver = "",
	reload_smg = "",
	reload_shotgun = "",
	reload_ar = "",
	reload_sniper = "",
	reload_plasma = "",
	reload_rocket = "",
	-- other
	empty_click = "",
	equip_light = "",
	equip_heavy = "",
	equip_plasma = "",
	hit_tick = "",
	hit_head = "",
	impact_concrete = "",
}

return SoundIds
