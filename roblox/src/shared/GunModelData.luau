-- Part tables for the 8 gun models: the data GunModels turns into Tools. Pure data (no
-- Roblox APIs), so Lune can test the geometry (tests/GunModelData.spec.luau).
--
-- Copied from docs/superpowers/specs/2026-12-15-zombie-ruins-guns-look.md, sections 1.2
-- to 1.9. Per part: name, shape ("Block" | "Cylinder" | "Ball" | "Wedge"), size (x, y, z),
-- off (offset from the Handle, x y z), pose (degrees, rx ry rz, applied after the offset:
-- CFrame.new(off) * CFrame.Angles(pose)), color (a PALETTE key, or { r, g, b, material }),
-- and optional transparency. The first part of every gun is the `Handle`.
--
-- Axes: the Handle's -Z points out of the muzzle, +Y is up, +X is the gun's right side.
-- A Cylinder's length is its Size.X; Y90 turns it so the length lies along Z (barrels,
-- tubes), V so it lies along Y. `grip` is Tool.Grip (position only, handle space).
-- `attachments` are { name, part, pos } with pos in that part's local space; the Muzzle
-- sits on the Barrel along its local +X, which is -Z after Y90.

local M = {}

local Y90 = { 0, 90, 0 }
local V = { 0, 0, 90 }

-- key = { r, g, b, material, reflectance? }
M.PALETTE = {
	GUNMETAL = { 43, 46, 52, "Metal" },
	BLACK = { 20, 21, 24, "Metal" },
	BLUED = { 32, 36, 44, "Metal" },
	POLY = { 37, 39, 44, "SmoothPlastic" },
	STEEL = { 150, 156, 164, "Metal" },
	KNURL = { 26, 28, 32, "DiamondPlate" },
	GRIPTEX = { 34, 35, 38, "Concrete" },
	NICKEL = { 176, 180, 186, "Metal" },
	WALNUT = { 98, 62, 38, "WoodPlanks" },
	AMBER = { 196, 108, 36, "SmoothPlastic" },
	FDE = { 118, 100, 76, "SmoothPlastic" },
	FDE_TEX = { 110, 93, 70, "Concrete" },
	MAG = { 28, 29, 33, "Metal" },
	PAD = { 18, 18, 20, "Fabric" },
	LENS = { 26, 58, 96, "SmoothPlastic", 0.25 },
	OLIVE = { 74, 82, 58, "SmoothPlastic" },
	SHELL_RED = { 190, 50, 40, "SmoothPlastic" },
	BRASS = { 208, 160, 64, "Metal" },
	DOT = { 240, 240, 230, "SmoothPlastic" },
	PEARL = { 206, 210, 216, "SmoothPlastic" },
	GRAPHITE = { 52, 56, 64, "Metal" },
	GLOW = { 60, 255, 190, "Neon" },
	WARN = { 230, 170, 30, "SmoothPlastic" },
	WARHEAD = { 170, 52, 38, "SmoothPlastic" },
}

M.ORDER = { "pistol", "revolver", "smg", "shotgun", "ar", "sniper", "plasma", "rocket" }

