import type { FilterPreset } from "../filters";

export const NIGHT_FILTERS: FilterPreset[] = [
	{
		type: "party-tonight",
		name: "Party Tonight",
		recipe: {
			adjust: { contrast: 16, exposure: 4, vibrance: 15, glow: 26 },
			tones: {
				shadows: { hue: 275, amount: 30 },
				highlights: { hue: 330, amount: 18 },
			},
		},
	},
	{
		type: "las-vegas",
		name: "Las Vegas",
		recipe: {
			adjust: {
				contrast: 16,
				exposure: 4,
				vibrance: 15,
				temperature: 14,
				saturation: 12,
			},
			tones: {
				shadows: { hue: 300, amount: 22 },
				highlights: { hue: 42, amount: 26 },
			},
		},
	},
	{
		type: "moonlit-night",
		name: "Moonlit Night",
		recipe: {
			adjust: {
				temperature: -26,
				exposure: -16,
				saturation: -20,
				contrast: 12,
				vignette: 18,
			},
			tones: { shadows: { hue: 222, amount: 32 } },
		},
	},
	{
		type: "jazz",
		name: "Jazz",
		recipe: {
			adjust: {
				exposure: -14,
				contrast: 18,
				highlights: -14,
				saturation: -14,
				vignette: 22,
				fade: 6,
				temperature: 10,
			},
			tones: {
				shadows: { hue: 230, amount: 20 },
				highlights: { hue: 40, amount: 22 },
			},
		},
	},
	{
		type: "cyberpunk-city",
		name: "Cyberpunk City",
		recipe: {
			adjust: {
				contrast: 16,
				exposure: 4,
				vibrance: 15,
				glow: 22,
				saturation: 10,
			},
			hsl: {
				cyan: { hue: 0, saturation: 26, lightness: 0 },
				magenta: { hue: 0, saturation: 26, lightness: 0 },
			},
			tones: {
				shadows: { hue: 225, amount: 46 },
				highlights: { hue: 318, amount: 36 },
			},
		},
	},
	{
		type: "tunnel",
		name: "Tunnel",
		recipe: {
			adjust: {
				exposure: -14,
				contrast: 26,
				highlights: -14,
				saturation: -14,
				vignette: 22,
				fade: 6,
			},
			tones: {
				shadows: { hue: 185, amount: 26 },
				highlights: { hue: 45, amount: 20 },
			},
		},
	},
	{
		type: "candlelight",
		name: "Candlelight",
		recipe: {
			adjust: { temperature: 32, exposure: -8, vignette: 22, glow: 16 },
			tones: {
				shadows: { hue: 15, amount: 20 },
				highlights: { hue: 38, amount: 26 },
			},
		},
	},
	{
		type: "cyberpunk",
		name: "Cyberpunk",
		recipe: {
			adjust: {
				contrast: 16,
				exposure: 4,
				vibrance: 15,
				glow: 26,
				saturation: 14,
			},
			tones: {
				shadows: { hue: 240, amount: 48 },
				highlights: { hue: 310, amount: 40 },
			},
			shift: 8,
		},
	},
	{
		type: "speakeasy",
		name: "Speakeasy",
		recipe: {
			adjust: {
				exposure: -14,
				contrast: 18,
				highlights: -14,
				saturation: -14,
				vignette: 22,
				fade: 6,
				temperature: 20,
				glow: 10,
			},
			tones: {
				shadows: { hue: 25, amount: 24 },
				highlights: { hue: 40, amount: 28 },
			},
		},
	},
	{
		type: "twilight-star",
		name: "Twilight Star",
		recipe: {
			adjust: { exposure: -6, glow: 22, contrast: 10 },
			tones: {
				shadows: { hue: 255, amount: 34 },
				highlights: { hue: 320, amount: 16 },
			},
		},
	},
	{
		type: "tokyo-nightlife",
		name: "Tokyo Nightlife",
		recipe: {
			adjust: { contrast: 16, exposure: 4, vibrance: 15, glow: 20 },
			tones: {
				shadows: { hue: 210, amount: 38 },
				highlights: { hue: 330, amount: 26 },
			},
		},
	},
	{
		type: "subway",
		name: "Subway",
		recipe: {
			adjust: { temperature: -8, saturation: -14, contrast: 14 },
			tones: {
				shadows: { hue: 165, amount: 26 },
				highlights: { hue: 60, amount: 18 },
			},
		},
	},
	{
		type: "vintage-bar",
		name: "Vintage Bar",
		recipe: {
			adjust: {
				exposure: -14,
				contrast: 18,
				highlights: -14,
				saturation: -14,
				vignette: 22,
				fade: 6,
				temperature: 22,
				grain: 12,
			},
			tones: {
				shadows: { hue: 355, amount: 18 },
				highlights: { hue: 38, amount: 30 },
			},
		},
	},
	{
		type: "orange-street-shadows",
		name: "Orange Street Shadows",
		recipe: {
			adjust: { temperature: 20, contrast: 18, exposure: -6 },
			tones: {
				shadows: { hue: 215, amount: 22 },
				highlights: { hue: 28, amount: 30 },
			},
		},
	},
	{
		type: "dark-night",
		name: "Dark Night",
		recipe: {
			adjust: { temperature: -14, exposure: -18, contrast: 14, vignette: 20 },
			tones: { shadows: { hue: 225, amount: 24 } },
		},
	},
	{
		type: "night-glow",
		name: "Night Glow",
		recipe: {
			adjust: { contrast: 16, exposure: -6, vibrance: 15, glow: 44 },
			tones: {
				shadows: { hue: 235, amount: 22 },
				highlights: { hue: 320, amount: 10 },
			},
		},
	},
	{
		type: "night-gold",
		name: "Night Gold",
		recipe: {
			adjust: { exposure: -10, glow: 20, contrast: 12 },
			tones: {
				shadows: { hue: 225, amount: 22 },
				highlights: { hue: 42, amount: 38 },
			},
		},
	},
	{
		type: "flirtation",
		name: "Flirtation",
		recipe: {
			adjust: { exposure: -6, glow: 22, soften: 14 },
			tones: {
				shadows: { hue: 320, amount: 26 },
				highlights: { hue: 15, amount: 22 },
			},
		},
	},
	{
		type: "brilliant",
		name: "Brilliant",
		recipe: {
			adjust: {
				contrast: 16,
				exposure: 8,
				vibrance: 15,
				glow: 30,
				saturation: 14,
			},
			tones: {
				shadows: { hue: 235, amount: 22 },
				highlights: { hue: 320, amount: 10 },
			},
		},
	},
	{
		type: "pink-haze-neon",
		name: "Pink Haze Neon",
		recipe: {
			adjust: { glow: 34, fade: 10 },
			tones: {
				shadows: { hue: 285, amount: 30 },
				highlights: { hue: 335, amount: 34 },
			},
		},
	},
	{
		type: "sunset-party",
		name: "Sunset Party",
		recipe: {
			adjust: { temperature: 20, glow: 22, saturation: 8 },
			tones: {
				shadows: { hue: 290, amount: 28 },
				highlights: { hue: 24, amount: 32 },
			},
		},
	},
	{
		type: "cyber-yellow",
		name: "Cyber Yellow",
		recipe: {
			adjust: {
				contrast: 30,
				exposure: 4,
				vibrance: 15,
				saturation: 12,
				glow: 18,
			},
			tones: {
				shadows: { hue: 200, amount: 36 },
				highlights: { hue: 56, amount: 40 },
			},
		},
	},
	{
		type: "cyber-blue",
		name: "Cyber Blue",
		recipe: {
			adjust: { contrast: 16, exposure: 4, vibrance: 15, glow: 20 },
			tones: {
				shadows: { hue: 222, amount: 50 },
				highlights: { hue: 185, amount: 26 },
				midtones: { hue: 210, amount: 18 },
			},
		},
	},
	{
		type: "sparkling-party",
		name: "Sparkling Party",
		recipe: {
			adjust: {
				contrast: 16,
				exposure: 4,
				vibrance: 15,
				glow: 40,
				saturation: 16,
			},
			tones: {
				shadows: { hue: 235, amount: 22 },
				highlights: { hue: 48, amount: 20 },
			},
		},
	},
	{
		type: "neon-i",
		name: "Neon I",
		recipe: {
			adjust: {
				contrast: 16,
				exposure: 4,
				vibrance: 15,
				saturation: 20,
				glow: 30,
			},
			tones: {
				shadows: { hue: 245, amount: 36 },
				highlights: { hue: 320, amount: 30 },
			},
		},
	},
	{
		type: "neon-ii",
		name: "Neon II",
		recipe: {
			adjust: {
				contrast: 16,
				exposure: 4,
				vibrance: 15,
				saturation: 24,
				glow: 34,
			},
			tones: {
				shadows: { hue: 190, amount: 36 },
				highlights: { hue: 300, amount: 36 },
			},
		},
	},
];
