-- Geometry checks for the gun model tables (src/shared/GunModelData.luau), straight from
-- the notes' part tables: part counts, the muzzle-to-palm distances, and the axes.

local Data = require("../src/shared/GunModelData")
local Guns = require("../src/shared/Guns")

local COUNTS = { pistol = 21, revolver = 18, smg = 21, shotgun = 21, ar = 24, sniper = 26, plasma = 21, rocket = 17 }
-- section 1.0: palm to muzzle (3D)
local PALM = { pistol = 0.94, revolver = 1.63, smg = 1.99, shotgun = 2.90, ar = 2.79, sniper = 3.06, plasma = 1.87, rocket = 3.03 }
-- muzzle z from each section's header
local MUZZLE_Z = { pistol = -0.60, revolver = -1.13, smg = -1.66, shotgun = -2.40, ar = -2.40, sniper = -2.74, plasma = -1.55, rocket = -2.75 }

-- Rx * Ry * Rz like CFrame.Angles, row-major
local function rotation(pose)
	local a, b, c = math.rad(pose[1]), math.rad(pose[2]), math.rad(pose[3])
	local ca, sa, cb, sb, cc, sc = math.cos(a), math.sin(a), math.cos(b), math.sin(b), math.cos(c), math.sin(c)
	return {
		cb * cc, -cb * sc, sb,
		ca * sc + sa * sb * cc, ca * cc - sa * sb * sc, -sa * cb,
		sa * sc - ca * sb * cc, sa * cc + ca * sb * sc, ca * cb,
	}
end

-- world-axis aligned half extents of a part (Handle space)
local function halfExtents(p)
	local m = rotation(p.pose or { 0, 0, 0 })
	local h = { p.size[1] / 2, p.size[2] / 2, p.size[3] / 2 }
	local out = {}
	for r = 0, 2 do
		out[r + 1] = math.abs(m[r * 3 + 1]) * h[1] + math.abs(m[r * 3 + 2]) * h[2] + math.abs(m[r * 3 + 3]) * h[3]
	end
	return out
end

