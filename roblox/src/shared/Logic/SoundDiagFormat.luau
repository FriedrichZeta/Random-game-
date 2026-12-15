-- Pure formatting for the sound diagnostic (tested with Lune in tests/SoundDiagFormat.spec.luau).
-- `results` is a list of { key = string, status = string } (status = AssetFetchStatus name).

local SoundDiagFormat = {}

export type Result = { key: string, status: string }

-- counts per status name
function SoundDiagFormat.counts(results: { Result }): { [string]: number }
	local c: { [string]: number } = {}
	for _, r in results do
		c[r.status] = (c[r.status] or 0) + 1
	end
	return c
end

-- the first `n` (default 3) entries whose status is not "Success"
function SoundDiagFormat.failures(results: { Result }, n: number?): { Result }
	local out: { Result } = {}
	for _, r in results do
		if r.status ~= "Success" then
			table.insert(out, r)
			if #out >= (n or 3) then
				break
			end
		end
	end
	return out
end

-- "Sounds: 25 total, 0 loaded, 25 failed (Failure=25)"
function SoundDiagFormat.summary(results: { Result }): string
	local c = SoundDiagFormat.counts(results)
	local loaded = c.Success or 0
	local failed = #results - loaded
	local names = {}
	for name, count in c do
		if name ~= "Success" then
			table.insert(names, name)
			names[#names] = name .. "=" .. count
		end
	end
	table.sort(names)
	local line = string.format("Sounds: %d total, %d loaded, %d failed", #results, loaded, failed)
	if #names > 0 then
		line ..= " (" .. table.concat(names, ", ") .. ")"
	end
	return line
end

-- summary plus one "key: Status" line per failure (first three)
function SoundDiagFormat.text(results: { Result }): string
	local lines = { SoundDiagFormat.summary(results) }
	for _, r in SoundDiagFormat.failures(results, 3) do
		table.insert(lines, r.key .. ": " .. r.status)
	end
	return table.concat(lines, "\n")
end

return SoundDiagFormat
