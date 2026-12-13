import type { FilterPreset } from "../filters";

export const MONO_FILTERS: FilterPreset[] = [
	{
		type: "bandw-ii",
		name: "B&W II",
		recipe: { adjust: { contrast: 22 }, mono: 100 },
	},
	{
		type: "bandw-iii",
		name: "B&W III",
		recipe: { adjust: { contrast: 40, grain: 10 }, mono: 100 },
	},
	{
		type: "silent-film",
		name: "Silent Film",
		recipe: {
			adjust: { contrast: 24, grain: 40, vignette: 44, fade: 14 },
			mono: 100,
			lines: 8,
		},
	},
	{
		type: "anime-bandw",
		name: "Anime B&W",
		recipe: { adjust: { contrast: 62, clarity: 24, sharpen: 24 }, mono: 100 },
	},
	{
		type: "gritty-noir",
		name: "Gritty Noir",
		recipe: {
			adjust: { contrast: 50, clarity: 40, grain: 36, vignette: 34 },
			mono: 100,
		},
	},
	{
		type: "bright-bandw",
		name: "Bright B&W",
		recipe: { adjust: { contrast: 18, exposure: 16 }, mono: 100 },
	},
	{
		type: "casablanca-night",
		name: "Casablanca Night",
		recipe: {
			adjust: { contrast: 14, fade: 12, grain: 18, glow: 16 },
			tones: { highlights: { hue: 45, amount: 6 } },
			mono: 100,
		},
	},
	{
		type: "newspaper",
		name: "Newspaper",
		recipe: {
			adjust: { contrast: 36, grain: 34 },
			mono: 100,
			duotone: { dark: "#1d1a16", light: "#f3ead6", amount: 100 },
		},
	},
	{
		type: "dark-silver",
		name: "Dark Silver",
		recipe: {
			adjust: { saturation: -78, exposure: -12, contrast: 22, clarity: 16 },
			tones: { shadows: { hue: 215, amount: 10 } },
		},
	},
	{
		type: "street-grain",
		name: "Street Grain",
		recipe: {
			adjust: { contrast: 64, grain: 60, clarity: 24, vignette: 18 },
			mono: 100,
		},
	},
	{
		type: "roman-holiday",
		name: "Roman Holiday",
		recipe: {
			adjust: { contrast: 14, fade: 12, glow: 18, grain: 10 },
			tones: { highlights: { hue: 42, amount: 10 } },
			mono: 100,
		},
	},
	{
		type: "faded-bandw",
		name: "Faded B&W",
		recipe: { adjust: { contrast: 4, fade: 32 }, mono: 100 },
	},
	{
		type: "silver",
		name: "Silver",
		recipe: {
			adjust: { saturation: -86, contrast: 22, clarity: 22, highlights: 8 },
		},
	},
	{
		type: "dim-glow-bandw",
		name: "Dim Glow B&W",
		recipe: { adjust: { contrast: 22, glow: 44, exposure: -8 }, mono: 100 },
	},
	{
		type: "bandw-negative",
		name: "B&W Negative",
		recipe: {
			adjust: { contrast: 14 },
			mono: 100,
			curves: {
				rgb: [
					[0, 1],
					[1, 0],
				],
			},
		},
	},
];
