import type { FilterPreset } from "../filters";

export const FILM_FILTERS: FilterPreset[] = [
	{
		type: "soft-grain",
		name: "Soft Grain",
		recipe: {
			adjust: { grain: 34, fade: 10, contrast: -6, saturation: -8, soften: 10 },
		},
	},
	{
		type: "san-francisco",
		name: "San Francisco",
		recipe: {
			adjust: {
				contrast: 10,
				fade: 14,
				grain: 14,
				saturation: -6,
				temperature: 6,
			},
			tones: {
				shadows: { hue: 190, amount: 18 },
				highlights: { hue: 30, amount: 20 },
			},
		},
	},
	{
		type: "princeton",
		name: "Princeton",
		recipe: {
			adjust: { temperature: 8, saturation: -12, fade: 10, contrast: 6 },
			hsl: { green: { hue: 14, saturation: -20, lightness: -8 } },
			tones: { shadows: { hue: 25, amount: 16 } },
		},
	},
	{
		type: "one-day",
		name: "One Day",
		recipe: {
			adjust: {
				contrast: 10,
				fade: 20,
				grain: 14,
				saturation: -6,
				temperature: 10,
				exposure: 6,
			},
			tones: {
				shadows: { hue: 205, amount: 12 },
				highlights: { hue: 45, amount: 12 },
			},
		},
	},
	{
		type: "phenol-blue",
		name: "Phenol Blue",
		recipe: {
			adjust: {
				contrast: 10,
				fade: 14,
				grain: 14,
				saturation: -6,
				temperature: -12,
			},
			tones: {
				shadows: { hue: 200, amount: 32 },
				highlights: { hue: 60, amount: 16 },
			},
		},
	},
	{
		type: "gold-200",
		name: "Gold 200",
		recipe: {
			adjust: {
				contrast: 10,
				fade: 14,
				grain: 14,
				saturation: 4,
				temperature: 16,
			},
			tones: {
				shadows: { hue: 205, amount: 12 },
				highlights: { hue: 46, amount: 24 },
			},
		},
	},
	{
		type: "classic-n-film",
		name: "Classic N Film",
		recipe: {
			adjust: {
				contrast: 16,
				fade: 14,
				grain: 14,
				saturation: -6,
				sharpen: 10,
			},
			tones: {
				shadows: { hue: 195, amount: 20 },
				highlights: { hue: 50, amount: 14 },
			},
		},
	},
	{
		type: "nostalgic-negative",
		name: "Nostalgic Negative",
		recipe: {
			adjust: {
				contrast: 10,
				fade: 18,
				grain: 14,
				saturation: -6,
				temperature: 20,
			},
			tones: {
				shadows: { hue: 15, amount: 18 },
				highlights: { hue: 44, amount: 26 },
			},
		},
	},
	{
		type: "neutral-fade",
		name: "Neutral Fade",
		recipe: { adjust: { fade: 26, saturation: -18, contrast: 4 } },
	},
	{
		type: "understated-fade",
		name: "Understated Fade",
		recipe: {
			adjust: { exposure: -6, saturation: -24, fade: 24 },
			tones: { shadows: { hue: 200, amount: 8 } },
		},
	},
	{
		type: "medium-format-ii",
		name: "Medium Format II",
		recipe: {
			adjust: {
				temperature: -4,
				contrast: 14,
				clarity: 14,
				sharpen: 14,
				vibrance: 10,
			},
			tones: { shadows: { hue: 210, amount: 10 } },
		},
	},
	{
		type: "medium-format",
		name: "Medium Format",
		recipe: {
			adjust: {
				temperature: 5,
				contrast: 12,
				clarity: 12,
				sharpen: 14,
				vibrance: 8,
			},
			tones: { highlights: { hue: 45, amount: 8 } },
		},
	},
	{
		type: "vintage-film",
		name: "Vintage Film",
		recipe: {
			adjust: {
				contrast: 10,
				fade: 24,
				grain: 26,
				saturation: -6,
				temperature: 10,
			},
			tones: {
				shadows: { hue: 205, amount: 12 },
				highlights: { hue: 45, amount: 12 },
			},
		},
	},
	{
		type: "summer-nostalgia",
		name: "Summer Nostalgia",
		recipe: {
			adjust: {
				contrast: 10,
				fade: 14,
				grain: 14,
				saturation: -6,
				temperature: 18,
				exposure: 8,
			},
			tones: {
				shadows: { hue: 205, amount: 12 },
				highlights: { hue: 48, amount: 24 },
			},
		},
	},
	{
		type: "pacific-memories",
		name: "Pacific Memories",
		recipe: {
			adjust: { contrast: 10, fade: 14, grain: 14, saturation: 4 },
			hsl: { green: { hue: 8, saturation: 10, lightness: 0 } },
			tones: {
				shadows: { hue: 160, amount: 14 },
				highlights: { hue: 45, amount: 10 },
			},
		},
	},
	{
		type: "pacific-film",
		name: "Pacific Film",
		recipe: {
			adjust: {
				contrast: 10,
				fade: 14,
				grain: 14,
				saturation: 2,
				temperature: -6,
			},
			hsl: { green: { hue: 6, saturation: 12, lightness: 0 } },
			tones: {
				shadows: { hue: 165, amount: 16 },
				highlights: { hue: 45, amount: 12 },
			},
		},
	},
	{
		type: "youthful-dream",
		name: "Youthful Dream",
		recipe: {
			adjust: {
				contrast: 10,
				fade: 14,
				grain: 14,
				saturation: -6,
				exposure: 10,
				temperature: -6,
				glow: 12,
			},
			hsl: { cyan: { hue: 0, saturation: 16, lightness: 0 } },
			tones: {
				shadows: { hue: 205, amount: 12 },
				highlights: { hue: 45, amount: 12 },
			},
		},
	},
	{
		type: "slide-100",
		name: "Slide 100",
		recipe: {
			adjust: {
				contrast: 16,
				saturation: 12,
				vibrance: 10,
				temperature: -4,
				sharpen: 8,
			},
			tones: { shadows: { hue: 220, amount: 10 } },
		},
	},
	{
		type: "warm-fade",
		name: "Warm Fade",
		recipe: { adjust: { temperature: 16, fade: 26, saturation: -14 } },
	},
	{
		type: "futuristic-film",
		name: "Futuristic Film",
		recipe: {
			adjust: { contrast: 10, fade: 14, grain: 14, saturation: -6 },
			tones: {
				shadows: { hue: 240, amount: 28 },
				highlights: { hue: 175, amount: 22 },
			},
			shift: 6,
		},
	},
	{
		type: "tungsten-500",
		name: "Tungsten 500",
		recipe: {
			adjust: {
				contrast: 10,
				fade: 14,
				grain: 22,
				saturation: -6,
				temperature: -18,
				glow: 16,
			},
			tones: {
				shadows: { hue: 215, amount: 26 },
				highlights: { hue: 35, amount: 22 },
			},
		},
	},
	{
		type: "fine-grain-100",
		name: "Fine Grain 100",
		recipe: {
			adjust: { saturation: 20, contrast: 16, temperature: 8, grain: 6 },
			hsl: {
				red: { hue: 0, saturation: 14, lightness: -4 },
				blue: { hue: -4, saturation: 16, lightness: -4 },
			},
		},
	},
	{
		type: "golden-200",
		name: "Golden 200",
		recipe: {
			adjust: {
				contrast: 10,
				fade: 10,
				grain: 14,
				saturation: 8,
				temperature: 22,
			},
			tones: {
				shadows: { hue: 205, amount: 12 },
				highlights: { hue: 46, amount: 30 },
			},
		},
	},
	{
		type: "dried-orange",
		name: "Dried Orange",
		recipe: {
			adjust: {
				contrast: 10,
				fade: 14,
				grain: 14,
				saturation: -6,
				temperature: 20,
			},
			hsl: { orange: { hue: -6, saturation: 18, lightness: -4 } },
			tones: {
				shadows: { hue: 205, amount: 12 },
				highlights: { hue: 32, amount: 24 },
			},
		},
	},
	{
		type: "along-the-way",
		name: "Along The Way",
		recipe: {
			adjust: {
				contrast: 10,
				fade: 14,
				grain: 14,
				saturation: -6,
				exposure: 4,
			},
			tones: {
				shadows: { hue: 195, amount: 14 },
				highlights: { hue: 40, amount: 18 },
			},
		},
	},
	{
		type: "rich-orange-grain",
		name: "Rich Orange Grain",
		recipe: {
			adjust: {
				contrast: 10,
				fade: 14,
				grain: 38,
				saturation: 8,
				temperature: 24,
			},
			tones: {
				shadows: { hue: 205, amount: 12 },
				highlights: { hue: 28, amount: 34 },
			},
		},
	},
	{
		type: "sunburn",
		name: "Sunburn",
		recipe: {
			adjust: { temperature: 28, exposure: 14, glow: 18, grain: 20, fade: 10 },
			tones: { highlights: { hue: 40, amount: 30 } },
		},
	},
	{
		type: "classic-400",
		name: "Classic 400",
		recipe: {
			adjust: {
				contrast: 10,
				fade: 14,
				grain: 26,
				saturation: 0,
				temperature: 8,
			},
			hsl: { red: { hue: 4, saturation: 14, lightness: 0 } },
			tones: {
				shadows: { hue: 190, amount: 16 },
				highlights: { hue: 45, amount: 12 },
			},
		},
	},
	{
		type: "natural-fade-i",
		name: "Natural Fade I",
		recipe: { adjust: { fade: 18, saturation: -6 } },
	},
	{
		type: "natural-fade-ii",
		name: "Natural Fade II",
		recipe: { adjust: { fade: 28, saturation: -10, temperature: 5 } },
	},
	{
		type: "blue-green-film",
		name: "Blue Green Film",
		recipe: {
			adjust: { contrast: 10, fade: 14, grain: 14, saturation: -6 },
			tones: {
				shadows: { hue: 185, amount: 30 },
				highlights: { hue: 45, amount: 12 },
				midtones: { hue: 175, amount: 8 },
			},
		},
	},
	{
		type: "yellow-fade",
		name: "Yellow Fade",
		recipe: {
			adjust: { temperature: 12, fade: 26, saturation: -10 },
			tones: { highlights: { hue: 54, amount: 24 } },
		},
	},
	{
		type: "slightly-retro",
		name: "Slightly Retro",
		recipe: {
			adjust: { fade: 12, temperature: 8, grain: 10 },
			tones: {
				shadows: { hue: 25, amount: 8 },
				highlights: { hue: 48, amount: 12 },
			},
		},
	},
	{
		type: "encounter",
		name: "Encounter",
		recipe: {
			adjust: {
				contrast: 10,
				fade: 14,
				grain: 14,
				saturation: -6,
				exposure: 6,
				glow: 12,
			},
			tones: {
				shadows: { hue: 205, amount: 12 },
				highlights: { hue: 345, amount: 14 },
			},
		},
	},
];
