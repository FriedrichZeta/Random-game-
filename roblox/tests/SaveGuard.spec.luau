--!strict
local SaveGuard = require("../src/shared/Logic/SaveGuard")

return function(t)
	local describe, it, expect = t.describe, t.it, t.expect

	describe("SaveGuard.shouldSave", function()
		it("never saves when the load failed, even if dirty", function()
			expect(SaveGuard.shouldSave({ loaded = false, dirty = true })).toBe(false)
		end)
		it("never saves when not loaded and clean", function()
			expect(SaveGuard.shouldSave({ loaded = false, dirty = false })).toBe(false)
		end)
		it("does not save when loaded and clean", function()
			expect(SaveGuard.shouldSave({ loaded = true, dirty = false })).toBe(false)
		end)
		it("saves when loaded and dirty", function()
			expect(SaveGuard.shouldSave({ loaded = true, dirty = true })).toBe(true)
		end)
	end)
end
