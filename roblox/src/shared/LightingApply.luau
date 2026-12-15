--!strict
-- Applies a DayCycle.blend result to Lighting and its effects (look notes 4.2).
-- The Atmosphere is the fog; Fog values are set too, as the fallback Roblox uses if
-- the Atmosphere is ever removed.

local Lighting = game:GetService("Lighting")

local LightingApply = {}

local function c3(c): Color3
	return Color3.new(c.r / 255, c.g / 255, c.b / 255)
end

-- The effect the project file puts in Lighting under this name (default.project.json),
-- if it is there and of the right class.
local function named(name: string, class: string): Instance?
	local e = Lighting:FindFirstChild(name)
	if e and e:IsA(class) then
		return e
	end
	return nil
end

function LightingApply.apply(v, asphalt: BasePart?)
	Lighting.Brightness = v.Brightness
	Lighting.Ambient = c3(v.Ambient)
	Lighting.OutdoorAmbient = c3(v.OutdoorAmbient)
	Lighting.ColorShift_Top = c3(v.ColorShift_Top)
	Lighting.ColorShift_Bottom = c3(v.ColorShift_Bottom)
	Lighting.EnvironmentDiffuseScale = v.EnvironmentDiffuseScale
	Lighting.EnvironmentSpecularScale = v.EnvironmentSpecularScale
	Lighting.ExposureCompensation = v.ExposureCompensation
	Lighting.FogColor = c3(v.FogColor)
	Lighting.FogStart = v.FogStart
	Lighting.FogEnd = v.FogEnd

	local atmosphere = named("Atmosphere", "Atmosphere") :: Atmosphere?
	if atmosphere then
		atmosphere.Density = v.AtmosphereDensity
		atmosphere.Offset = v.AtmosphereOffset
		atmosphere.Color = c3(v.AtmosphereColor)
		atmosphere.Decay = c3(v.AtmosphereDecay)
		atmosphere.Glare = v.AtmosphereGlare
		atmosphere.Haze = v.AtmosphereHaze
	end
	local bloom = named("Bloom", "BloomEffect") :: BloomEffect?
	if bloom then
		bloom.Intensity = v.BloomIntensity
		bloom.Size = v.BloomSize
		bloom.Threshold = v.BloomThreshold
	end
	-- by name: Hud.client adds its own "CardColor" effect for WASTED / BUSTED, which
	-- must never be touched here
	local cc = named("ColorCorrection", "ColorCorrectionEffect") :: ColorCorrectionEffect?
	if cc then
		cc.Brightness = v.CCBrightness
		cc.Contrast = v.CCContrast
		cc.Saturation = v.CCSaturation
		cc.TintColor = c3(v.CCTintColor)
	end
	if asphalt then
		asphalt.Reflectance = v.AsphaltReflectance
	end
end

return LightingApply