return function(t)
	local describe, it, expect = t.describe, t.it, t.expect

	describe("GunModelData", function()
		it("has all 8 guns, each part count as in the notes and at most 40", function()
			expect(#Data.ORDER).toBe(8)
			for _, id in Data.ORDER do
				local n = #Data[id].parts
				expect(n).toBe(COUNTS[id])
				expect(n <= 40).toBe(true)
			end
		end)

		it("agrees with the Guns table on ids", function()
			for i, id in Data.ORDER do
				expect(Guns.ORDER[i]).toBe(id)
			end
		end)

		it("starts every gun with a Handle and has unique part names", function()
			for _, id in Data.ORDER do
				local parts = Data[id].parts
				expect(parts[1].name).toBe("Handle")
				local seen = {}
				for _, p in parts do
					expect(seen[p.name]).toBe(nil)
					seen[p.name] = true
				end
			end
		end)

		it("gives every part a known shape, a valid size and a known colour", function()
			local shapes = { Block = true, Cylinder = true, Ball = true, Wedge = true }
			for _, id in Data.ORDER do
				for _, p in Data[id].parts do
					expect(shapes[p.shape]).toBe(true)
					for k = 1, 3 do
						expect(p.size[k] > 0).toBe(true)
						expect(type(p.off[k])).toBe("number")
					end
					if type(p.color) == "string" then
						expect(Data.PALETTE[p.color] ~= nil).toBe(true)
					else
						expect(#p.color >= 4).toBe(true)
					end
				end
			end
		end)

		it("has a Muzzle on the Barrel and an Eject on the EjectionPort (a Backblast on the rocket)", function()
			for _, id in Data.ORDER do
				local data = Data[id]
				local names = {}
				for _, p in data.parts do
					names[p.name] = p
				end
				local found = {}
				for _, a in data.attachments do
					found[a.name] = a
					expect(names[a.part] ~= nil).toBe(true)
				end
				expect(found.Muzzle.part).toBe("Barrel")
				if id == "rocket" then
					expect(names.EjectionPort).toBe(nil)
					expect(found.Backblast.part).toBe("RearFlare")
				else
					expect(found.Eject.part).toBe("EjectionPort")
					expect(found.Eject.pos[1]).toBe(0.02)
					expect(names.EjectionPort ~= nil).toBe(true)
				end
			end
		end)

		it("points the muzzle along the Handle's -Z, at the front of the gun", function()
			for _, id in Data.ORDER do
				local data = Data[id]
				local mx, _, mz = Data.attachmentPosition(id, "Muzzle")
				expect(mx).toBeNear(0, 1e-9) -- on the centre line, not off to a side
				expect(mz).toBeNear(MUZZLE_Z[id], 0.001)
				-- the barrel is a cylinder turned Y90 (length along Z), so its local +X is -Z
				local barrel
				for _, p in data.parts do
					if p.name == "Barrel" then
						barrel = p
					end
				end
				expect(barrel.shape).toBe("Cylinder")
				expect(barrel.pose[1]).toBe(0)
				expect(barrel.pose[2]).toBe(90)
				expect(barrel.pose[3]).toBe(0)
				-- the muzzle is at or just past the barrel's front face
				expect(mz <= barrel.off[3] - barrel.size[1] / 2 + 1e-9).toBe(true)
			end
		end)

		it("keeps every part behind the muzzle and no part on the wrong axis", function()
			for _, id in Data.ORDER do
				local _, _, mz = Data.attachmentPosition(id, "Muzzle")
				for _, p in Data[id].parts do
					local h = halfExtents(p)
					-- nothing pokes out in front of the muzzle (a hair of tolerance for the pistol barrel)
					if p.off[3] - h[3] < mz - 0.03 then error(id .. " " .. p.name .. " sticks out past the muzzle") end
					-- a cylinder's length is its Size.X: turned Y90 it lies along Z (never X or Y),
					-- turned V along Y
					if p.shape == "Cylinder" and p.pose and p.pose[2] == 90 then
						expect(h[3]).toBeNear(p.size[1] / 2, 1e-9)
					elseif p.shape == "Cylinder" and p.pose and p.pose[3] == 90 then
						expect(h[2]).toBeNear(p.size[1] / 2, 1e-9)
					end
				end
			end
		end)

		it("keeps the Handle's length along Z (the gun points along -Z)", function()
			-- the whole gun is longer in Z than in X or Y
			for _, id in Data.ORDER do
				local minX, maxX, minY, maxY, minZ, maxZ = math.huge, -math.huge, math.huge, -math.huge, math.huge, -math.huge
				for _, p in Data[id].parts do
					local h = halfExtents(p)
					minX, maxX = math.min(minX, p.off[1] - h[1]), math.max(maxX, p.off[1] + h[1])
					minY, maxY = math.min(minY, p.off[2] - h[2]), math.max(maxY, p.off[2] + h[2])
					minZ, maxZ = math.min(minZ, p.off[3] - h[3]), math.max(maxZ, p.off[3] + h[3])
				end
				expect(maxZ - minZ > maxX - minX).toBe(true)
				expect(maxZ - minZ > maxY - minY).toBe(true)
			end
		end)

		it("has the palm-to-muzzle distances from the notes, all well inside the 5.5 stud reach", function()
			for _, id in Data.ORDER do
				local d = Data.palmToMuzzle(id)
				expect(d).toBeNear(PALM[id], 0.01)
				expect(d + 2.3 < 5.5).toBe(true)
			end
		end)

		it("matches the overall lengths of the notes' scale line", function()
			local LENGTH = { pistol = 1.1, revolver = 1.7, plasma = 2.2, smg = 2.8, shotgun = 4.0, ar = 4.0, sniper = 4.3, rocket = 4.65 }
			-- the notes give nominal lengths; the model's bounding length is within a stud of them
			for _, id in Data.ORDER do
				local minZ, maxZ = math.huge, -math.huge
				for _, p in Data[id].parts do
					local h = halfExtents(p)
					minZ, maxZ = math.min(minZ, p.off[3] - h[3]), math.max(maxZ, p.off[3] + h[3])
				end
				expect(math.abs((maxZ - minZ) - LENGTH[id]) < 1.0).toBe(true)
			end
		end)

		it("makes only the Plasma Gun glow (Neon)", function()
			for _, id in Data.ORDER do
				local neon = false
				for _, p in Data[id].parts do
					local mat = if type(p.color) == "string" then Data.PALETTE[p.color][4] else p.color[4]
					if mat == "Neon" then
						neon = true
					end
				end
				expect(neon).toBe(id == "plasma")
			end
		end)
	end)
end
