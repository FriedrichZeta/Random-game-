--!strict
-- Pure save rule. No Roblox globals, requires nothing.
-- A player's coins are written to the DataStore only when their load succeeded
-- (`loaded`) and they changed since the last good save (`dirty`). A failed load
-- therefore never leads to a save that would overwrite their real total.

local SaveGuard = {}

function SaveGuard.shouldSave(state: { loaded: boolean, dirty: boolean }): boolean
	return state.loaded == true and state.dirty == true
end

return SaveGuard
