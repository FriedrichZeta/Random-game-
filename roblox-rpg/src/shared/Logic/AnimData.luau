--!strict
-- Clip tables from look notes 5.2 to 5.6, and the walk cycles. Values are {rx, ry, rz, ox, oy, oz}.

local AnimData = {}

local UPPER = { "Waist", "Neck", "RightShoulder", "RightElbow", "LeftShoulder", "LeftElbow", "RootJoint" }

---------------------------------------------------------------------------- Player (R15)

local GUARD = {
	Waist = { 0, -10, 0 },
	Neck = { 0, 10, 0 },
	RightShoulder = { 45, 0, 12 },
	RightElbow = { 70, 0, 0 },
	LeftShoulder = { 25, 0, -14 },
	LeftElbow = { 40, 0, 0 },
	RightHip = { -10, 0, 0 },
	RightKnee = { -8, 0, 0 },
	LeftHip = { 12, 0, 0 },
	LeftKnee = { -14, 0, 0 },
	RootJoint = { 0, 0, 0 },
}

AnimData.Player = {
	base = GUARD,
	joints = {
		"RootJoint", "Waist", "Neck", "RightShoulder", "RightElbow", "RightWrist", "LeftShoulder", "LeftElbow",
		"LeftWrist", "RightHip", "RightKnee", "LeftHip", "LeftKnee",
	},
	clips = {
		Idle = {
			length = 2.4,
			loop = true,
			keys = {
				{ t = 0, base = true },
				{ t = 1.2, ease = "SineInOut", pose = {
					Waist = { -3, -10, 0 }, RightShoulder = { 48, 0, 12 }, RightElbow = { 72, 0, 0 },
					RootJoint = { 0, 0, 0, 0, -0.04, 0 },
				} },
				{ t = 2.4, ease = "SineInOut", base = true },
			},
		},
		Attack1 = {
			length = 0.40,
			drives = UPPER,
			keys = {
				{ t = 0, base = true },
				{ t = 0.10, ease = "SineInOut", pose = {
					Waist = { -4, -40, 0 }, Neck = { 0, 40, 0 }, RightShoulder = { 118, 0, 52 }, RightElbow = { 34, 0, 0 },
					LeftShoulder = { 30, 0, -30 }, LeftElbow = { 50, 0, 0 },
				} },
				{ t = 0.20, ease = "QuadOut", pose = {
					Waist = { -8, 30, 0 }, Neck = { 0, -20, 0 }, RightShoulder = { 66, 0, -32 }, RightElbow = { 14, 0, 0 },
					LeftShoulder = { 40, 0, -20 }, LeftElbow = { 60, 0, 0 },
				} },
				{ t = 0.40, ease = "CubicInOut", base = true },
			},
		},
		Attack2 = {
			length = 0.40,
			drives = UPPER,
			keys = {
				{ t = 0, base = true },
				{ t = 0.10, ease = "SineInOut", pose = {
					Waist = { -6, 34, 0 }, Neck = { 0, -34, 0 }, RightShoulder = { 80, 0, -30 }, RightElbow = { 30, 0, 0 },
					LeftShoulder = { 35, 0, -24 }, LeftElbow = { 45, 0, 0 },
				} },
				{ t = 0.20, ease = "QuadOut", pose = {
					Waist = { -6, -36, 0 }, Neck = { 0, 30, 0 }, RightShoulder = { 96, 0, 62 }, RightElbow = { 10, 0, 0 },
					LeftShoulder = { 28, 0, -18 }, LeftElbow = { 50, 0, 0 },
				} },
				{ t = 0.40, ease = "CubicInOut", base = true },
			},
		},
		Attack3 = {
			length = 0.60,
			drives = UPPER,
			keys = {
				{ t = 0, base = true },
				{ t = 0.20, ease = "SineInOut", pose = {
					Waist = { 14, -6, 0 }, Neck = { -10, 6, 0 }, RightShoulder = { 172, 0, 18 }, RightElbow = { 58, 0, 0 },
					LeftShoulder = { 150, 0, -20 }, LeftElbow = { 50, 0, 0 }, RootJoint = { 0, 0, 0, 0, 0, 0.2 },
				} },
				{ t = 0.32, ease = "QuadOut", pose = {
					Waist = { -26, 0, 0 }, Neck = { 12, 0, 0 }, RightShoulder = { 52, 0, 4 }, RightElbow = { 10, 0, 0 },
					LeftShoulder = { 44, 0, -8 }, LeftElbow = { 20, 0, 0 }, RootJoint = { 0, 0, 0, 0, 0, -0.9 },
				} },
				{ t = 0.60, ease = "CubicInOut", base = true },
			},
		},
		Dodge = {
			length = 0.45,
			keys = {
				{ t = 0, base = true },
				{ t = 0.05, ease = "QuadOut", pose = {
					Waist = { -30, 0, 0 }, RightHip = { 35, 0, 0 }, LeftHip = { 35, 0, 0 }, RightKnee = { -70, 0, 0 },
					LeftKnee = { -70, 0, 0 }, RightShoulder = { 85, 0, 18 }, LeftShoulder = { 85, 0, -18 },
					RightElbow = { 100, 0, 0 }, LeftElbow = { 100, 0, 0 }, RootJoint = { 0, 0, 0, 0, -0.5, 0 },
				} },
				{ t = 0.22, ease = "Linear", offsetEase = "SineInOut", pose = { RootJoint = { -180, 0, 0, 0, -1.5, 0 } } },
				{ t = 0.40, ease = "Linear", offsetEase = "SineInOut", pose = { RootJoint = { -360, 0, 0, 0, -0.5, 0 } } },
				{ t = 0.45, ease = "CubicOut", base = true },
			},
		},
		Hit = {
			length = 0.25,
			keys = {
				{ t = 0, base = true },
				{ t = 0.06, ease = "QuadOut", pose = {
					Waist = { 16, -10, 0 }, Neck = { 14, 0, 0 }, RightShoulder = { 20, 0, 28 }, LeftShoulder = { 20, 0, -28 },
					RootJoint = { 0, 0, 0, 0, 0, 0.15 },
				} },
				{ t = 0.25, ease = "QuadInOut", base = true },
			},
		},
		Dead = {
			length = 0.90,
			hold = true,
			keys = {
				{ t = 0, base = true },
				{ t = 0.20, ease = "QuadOut", pose = {
					Waist = { 10, 0, 0 }, Neck = { 20, 0, 0 }, RightShoulder = { 30, 0, 40 }, LeftShoulder = { 30, 0, -40 },
				} },
				{ t = 0.90, ease = "QuadIn", pose = {
					RootJoint = { 88, 0, 0, 0, -2.35, 0.5 }, RightShoulder = { 150, 0, 25 }, LeftShoulder = { 110, 0, -25 },
					RightKnee = { -10, 0, 0 }, LeftKnee = { -10, 0, 0 },
				} },
			},
		},
	},
}

