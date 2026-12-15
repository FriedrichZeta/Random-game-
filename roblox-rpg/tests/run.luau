--!strict
-- Lune test runner. Runs every tests/*.spec.luau and exits non-zero on any failure.
--
-- A spec file returns a function that receives the harness:
--   return function(t)
--       local describe, it, expect = t.describe, t.it, t.expect
--       describe("Thing", function()
--           it("works", function() expect(1 + 1).toBe(2) end)
--       end)
--   end
--
-- Usage: lune run tests/run.luau            (from roblox-rpg/)

local fs = require("@lune/fs")
local process = require("@lune/process")

local passed, failed = 0, 0
local failures: { string } = {}
local scope: { string } = {}

local function fmt(v: any): string
	if type(v) == "string" then
		return string.format("%q", v)
	end
	return tostring(v)
end

local function describe(name: string, fn: () -> ())
	table.insert(scope, name)
	fn()
	table.remove(scope)
end

local function it(name: string, fn: () -> ())
	local full = table.concat(scope, " > ") .. (if #scope > 0 then " > " else "") .. name
	local ok, err = pcall(fn)
	if ok then
		passed += 1
		print("  ok   " .. full)
	else
		failed += 1
		local line = "  FAIL " .. full .. "\n       " .. tostring(err)
		table.insert(failures, line)
		print(line)
	end
end

local function expect(actual: any)
	local m = {}
	function m.toBe(expected: any)
		if actual ~= expected then
			error(string.format("expected %s, got %s", fmt(expected), fmt(actual)), 2)
		end
	end
	function m.toBeNear(expected: number, eps: number)
		if type(actual) ~= "number" or math.abs(actual - expected) > eps then
			error(string.format("expected %s within %s of %s", fmt(actual), fmt(eps), fmt(expected)), 2)
		end
	end
	function m.toBeBetween(a: number, b: number)
		if type(actual) ~= "number" or actual < a or actual > b then
			error(string.format("expected %s to be between %s and %s", fmt(actual), fmt(a), fmt(b)), 2)
		end
	end
	return m
end

local harness = { describe = describe, it = it, expect = expect }

local files = fs.readDir("tests")
table.sort(files)
for _, file in files do
	if string.sub(file, -10) == ".spec.luau" then
		print(file)
		local ok, err = pcall(function()
			local spec = (require :: any)("./" .. string.sub(file, 1, -6))
			spec(harness)
		end)
		if not ok then
			failed += 1
			local line = "  FAIL " .. file .. " could not load\n       " .. tostring(err)
			table.insert(failures, line)
			print(line)
		end
	end
end

print(string.format("\n%d passed, %d failed", passed, failed))
if failed > 0 then
	print("\nFailures:")
	for _, line in failures do
		print(line)
	end
	process.exit(1)
end
process.exit(0)