M.pistol = {
	grip = { 0, -0.22, 0.25 },
	attachments = {
		{ name = "Muzzle", part = "Barrel", pos = { 0.07, 0, 0 } },
		{ name = "Eject", part = "EjectionPort", pos = { 0.02, 0, 0 } },
	},
	parts = {
		{ name = "Handle", shape = "Block", size = { 0.2, 0.13, 0.84 }, off = { 0, 0, 0 }, color = "POLY" },
		{ name = "Slide", shape = "Block", size = { 0.22, 0.18, 0.98 }, off = { 0, 0.155, -0.02 }, color = "GUNMETAL" },
		{ name = "SlideRib", shape = "Block", size = { 0.1, 0.02, 0.9 }, off = { 0, 0.255, -0.02 }, color = "BLACK" },
		{ name = "Serrations", shape = "Block", size = { 0.226, 0.12, 0.16 }, off = { 0, 0.15, 0.36 }, color = "KNURL" },
		{ name = "FrontSerr", shape = "Block", size = { 0.226, 0.12, 0.1 }, off = { 0, 0.15, -0.36 }, color = "KNURL" },
		{ name = "EjectionPort", shape = "Block", size = { 0.012, 0.07, 0.2 }, off = { 0.108, 0.19, -0.04 }, color = "STEEL" },
		{ name = "Barrel", shape = "Cylinder", size = { 0.1, 0.1, 0.1 }, off = { 0, 0.17, -0.53 }, pose = Y90, color = "BLACK" },
		{ name = "Rail", shape = "Block", size = { 0.16, 0.04, 0.22 }, off = { 0, -0.085, -0.28 }, color = "BLACK" },
		{ name = "Grip", shape = "Block", size = { 0.19, 0.44, 0.26 }, off = { 0, -0.26, 0.26 }, pose = { -15, 0, 0 }, color = "GRIPTEX" },
		{ name = "MagBase", shape = "Block", size = { 0.21, 0.05, 0.29 }, off = { 0, -0.495, 0.32 }, pose = { -15, 0, 0 }, color = "BLACK" },
		{ name = "GuardBottom", shape = "Block", size = { 0.06, 0.035, 0.32 }, off = { 0, -0.215, -0.04 }, color = "POLY" },
		{ name = "GuardFront", shape = "Block", size = { 0.06, 0.17, 0.035 }, off = { 0, -0.14, -0.2 }, color = "POLY" },
		{ name = "Trigger", shape = "Block", size = { 0.04, 0.11, 0.035 }, off = { 0, -0.12, -0.02 }, pose = { 15, 0, 0 }, color = "STEEL" },
		{ name = "FrontSight", shape = "Block", size = { 0.04, 0.05, 0.05 }, off = { 0, 0.27, -0.46 }, color = "BLACK" },
		{ name = "FrontDot", shape = "Block", size = { 0.022, 0.022, 0.01 }, off = { 0, 0.275, -0.432 }, color = "DOT" },
		{ name = "RearSight", shape = "Block", size = { 0.18, 0.05, 0.05 }, off = { 0, 0.27, 0.42 }, color = "BLACK" },
		{ name = "RearDotL", shape = "Block", size = { 0.022, 0.022, 0.01 }, off = { -0.05, 0.275, 0.447 }, color = "DOT" },
		{ name = "RearDotR", shape = "Block", size = { 0.022, 0.022, 0.01 }, off = { 0.05, 0.275, 0.447 }, color = "DOT" },
		{ name = "SlideStop", shape = "Block", size = { 0.02, 0.03, 0.14 }, off = { -0.112, 0.05, -0.08 }, color = "BLACK" },
		{ name = "Hammer", shape = "Block", size = { 0.04, 0.07, 0.05 }, off = { 0, 0.19, 0.5 }, pose = { 25, 0, 0 }, color = "BLACK" },
		{ name = "BeaverTail", shape = "Block", size = { 0.16, 0.05, 0.12 }, off = { 0, 0.1, 0.45 }, pose = { -10, 0, 0 }, color = "POLY" },
	},
}

M.revolver = {
	grip = { 0, -0.38, 0.42 },
	attachments = {
		{ name = "Muzzle", part = "Barrel", pos = { 0.4, 0, 0 } },
		{ name = "Eject", part = "EjectionPort", pos = { 0.02, 0, 0 } },
	},
	parts = {
		{ name = "Handle", shape = "Block", size = { 0.22, 0.3, 0.6 }, off = { 0, 0, 0 }, color = "NICKEL" },
		{ name = "Drum", shape = "Cylinder", size = { 0.36, 0.34, 0.34 }, off = { 0, 0.04, -0.15 }, pose = Y90, color = { 120, 124, 132, "Metal" } },
		{ name = "Flutes", shape = "Block", size = { 0.355, 0.08, 0.22 }, off = { 0, 0.04, -0.15 }, color = "BLACK" },
		{ name = "TopStrap", shape = "Block", size = { 0.14, 0.07, 0.63 }, off = { 0, 0.185, -0.015 }, color = "NICKEL" },
		{ name = "Barrel", shape = "Cylinder", size = { 0.8, 0.13, 0.13 }, off = { 0, 0.12, -0.73 }, pose = Y90, color = "NICKEL" },
		{ name = "BarrelRib", shape = "Block", size = { 0.06, 0.05, 0.75 }, off = { 0, 0.21, -0.73 }, color = "NICKEL" },
		{ name = "Shroud", shape = "Block", size = { 0.13, 0.11, 0.45 }, off = { 0, 0, -0.555 }, color = "NICKEL" },
		{ name = "FrontSight", shape = "Block", size = { 0.04, 0.07, 0.05 }, off = { 0, 0.265, -1.08 }, color = "BLACK" },
		{ name = "RearSight", shape = "Block", size = { 0.1, 0.05, 0.08 }, off = { 0, 0.245, 0.22 }, color = "BLACK" },
		{ name = "Hammer", shape = "Block", size = { 0.05, 0.12, 0.09 }, off = { 0, 0.2, 0.33 }, pose = { 30, 0, 0 }, color = "BLACK" },
		{ name = "Trigger", shape = "Block", size = { 0.03, 0.1, 0.03 }, off = { 0, -0.2, 0.04 }, pose = { 15, 0, 0 }, color = "STEEL" },
		{ name = "GuardBottom", shape = "Block", size = { 0.05, 0.035, 0.34 }, off = { 0, -0.285, 0.08 }, color = "NICKEL" },
		{ name = "GuardFront", shape = "Block", size = { 0.05, 0.15, 0.035 }, off = { 0, -0.215, -0.09 }, color = "NICKEL" },
		{ name = "Grip", shape = "Block", size = { 0.2, 0.54, 0.3 }, off = { 0, -0.38, 0.42 }, pose = { -22, 0, 0 }, color = "WALNUT" },
		{ name = "GripCap", shape = "Block", size = { 0.22, 0.04, 0.32 }, off = { 0, -0.665, 0.5 }, pose = { -22, 0, 0 }, color = "NICKEL" },
		{ name = "Backstrap", shape = "Block", size = { 0.04, 0.5, 0.05 }, off = { 0, -0.37, 0.575 }, pose = { -22, 0, 0 }, color = "NICKEL" },
		{ name = "GripScrew", shape = "Cylinder", size = { 0.02, 0.06, 0.06 }, off = { 0.101, -0.32, 0.42 }, color = "STEEL" },
		{ name = "EjectionPort", shape = "Block", size = { 0.012, 0.07, 0.18 }, off = { 0.112, 0.05, 0.12 }, color = "STEEL" },
	},
}