-- Skills (skills note): full-body clips, the same length as each skill.
AnimData.Player.clips.Skill_Whirlwind = {
	length = 0.7,
	keys = {
		{ t = 0, base = true },
		{ t = 0.15, ease = "QuadOut", pose = {
			Waist = { 0, 40, 0 }, Neck = { 0, -30, 0 }, RightShoulder = { 90, 0, 80 }, RightElbow = { 10, 0, 0 },
			LeftShoulder = { 30, 0, -60 }, LeftElbow = { 40, 0, 0 }, RightHip = { 20, 0, 0 }, LeftHip = { 20, 0, 0 },
			RightKnee = { -30, 0, 0 }, LeftKnee = { -30, 0, 0 }, RootJoint = { 0, 0, 0, 0, -0.4, 0 },
		} },
		{ t = 0.32, ease = "Linear", pose = { RootJoint = { 0, -180, 0, 0, -0.4, 0 }, Waist = { 0, -10, 0 } } },
		{ t = 0.48, ease = "Linear", pose = { RootJoint = { 0, -360, 0, 0, -0.4, 0 } } },
		{ t = 0.7, ease = "CubicOut", base = true },
	},
}

AnimData.Player.clips.Skill_Lunge = {
	length = 0.55,
	keys = {
		{ t = 0, base = true },
		{ t = 0.08, ease = "QuadOut", pose = {
			Waist = { -10, -20, 0 }, RightShoulder = { 60, 0, 30 }, RightElbow = { 100, 0, 0 },
			LeftShoulder = { 40, 0, -30 }, RightHip = { 40, 0, 0 }, LeftHip = { -20, 0, 0 },
			RightKnee = { -50, 0, 0 }, LeftKnee = { -20, 0, 0 }, RootJoint = { 0, 0, 0, 0, -0.6, 0 },
		} },
		{ t = 0.22, ease = "QuadOut", pose = {
			Waist = { -24, 20, 0 }, Neck = { 14, -10, 0 }, RightShoulder = { 95, 0, 0 }, RightElbow = { 0, 0, 0 },
			LeftShoulder = { 20, 0, -50 }, LeftElbow = { 20, 0, 0 }, RightHip = { 60, 0, 0 }, LeftHip = { -35, 0, 0 },
			RightKnee = { -40, 0, 0 }, LeftKnee = { -5, 0, 0 }, RootJoint = { 0, 0, 0, 0, -0.9, 0 },
		} },
		{ t = 0.36, ease = "Linear", pose = { RightShoulder = { 92, 0, 4 } } },
		{ t = 0.55, ease = "CubicInOut", base = true },
	},
}

