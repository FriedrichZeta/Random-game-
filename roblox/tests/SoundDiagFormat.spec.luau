-- Tests for src/shared/Logic/SoundDiagFormat.luau

local F = require("../src/shared/Logic/SoundDiagFormat")

return function(t)
	local describe, it, expect = t.describe, t.it, t.expect

	local function fails(n)
		local r = {}
		for i = 1, n do
			table.insert(r, { key = "k" .. i, status = "Failure" })
		end
		return r
	end

	describe("SoundDiagFormat", function()
		it("counts per status", function()
			local c = F.counts({
				{ key = "a", status = "Success" },
				{ key = "b", status = "Failure" },
				{ key = "c", status = "Failure" },
				{ key = "d", status = "TimedOut" },
			})
			expect(c.Success).toBe(1)
			expect(c.Failure).toBe(2)
			expect(c.TimedOut).toBe(1)
		end)

		it("summarises all failed", function()
			expect(F.summary(fails(25))).toBe("Sounds: 25 total, 0 loaded, 25 failed (Failure=25)")
		end)

		it("summarises all loaded without a bracket", function()
			expect(F.summary({ { key = "a", status = "Success" } })).toBe("Sounds: 1 total, 1 loaded, 0 failed")
		end)

		it("lists the first three failures only", function()
			local r = fails(5)
			table.insert(r, 1, { key = "ok", status = "Success" })
			local f = F.failures(r)
			expect(#f).toBe(3)
			expect(f[1].key).toBe("k1")
			expect(f[3].key).toBe("k3")
			expect(F.text(r)).toBe(
				"Sounds: 6 total, 1 loaded, 5 failed (Failure=5)\nk1: Failure\nk2: Failure\nk3: Failure"
			)
		end)

		it("handles empty input", function()
			expect(F.summary({})).toBe("Sounds: 0 total, 0 loaded, 0 failed")
			expect(#F.failures({})).toBe(0)
			expect(F.text({})).toBe("Sounds: 0 total, 0 loaded, 0 failed")
		end)
	end)
end