M.smg = {
	grip = { 0, -0.34, 0.3 },
	attachments = {
		{ name = "Muzzle", part = "Barrel", pos = { 0.34, 0, 0 } },
		{ name = "Eject", part = "EjectionPort", pos = { 0.02, 0, 0 } },
	},
	parts = {
		{ name = "Handle", shape = "Block", size = { 0.24, 0.3, 1 }, off = { 0, 0, 0 }, color = "GUNMETAL" },
		{ name = "TopCover", shape = "Block", size = { 0.2, 0.06, 0.96 }, off = { 0, 0.18, -0.02 }, color = "BLACK" },
		{ name = "TopRail", shape = "Block", size = { 0.12, 0.04, 0.8 }, off = { 0, 0.23, -0.02 }, color = "KNURL" },
		{ name = "Shroud", shape = "Block", size = { 0.26, 0.26, 0.6 }, off = { 0, 0.03, -0.8 }, color = "BLACK" },
		{ name = "ShroudSlots", shape = "Block", size = { 0.27, 0.1, 0.4 }, off = { 0, 0.03, -0.8 }, color = "KNURL" },
		{ name = "Barrel", shape = "Cylinder", size = { 0.45, 0.09, 0.09 }, off = { 0, 0.03, -1.32 }, pose = Y90, color = "BLACK" },
		{ name = "FlashHider", shape = "Cylinder", size = { 0.22, 0.13, 0.13 }, off = { 0, 0.03, -1.55 }, pose = Y90, color = { 30, 31, 35, "Metal" } },
		{ name = "FrontSight", shape = "Block", size = { 0.04, 0.14, 0.05 }, off = { 0, 0.23, -1 }, color = "BLACK" },
		{ name = "RearSight", shape = "Block", size = { 0.14, 0.07, 0.05 }, off = { 0, 0.255, 0.42 }, color = "BLACK" },
		{ name = "Mag", shape = "Block", size = { 0.17, 0.8, 0.28 }, off = { 0, -0.55, -0.12 }, color = "AMBER" },
		{ name = "MagFloor", shape = "Block", size = { 0.2, 0.05, 0.32 }, off = { 0, -0.975, -0.12 }, color = "BLACK" },
		{ name = "Grip", shape = "Block", size = { 0.2, 0.46, 0.26 }, off = { 0, -0.36, 0.3 }, pose = { -15, 0, 0 }, color = "GRIPTEX" },
		{ name = "GuardBottom", shape = "Block", size = { 0.05, 0.035, 0.4 }, off = { 0, -0.19, 0.12 }, color = "BLACK" },
		{ name = "Trigger", shape = "Block", size = { 0.035, 0.1, 0.03 }, off = { 0, -0.12, 0.06 }, pose = { 15, 0, 0 }, color = "STEEL" },
		{ name = "Foregrip", shape = "Block", size = { 0.16, 0.42, 0.18 }, off = { 0, -0.28, -0.8 }, color = "AMBER" },
		{ name = "StockRodL", shape = "Cylinder", size = { 0.6, 0.04, 0.04 }, off = { -0.07, 0.05, 0.8 }, pose = Y90, color = "BLACK" },
		{ name = "StockRodR", shape = "Cylinder", size = { 0.6, 0.04, 0.04 }, off = { 0.07, 0.05, 0.8 }, pose = Y90, color = "BLACK" },
		{ name = "ButtPlate", shape = "Block", size = { 0.22, 0.34, 0.05 }, off = { 0, 0, 1.13 }, color = "PAD" },
		{ name = "ChargingHandle", shape = "Block", size = { 0.06, 0.05, 0.12 }, off = { 0.15, 0.12, 0 }, color = "BLACK" },
		{ name = "EjectionPort", shape = "Block", size = { 0.014, 0.1, 0.28 }, off = { 0.127, 0.07, 0.15 }, color = "STEEL" },
		{ name = "MagWindow", shape = "Block", size = { 0.175, 0.05, 0.22 }, off = { 0, -0.3, -0.12 }, color = "BLACK" },
	},
}