AnimData.Player.clips.Skill_Slam = {
	length = 0.9,
	keys = {
		{ t = 0, base = true },
		{ t = 0.12, ease = "QuadOut", pose = {
			Waist = { 10, 0, 0 }, RightShoulder = { 30, 0, 10 }, LeftShoulder = { 30, 0, -10 },
			RightHip = { 40, 0, 0 }, LeftHip = { 40, 0, 0 }, RightKnee = { -80, 0, 0 }, LeftKnee = { -80, 0, 0 },
			RootJoint = { 0, 0, 0, 0, -1.0, 0 },
		} },
		{ t = 0.32, ease = "QuadOut", pose = {
			Waist = { 20, 0, 0 }, Neck = { -15, 0, 0 }, RightShoulder = { 175, 0, 10 }, RightElbow = { 30, 0, 0 },
			LeftShoulder = { 165, 0, -10 }, LeftElbow = { 30, 0, 0 }, RightHip = { 10, 0, 0 }, LeftHip = { 10, 0, 0 },
			RightKnee = { -30, 0, 0 }, LeftKnee = { -30, 0, 0 }, RootJoint = { 0, 0, 0, 0, 1.6, 0 },
		} },
		{ t = 0.45, ease = "QuadIn", pose = {
			Waist = { -40, 0, 0 }, Neck = { 20, 0, 0 }, RightShoulder = { 40, 0, 6 }, RightElbow = { 6, 0, 0 },
			LeftShoulder = { 36, 0, -6 }, LeftElbow = { 6, 0, 0 }, RightHip = { 50, 0, 0 }, LeftHip = { 50, 0, 0 },
			RightKnee = { -90, 0, 0 }, LeftKnee = { -90, 0, 0 }, RootJoint = { 0, 0, 0, 0, -1.2, 0 },
		} },
		{ t = 0.65, ease = "Linear", pose = { Waist = { -36, 0, 0 } } },
		{ t = 0.9, ease = "CubicInOut", base = true },
	},
}

