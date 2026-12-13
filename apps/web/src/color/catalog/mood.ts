import type { FilterPreset } from "../filters";

export const MOOD_FILTERS: FilterPreset[] = [
	{
		type: "lover-blue",
		name: "Lover Blue",
		recipe: {
			adjust: { temperature: -18, saturation: -8, fade: 10, glow: 12 },
			tones: {
				shadows: { hue: 220, amount: 24 },
				midtones: { hue: 210, amount: 8 },
			},
		},
	},
	{
		type: "cold-blue",
		name: "Cold Blue",
		recipe: {
			adjust: { temperature: -34, saturation: -6, contrast: 8 },
			tones: { shadows: { hue: 220, amount: 20 } },
		},
	},
	{
		type: "cool-tone",
		name: "Cool Tone",
		recipe: { adjust: { temperature: -22, saturation: -8, contrast: 6 } },
	},
	{
		type: "milky-green",
		name: "Milky Green",
		recipe: {
			adjust: { exposure: 8, fade: 14, saturation: -14, contrast: -6 },
			tones: { midtones: { hue: 130, amount: 14 } },
		},
	},
	{
		type: "ghost",
		name: "Ghost",
		recipe: {
			adjust: { temperature: -14, saturation: -44, fade: 16, glow: 18 },
			tones: { shadows: { hue: 200, amount: 18 } },
		},
	},
	{
		type: "deep-blue",
		name: "Deep Blue",
		recipe: {
			adjust: { temperature: -28, exposure: -10, contrast: 14, saturation: -8 },
			tones: { shadows: { hue: 225, amount: 34 } },
		},
	},
	{
		type: "eclipse",
		name: "Eclipse",
		recipe: {
			adjust: {
				exposure: -24,
				contrast: 18,
				highlights: -14,
				saturation: -14,
				vignette: 42,
				fade: 6,
			},
			tones: { shadows: { hue: 20, amount: 20 } },
		},
	},
	{
		type: "warm-yellow",
		name: "Warm Yellow",
		recipe: {
			adjust: { temperature: 30, fade: 4 },
			tones: { highlights: { hue: 50, amount: 20 } },
		},
	},
	{
		type: "dark-brown",
		name: "Dark Brown",
		recipe: {
			adjust: {
				exposure: -14,
				contrast: 18,
				highlights: -14,
				saturation: -20,
				vignette: 22,
				fade: 6,
				temperature: 12,
			},
			tones: { shadows: { hue: 25, amount: 26 } },
		},
	},
	{
		type: "low-key",
		name: "Low Key",
		recipe: {
			adjust: {
				exposure: -14,
				contrast: 18,
				highlights: -14,
				saturation: -14,
				vignette: 22,
				fade: 6,
			},
		},
	},
	{
		type: "pinecone-brown",
		name: "Pinecone Brown",
		recipe: {
			adjust: { temperature: 14, saturation: -20, contrast: 6 },
			tones: {
				shadows: { hue: 25, amount: 24 },
				midtones: { hue: 30, amount: 12 },
			},
		},
	},
	{
		type: "berlin",
		name: "Berlin",
		recipe: {
			adjust: { temperature: -8, saturation: -34, contrast: 20, clarity: 16 },
			tones: { shadows: { hue: 200, amount: 16 } },
		},
	},
	{
		type: "grey-tone",
		name: "Grey Tone",
		recipe: { adjust: { saturation: -42, fade: 10, contrast: 4 } },
	},
	{
		type: "sand-gold",
		name: "Sand Gold",
		recipe: {
			adjust: { temperature: 18, saturation: -14, fade: 6 },
			tones: {
				highlights: { hue: 45, amount: 24 },
				shadows: { hue: 28, amount: 14 },
			},
		},
	},
	{
		type: "tough",
		name: "Tough",
		recipe: {
			adjust: { contrast: 26, clarity: 30, saturation: -22, sharpen: 20 },
		},
	},
	{
		type: "magenta-plum",
		name: "Magenta Plum",
		recipe: {
			adjust: { contrast: 8 },
			tones: {
				shadows: { hue: 305, amount: 30 },
				highlights: { hue: 340, amount: 18 },
			},
		},
	},
	{
		type: "red-brown",
		name: "Red Brown",
		recipe: {
			adjust: { temperature: 14, saturation: -8, contrast: 8 },
			tones: {
				shadows: { hue: 8, amount: 28 },
				midtones: { hue: 18, amount: 12 },
			},
		},
	},
	{
		type: "blue-grey",
		name: "Blue Grey",
		recipe: {
			adjust: { temperature: -14, saturation: -32, fade: 6 },
			tones: { shadows: { hue: 195, amount: 18 } },
		},
	},
	{
		type: "dark-gold",
		name: "Dark Gold",
		recipe: {
			adjust: {
				exposure: -14,
				contrast: 18,
				highlights: -14,
				saturation: -14,
				vignette: 22,
				fade: 6,
				temperature: 14,
			},
			tones: {
				highlights: { hue: 45, amount: 34 },
				shadows: { hue: 30, amount: 16 },
			},
		},
	},
	{
		type: "dark-humble",
		name: "Dark Humble",
		recipe: {
			adjust: {
				exposure: -14,
				contrast: 18,
				highlights: -14,
				saturation: -28,
				vignette: 22,
				fade: 16,
			},
		},
	},
	{
		type: "somber-green",
		name: "Somber Green",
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
				shadows: { hue: 155, amount: 28 },
				midtones: { hue: 140, amount: 8 },
			},
		},
	},
	{
		type: "denim",
		name: "Denim",
		recipe: {
			adjust: { temperature: -10, saturation: -10, contrast: 10 },
			hsl: { blue: { hue: 4, saturation: 10, lightness: -8 } },
			tones: { shadows: { hue: 215, amount: 26 } },
		},
	},
	{
		type: "understated",
		name: "Understated",
		recipe: { adjust: { exposure: -8, saturation: -20, contrast: 6, fade: 8 } },
	},
	{
		type: "cold-metropolis",
		name: "Cold Metropolis",
		recipe: {
			adjust: { temperature: -24, saturation: -24, contrast: 18, clarity: 14 },
			tones: { shadows: { hue: 212, amount: 22 } },
		},
	},
	{
		type: "calm",
		name: "Calm",
		recipe: { adjust: { temperature: -16, saturation: -16, fade: 8 } },
	},
	{
		type: "cocoa",
		name: "Cocoa",
		recipe: {
			adjust: { temperature: 12, saturation: -16, fade: 8 },
			tones: {
				shadows: { hue: 20, amount: 26 },
				midtones: { hue: 25, amount: 12 },
			},
		},
	},
	{
		type: "ink-green-contrast",
		name: "Ink Green Contrast",
		recipe: {
			adjust: { contrast: 24, saturation: -6 },
			hsl: { green: { hue: 8, saturation: -10, lightness: -16 } },
			tones: { shadows: { hue: 160, amount: 30 } },
		},
	},
	{
		type: "ink-blue",
		name: "Ink Blue",
		recipe: {
			adjust: { contrast: 16, exposure: -8, saturation: -12 },
			tones: { shadows: { hue: 222, amount: 36 } },
		},
	},
	{
		type: "dried-rose",
		name: "Dried Rose",
		recipe: {
			adjust: { saturation: -18, fade: 12, temperature: 4 },
			tones: {
				midtones: { hue: 350, amount: 16 },
				shadows: { hue: 345, amount: 14 },
			},
		},
	},
	{
		type: "shadow-and-glow",
		name: "Shadow & Glow",
		recipe: {
			adjust: {
				exposure: -14,
				contrast: 18,
				highlights: -14,
				saturation: -14,
				vignette: 22,
				fade: 6,
				glow: 34,
			},
			tones: { highlights: { hue: 42, amount: 20 } },
		},
	},
	{
		type: "slightly-dark",
		name: "Slightly Dark",
		recipe: { adjust: { exposure: -14, contrast: 8, saturation: -8 } },
	},
	{
		type: "too-cool",
		name: "Too Cool",
		recipe: {
			adjust: { temperature: -10, contrast: 24, saturation: -26, clarity: 20 },
			tones: { shadows: { hue: 215, amount: 14 } },
		},
	},
	{
		type: "smart-grey",
		name: "Smart Grey",
		recipe: {
			adjust: { saturation: -50, temperature: -6, contrast: 8, fade: 10 },
			tones: { shadows: { hue: 215, amount: 8 } },
		},
	},
	{
		type: "rooftop-coffee",
		name: "Rooftop Coffee",
		recipe: {
			adjust: { temperature: 18, fade: 12, contrast: 4 },
			tones: {
				shadows: { hue: 25, amount: 18 },
				highlights: { hue: 42, amount: 20 },
			},
		},
	},
	{
		type: "dark-grey-low-key",
		name: "Dark Grey Low Key",
		recipe: {
			adjust: {
				exposure: -14,
				contrast: 18,
				highlights: -14,
				saturation: -44,
				vignette: 22,
				fade: 6,
			},
		},
	},
	{
		type: "dark-purple",
		name: "Dark Purple",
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
				shadows: { hue: 275, amount: 34 },
				highlights: { hue: 300, amount: 10 },
			},
		},
	},
	{
		type: "low-key-ii",
		name: "Low Key II",
		recipe: {
			adjust: {
				exposure: -14,
				contrast: 26,
				highlights: -14,
				saturation: -14,
				vignette: 22,
				fade: 6,
				clarity: 12,
			},
		},
	},
	{
		type: "low-key-glow",
		name: "Low Key Glow",
		recipe: {
			adjust: {
				exposure: -14,
				contrast: 18,
				highlights: -14,
				saturation: -14,
				vignette: 22,
				fade: 6,
				glow: 38,
			},
		},
	},
	{
		type: "dark-king",
		name: "Dark King",
		recipe: {
			adjust: {
				exposure: -24,
				contrast: 34,
				highlights: -14,
				saturation: -14,
				vignette: 22,
				fade: 6,
			},
			tones: { shadows: { hue: 350, amount: 14 } },
		},
	},
	{
		type: "brownstone",
		name: "Brownstone",
		recipe: {
			adjust: { temperature: 12, saturation: -14, contrast: 12, clarity: 10 },
			tones: { shadows: { hue: 22, amount: 22 } },
		},
	},
	{
		type: "grey-wild-red",
		name: "Grey Wild Red",
		recipe: {
			adjust: { saturation: -22, fade: 10 },
			hsl: {
				red: { hue: 0, saturation: 40, lightness: 0 },
				orange: { hue: -10, saturation: 24, lightness: 0 },
			},
		},
	},
	{
		type: "charcoal",
		name: "Charcoal",
		recipe: {
			adjust: { saturation: -46, contrast: 26, clarity: 24, exposure: -8 },
			tones: { shadows: { hue: 22, amount: 14 } },
		},
	},
	{
		type: "amber",
		name: "Amber",
		recipe: {
			adjust: { temperature: 26, contrast: 6 },
			tones: {
				shadows: { hue: 28, amount: 28 },
				highlights: { hue: 40, amount: 28 },
			},
		},
	},
	{
		type: "cinnamon",
		name: "Cinnamon",
		recipe: {
			adjust: { temperature: 16, fade: 6 },
			hsl: { orange: { hue: -8, saturation: 12, lightness: -6 } },
			tones: { shadows: { hue: 18, amount: 22 } },
		},
	},
	{
		type: "cashew",
		name: "Cashew",
		recipe: {
			adjust: { temperature: 14, saturation: -16, fade: 14 },
			tones: { highlights: { hue: 42, amount: 16 } },
		},
	},
	{
		type: "pale-orange",
		name: "Pale Orange",
		recipe: {
			adjust: { temperature: 16, saturation: -18, fade: 14 },
			tones: { highlights: { hue: 30, amount: 22 } },
		},
	},
	{
		type: "tea-red",
		name: "Tea Red",
		recipe: {
			adjust: { temperature: 12, saturation: -10, fade: 8 },
			tones: {
				shadows: { hue: 8, amount: 22 },
				highlights: { hue: 30, amount: 16 },
			},
		},
	},
	{
		type: "thorn-red",
		name: "Thorn Red",
		recipe: {
			adjust: {
				exposure: -14,
				contrast: 18,
				highlights: -14,
				saturation: -14,
				vignette: 22,
				fade: 6,
			},
			hsl: { red: { hue: 0, saturation: 30, lightness: -8 } },
			tones: { shadows: { hue: 350, amount: 24 } },
		},
	},
	{
		type: "slate-blue",
		name: "Slate Blue",
		recipe: {
			adjust: { temperature: -18, saturation: -30, fade: 8 },
			tones: { shadows: { hue: 215, amount: 20 } },
		},
	},
	{
		type: "blue-mist",
		name: "Blue Mist",
		recipe: {
			adjust: { temperature: -20, fade: 22, contrast: -8, glow: 12 },
			tones: { shadows: { hue: 215, amount: 20 } },
		},
	},
	{
		type: "light-cool-grey",
		name: "Light Cool Grey",
		recipe: {
			adjust: { temperature: -12, saturation: -28, exposure: 6, fade: 10 },
		},
	},
	{
		type: "mist",
		name: "Mist",
		recipe: {
			adjust: {
				fade: 26,
				contrast: -14,
				saturation: -20,
				glow: 20,
				temperature: -6,
			},
		},
	},
	{
		type: "silver-blue",
		name: "Silver Blue",
		recipe: {
			adjust: { saturation: -50, temperature: -18, contrast: 14 },
			tones: {
				shadows: { hue: 215, amount: 22 },
				highlights: { hue: 205, amount: 10 },
			},
		},
	},
	{
		type: "cloudy",
		name: "Cloudy",
		recipe: {
			adjust: { temperature: -10, saturation: -22, exposure: -4, contrast: 4 },
			tones: { shadows: { hue: 212, amount: 10 } },
		},
	},
	{
		type: "old-money-champagne",
		name: "Old Money Champagne",
		recipe: {
			adjust: { temperature: 14, saturation: -22, fade: 12, grain: 8 },
			tones: {
				highlights: { hue: 42, amount: 20 },
				shadows: { hue: 28, amount: 14 },
			},
		},
	},
	{
		type: "taro-pink",
		name: "Taro Pink",
		recipe: {
			adjust: { saturation: -10, fade: 14, exposure: 6 },
			tones: {
				midtones: { hue: 300, amount: 18 },
				highlights: { hue: 325, amount: 16 },
			},
		},
	},
	{
		type: "premium-dark",
		name: "Premium Dark",
		recipe: {
			adjust: {
				exposure: -14,
				contrast: 18,
				highlights: -14,
				saturation: -14,
				vignette: 22,
				fade: 6,
				clarity: 16,
			},
			tones: {
				shadows: { hue: 215, amount: 12 },
				highlights: { hue: 40, amount: 12 },
			},
		},
	},
	{
		type: "premium-grey",
		name: "Premium Grey",
		recipe: { adjust: { saturation: -46, contrast: 12, fade: 8, clarity: 10 } },
	},
	{
		type: "phantom",
		name: "Phantom",
		recipe: {
			adjust: {
				exposure: -14,
				contrast: 18,
				highlights: -14,
				saturation: -30,
				vignette: 22,
				fade: 6,
				temperature: -16,
				glow: 18,
			},
			tones: { shadows: { hue: 175, amount: 28 } },
		},
	},
	{
		type: "black-ice",
		name: "Black Ice",
		recipe: {
			adjust: {
				exposure: -14,
				contrast: 32,
				highlights: -14,
				saturation: -32,
				vignette: 22,
				fade: 6,
				temperature: -22,
			},
			tones: { shadows: { hue: 205, amount: 24 } },
		},
	},
];
