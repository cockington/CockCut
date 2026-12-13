import type { FilterPreset } from "../filters";

export const QUALITY_FILTERS: FilterPreset[] = [
	{
		type: "enhance",
		name: "Enhance",
		recipe: { adjust: { sharpen: 42, clarity: 26, contrast: 8, vibrance: 10 } },
	},
	{
		type: "hd-dark",
		name: "HD Dark",
		recipe: {
			adjust: {
				sharpen: 42,
				clarity: 26,
				contrast: 20,
				vibrance: 10,
				exposure: -14,
				vignette: 14,
			},
		},
	},
	{
		type: "lucid-plus",
		name: "Lucid Plus",
		recipe: {
			adjust: {
				sharpen: 42,
				clarity: 36,
				contrast: 8,
				vibrance: 10,
				exposure: 6,
				temperature: -4,
			},
		},
	},
	{
		type: "crisp-4k",
		name: "Crisp 4K",
		recipe: { adjust: { sharpen: 50, clarity: 18, contrast: 6 } },
	},
	{
		type: "crisp-8k",
		name: "Crisp 8K",
		recipe: { adjust: { sharpen: 66, clarity: 28, contrast: 8, vibrance: 6 } },
	},
	{
		type: "dehaze-grey",
		name: "Dehaze Grey",
		recipe: {
			adjust: { contrast: 22, clarity: 26, blacks: -12, vibrance: 16 },
		},
	},
	{
		type: "dehaze",
		name: "Dehaze",
		recipe: {
			adjust: { contrast: 18, clarity: 44, blacks: -18, vibrance: 14 },
		},
	},
	{
		type: "dim-and-crisp",
		name: "Dim & Crisp",
		recipe: {
			adjust: { exposure: -12, sharpen: 36, clarity: 24, contrast: 10 },
		},
	},
	{
		type: "low-light-rescue",
		name: "Low Light Rescue",
		recipe: {
			adjust: {
				exposure: 18,
				shadows: 40,
				highlights: -10,
				soften: 14,
				vibrance: 10,
			},
		},
	},
	{
		type: "clear",
		name: "Clear",
		recipe: { adjust: { sharpen: 30, clarity: 16 } },
	},
	{
		type: "clear-and-cool",
		name: "Clear & Cool",
		recipe: {
			adjust: { sharpen: 32, clarity: 18, temperature: -16 },
			tones: { shadows: { hue: 215, amount: 10 } },
		},
	},
	{
		type: "clear-and-dehazed",
		name: "Clear & Dehazed",
		recipe: { adjust: { sharpen: 30, clarity: 30, contrast: 14, blacks: -10 } },
	},
	{
		type: "quality-repair",
		name: "Quality Repair",
		recipe: { adjust: { soften: 24, sharpen: 44, clarity: 14, vibrance: 8 } },
	},
	{
		type: "texture",
		name: "Texture",
		recipe: { adjust: { clarity: 36, contrast: 8, sharpen: 14 } },
	},
	{
		type: "texture-dark",
		name: "Texture Dark",
		recipe: {
			adjust: { clarity: 38, exposure: -12, contrast: 12, saturation: -8 },
		},
	},
	{
		type: "texture-contrast",
		name: "Texture Contrast",
		recipe: { adjust: { clarity: 36, contrast: 28, sharpen: 14 } },
	},
	{
		type: "backlight-rescue",
		name: "Backlight Rescue",
		recipe: {
			adjust: { shadows: 54, blacks: 14, highlights: -16, vibrance: 12 },
		},
	},
	{
		type: "cloudy-day-rescue",
		name: "Cloudy Day Rescue",
		recipe: {
			adjust: {
				temperature: 12,
				exposure: 8,
				contrast: 14,
				vibrance: 28,
				clarity: 16,
			},
		},
	},
	{
		type: "hd-boost",
		name: "HD Boost",
		recipe: { adjust: { sharpen: 54, clarity: 34, contrast: 8, vibrance: 10 } },
	},
	{
		type: "hd-cinema-screen",
		name: "HD Cinema Screen",
		recipe: {
			adjust: { sharpen: 42, clarity: 26, contrast: 16, vibrance: 10 },
			tones: {
				shadows: { hue: 205, amount: 18 },
				highlights: { hue: 36, amount: 14 },
			},
		},
	},
	{
		type: "hd-warm",
		name: "HD Warm",
		recipe: {
			adjust: {
				sharpen: 42,
				clarity: 26,
				contrast: 8,
				vibrance: 10,
				temperature: 14,
			},
			tones: { highlights: { hue: 42, amount: 10 } },
		},
	},
	{
		type: "hd-food",
		name: "HD Food",
		recipe: {
			adjust: {
				sharpen: 42,
				clarity: 26,
				contrast: 8,
				vibrance: 28,
				temperature: 10,
			},
			hsl: { orange: { hue: 0, saturation: 12, lightness: 0 } },
		},
	},
	{
		type: "fine-quality-i",
		name: "Fine Quality I",
		recipe: {
			adjust: { sharpen: 42, clarity: 26, contrast: 14, vibrance: 10 },
		},
	},
	{
		type: "fine-quality-ii",
		name: "Fine Quality II",
		recipe: {
			adjust: {
				sharpen: 42,
				clarity: 26,
				contrast: 8,
				vibrance: 10,
				temperature: -6,
				exposure: 6,
			},
		},
	},
];