-- Weapon attacks (weapons note): each clip lasts as long as its hit (Weapons.LIST[id].hits).
AnimData.Player.clips.DaggerAttack1 = {
	length = 0.26,
	drives = UPPER,
	keys = {
		{ t = 0, base = true },
		{ t = 0.06, ease = "QuadOut", pose = {
			Waist = { -2, -28, 0 }, Neck = { 0, 28, 0 }, RightShoulder = { 96, 0, 46 }, RightElbow = { 60, 0, 0 },
			LeftShoulder = { 34, 0, -24 }, LeftElbow = { 60, 0, 0 },
		} },
		{ t = 0.13, ease = "QuadOut", pose = {
			Waist = { -4, 22, 0 }, Neck = { 0, -16, 0 }, RightShoulder = { 78, 0, -26 }, RightElbow = { 20, 0, 0 },
			LeftShoulder = { 40, 0, -18 }, LeftElbow = { 70, 0, 0 },
		} },
		{ t = 0.26, ease = "CubicInOut", base = true },
	},
}
AnimData.Player.clips.DaggerAttack2 = {
	length = 0.26,
	drives = UPPER,
	keys = {
		{ t = 0, base = true },
		{ t = 0.06, ease = "QuadOut", pose = {
			Waist = { -2, 26, 0 }, Neck = { 0, -24, 0 }, RightShoulder = { 70, 0, -28 }, RightElbow = { 56, 0, 0 },
			LeftShoulder = { 30, 0, -20 }, LeftElbow = { 50, 0, 0 },
		} },
		{ t = 0.13, ease = "QuadOut", pose = {
			Waist = { -4, -26, 0 }, Neck = { 0, 22, 0 }, RightShoulder = { 92, 0, 54 }, RightElbow = { 12, 0, 0 },
			LeftShoulder = { 28, 0, -14 }, LeftElbow = { 50, 0, 0 },
		} },
		{ t = 0.26, ease = "CubicInOut", base = true },
	},
}
AnimData.Player.clips.DaggerAttack3 = {
	length = 0.40,
	drives = UPPER,
	keys = {
		{ t = 0, base = true },
		{ t = 0.09, ease = "QuadOut", pose = {
			Waist = { 4, -24, 0 }, Neck = { 0, 24, 0 }, RightShoulder = { 58, 0, 20 }, RightElbow = { 112, 0, 0 },
			LeftShoulder = { 60, 0, -30 }, LeftElbow = { 40, 0, 0 }, RootJoint = { 0, 0, 0, 0, 0, 0.2 },
		} },
		{ t = 0.16, ease = "QuadOut", pose = {
			Waist = { -10, 24, 0 }, Neck = { 0, -20, 0 }, RightShoulder = { 96, 0, 2 }, RightElbow = { 2, 0, 0 },
			LeftShoulder = { 20, 0, -30 }, LeftElbow = { 70, 0, 0 }, RootJoint = { 0, 0, 0, 0, 0, -0.6 },
		} },
		{ t = 0.24, ease = "Linear", pose = { RightShoulder = { 94, 0, 4 }, RightElbow = { 4, 0, 0 } } },
		{ t = 0.40, ease = "CubicInOut", base = true },
	},
}
AnimData.Player.clips.AxeAttack1 = {
	length = 0.62,
	drives = UPPER,
	keys = {
		{ t = 0, base = true },
		{ t = 0.22, ease = "SineInOut", pose = {
			Waist = { 6, -55, 0 }, Neck = { 0, 50, 0 }, RightShoulder = { 150, 0, 70 }, RightElbow = { 40, 0, 0 },
			LeftShoulder = { 110, 0, 20 }, LeftElbow = { 60, 0, 0 }, RootJoint = { 0, 0, 0, 0, 0, 0.25 },
		} },
		{ t = 0.34, ease = "QuadOut", pose = {
			Waist = { -12, 42, 0 }, Neck = { 0, -30, 0 }, RightShoulder = { 70, 0, -40 }, RightElbow = { 8, 0, 0 },
			LeftShoulder = { 70, 0, -10 }, LeftElbow = { 40, 0, 0 }, RootJoint = { 0, 0, 0, 0, 0, -0.5 },
		} },
		{ t = 0.44, ease = "Linear", pose = { Waist = { -12, 46, 0 }, RightShoulder = { 64, 0, -44 } } },
		{ t = 0.62, ease = "CubicInOut", base = true },
	},
}
AnimData.Player.clips.AxeAttack2 = {
	length = 0.62,
	drives = UPPER,
	keys = {
		{ t = 0, base = true },
		{ t = 0.22, ease = "SineInOut", pose = {
			Waist = { 6, 50, 0 }, Neck = { 0, -46, 0 }, RightShoulder = { 120, 0, -44 }, RightElbow = { 50, 0, 0 },
			LeftShoulder = { 90, 0, -40 }, LeftElbow = { 70, 0, 0 }, RootJoint = { 0, 0, 0, 0, 0, 0.25 },
		} },
		{ t = 0.34, ease = "QuadOut", pose = {
			Waist = { -12, -46, 0 }, Neck = { 0, 34, 0 }, RightShoulder = { 96, 0, 70 }, RightElbow = { 6, 0, 0 },
			LeftShoulder = { 60, 0, 20 }, LeftElbow = { 40, 0, 0 }, RootJoint = { 0, 0, 0, 0, 0, -0.5 },
		} },
		{ t = 0.44, ease = "Linear", pose = { Waist = { -12, -50, 0 }, RightShoulder = { 92, 0, 74 } } },
		{ t = 0.62, ease = "CubicInOut", base = true },
	},
}
AnimData.Player.clips.AxeAttack3 = {
	length = 0.90,
	keys = {
		{ t = 0, base = true },
		{ t = 0.38, ease = "SineInOut", pose = {
			Waist = { 22, 0, 0 }, Neck = { -14, 0, 0 }, RightShoulder = { 178, 0, 12 }, RightElbow = { 50, 0, 0 },
			LeftShoulder = { 172, 0, -12 }, LeftElbow = { 50, 0, 0 }, RightHip = { -20, 0, 0 }, LeftHip = { 30, 0, 0 },
			RightKnee = { -10, 0, 0 }, LeftKnee = { -30, 0, 0 }, RootJoint = { 0, 0, 0, 0, 0.1, 0.3 },
		} },
		{ t = 0.52, ease = "QuadIn", pose = {
			Waist = { -36, 0, 0 }, Neck = { 18, 0, 0 }, RightShoulder = { 44, 0, 6 }, RightElbow = { 6, 0, 0 },
			LeftShoulder = { 40, 0, -6 }, LeftElbow = { 6, 0, 0 }, RightHip = { 30, 0, 0 }, LeftHip = { -30, 0, 0 },
			RightKnee = { -50, 0, 0 }, LeftKnee = { -20, 0, 0 }, RootJoint = { 0, 0, 0, 0, -0.5, -1.2 },
		} },
		{ t = 0.70, ease = "Linear", pose = { Waist = { -32, 0, 0 }, RootJoint = { 0, 0, 0, 0, -0.45, -1.2 } } },
		{ t = 0.90, ease = "CubicInOut", base = true },
	},
}