M.shotgun = {
	grip = { 0, -0.25, 0.48 },
	attachments = {
		{ name = "Muzzle", part = "Barrel", pos = { 0.975, 0, 0 } },
		{ name = "Eject", part = "EjectionPort", pos = { 0.02, 0, 0 } },
	},
	parts = {
		{ name = "Handle", shape = "Block", size = { 0.24, 0.3, 0.9 }, off = { 0, 0, 0 }, color = "BLUED" },
		{ name = "RecTop", shape = "Block", size = { 0.2, 0.05, 0.8 }, off = { 0, 0.175, 0 }, color = "BLACK" },
		{ name = "Barrel", shape = "Cylinder", size = { 1.95, 0.15, 0.15 }, off = { 0, 0.08, -1.425 }, pose = Y90, color = "BLUED" },
		{ name = "MagTube", shape = "Cylinder", size = { 1.7, 0.13, 0.13 }, off = { 0, -0.1, -1.3 }, pose = Y90, color = "BLUED" },
		{ name = "MagCap", shape = "Cylinder", size = { 0.08, 0.15, 0.15 }, off = { 0, -0.1, -2.17 }, pose = Y90, color = "STEEL" },
		{ name = "Rib", shape = "Block", size = { 0.05, 0.04, 1.9 }, off = { 0, 0.175, -1.4 }, color = "BLACK" },
		{ name = "Bead", shape = "Block", size = { 0.04, 0.05, 0.04 }, off = { 0, 0.2, -2.38 }, color = "STEEL" },
		{ name = "Forend", shape = "Block", size = { 0.28, 0.24, 0.9 }, off = { 0, -0.1, -1.25 }, color = "WALNUT" },
		{ name = "ForendRingF", shape = "Block", size = { 0.3, 0.26, 0.04 }, off = { 0, -0.1, -1.7 }, color = "BLACK" },
		{ name = "ForendRingB", shape = "Block", size = { 0.3, 0.26, 0.04 }, off = { 0, -0.1, -0.82 }, color = "BLACK" },
		{ name = "Stock", shape = "Block", size = { 0.22, 0.28, 0.7 }, off = { 0, 0.03, 0.8 }, color = "WALNUT" },
		{ name = "StockHeel", shape = "Block", size = { 0.22, 0.4, 0.45 }, off = { 0, -0.03, 1.3 }, color = "WALNUT" },
		{ name = "ButtPad", shape = "Block", size = { 0.23, 0.46, 0.06 }, off = { 0, -0.03, 1.56 }, color = "PAD" },
		{ name = "Grip", shape = "Block", size = { 0.2, 0.34, 0.24 }, off = { 0, -0.3, 0.5 }, pose = { -18, 0, 0 }, color = "WALNUT" },
		{ name = "GuardBottom", shape = "Block", size = { 0.05, 0.035, 0.4 }, off = { 0, -0.22, 0.18 }, color = "BLACK" },
		{ name = "Trigger", shape = "Block", size = { 0.035, 0.1, 0.03 }, off = { 0, -0.15, 0.12 }, pose = { 15, 0, 0 }, color = "STEEL" },
		{ name = "EjectionPort", shape = "Block", size = { 0.014, 0.09, 0.3 }, off = { 0.127, 0.07, 0.05 }, color = "STEEL" },
		{ name = "ShellHolder", shape = "Block", size = { 0.03, 0.34, 0.34 }, off = { 0.125, 0, 0.8 }, color = "BLACK" },
		{ name = "Shell1", shape = "Cylinder", size = { 0.3, 0.09, 0.09 }, off = { 0.16, 0.1, 0.8 }, pose = Y90, color = "SHELL_RED" },
		{ name = "Shell2", shape = "Cylinder", size = { 0.3, 0.09, 0.09 }, off = { 0.16, 0, 0.8 }, pose = Y90, color = "SHELL_RED" },
		{ name = "Shell3", shape = "Cylinder", size = { 0.3, 0.09, 0.09 }, off = { 0.16, -0.1, 0.8 }, pose = Y90, color = "SHELL_RED" },
	},
}

