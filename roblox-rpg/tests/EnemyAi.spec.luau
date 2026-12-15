--!strict
-- Enemy decisions, particle budget, rate limit and arrow geometry (look notes 4.3, 5.8, 7).
local EnemyAi = require("../src/shared/Logic/EnemyAi")
local FxBudget = require("../src/shared/Logic/FxBudget")
local RateLimit = require("../src/shared/Logic/RateLimit")
local ArrowMath = require("../src/shared/Logic/ArrowMath")
local TownLayout = require("../src/shared/Logic/TownLayout")

return function(t)
	local describe, it, expect = t.describe, t.it, t.expect

	local function target(x, z)
		return { id = "p", x = x, z = z, alive = true }
	end

	describe("EnemyAi and the town", function()
		it("treats the town like the safe zone and ignores players there", function()
			for k, v in TownLayout.RECT do
				expect((EnemyAi.TOWN :: any)[k]).toBe(v)
			end
			expect(EnemyAi.inRect(0, 124, 0)).toBe(true)
			expect(EnemyAi.inRect(0, 40, 0)).toBe(false)
			local s = EnemyAi.new("Archer")
			-- a pit 24 studs from a player standing just inside the town: in aggro range, but ignored
			EnemyAi.step(s, 0, { x = 0, z = 40, px = 0, pz = 60, targets = { { id = "p", x = 30, z = 84, alive = true } } })
			expect(s.target).toBe(nil)
			EnemyAi.step(s, 0, { x = 0, z = 40, px = 0, pz = 60, targets = { { id = "p", x = 30, z = 70, alive = true } } })
			expect(s.target ~= nil).toBe(true)
		end)
	end)

	describe("EnemyAi stuck check", function()
		it("jumps after 1.5 s without 1 stud of progress and gives up at 4 s", function()
			local s = EnemyAi.new("Grunt")
			s.mode, s.target = "chase", target(80, 24)
			expect(EnemyAi.stuck(s, 0, 56, 24, true)).toBe(nil)
			expect(EnemyAi.stuck(s, 1.0, 56.3, 24, true)).toBe(nil)
			expect(EnemyAi.stuck(s, 1.6, 56.5, 24, true)).toBe("jump")
			expect(EnemyAi.stuck(s, 4.0, 56.6, 24, true)).toBe("giveUp")
			EnemyAi.giveUp(s)
			expect(s.mode).toBe("return")
			expect(s.target).toBe(nil)
		end)
		it("resets on progress and when not trying to move", function()
			local s = EnemyAi.new("Grunt")
			EnemyAi.stuck(s, 0, 0, 0, true)
			expect(EnemyAi.stuck(s, 1.4, 1.2, 0, true)).toBe(nil)
			expect(EnemyAi.stuck(s, 2.8, 1.5, 0, true)).toBe(nil) -- window restarted at 1.4
			expect(EnemyAi.stuck(s, 3.0, 1.5, 0, false)).toBe(nil)
			expect(EnemyAi.stuck(s, 4.4, 1.5, 0, true)).toBe(nil) -- restarted at 3.0
			expect(EnemyAi.stuck(s, 4.6, 1.5, 0, true)).toBe("jump")
		end)
	end)

	describe("EnemyAi Grunt", function()
		it("chases inside aggro, starts the wind-up within 5 and respects the cooldown", function()
			local s = EnemyAi.new("Grunt")
			local cmd = EnemyAi.step(s, 0, { x = 56, z = 24, px = 56, pz = 24, targets = { target(56, 44) } })
			expect(s.mode).toBe("chase")
			expect(cmd.goal ~= nil).toBe(true)
			cmd = EnemyAi.step(s, 1, { x = 56, z = 40, px = 56, pz = 24, targets = { target(56, 44) } })
			expect(cmd.start).toBe("Windup")
			expect(EnemyAi.resolves(s, 1.6)).toBe(false)
			expect(EnemyAi.resolves(s, 1.65)).toBe(true)
			EnemyAi.step(s, 2.3, { x = 56, z = 40, px = 56, pz = 24, targets = { target(56, 44) } })
			cmd = EnemyAi.step(s, 2.5, { x = 56, z = 40, px = 56, pz = 24, targets = { target(56, 44) } })
			expect(cmd.start).toBe(nil) -- cooldown 1.8 from 1.0
			cmd = EnemyAi.step(s, 2.8, { x = 56, z = 40, px = 56, pz = 24, targets = { target(56, 44) } })
			expect(cmd.start).toBe("Windup")
		end)
		it("ignores far targets and returns home past the leash", function()
			local s = EnemyAi.new("Grunt")
			EnemyAi.step(s, 0, { x = 56, z = 24, px = 56, pz = 24, targets = { target(56, -10) } })
			expect(s.target).toBe(nil)
			s.target = target(56, 70)
			local cmd = EnemyAi.step(s, 0, { x = 56, z = 80, px = 56, pz = 24, targets = { target(56, 70) } })
			expect(s.mode).toBe("return")
			expect(cmd.heal).toBe(true)
		end)
		it("drops a target that enters the safe zone and never walks into it", function()
			local s = EnemyAi.new("Grunt")
			EnemyAi.step(s, 0, { x = 20, z = 40, px = 20, pz = 30, targets = { target(20, 49) } })
			expect(s.target ~= nil).toBe(true)
			EnemyAi.step(s, 0.1, { x = 20, z = 40, px = 20, pz = 30, targets = { target(20, 51) } })
			expect(s.target).toBe(nil)
			local x, z = EnemyAi.clampGoal(0, 60)
			expect(EnemyAi.inRect(x, z, 5.99)).toBe(false)
		end)
		it("flinches on hits 1 and 2 and staggers on a finisher", function()
			local s = EnemyAi.new("Grunt")
			s.mode = "attack"
			s.actionStart = 0
			expect((EnemyAi.onHit(s, 0.3, false))).toBe("Hit")
			expect(s.mode).toBe("attack")
			expect((EnemyAi.onHit(s, 0.4, true))).toBe("Stagger")
			expect(EnemyAi.resolves(s, 0.7)).toBe(false)
		end)
	end)

	describe("EnemyAi Archer", function()
		it("backs away inside 12, draws at a good distance, any hit cancels the draw", function()
			local s = EnemyAi.new("Archer")
			local cmd = EnemyAi.step(s, 0, { x = 0, z = -64, px = 0, pz = -64, targets = { target(0, -56) } })
			expect(cmd.speed).toBe(12)
			cmd = EnemyAi.step(s, 0.1, { x = 0, z = -64, px = 0, pz = -64, targets = { target(0, -40) } })
			expect(cmd.start).toBe("Draw")
			EnemyAi.onHit(s, 0.5, false)
			expect(s.mode).toBe("react")
			expect(EnemyAi.resolves(s, 1.1)).toBe(false)
		end)
		it("does not shoot without a clear ray", function()
			local s = EnemyAi.new("Archer")
			local cmd = EnemyAi.step(s, 0, {
				x = 0, z = -64, px = 0, pz = -64, targets = { target(0, -40) },
				clearShot = function()
					return false
				end,
			})
			expect(cmd.start).toBe(nil)
		end)
	end)

	describe("FxBudget", function()
		it("cuts bursts to the cap and skips tiny remainders", function()
			local b = FxBudget.new()
			expect(FxBudget.request(b, 0, 200, 1)).toBe(200)
			expect(FxBudget.request(b, 0, 50, 1)).toBe(42) -- 300 - 58 - 200
			expect(FxBudget.request(b, 0, 10, 1)).toBe(0)
			expect(FxBudget.alive(b, 0)).toBe(300)
			expect(FxBudget.request(b, 1.0, 10, 1)).toBe(10) -- all expired
		end)
	end)

	describe("RateLimit", function()
		it("allows 6 attacks per second", function()
			local l = RateLimit.new(6)
			local n = 0
			for i = 0, 9 do
				if RateLimit.allow(l, i * 0.05) then
					n += 1
				end
			end
			expect(n).toBe(6)
			expect(RateLimit.allow(l, 1.01)).toBe(true)
		end)
	end)

	describe("ArrowMath", function()
		it("hits a body on the line and misses one 2 studs aside", function()
			expect(ArrowMath.hits(0, 3, 0, 0, 3, -10, 0, 3, -5)).toBe(true)
			expect(ArrowMath.hits(0, 3, 0, 0, 3, -10, 2, 3, -5)).toBe(false)
			expect(ArrowMath.hits(0, 3, 0, 0, 3, -4, 0, 3, -5)).toBe(true) -- within radius of the end
			expect(ArrowMath.hits(0, 3, 0, 0, 3, -3, 0, 3, -5)).toBe(false)
			expect(ArrowMath.flown(2)).toBe(70)
		end)
	end)
end