-- Player walk (5.2): writes into out, scaled by min(speed / 16, 1) from the Guard pose.
function AnimData.playerWalk(speed: number, t: number, out: { [string]: { number } })
	local f = speed / 7.5
	local phi = 2 * math.pi * f * t
	local s, c = math.sin(phi), math.cos(phi)
	local w = math.min(speed / 16, 1)
	local function set(j: string, rx: number, ry: number, rz: number, ox: number, oy: number, oz: number)
		local g = GUARD[j]
		local v = out[j]
		if v == nil then
			v = { 0, 0, 0, 0, 0, 0 }
			out[j] = v
		end
		v[1] = g[1] + (rx - g[1]) * w
		v[2] = g[2] + (ry - g[2]) * w
		v[3] = g[3] + (rz - g[3]) * w
		v[4], v[5], v[6] = ox * w, oy * w, oz * w
	end
	set("RightHip", 30 * s, 0, 0, 0, 0, 0)
	set("LeftHip", -30 * s, 0, 0, 0, 0, 0)
	set("RightKnee", -(10 + 24 * math.max(0, c)), 0, 0, 0, 0, 0)
	set("LeftKnee", -(10 + 24 * math.max(0, -c)), 0, 0, 0, 0, 0)
	set("LeftShoulder", 25 + 14 * s, 0, -14, 0, 0, 0)
	set("RightShoulder", 45 - 4 * s, 0, 12, 0, 0, 0)
	set("Waist", 0, -10 + 4 * s, 0, 0, 0, 0)
	set("RootJoint", 0, 0, 2.5 * s, 0, 0.06 * math.sin(2 * phi), 0)
	for _, j in { "Neck", "RightElbow", "LeftElbow" } do
		set(j, GUARD[j][1], GUARD[j][2], GUARD[j][3], 0, 0, 0)
	end
end

---------------------------------------------------------------------------- Bandit Grunt

local GRUNT_IDLE = {
	RightShoulder = { 20, 0, 8 },
	LeftShoulder = { 15, 0, -8 },
	RootJoint = { -3, 0, 0 },
	Neck = { 0, 0, 0 },
	RightHip = { 0, 0, 0 },
	LeftHip = { 0, 0, 0 },
}

