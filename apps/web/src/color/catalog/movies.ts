import type { FilterPreset } from "../filters";

export const MOVIES_FILTERS: FilterPreset[] = [
	{
		type: "dont-look-up",
		name: "Don't Look Up",
		recipe: {
			adjust: {
				contrast: 20,
				saturation: -4,
				fade: 6,
				temperature: -12,
				exposure: -6,
			},
			tones: {
				shadows: { hue: 205, amount: 30 },
				highlights: { hue: 35, amount: 18 },
			},
		},
	},
	{
		type: "budapest",
		name: "Budapest",
		recipe: {
			adjust: { temperature: 10, saturation: 8, fade: 14, contrast: -4 },
			tones: {
				midtones: { hue: 340, amount: 16 },
				highlights: { hue: 30, amount: 18 },
			},
		},
	},
	{
		type: "dunkirk-shore",
		name: "Dunkirk Shore",
		recipe: {
			adjust: { temperature: -14, saturation: -30, contrast: 12, fade: 8 },
			tones: {
				shadows: { hue: 195, amount: 22 },
				highlights: { hue: 45, amount: 10 },
			},
		},
	},
	{
		type: "orange-and-blue",
		name: "Orange & Blue",
		recipe: {
			adjust: { contrast: 20, saturation: -4, fade: 6, vibrance: 10 },
			tones: {
				shadows: { hue: 205, amount: 38 },
				highlights: { hue: 32, amount: 30 },
			},
		},
	},
	{
		type: "sicily",
		name: "Sicily",
		recipe: {
			adjust: { temperature: 16, fade: 10, contrast: 8, saturation: -6 },
			tones: {
				shadows: { hue: 30, amount: 18 },
				highlights: { hue: 45, amount: 24 },
			},
		},
	},
	{
		type: "besson-green",
		name: "Besson Green",
		recipe: {
			adjust: { temperature: 8, contrast: 12 },
			tones: {
				shadows: { hue: 150, amount: 30 },
				highlights: { hue: 52, amount: 22 },
			},
		},
	},
	{
		type: "teal-and-orange",
		name: "Teal & Orange",
		recipe: {
			adjust: { contrast: 20, saturation: -4, fade: 6, vibrance: 12 },
			tones: {
				shadows: { hue: 188, amount: 40 },
				highlights: { hue: 28, amount: 28 },
			},
		},
	},
	{
		type: "teal-and-yellow",
		name: "Teal & Yellow",
		recipe: {
			adjust: { contrast: 20, saturation: -4, fade: 6 },
			tones: {
				shadows: { hue: 185, amount: 34 },
				highlights: { hue: 54, amount: 32 },
			},
		},
	},
	{
		type: "city-romance",
		name: "City Romance",
		recipe: {
			adjust: { temperature: -6, contrast: 10, fade: 8, grain: 10 },
			tones: {
				shadows: { hue: 215, amount: 22 },
				highlights: { hue: 345, amount: 20 },
			},
		},
	},
	{
		type: "cinematic-dusk",
		name: "Cinematic Dusk",
		recipe: {
			adjust: { contrast: 20, saturation: -4, fade: 12, exposure: -8 },
			tones: {
				shadows: { hue: 235, amount: 30 },
				highlights: { hue: 22, amount: 30 },
			},
		},
	},
	{
		type: "antihero",
		name: "Antihero",
		recipe: {
			adjust: { contrast: 26, clarity: 20, saturation: -12 },
			hsl: { red: { hue: 0, saturation: 34, lightness: -6 } },
			tones: { shadows: { hue: 210, amount: 18 } },
		},
	},
	{
		type: "dune-i",
		name: "Dune I",
		recipe: {
			adjust: { temperature: 24, saturation: -26, contrast: 10 },
			hsl: { blue: { hue: 0, saturation: -50, lightness: 0 } },
			tones: {
				shadows: { hue: 28, amount: 20 },
				highlights: { hue: 42, amount: 26 },
			},
		},
	},
	{
		type: "dune-ii",
		name: "Dune II",
		recipe: {
			adjust: { temperature: 30, saturation: -14, contrast: 16 },
			hsl: { blue: { hue: 0, saturation: -60, lightness: 0 } },
			tones: {
				shadows: { hue: 15, amount: 26 },
				highlights: { hue: 36, amount: 34 },
			},
		},
	},
	{
		type: "odd-creatures",
		name: "Odd Creatures",
		recipe: {
			adjust: { saturation: 22, vignette: 22, contrast: 8 },
			tones: {
				shadows: { hue: 215, amount: 26 },
				highlights: { hue: 48, amount: 24 },
			},
			edgeBlur: 16,
		},
	},
	{
		type: "hong-kong-nights",
		name: "Hong Kong Nights",
		recipe: {
			adjust: {
				temperature: 10,
				contrast: 18,
				saturation: 12,
				grain: 18,
				glow: 14,
				exposure: -6,
			},
			tones: {
				shadows: { hue: 155, amount: 34 },
				highlights: { hue: 22, amount: 30 },
			},
		},
	},
	{
		type: "a-summer-story",
		name: "A Summer Story",
		recipe: {
			adjust: { temperature: 14, exposure: 8, fade: 12, grain: 8 },
			hsl: { blue: { hue: -4, saturation: 10, lightness: 4 } },
			tones: { highlights: { hue: 48, amount: 20 } },
		},
	},
	{
		type: "atomic-age",
		name: "Atomic Age",
		recipe: {
			adjust: { temperature: 12, saturation: -28, contrast: 24, clarity: 16 },
			tones: {
				shadows: { hue: 28, amount: 18 },
				highlights: { hue: 40, amount: 20 },
			},
		},
	},
	{
		type: "hollywood-i",
		name: "Hollywood I",
		recipe: {
			adjust: { contrast: 20, saturation: -4, fade: 6 },
			tones: {
				shadows: { hue: 200, amount: 24 },
				highlights: { hue: 35, amount: 18 },
			},
		},
	},
	{
		type: "hollywood-ii",
		name: "Hollywood II",
		recipe: {
			adjust: { contrast: 28, saturation: -4, fade: 6 },
			tones: {
				shadows: { hue: 215, amount: 30 },
				highlights: { hue: 42, amount: 26 },
			},
		},
	},
	{
		type: "night-train",
		name: "Night Train",
		recipe: {
			adjust: { contrast: 28, exposure: 4, vibrance: 15, saturation: 12 },
			tones: {
				shadows: { hue: 200, amount: 34 },
				highlights: { hue: 330, amount: 30 },
			},
		},
	},
	{
		type: "fog-town-brown",
		name: "Fog Town Brown",
		recipe: {
			adjust: {
				temperature: 14,
				saturation: -40,
				fade: 12,
				grain: 30,
				vignette: 30,
				contrast: 10,
			},
			tones: { shadows: { hue: 28, amount: 26 } },
		},
	},
	{
		type: "wizard",
		name: "Wizard",
		recipe: {
			adjust: {
				temperature: -12,
				exposure: -12,
				saturation: -26,
				contrast: 14,
			},
			tones: {
				shadows: { hue: 190, amount: 26 },
				highlights: { hue: 45, amount: 18 },
			},
		},
	},
	{
		type: "mountain-pasture",
		name: "Mountain Pasture",
		recipe: {
			adjust: { temperature: -6, fade: 8 },
			hsl: { green: { hue: -8, saturation: -10, lightness: -8 } },
			tones: {
				shadows: { hue: 205, amount: 20 },
				highlights: { hue: 42, amount: 16 },
			},
		},
	},
	{
		type: "low-key-cinema",
		name: "Low Key Cinema",
		recipe: {
			adjust: {
				exposure: -14,
				contrast: 18,
				highlights: -14,
				saturation: -14,
				vignette: 22,
				fade: 6,
			},
			tones: {
				shadows: { hue: 200, amount: 26 },
				highlights: { hue: 35, amount: 20 },
			},
		},
	},
	{
		type: "scout-camp",
		name: "Scout Camp",
		recipe: {
			adjust: { temperature: 24, fade: 12, saturation: 4 },
			tones: {
				highlights: { hue: 50, amount: 30 },
				shadows: { hue: 60, amount: 14 },
			},
		},
	},
	{
		type: "french-dispatch",
		name: "French Dispatch",
		recipe: {
			adjust: { temperature: 8, saturation: 6, fade: 14, contrast: -4 },
			tones: {
				highlights: { hue: 50, amount: 20 },
				shadows: { hue: 190, amount: 16 },
			},
		},
	},
	{
		type: "city-of-love-ii",
		name: "City Of Love II",
		recipe: {
			adjust: { vibrance: 16, contrast: 10 },
			tones: {
				shadows: { hue: 260, amount: 30 },
				highlights: { hue: 340, amount: 24 },
			},
		},
	},
	{
		type: "city-of-love",
		name: "City Of Love",
		recipe: {
			adjust: { vibrance: 18, contrast: 12 },
			tones: {
				shadows: { hue: 230, amount: 34 },
				highlights: { hue: 36, amount: 26 },
			},
		},
	},
	{
		type: "before-dark",
		name: "Before Dark",
		recipe: {
			adjust: { temperature: 22, fade: 10, glow: 12 },
			tones: {
				shadows: { hue: 255, amount: 14 },
				highlights: { hue: 34, amount: 30 },
			},
		},
	},
	{
		type: "lone-rider",
		name: "Lone Rider",
		recipe: {
			adjust: { temperature: 20, saturation: -24, contrast: 22, clarity: 20 },
			tones: {
				shadows: { hue: 25, amount: 20 },
				highlights: { hue: 42, amount: 20 },
			},
		},
	},
	{
		type: "cinema-lighting",
		name: "Cinema Lighting",
		recipe: {
			adjust: { contrast: 20, saturation: -4, fade: 6, glow: 26 },
			tones: {
				shadows: { hue: 200, amount: 24 },
				highlights: { hue: 35, amount: 18 },
			},
			light: { color: "#3a6cff", x: 0.02, y: 0.4, size: 0.5 },
		},
	},
	{
		type: "thai-resort-rich",
		name: "Thai Resort Rich",
		recipe: {
			adjust: { temperature: 18, contrast: 14, grain: 12 },
			hsl: { green: { hue: -14, saturation: 12, lightness: -12 } },
			tones: {
				shadows: { hue: 155, amount: 18 },
				highlights: { hue: 42, amount: 26 },
			},
		},
	},
	{
		type: "thai-resort-pale",
		name: "Thai Resort Pale",
		recipe: {
			adjust: { temperature: 14, fade: 14, grain: 10 },
			hsl: { green: { hue: -14, saturation: -6, lightness: 0 } },
			tones: { highlights: { hue: 44, amount: 18 } },
		},
	},
	{
		type: "dream-heist",
		name: "Dream Heist",
		recipe: {
			adjust: { temperature: -10, contrast: 20, saturation: -14 },
			tones: {
				shadows: { hue: 210, amount: 28 },
				highlights: { hue: 40, amount: 18 },
			},
		},
	},
	{
		type: "red-desert",
		name: "Red Desert",
		recipe: {
			adjust: { temperature: 24, contrast: 12 },
			hsl: { orange: { hue: -14, saturation: 20, lightness: -4 } },
			tones: {
				shadows: { hue: 355, amount: 24 },
				highlights: { hue: 24, amount: 30 },
			},
		},
	},
	{
		type: "classic-cinema",
		name: "Classic Cinema",
		recipe: {
			adjust: { contrast: 20, saturation: -12, fade: 16, grain: 14 },
			tones: {
				shadows: { hue: 200, amount: 24 },
				highlights: { hue: 35, amount: 18 },
			},
		},
	},
	{
		type: "blue-amber-light",
		name: "Blue Amber Light",
		recipe: {
			adjust: { contrast: 20, saturation: -4, fade: 6 },
			tones: {
				shadows: { hue: 222, amount: 36 },
				highlights: { hue: 38, amount: 36 },
			},
		},
	},
	{
		type: "seattle",
		name: "Seattle",
		recipe: {
			adjust: { temperature: -14, saturation: -18, fade: 10 },
			tones: {
				shadows: { hue: 200, amount: 22 },
				highlights: { hue: 42, amount: 12 },
			},
		},
	},
	{
		type: "lyon",
		name: "Lyon",
		recipe: {
			adjust: { temperature: 14, saturation: -10, contrast: 12, grain: 10 },
			tones: {
				shadows: { hue: 145, amount: 18 },
				highlights: { hue: 42, amount: 22 },
			},
		},
	},
	{
		type: "steel-and-sweat",
		name: "Steel & Sweat",
		recipe: {
			adjust: {
				temperature: -6,
				saturation: -36,
				contrast: 30,
				clarity: 36,
				sharpen: 18,
			},
			tones: {
				shadows: { hue: 205, amount: 20 },
				highlights: { hue: 38, amount: 14 },
			},
		},
	},
	{
		type: "scent-of-autumn",
		name: "Scent Of Autumn",
		recipe: {
			adjust: { temperature: 18, fade: 8, exposure: -6 },
			tones: {
				shadows: { hue: 22, amount: 24 },
				highlights: { hue: 40, amount: 22 },
			},
		},
	},
	{
		type: "painted-reality",
		name: "Painted Reality",
		recipe: {
			adjust: { saturation: 20, contrast: 14, soften: 18 },
			tones: {
				shadows: { hue: 175, amount: 22 },
				highlights: { hue: 42, amount: 28 },
			},
		},
	},
	{
		type: "panther",
		name: "Panther",
		recipe: {
			adjust: {
				exposure: -14,
				contrast: 36,
				highlights: -14,
				saturation: -14,
				vignette: 22,
				fade: 6,
				clarity: 16,
			},
			tones: { shadows: { hue: 268, amount: 26 } },
		},
	},
];