M.ar = {
	grip = { 0, -0.27, 0.35 },
	attachments = {
		{ name = "Muzzle", part = "Barrel", pos = { 0.5, 0, 0 } },
		{ name = "Eject", part = "EjectionPort", pos = { 0.02, 0, 0 } },
	},
	parts = {
		{ name = "Handle", shape = "Block", size = { 0.22, 0.2, 0.9 }, off = { 0, 0, 0 }, color = "GUNMETAL" },
		{ name = "UpperReceiver", shape = "Block", size = { 0.24, 0.22, 1.2 }, off = { 0, 0.21, -0.05 }, color = { 34, 36, 41, "Metal" } },
		{ name = "TopRail", shape = "Block", size = { 0.14, 0.05, 1 }, off = { 0, 0.345, -0.05 }, color = "KNURL" },
		{ name = "Handguard", shape = "Block", size = { 0.26, 0.26, 0.95 }, off = { 0, 0.21, -1.12 }, color = "FDE" },
		{ name = "HandguardSlots", shape = "Block", size = { 0.27, 0.06, 0.7 }, off = { 0, 0.21, -1.12 }, color = "BLACK" },
		{ name = "Barrel", shape = "Cylinder", size = { 0.62, 0.09, 0.09 }, off = { 0, 0.21, -1.9 }, pose = Y90, color = "BLACK" },
		{ name = "FrontSight", shape = "Block", size = { 0.05, 0.16, 0.05 }, off = { 0, 0.42, -1.55 }, color = "BLACK" },
		{ name = "FlashHider", shape = "Cylinder", size = { 0.2, 0.13, 0.13 }, off = { 0, 0.21, -2.3 }, pose = Y90, color = { 30, 31, 35, "Metal" } },
		{ name = "Mag1", shape = "Block", size = { 0.17, 0.32, 0.3 }, off = { 0, -0.239, -0.274 }, pose = { 5, 0, 0 }, color = "MAG" },
		{ name = "Mag2", shape = "Block", size = { 0.17, 0.3, 0.3 }, off = { 0, -0.525, -0.322 }, pose = { 15, 0, 0 }, color = "MAG" },
		{ name = "Mag3", shape = "Block", size = { 0.17, 0.26, 0.3 }, off = { 0, -0.77, -0.408 }, pose = { 25, 0, 0 }, color = "MAG" },
		{ name = "MagBase", shape = "Block", size = { 0.2, 0.05, 0.32 }, off = { 0, -0.906, -0.471 }, pose = { 25, 0, 0 }, color = "BLACK" },
		{ name = "Grip", shape = "Block", size = { 0.18, 0.46, 0.24 }, off = { 0, -0.296, 0.359 }, pose = { -20, 0, 0 }, color = "FDE_TEX" },
		{ name = "GuardBottom", shape = "Block", size = { 0.05, 0.035, 0.43 }, off = { 0, -0.235, 0.015 }, color = "BLACK" },
		{ name = "Trigger", shape = "Block", size = { 0.035, 0.1, 0.03 }, off = { 0, -0.15, 0.1 }, pose = { 15, 0, 0 }, color = "STEEL" },
		{ name = "BufferTube", shape = "Cylinder", size = { 0.5, 0.12, 0.12 }, off = { 0, 0.21, 0.75 }, pose = Y90, color = { 30, 31, 35, "Metal" } },
		{ name = "Stock", shape = "Block", size = { 0.2, 0.3, 0.6 }, off = { 0, 0.17, 1.2 }, color = "FDE" },
		{ name = "StockSlope", shape = "Wedge", size = { 0.2, 0.16, 0.6 }, off = { 0, -0.06, 1.2 }, pose = { 0, 0, 180 }, color = "FDE" },
		{ name = "ButtPad", shape = "Block", size = { 0.22, 0.48, 0.06 }, off = { 0, 0.09, 1.53 }, color = "PAD" },
		{ name = "OpticMount", shape = "Block", size = { 0.12, 0.06, 0.2 }, off = { 0, 0.4, -0.1 }, color = "BLACK" },
		{ name = "OpticBody", shape = "Cylinder", size = { 0.34, 0.18, 0.18 }, off = { 0, 0.52, -0.1 }, pose = Y90, color = "BLACK" },
		{ name = "OpticLens", shape = "Cylinder", size = { 0.01, 0.14, 0.14 }, off = { 0, 0.52, -0.275 }, pose = Y90, color = "LENS" },
		{ name = "ChargingHandle", shape = "Block", size = { 0.18, 0.035, 0.08 }, off = { 0, 0.335, 0.6 }, color = "BLACK" },
		{ name = "EjectionPort", shape = "Block", size = { 0.015, 0.09, 0.26 }, off = { 0.122, 0.21, 0.08 }, color = "STEEL" },
	},
}

