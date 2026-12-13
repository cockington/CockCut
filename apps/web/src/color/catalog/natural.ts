import type { FilterPreset } from "../filters";

export const NATURAL_FILTERS: FilterPreset[] = [
	{
		type: "pure",
		name: "Pure",
		recipe: {
			adjust: {
				contrast: 6,
				vibrance: 14,
				exposure: 12,
				sharpen: 10,
				temperature: -5,
				highlights: 6,
			},
		},
	},
	{
		type: "everyday-i",
		name: "Everyday I",
		recipe: {
			adjust: { contrast: 6, vibrance: 14, exposure: 6, sharpen: 10, fade: 6 },
		},
	},
	{
		type: "everyday-ii",
		name: "Everyday II",
		recipe: {
			adjust: {
				contrast: 2,
				vibrance: 14,
				exposure: 6,
				sharpen: 10,
				temperature: 6,
				fade: 10,
			},
		},
	},
	{
		type: "white-tea",
		name: "White Tea",
		recipe: {
			adjust: { exposure: 10, fade: 10, saturation: -14, contrast: -8 },
			tones: { midtones: { hue: 60, amount: 8 } },
		},
	},
	{
		type: "natural",
		name: "Natural",
		recipe: { adjust: { contrast: 4, vibrance: 14, exposure: 6, sharpen: 10 } },
	},
	{
		type: "humble",
		name: "Humble",
		recipe: {
			adjust: { saturation: -18, fade: 10, contrast: -4, temperature: 4 },
		},
	},
	{
		type: "bright-i",
		name: "Bright I",
		recipe: { adjust: { saturation: 18, vibrance: 18, contrast: 6 } },
	},
	{
		type: "bright-ii",
		name: "Bright II",
		recipe: { adjust: { saturation: 28, vibrance: 24, contrast: 10 } },
	},
	{
		type: "crisp-air",
		name: "Crisp Air",
		recipe: {
			adjust: {
				contrast: 6,
				vibrance: 14,
				exposure: 10,
				sharpen: 22,
				temperature: -12,
			},
		},
	},
	{
		type: "sunlight",
		name: "Sunlight",
		recipe: {
			adjust: { temperature: 14, exposure: 8, vibrance: 12 },
			tones: { highlights: { hue: 50, amount: 14 } },
		},
	},
	{
		type: "vivid",
		name: "Vivid",
		recipe: {
			adjust: { saturation: 22, vibrance: 22, contrast: 8, sharpen: 8 },
		},
	},
	{
		type: "vivid-ii",
		name: "Vivid II",
		recipe: {
			adjust: { saturation: 32, vibrance: 20, contrast: 14, sharpen: 12 },
		},
	},
	{
		type: "concentrate",
		name: "Concentrate",
		recipe: {
			adjust: { clarity: 18, contrast: 8, vignette: 16, saturation: -6 },
		},
	},
	{
		type: "holiday",
		name: "Holiday",
		recipe: {
			adjust: {
				contrast: 6,
				vibrance: 14,
				exposure: 6,
				sharpen: 10,
				temperature: 12,
			},
			tones: { highlights: { hue: 48, amount: 12 } },
		},
	},
	{
		type: "city-walk",
		name: "City Walk",
		recipe: {
			adjust: { contrast: 10, saturation: -8, clarity: 12 },
			tones: {
				shadows: { hue: 205, amount: 12 },
				highlights: { hue: 38, amount: 8 },
			},
		},
	},
	{
		type: "color-boost",
		name: "Color Boost",
		recipe: { adjust: { vibrance: 40, saturation: 8 } },
	},
	{
		type: "hope",
		name: "Hope",
		recipe: {
			adjust: {
				contrast: 6,
				vibrance: 14,
				exposure: 6,
				sharpen: 10,
				temperature: 10,
				glow: 12,
			},
			tones: { highlights: { hue: 48, amount: 10 } },
		},
	},
	{
		type: "brighten",
		name: "Brighten",
		recipe: { adjust: { exposure: 14, shadows: 16, vibrance: 8 } },
	},
	{
		type: "modern",
		name: "Modern",
		recipe: {
			adjust: {
				contrast: 14,
				saturation: -10,
				temperature: -6,
				clarity: 12,
				fade: 4,
			},
		},
	},
	{
		type: "daylight",
		name: "Daylight",
		recipe: { adjust: { temperature: 10, exposure: 8, vibrance: 10 } },
	},
	{
		type: "lively-street",
		name: "Lively Street",
		recipe: {
			adjust: {
				exposure: 6,
				contrast: 14,
				vibrance: 18,
				clarity: 12,
				sharpen: 12,
			},
		},
	},
	{
		type: "sunny",
		name: "Sunny",
		recipe: {
			adjust: {
				contrast: 6,
				vibrance: 14,
				exposure: 6,
				sharpen: 10,
				temperature: 5,
			},
			hsl: { blue: { hue: -4, saturation: 14, lightness: 0 } },
		},
	},
	{
		type: "warm-sun",
		name: "Warm Sun",
		recipe: {
			adjust: { temperature: 20, exposure: 6 },
			tones: { highlights: { hue: 45, amount: 18 } },
		},
	},
	{
		type: "rich-color",
		name: "Rich Color",
		recipe: { adjust: { saturation: 30, contrast: 16, blacks: -8 } },
	},
	{
		type: "pastel",
		name: "Pastel",
		recipe: {
			adjust: { exposure: 10, saturation: -16, fade: 16, contrast: -12 },
		},
	},
	{
		type: "tv-commercial",
		name: "TV Commercial",
		recipe: {
			adjust: {
				contrast: 14,
				saturation: 16,
				exposure: 6,
				sharpen: 20,
				clarity: 10,
			},
		},
	},
	{
		type: "salt-style",
		name: "Salt Style",
		recipe: {
			adjust: {
				temperature: -8,
				saturation: -26,
				exposure: 8,
				fade: 12,
				contrast: -4,
			},
		},
	},
	{
		type: "bright-glimmer",
		name: "Bright Glimmer",
		recipe: { adjust: { exposure: 14, glow: 22, vibrance: 8 } },
	},
	{
		type: "soft-primrose",
		name: "Soft Primrose",
		recipe: {
			adjust: { temperature: 14, exposure: 8, saturation: -6, fade: 8 },
			tones: { highlights: { hue: 54, amount: 16 } },
		},
	},
	{
		type: "sunshine",
		name: "Sunshine",
		recipe: {
			adjust: { temperature: 18, exposure: 6, vibrance: 14 },
			tones: { highlights: { hue: 50, amount: 14 } },
		},
	},
	{
		type: "casual",
		name: "Casual",
		recipe: {
			adjust: { fade: 10, saturation: -6, temperature: 5, contrast: 4 },
		},
	},
	{
		type: "high-saturation",
		name: "High Saturation",
		recipe: { adjust: { saturation: 40, contrast: 6 } },
	},
];
