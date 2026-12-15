--!strict
-- The remotes (look notes 5.7, 5.8). Client to server: Attack(clientTime), Dodge(clientTime, dir),
-- Skill(id, clientTime), Sprint(on, clientTime), the shop's ShopBuy, ShopSell, Drink, WeaponBuy, WeaponSell and
-- WeaponEquip, and QuestAction.
-- Server to client: everything else.
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local NAMES = {
	"Attack", -- client -> server
	"Dodge", -- client -> server
	"ArrowFired", -- (id, origin, dir, t0, maxDist)
	"ArrowEnded", -- (id, point)
	"HitFx", -- (position, amount, hit, attackerUserId, victimUserId, isEnemy)
	"Knock", -- to one player: (dirX, dirZ, distance, time)
	"CoinDrop", -- (position, coins, userIds)
	"LevelUp", -- (userId, level, position)
	"Rejected", -- to one player: (what) "Attack", "Dodge", "Skill" or "Sprint"
	"Skill", -- client -> server: (skillId, clientTime)
	"Sprint", -- client -> server: (on, clientTime)
	"SkillFx", -- (userId, skillId, t0, position, lookX, lookZ)
	"ShopBuy", -- client -> server: (itemId)
	"ShopSell", -- client -> server: (itemId)
	"Drink", -- client -> server: drink a potion
	"ShopResult", -- to one player: (ok, message, sound?) where sound names a SoundConfig sound to play
	"WeaponBuy", -- client -> server: (weaponId), near Garrick
	"WeaponSell", -- client -> server: (weaponId), near Garrick
	"WeaponEquip", -- client -> server: (weaponId), anywhere when idle
	"Notice", -- to one player: (message), e.g. that saving is off this session
	"QuestAction", -- client -> server: (action, questId) where action is "accept" or "turnIn", near the giver
}

local folder = Instance.new("Folder")
folder.Name = "Remotes"
local Net: { [string]: RemoteEvent } = {}
for _, name in NAMES do
	local r = Instance.new("RemoteEvent")
	r.Name = name
	r.Parent = folder
	Net[name] = r
end
folder.Parent = ReplicatedStorage

return Net