M.sniper = {
	grip = { 0, -0.28, 0.3 },
	attachments = {
		{ name = "Muzzle", part = "Barrel", pos = { 1.29, 0, 0 } },
		{ name = "Eject", part = "EjectionPort", pos = { 0.02, 0, 0 } },
	},
	parts = {
		{ name = "Handle", shape = "Block", size = { 0.24, 0.26, 1 }, off = { 0, 0, 0 }, color = "GUNMETAL" },
		{ name = "Barrel", shape = "Cylinder", size = { 1.9, 0.12, 0.12 }, off = { 0, 0.05, -1.45 }, pose = Y90, color = "BLACK" },
		{ name = "Handguard", shape = "Block", size = { 0.22, 0.22, 1.3 }, off = { 0, 0.02, -1.15 }, color = "OLIVE" },
		{ name = "Brake", shape = "Cylinder", size = { 0.34, 0.17, 0.17 }, off = { 0, 0.05, -2.57 }, pose = Y90, color = "BLACK" },
		{ name = "Stock", shape = "Block", size = { 0.22, 0.3, 1 }, off = { 0, -0.02, 1 }, color = "OLIVE" },
		{ name = "Cheek", shape = "Block", size = { 0.2, 0.1, 0.55 }, off = { 0, 0.19, 1.05 }, color = { 56, 64, 44, "SmoothPlastic" } },
		{ name = "ButtPlate", shape = "Block", size = { 0.22, 0.42, 0.08 }, off = { 0, -0.06, 1.54 }, color = "PAD" },
		{ name = "Grip", shape = "Block", size = { 0.19, 0.44, 0.24 }, off = { 0, -0.33, 0.45 }, pose = { -20, 0, 0 }, color = "OLIVE" },
		{ name = "GuardBottom", shape = "Block", size = { 0.05, 0.035, 0.4 }, off = { 0, -0.2, 0.16 }, color = "BLACK" },
		{ name = "Trigger", shape = "Block", size = { 0.035, 0.1, 0.03 }, off = { 0, -0.13, 0.1 }, pose = { 15, 0, 0 }, color = "STEEL" },
		{ name = "MagBox", shape = "Block", size = { 0.17, 0.34, 0.36 }, off = { 0, -0.3, -0.1 }, color = "BLACK" },
		{ name = "BoltHandle", shape = "Block", size = { 0.35, 0.05, 0.05 }, off = { 0.3, 0.08, 0.28 }, pose = { 0, 0, -20 }, color = "BLACK" },
		{ name = "BoltKnob", shape = "Ball", size = { 0.13, 0.13, 0.13 }, off = { 0.48, 0.03, 0.28 }, color = "STEEL" },
		{ name = "EjectionPort", shape = "Block", size = { 0.014, 0.1, 0.3 }, off = { 0.127, 0.07, 0.1 }, color = "STEEL" },
		{ name = "ScopeRail", shape = "Block", size = { 0.12, 0.04, 1 }, off = { 0, 0.15, -0.05 }, color = "BLACK" },
		{ name = "RingA", shape = "Cylinder", size = { 0.14, 0.26, 0.26 }, off = { 0, 0.31, -0.4 }, pose = Y90, color = "BLACK" },
		{ name = "RingB", shape = "Cylinder", size = { 0.14, 0.26, 0.26 }, off = { 0, 0.31, 0.2 }, pose = Y90, color = "BLACK" },
		{ name = "ScopeTube", shape = "Cylinder", size = { 1.3, 0.2, 0.2 }, off = { 0, 0.31, -0.1 }, pose = Y90, color = "BLACK" },
		{ name = "ObjBell", shape = "Cylinder", size = { 0.35, 0.3, 0.3 }, off = { 0, 0.31, -0.9 }, pose = Y90, color = "BLACK" },
		{ name = "EyeBell", shape = "Cylinder", size = { 0.3, 0.24, 0.24 }, off = { 0, 0.31, 0.67 }, pose = Y90, color = "BLACK" },
		{ name = "ObjLens", shape = "Cylinder", size = { 0.01, 0.26, 0.26 }, off = { 0, 0.31, -1.08 }, pose = Y90, color = "LENS" },
		{ name = "EyeLens", shape = "Cylinder", size = { 0.01, 0.2, 0.2 }, off = { 0, 0.31, 0.825 }, pose = Y90, color = "LENS" },
		{ name = "Turret", shape = "Cylinder", size = { 0.12, 0.12, 0.12 }, off = { 0, 0.45, -0.1 }, pose = V, color = "BLACK" },
		{ name = "BipodMount", shape = "Block", size = { 0.12, 0.08, 0.1 }, off = { 0, -0.12, -1.05 }, color = "BLACK" },
		{ name = "BipodL", shape = "Block", size = { 0.04, 0.05, 0.8 }, off = { -0.08, -0.11, -1.35 }, color = "BLACK" },
		{ name = "BipodR", shape = "Block", size = { 0.04, 0.05, 0.8 }, off = { 0.08, -0.11, -1.35 }, color = "BLACK" },
	},
}

