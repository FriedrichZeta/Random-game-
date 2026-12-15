--!strict
-- Torch light pool (look notes section 2): 6 PointLights follow the torches nearest the
-- camera within 80 studs; the 2 nearest cast shadows. Pure: no Roblox APIs.

local TorchPool = {}

TorchPool.MAX_LIGHTS = 6
TorchPool.SHADOWED = 2
TorchPool.RANGE = 80
TorchPool.REASSIGN = 0.5 -- seconds between picks
TorchPool.TWEEN = 0.3
TorchPool.BRIGHTNESS = 1.9
TorchPool.LIGHT_RANGE = 32

type P = { x: number, y: number, z: number }

-- Indices of the torches to light, nearest first.
function TorchPool.pick(torches: { P }, cx: number, cy: number, cz: number): { number }
	local cand = {}
	local r2 = TorchPool.RANGE * TorchPool.RANGE
	for i, p in torches do
		local dx, dy, dz = p.x - cx, p.y - cy, p.z - cz
		local d2 = dx * dx + dy * dy + dz * dz
		if d2 <= r2 then
			table.insert(cand, { i = i, d2 = d2 })
		end
	end
	table.sort(cand, function(a, b)
		if a.d2 == b.d2 then
			return a.i < b.i
		end
		return a.d2 < b.d2
	end)
	local out = {}
	for k = 1, math.min(TorchPool.MAX_LIGHTS, #cand) do
		out[k] = cand[k].i
	end
	return out
end

function TorchPool.hasShadow(rank: number): boolean
	return rank <= TorchPool.SHADOWED
end

-- Brightness and range at time t for a light with phase p.
function TorchPool.flicker(t: number, p: number): (number, number)
	local tau = 2 * math.pi
	local b = TorchPool.BRIGHTNESS * (1 + 0.14 * math.sin(tau * 7 * t + p) + 0.08 * math.sin(tau * 13 * t + 2 * p))
	local r = TorchPool.LIGHT_RANGE * (1 + 0.03 * math.sin(tau * 5 * t + p))
	return b, r
end

return TorchPool