AnimData.Grunt = {
	base = GRUNT_IDLE,
	joints = { "RootJoint", "Neck", "RightShoulder", "LeftShoulder", "RightHip", "LeftHip" },
	clips = {
		Idle = {
			length = 1.6,
			loop = true,
			keys = {
				{ t = 0, base = true },
				{ t = 0.8, ease = "SineInOut", pose = { RightShoulder = { 24, 0, 8 }, RootJoint = { -3, 0, 0, 0, -0.05, 0 } } },
				{ t = 1.6, ease = "SineInOut", base = true },
			},
		},
		Windup = {
			length = 1.20,
			keys = {
				{ t = 0, base = true },
				{ t = 0.20, ease = "SineInOut", pose = { RightShoulder = { 70, 0, 12 }, RootJoint = { 4, 0, 0 } } },
				{ t = 0.60, ease = "SineInOut", pose = {
					RightShoulder = { 165, 0, 10 }, LeftShoulder = { 60, 0, -20 }, RootJoint = { 10, 0, 0, 0, 0, 0.3 },
					Neck = { 8, 0, 0 },
				} },
				{ t = 0.70, ease = "QuadOut", pose = {
					RightShoulder = { 10, 0, 0 }, LeftShoulder = { 30, 0, -12 }, RootJoint = { -14, 0, 0, 0, 0, -0.8 },
					Neck = { -10, 0, 0 },
				} },
				{ t = 1.20, ease = "CubicInOut", base = true },
			},
		},
		Hit = {
			length = 0.18,
			keys = {
				{ t = 0, base = true },
				{ t = 0.06, ease = "QuadOut", pose = {
					RootJoint = { 14, 0, 0 }, Neck = { 16, 0, 0 }, RightShoulder = { 40, 0, 8 },
				} },
				{ t = 0.18, ease = "QuadInOut", base = true },
			},
		},
		Stagger = {
			length = 0.50,
			keys = {
				{ t = 0, base = true },
				{ t = 0.10, ease = "QuadOut", pose = {
					RootJoint = { 28, 0, 0, 0, 0, 0.5 }, RightShoulder = { 40, 0, 35 }, LeftShoulder = { 40, 0, -35 },
					Neck = { 20, 0, 0 },
				} },
				{ t = 0.30, ease = "Linear" },
				{ t = 0.50, ease = "CubicInOut", base = true },
			},
		},
		Dead = {
			length = 1.0,
			hold = true,
			keys = {
				{ t = 0, base = true },
				{ t = 0.25, ease = "QuadOut", pose = {
					RightShoulder = { 150, 0, 25 }, LeftShoulder = { 150, 0, -25 }, RootJoint = { 12, 0, 0 },
				} },
				{ t = 0.70, ease = "QuadIn", pose = { RootJoint = { 88, 0, 0, 0, -2.7, 0.8 } } },
				{ t = 1.00, ease = "BackOut", pose = { RootJoint = { 88, 0, 0, 0, -2.65, 0.8 } } },
			},
		},
	},
}

function AnimData.gruntWalk(speed: number, t: number, out: { [string]: { number } })
	local phi = 2 * math.pi * (speed / 8) * t
	local s = math.sin(phi)
	local function set(j: string, rx: number, ry: number, rz: number, oy: number)
		local v = out[j]
		if v == nil then
			v = { 0, 0, 0, 0, 0, 0 }
			out[j] = v
		end
		v[1], v[2], v[3], v[4], v[5], v[6] = rx, ry, rz, 0, oy, 0
	end
	set("RightHip", 34 * s, 0, 0, 0)
	set("LeftHip", -34 * s, 0, 0, 0)
	set("RightShoulder", 20 - 10 * s, 0, 8, 0)
	set("LeftShoulder", 15 + 25 * s, 0, -8, 0)
	set("RootJoint", -6, 0, 3 * s, 0.07 * math.sin(2 * phi))
	set("Neck", 0, 0, 0, 0)
end

---------------------------------------------------------------------------- Bandit Archer

local ARCHER_IDLE = {
	LeftShoulder = { 60, 0, 20 },
	RightShoulder = { 12, 0, 6 },
	RightElbow = { 15, 0, 0 },
	RootJoint = { -2, 0, 0 },
	Neck = { 0, 0, 0 },
	RightHip = { 0, 0, 0 },
	LeftHip = { 0, 0, 0 },
}