M.plasma = {
	grip = { 0, -0.34, 0.28 },
	attachments = {
		{ name = "Muzzle", part = "Barrel", pos = { 0.6, 0, 0 } },
		{ name = "Eject", part = "EjectionPort", pos = { 0.02, 0, 0 } },
	},
	parts = {
		{ name = "Handle", shape = "Block", size = { 0.34, 0.36, 0.9 }, off = { 0, 0, 0 }, color = "PEARL" },
		{ name = "TopShell", shape = "Block", size = { 0.3, 0.12, 0.7 }, off = { 0, 0.24, 0.05 }, color = "GRAPHITE" },
		{ name = "SightFin", shape = "Block", size = { 0.05, 0.1, 0.3 }, off = { 0, 0.35, -0.2 }, color = "GRAPHITE" },
		{ name = "Barrel", shape = "Cylinder", size = { 0.9, 0.16, 0.16 }, off = { 0, 0.04, -0.95 }, pose = Y90, color = "GLOW" },
		{ name = "Coil1", shape = "Cylinder", size = { 0.1, 0.34, 0.34 }, off = { 0, 0.04, -0.62 }, pose = Y90, color = "GRAPHITE" },
		{ name = "Coil2", shape = "Cylinder", size = { 0.1, 0.34, 0.34 }, off = { 0, 0.04, -0.82 }, pose = Y90, color = "GRAPHITE" },
		{ name = "Coil3", shape = "Cylinder", size = { 0.1, 0.34, 0.34 }, off = { 0, 0.04, -1.02 }, pose = Y90, color = "GRAPHITE" },
		{ name = "Coil4", shape = "Cylinder", size = { 0.1, 0.34, 0.34 }, off = { 0, 0.04, -1.22 }, pose = Y90, color = "GRAPHITE" },
		{ name = "Nozzle", shape = "Cylinder", size = { 0.16, 0.22, 0.22 }, off = { 0, 0.04, -1.47 }, pose = Y90, color = "GRAPHITE" },
		{ name = "CellTube", shape = "Cylinder", size = { 0.35, 0.2, 0.2 }, off = { 0, 0.535, 0.28 }, pose = V, color = "GLOW", transparency = 0.35 },
		{ name = "CellCapTop", shape = "Cylinder", size = { 0.06, 0.26, 0.26 }, off = { 0, 0.74, 0.28 }, pose = V, color = "GRAPHITE" },
		{ name = "CellCapBottom", shape = "Cylinder", size = { 0.06, 0.26, 0.26 }, off = { 0, 0.33, 0.28 }, pose = V, color = "GRAPHITE" },
		{ name = "Grip", shape = "Block", size = { 0.22, 0.46, 0.28 }, off = { 0, -0.38, 0.28 }, pose = { -18, 0, 0 }, color = "POLY" },
		{ name = "GuardBottom", shape = "Block", size = { 0.05, 0.035, 0.4 }, off = { 0, -0.21, 0.08 }, color = "GRAPHITE" },
		{ name = "Trigger", shape = "Block", size = { 0.035, 0.1, 0.03 }, off = { 0, -0.14, 0.04 }, pose = { 15, 0, 0 }, color = "STEEL" },
		{ name = "RearVent", shape = "Block", size = { 0.3, 0.3, 0.2 }, off = { 0, 0, 0.55 }, color = "GRAPHITE" },
		{ name = "StripL", shape = "Block", size = { 0.02, 0.05, 0.4 }, off = { -0.18, 0, -0.05 }, color = "GLOW" },
		{ name = "StripR", shape = "Block", size = { 0.02, 0.05, 0.4 }, off = { 0.18, 0, -0.05 }, color = "GLOW" },
		{ name = "FinL", shape = "Block", size = { 0.04, 0.28, 0.3 }, off = { -0.19, 0.14, 0.3 }, color = "PEARL" },
		{ name = "FinR", shape = "Block", size = { 0.04, 0.28, 0.3 }, off = { 0.19, 0.14, 0.3 }, color = "PEARL" },
		{ name = "EjectionPort", shape = "Block", size = { 0.014, 0.12, 0.24 }, off = { 0.177, -0.08, 0.2 }, color = "STEEL" },
	},
}

