--!strict
-- Combo, dodge, stamina and hit tests (look notes 4.1, 4.2, 4.3).
local CombatLogic = require("../src/shared/Logic/CombatLogic")

return function(t)
	local describe, it, expect = t.describe, t.it, t.expect

	describe("CombatLogic combo (server)", function()
		it("starts with hit 1 and chains at the cancel points", function()
			local s = CombatLogic.newCombo()
			expect(CombatLogic.nextSwing(s, 0)).toBe(1)
			CombatLogic.startSwing(s, 1, 0)
			local hit, at = CombatLogic.nextSwing(s, 0.2)
			expect(hit).toBe(nil)
			expect(at).toBeNear(0.25, 1e-9) -- cancel 0.30 minus the 0.05 slack
			expect(CombatLogic.nextSwing(s, 0.25)).toBe(2)
			CombatLogic.startSwing(s, 2, 0.30)
			expect(CombatLogic.nextSwing(s, 0.60)).toBe(3)
			CombatLogic.startSwing(s, 3, 0.60)
			-- 0.60 + 0.50 cooldown after the 0.60 clip = 1.70 from the combo start
			local h2, at2 = CombatLogic.nextSwing(s, 1.2)
			expect(h2).toBe(nil)
			expect(at2).toBeNear(1.65, 1e-9)
			expect(CombatLogic.nextSwing(s, 1.70)).toBe(1)
		end)

		it("goes back to hit 1 after the combo window", function()
			local s = CombatLogic.newCombo()
			CombatLogic.startSwing(s, 1, 0)
			expect(CombatLogic.nextSwing(s, 0.70)).toBe(2) -- end 0.40 + window 0.30
			expect(CombatLogic.nextSwing(s, 0.71)).toBe(1)
		end)

		it("full combo at max speed deals 36 in 1.70 s", function()
			local s = CombatLogic.newCombo()
			local now, dealt = 0, 0
			while true do
				local hit, at = CombatLogic.nextSwing(s, now, 0)
				if hit then
					if hit == 1 and dealt > 0 then
						break
					end
					CombatLogic.startSwing(s, hit, now)
					dealt += math.round(10 * CombatLogic.HITS[hit].mult)
				else
					now = at :: number
				end
			end
			expect(dealt).toBe(36)
			expect(now).toBeNear(1.70, 1e-9)
		end)

		it("hit-react resets the combo and locks attack 0.25 s, dodge 0.15 s", function()
			local s = CombatLogic.newCombo()
			CombatLogic.startSwing(s, 1, 0)
			CombatLogic.hitReact(s, 0.1)
			local hit, at = CombatLogic.nextSwing(s, 0.2)
			expect(hit).toBe(nil)
			expect(at).toBeNear(0.35, 1e-9)
			expect(CombatLogic.nextSwing(s, 0.35)).toBe(1)
			expect(CombatLogic.canDodge(s, 0.2)).toBe(false)
			expect(CombatLogic.canDodge(s, 0.25)).toBe(true)
		end)

		it("allows a dodge only after the swing's active window", function()
			local s = CombatLogic.newCombo()
			CombatLogic.startSwing(s, 3, 0)
			expect(CombatLogic.canDodge(s, 0.31)).toBe(false)
			expect(CombatLogic.canDodge(s, 0.32)).toBe(true)
			CombatLogic.startSwing(s, 1, 2)
			expect(CombatLogic.canDodge(s, 2.19)).toBe(false)
			expect(CombatLogic.canDodge(s, 2.20)).toBe(true)
		end)

		it("marks the active windows", function()
			expect(CombatLogic.isActive(1, 0.09)).toBe(false)
			expect(CombatLogic.isActive(1, 0.10)).toBe(true)
			expect(CombatLogic.isActive(1, 0.20)).toBe(true)
			expect(CombatLogic.isActive(1, 0.21)).toBe(false)
			expect(CombatLogic.isActive(3, 0.25)).toBe(true)
			expect(CombatLogic.isActive(3, 0.33)).toBe(false)
		end)
	end)

	describe("CombatLogic input buffer (client)", function()
		it("fires, queues inside 0.25 s of the cancel point, or drops", function()
			local s = CombatLogic.newCombo()
			expect(CombatLogic.tap(s, 0)).toBe("fire")
			CombatLogic.startSwing(s, 1, 0)
			expect(CombatLogic.tap(s, 0.04)).toBe("drop")
			local kind, at = CombatLogic.tap(s, 0.05)
			expect(kind).toBe("queue")
			expect(at).toBeNear(0.30, 1e-9)
			expect(CombatLogic.tap(s, 0.30)).toBe("fire")
		end)

		it("buffers through the finisher cooldown", function()
			local s = CombatLogic.newCombo()
			CombatLogic.startSwing(s, 3, 0)
			expect(CombatLogic.tap(s, 0.5)).toBe("drop")
			local kind, at = CombatLogic.tap(s, 0.9)
			expect(kind).toBe("queue")
			expect(at).toBeNear(1.10, 1e-9)
		end)
	end)

	describe("CombatLogic stamina and dodge", function()
		it("never goes negative and rejects a dodge under 30", function()
			local st = CombatLogic.newStamina()
			expect(CombatLogic.trySpend(st, 0)).toBe(true)
			expect(CombatLogic.trySpend(st, 0.65)).toBe(true)
			expect(CombatLogic.trySpend(st, 1.30)).toBe(true)
			expect(CombatLogic.staminaAt(st, 1.30)).toBeNear(10, 1e-9)
			expect(CombatLogic.trySpend(st, 2.0)).toBe(false)
			expect(CombatLogic.staminaAt(st, 2.0)).toBeNear(10, 1e-9)
			-- the fourth dodge needs 20 more: 1.0 delay + 0.8 of regen after the third
			expect(CombatLogic.trySpend(st, 3.09)).toBe(false)
			expect(CombatLogic.trySpend(st, 3.10)).toBe(true)
			expect(CombatLogic.staminaAt(st, 3.10)).toBeNear(0, 1e-9)
		end)

		it("regenerates 25/s after a 1 s delay up to 100", function()
			local st = CombatLogic.newStamina()
			CombatLogic.trySpend(st, 0)
			expect(CombatLogic.staminaAt(st, 1.0)).toBeNear(70, 1e-9)
			expect(CombatLogic.staminaAt(st, 2.0)).toBeNear(95, 1e-9)
			expect(CombatLogic.staminaAt(st, 9)).toBe(100)
			CombatLogic.refill(st)
			expect(CombatLogic.staminaAt(st, 0)).toBe(100)
		end)

		it("dodge travels 9 studs in 0.45 s with i-frames 0.05 to 0.35", function()
			expect(CombatLogic.dodgeDistance(0)).toBe(0)
			expect(CombatLogic.dodgeDistance(0.45)).toBeNear(9, 1e-9)
			expect(CombatLogic.dodgeDistance(1)).toBeNear(9, 1e-9)
			expect(CombatLogic.dodgeDistance(0.225)).toBeNear(6.75, 1e-9)
			expect(CombatLogic.isInvulnerable(0, 0.04)).toBe(false)
			expect(CombatLogic.isInvulnerable(0, 0.05)).toBe(true)
			expect(CombatLogic.isInvulnerable(0, 0.35)).toBe(true)
			expect(CombatLogic.isInvulnerable(0, 0.36)).toBe(false)
			expect(CombatLogic.dodgeReady(0, 0.64, 0)).toBe(false)
			expect(CombatLogic.dodgeReady(0, 0.65, 0)).toBe(true)
			expect(CombatLogic.dodgeReady(0, 0.60, 0.05)).toBe(true)
		end)
	end)

	describe("CombatLogic hit tests", function()
		it("uses flat range and the half-angle", function()
			-- attacker at the origin facing -Z
			expect(CombatLogic.inArc(0, 0, 0, -1, 0, -6.9, 7, 50)).toBe(true)
			expect(CombatLogic.inArc(0, 0, 0, -1, 0, -7.1, 7, 50)).toBe(false)
			local a = math.rad(49)
			expect(CombatLogic.inArc(0, 0, 0, -1, 5 * math.sin(a), -5 * math.cos(a), 7, 50)).toBe(true)
			local b = math.rad(51)
			expect(CombatLogic.inArc(0, 0, 0, -1, 5 * math.sin(b), -5 * math.cos(b), 7, 50)).toBe(false)
			expect(CombatLogic.inArc(0, 0, 0, -1, 0, 3, 7, 50)).toBe(false)
			expect(CombatLogic.inArc(0, 0, 0, -1, 0, 0, 7, 50)).toBe(true) -- overlapping counts
		end)

		it("accepts client timestamps within 0.15 s", function()
			expect(CombatLogic.acceptTimestamp(10.1, 10)).toBe(true)
			expect(CombatLogic.acceptTimestamp(9.85, 10)).toBe(true)
			expect(CombatLogic.acceptTimestamp(10.2, 10)).toBe(false)
			expect(CombatLogic.acceptTimestamp(0 / 0, 10)).toBe(false)
		end)

		it("keeps the combo numbers of 4.1", function()
			local h = CombatLogic.HITS
			expect(h[1].range).toBe(7.0)
			expect(h[3].range).toBe(8.0)
			expect(h[3].halfAngle).toBe(60)
			expect(h[3].cancel).toBe(nil)
			expect(h[3].knockback).toBe(5.0)
			expect(h[3].hitStop).toBe(0.10)
		end)
	end)
end