AnimData.Archer = {
	base = ARCHER_IDLE,
	joints = { "RootJoint", "Neck", "RightShoulder", "RightElbow", "LeftShoulder", "RightHip", "LeftHip" },
	clips = {
		Idle = {
			length = 2.0,
			loop = true,
			keys = {
				{ t = 0, base = true },
				{ t = 1.0, ease = "SineInOut", pose = { LeftShoulder = { 63, 0, 20 }, RootJoint = { -2, 0, 0, 0, -0.04, 0 } } },
				{ t = 2.0, ease = "SineInOut", base = true },
			},
		},
		-- The bow arm and body only; the draw arm comes from AnimData.archerDraw and IK.
		Draw = {
			length = 1.30,
			keys = {
				{ t = 0, base = true },
				{ t = 0.15, ease = "QuadOut", pose = { LeftShoulder = { 105.4, 0, 23.6 }, Neck = { -4, 0, 0 } } },
				{ t = 1.00, ease = "Linear" },
				{ t = 1.06, ease = "QuadOut", pose = { LeftShoulder = { 108, 0, 23.6 } } },
				{ t = 1.30, ease = "CubicInOut", base = true },
			},
		},
		Hit = {
			length = 0.35,
			keys = {
				{ t = 0, base = true },
				{ t = 0.08, ease = "QuadOut", pose = {
					RootJoint = { 18, 0, 0 }, RightShoulder = { 30, 0, 40 }, LeftShoulder = { 40, 0, -30 }, Neck = { 14, 0, 0 },
				} },
				{ t = 0.35, ease = "CubicInOut", base = true },
			},
		},
		Dead = {
			length = 0.90,
			hold = true,
			keys = {
				{ t = 0, base = true },
				{ t = 0.20, ease = "QuadOut", pose = {
					RootJoint = { 10, 0, 0 }, RightShoulder = { 140, 0, 30 }, LeftShoulder = { 100, 0, -30 },
				} },
				{ t = 0.90, ease = "QuadIn", pose = { RootJoint = { 88, 0, 0, 0, -2.65, 0.7 } } },
			},
		},
	},
}
AnimData.Archer.clips.Stagger = AnimData.Archer.clips.Hit

function AnimData.archerWalk(speed: number, t: number, out: { [string]: { number } })
	local phi = 2 * math.pi * (math.abs(speed) / 7) * t
	local s = math.sin(phi)
	local function set(j: string, rx: number, ry: number, rz: number, oy: number)
		local v = out[j]
		if v == nil then
			v = { 0, 0, 0, 0, 0, 0 }
			out[j] = v
		end
		v[1], v[2], v[3], v[4], v[5], v[6] = rx, ry, rz, 0, oy, 0
	end
	set("RightHip", 30 * s, 0, 0, 0)
	set("LeftHip", -30 * s, 0, 0, 0)
	set("RightShoulder", 12 - 8 * s, 0, 6, 0)
	set("RightElbow", 15, 0, 0, 0)
	set("LeftShoulder", 60, 0, 20, 0)
	set("RootJoint", -2, 0, 0, 0.05 * math.sin(2 * phi))
	set("Neck", 0, 0, 0, 0)
end

-- The Archer's draw arm (5.6) at time t into the Draw clip.
-- Returns: IK weight, mode ("nock" or "out"), and the nock distance along the bow's +Z (0.457 to 0.95),
-- plus the string pull d (0 to 0.49) for posing the string.
function AnimData.archerDraw(t: number): (number, string, number, number)
	local REST, FULL = 0.457, 0.95
	if t < 0.15 then
		return math.clamp(t / 0.15, 0, 1), "nock", REST, 0
	elseif t < 1.0 then
		local u = (t - 0.15) / 0.85
		local e = -(math.cos(math.pi * u) - 1) / 2
		local z = REST + (FULL - REST) * e
		return 1, "nock", z, z - REST
	end
	-- released: the string snaps back to rest in 0.06 s (BackOut); the hand flies out
	local snap = math.clamp((t - 1.0) / 0.06, 0, 1)
	local c1 = 1.70158
	local back = 1 + (c1 + 1) * (snap - 1) ^ 3 + c1 * (snap - 1) ^ 2
	local d = (FULL - REST) * (1 - back)
	local w = if t < 1.06 then 1 else math.clamp(1 - (t - 1.06) / 0.24, 0, 1)
	return w, "out", FULL, d
end

AnimData.UPPER = UPPER

return AnimData
