import type { FilterPreset } from "../filters";

export const PORTRAIT_FILTERS: FilterPreset[] = [
	{
		type: "daisies-glow",
		name: "Daisies Glow",
		recipe: {
			adjust: {
				soften: 34,
				exposure: 7,
				vibrance: 6,
				temperature: 12,
				glow: 34,
			},
			hsl: { yellow: { hue: 0, saturation: 15, lightness: 10 } },
			tones: { highlights: { hue: 50, amount: 16 } },
		},
	},
	{
		type: "peach-fuzz",
		name: "Peach Fuzz",
		recipe: {
			adjust: {
				soften: 34,
				exposure: 7,
				vibrance: 6,
				temperature: 14,
				tint: 6,
				fade: 6,
			},
			tones: { highlights: { hue: 20, amount: 18 } },
		},
	},
	{
		type: "short-and-sweet",
		name: "Short & Sweet",
		recipe: {
			adjust: {
				soften: 34,
				exposure: 7,
				vibrance: 6,
				temperature: 8,
				saturation: 8,
				fade: 6,
			},
			tones: { highlights: { hue: 335, amount: 16 } },
		},
	},
	{
		type: "sweet-dreams",
		name: "Sweet Dreams",
		recipe: {
			adjust: {
				soften: 34,
				exposure: 7,
				vibrance: 6,
				glow: 40,
				fade: 10,
				contrast: -8,
			},
			tones: { highlights: { hue: 310, amount: 14 } },
		},
	},
	{
		type: "heartbeat",
		name: "Heartbeat",
		recipe: {
			adjust: {
				soften: 34,
				exposure: 7,
				vibrance: 6,
				temperature: 6,
				glow: 16,
			},
			tones: { highlights: { hue: 345, amount: 22 } },
		},
	},
	{
		type: "deep-beach",
		name: "Deep Beach",
		recipe: {
			adjust: { temperature: 18, soften: 16, contrast: 10 },
			hsl: { orange: { hue: -4, saturation: 14, lightness: -10 } },
			tones: { shadows: { hue: 20, amount: 16 } },
		},
	},
	{
		type: "gentle",
		name: "Gentle",
		recipe: {
			adjust: { soften: 34, exposure: 7, vibrance: 6, contrast: -12, fade: 10 },
			tones: { highlights: { hue: 30, amount: 10 } },
		},
	},
	{
		type: "photo-booth",
		name: "Photo Booth",
		recipe: {
			adjust: {
				soften: 34,
				exposure: 17,
				vibrance: 6,
				contrast: 14,
				saturation: -10,
				vignette: 20,
				highlights: 10,
			},
		},
	},
	{
		type: "matte-skin",
		name: "Matte Skin",
		recipe: {
			adjust: {
				soften: 34,
				exposure: 7,
				vibrance: 6,
				highlights: -18,
				contrast: 6,
			},
			hsl: { orange: { hue: 0, saturation: -6, lightness: -4 } },
		},
	},
	{
		type: "peach",
		name: "Peach",
		recipe: {
			adjust: {
				soften: 34,
				exposure: 11,
				vibrance: 6,
				temperature: 10,
				saturation: 8,
			},
			tones: { midtones: { hue: 15, amount: 14 } },
		},
	},
	{
		type: "glowing-skin",
		name: "Glowing Skin",
		recipe: {
			adjust: {
				soften: 34,
				exposure: 7,
				vibrance: 6,
				highlights: 16,
				glow: 16,
				temperature: 5,
			},
		},
	},
	{
		type: "dreamy-halo",
		name: "Dreamy Halo",
		recipe: {
			adjust: { soften: 34, exposure: 7, vibrance: 6, glow: 60, fade: 8 },
			tones: { highlights: { hue: 315, amount: 10 } },
		},
	},
	{
		type: "glowing-tan",
		name: "Glowing Tan",
		recipe: {
			adjust: {
				soften: 34,
				exposure: 7,
				vibrance: 6,
				temperature: 16,
				glow: 12,
				contrast: 8,
			},
			hsl: { orange: { hue: -6, saturation: 18, lightness: -12 } },
		},
	},
	{
		type: "runway-nude",
		name: "Runway Nude",
		recipe: {
			adjust: {
				soften: 34,
				exposure: 7,
				vibrance: 6,
				temperature: 8,
				saturation: -18,
				contrast: 8,
				fade: 6,
			},
			tones: { shadows: { hue: 20, amount: 14 } },
		},
	},
	{
		type: "soft-idol",
		name: "Soft Idol",
		recipe: {
			adjust: {
				soften: 34,
				exposure: 15,
				vibrance: 6,
				temperature: -6,
				contrast: 8,
				saturation: 4,
			},
			tones: { highlights: { hue: 340, amount: 10 } },
		},
	},
	{
		type: "peach-fuzz-ii",
		name: "Peach Fuzz II",
		recipe: {
			adjust: {
				soften: 34,
				exposure: 7,
				vibrance: 6,
				temperature: 20,
				tint: 8,
				glow: 10,
			},
			tones: { midtones: { hue: 18, amount: 16 } },
		},
	},
	{
		type: "soft-light",
		name: "Soft Light",
		recipe: {
			adjust: {
				soften: 34,
				exposure: 11,
				vibrance: 6,
				glow: 26,
				contrast: -10,
			},
		},
	},
	{
		type: "bright-bronze",
		name: "Bright Bronze",
		recipe: {
			adjust: { soften: 34, exposure: 13, vibrance: 6, temperature: 18 },
			hsl: { orange: { hue: -4, saturation: 16, lightness: -4 } },
		},
	},
	{
		type: "healthy-bronze",
		name: "Healthy Bronze",
		recipe: {
			adjust: {
				soften: 34,
				exposure: 7,
				vibrance: 6,
				temperature: 20,
				contrast: 10,
			},
			hsl: { orange: { hue: -6, saturation: 18, lightness: -14 } },
		},
	},
	{
		type: "radiance",
		name: "Radiance",
		recipe: {
			adjust: { soften: 34, exposure: 11, vibrance: 6, glow: 30 },
			tones: { highlights: { hue: 48, amount: 16 } },
		},
	},
	{
		type: "bronze",
		name: "Bronze",
		recipe: {
			adjust: { temperature: 22, soften: 18, contrast: 8 },
			hsl: { orange: { hue: -6, saturation: 14, lightness: -14 } },
			tones: { shadows: { hue: 22, amount: 18 } },
		},
	},
	{
		type: "wheat-skin",
		name: "Wheat Skin",
		recipe: {
			adjust: { soften: 34, exposure: 7, vibrance: 6, temperature: 14 },
			hsl: { orange: { hue: -2, saturation: 12, lightness: -8 } },
		},
	},
	{
		type: "glimmer",
		name: "Glimmer",
		recipe: { adjust: { soften: 34, exposure: 5, vibrance: 6, glow: 36 } },
	},
	{
		type: "sun-kiss",
		name: "Sun Kiss",
		recipe: {
			adjust: { soften: 34, exposure: 7, vibrance: 6, temperature: 16 },
			tones: { highlights: { hue: 45, amount: 12 } },
			light: { color: "#ffb870", x: 0.1, y: 0.05, size: 0.7 },
		},
	},
	{
		type: "sunbath",
		name: "Sunbath",
		recipe: {
			adjust: { temperature: 20, exposure: 8, soften: 16 },
			hsl: { orange: { hue: -4, saturation: 14, lightness: -6 } },
			tones: { highlights: { hue: 44, amount: 18 } },
		},
	},
	{
		type: "elegance",
		name: "Elegance",
		recipe: {
			adjust: {
				soften: 34,
				exposure: 7,
				vibrance: 6,
				saturation: -12,
				fade: 8,
				contrast: 4,
			},
		},
	},
	{
		type: "dewy-skin",
		name: "Dewy Skin",
		recipe: {
			adjust: {
				soften: 34,
				exposure: 7,
				vibrance: 6,
				highlights: 14,
				clarity: 6,
				temperature: -5,
				glow: 14,
			},
		},
	},
	{
		type: "dewy-peach",
		name: "Dewy Peach",
		recipe: {
			adjust: {
				soften: 34,
				exposure: 7,
				vibrance: 6,
				highlights: 12,
				glow: 14,
				temperature: 8,
			},
			tones: { midtones: { hue: 12, amount: 14 } },
		},
	},
	{
		type: "rosy-skin",
		name: "Rosy Skin",
		recipe: {
			adjust: { soften: 34, exposure: 12, vibrance: 6, tint: 10 },
			tones: { midtones: { hue: 345, amount: 12 } },
		},
	},
	{
		type: "dark-honey",
		name: "Dark Honey",
		recipe: {
			adjust: { temperature: 22, soften: 18, exposure: -6 },
			tones: {
				shadows: { hue: 25, amount: 20 },
				highlights: { hue: 40, amount: 18 },
			},
		},
	},
	{
		type: "clean-white",
		name: "Clean White",
		recipe: {
			adjust: {
				soften: 34,
				exposure: 19,
				vibrance: 6,
				temperature: -10,
				highlights: 10,
			},
			hsl: { yellow: { hue: 0, saturation: -20, lightness: 10 } },
		},
	},
	{
		type: "skin-renewal",
		name: "Skin Renewal",
		recipe: { adjust: { soften: 60, exposure: 6, highlights: 4 } },
	},
	{
		type: "matte-wheat",
		name: "Matte Wheat",
		recipe: {
			adjust: {
				soften: 34,
				exposure: 7,
				vibrance: 6,
				temperature: 16,
				highlights: -16,
			},
			hsl: { orange: { hue: -2, saturation: 10, lightness: -12 } },
		},
	},
	{
		type: "matte-wheat-ii",
		name: "Matte Wheat II",
		recipe: {
			adjust: {
				soften: 34,
				exposure: 7,
				vibrance: 6,
				temperature: 20,
				highlights: -20,
				grain: 8,
			},
			hsl: { orange: { hue: -4, saturation: 12, lightness: -18 } },
		},
	},
	{
		type: "american-dusty-pink",
		name: "American Dusty Pink",
		recipe: {
			adjust: { saturation: -20, fade: 14, soften: 16, contrast: 6 },
			tones: { midtones: { hue: 345, amount: 14 } },
		},
	},
	{
		type: "vivid-warm-skin",
		name: "Vivid Warm Skin",
		recipe: {
			adjust: {
				soften: 34,
				exposure: 7,
				vibrance: 6,
				temperature: 14,
				saturation: 16,
			},
			hsl: { orange: { hue: 0, saturation: 12, lightness: 0 } },
		},
	},
	{
		type: "mirror-pink",
		name: "Mirror Pink",
		recipe: {
			adjust: { soften: 34, exposure: 13, vibrance: 6, highlights: 10 },
			tones: { midtones: { hue: 338, amount: 18 } },
		},
	},
];