M.rocket = {
	grip = { 0, -0.28, 0.18 },
	attachments = {
		{ name = "Muzzle", part = "Barrel", pos = { 2.525, 0, 0 } },
		{ name = "Backblast", part = "RearFlare", pos = { -0.2, 0, 0 } },
	},
	parts = {
		{ name = "Handle", shape = "Block", size = { 0.26, 0.3, 0.8 }, off = { 0, 0, 0 }, color = "BLACK" },
		{ name = "Barrel", shape = "Cylinder", size = { 3.45, 0.74, 0.74 }, off = { 0, 0.5, -0.225 }, pose = Y90, color = { 74, 82, 58, "Metal" } },
		{ name = "FrontFlare", shape = "Cylinder", size = { 0.3, 0.88, 0.88 }, off = { 0, 0.5, -2.1 }, pose = Y90, color = { 56, 64, 44, "Metal" } },
		{ name = "RearFlare", shape = "Cylinder", size = { 0.4, 1, 1 }, off = { 0, 0.5, 1.7 }, pose = Y90, color = "GRAPHITE" },
		{ name = "HeatShield", shape = "Cylinder", size = { 0.9, 0.82, 0.82 }, off = { 0, 0.5, -0.9 }, pose = Y90, color = { 112, 76, 48, "WoodPlanks" } },
		{ name = "Band1", shape = "Cylinder", size = { 0.12, 0.76, 0.76 }, off = { 0, 0.5, -1.5 }, pose = Y90, color = "WARN" },
		{ name = "Band2", shape = "Cylinder", size = { 0.12, 0.76, 0.76 }, off = { 0, 0.5, -1.7 }, pose = Y90, color = "WARN" },
		{ name = "WarheadBody", shape = "Cylinder", size = { 0.5, 0.56, 0.56 }, off = { 0, 0.5, -2.2 }, pose = Y90, color = "WARHEAD" },
		{ name = "WarheadTip", shape = "Cylinder", size = { 0.3, 0.34, 0.34 }, off = { 0, 0.5, -2.6 }, pose = Y90, color = { 90, 90, 94, "Metal" } },
		{ name = "Pad", shape = "Block", size = { 0.34, 0.3, 0.7 }, off = { 0, 0, 0.95 }, color = "PAD" },
		{ name = "ForeGrip", shape = "Block", size = { 0.18, 0.44, 0.2 }, off = { 0, -0.07, -1.6 }, color = "BLACK" },
		{ name = "Grip", shape = "Block", size = { 0.2, 0.44, 0.24 }, off = { 0, -0.3, 0.18 }, pose = { -15, 0, 0 }, color = "POLY" },
		{ name = "GuardBottom", shape = "Block", size = { 0.05, 0.035, 0.4 }, off = { 0, -0.2, -0.02 }, color = "BLACK" },
		{ name = "Trigger", shape = "Block", size = { 0.035, 0.1, 0.03 }, off = { 0, -0.13, -0.08 }, pose = { 15, 0, 0 }, color = "STEEL" },
		{ name = "SightBase", shape = "Block", size = { 0.1, 0.08, 0.5 }, off = { 0, 0.91, -0.55 }, color = "BLACK" },
		{ name = "RearSight", shape = "Block", size = { 0.12, 0.2, 0.05 }, off = { 0, 1.02, -0.3 }, color = "BLACK" },
		{ name = "FrontSight", shape = "Block", size = { 0.04, 0.22, 0.05 }, off = { 0, 0.98, -1.8 }, color = "BLACK" },
	},
}

-- Handle-space position of an attachment, found by name (the part's offset plus the
-- attachment's offset turned by the part's pose). Returns x, y, z.
function M.attachmentPosition(gunId: string, attachmentName: string): (number, number, number)
	local gun = M[gunId]
	local att
	for _, a in gun.attachments do
		if a.name == attachmentName then
			att = a
		end
	end
	assert(att, "no attachment " .. attachmentName)
	for _, p in gun.parts do
		if p.name == att.part then
			local pose = p.pose or { 0, 0, 0 }
			local rx, ry, rz = math.rad(pose[1]), math.rad(pose[2]), math.rad(pose[3])
			-- CFrame.Angles = Rx * Ry * Rz applied to the local point
			local x, y, z = att.pos[1], att.pos[2], att.pos[3]
			x, y = x * math.cos(rz) - y * math.sin(rz), x * math.sin(rz) + y * math.cos(rz)
			x, z = x * math.cos(ry) + z * math.sin(ry), -x * math.sin(ry) + z * math.cos(ry)
			y, z = y * math.cos(rx) - z * math.sin(rx), y * math.sin(rx) + z * math.cos(rx)
			return p.off[1] + x, p.off[2] + y, p.off[3] + z
		end
	end
	error("no part " .. att.part)
end

-- Distance from the palm (Tool.Grip) to the muzzle, in 3D.
function M.palmToMuzzle(gunId: string): number
	local mx, my, mz = M.attachmentPosition(gunId, "Muzzle")
	local g = M[gunId].grip
	return math.sqrt((mx - g[1]) ^ 2 + (my - g[2]) ^ 2 + (mz - g[3]) ^ 2)
end

return M
