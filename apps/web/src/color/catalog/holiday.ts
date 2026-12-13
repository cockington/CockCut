import type { FilterPreset } from "../filters";

export const HOLIDAY_FILTERS: FilterPreset[] = [
	{
		type: "reindeer",
		name: "Reindeer",
		recipe: {
			adjust: { temperature: 14, glow: 14, contrast: 8, fade: 8 },
			hsl: {
				red: { hue: 0, saturation: 25, lightness: 0 },
				green: { hue: -10, saturation: 10, lightness: -12 },
			},
			tones: { shadows: { hue: 20, amount: 14 } },
		},
	},
	{
		type: "december",
		name: "December",
		recipe: {
			adjust: { temperature: -16, saturation: -18, fade: 10 },
			tones: {
				shadows: { hue: 215, amount: 16 },
				highlights: { hue: 40, amount: 8 },
			},
		},
	},
	{
		type: "gingerbread-red",
		name: "Gingerbread Red",
		recipe: {
			adjust: { temperature: 22, glow: 14, contrast: 8, fade: 8 },
			hsl: {
				red: { hue: 0, saturation: 25, lightness: 0 },
				green: { hue: -10, saturation: 10, lightness: -12 },
			},
			tones: { shadows: { hue: 12, amount: 22 } },
		},
	},
	{
		type: "candy-cane",
		name: "Candy Cane",
		recipe: {
			adjust: { temperature: -2, glow: 14, contrast: 8, exposure: 8 },
			hsl: {
				red: { hue: 0, saturation: 20, lightness: 6 },
				green: { hue: -10, saturation: 10, lightness: -12 },
				cyan: { hue: 0, saturation: 14, lightness: 0 },
			},
		},
	},
	{
		type: "mistletoe",
		name: "Mistletoe",
		recipe: {
			adjust: { temperature: 8, glow: 14, contrast: 8 },
			hsl: {
				red: { hue: 0, saturation: 25, lightness: 0 },
				green: { hue: -12, saturation: 16, lightness: -14 },
			},
			tones: { shadows: { hue: 130, amount: 14 } },
		},
	},
	{
		type: "jingle-bells",
		name: "Jingle Bells",
		recipe: {
			adjust: { temperature: 8, glow: 30, contrast: 8, exposure: 6 },
			hsl: {
				red: { hue: 0, saturation: 25, lightness: 0 },
				green: { hue: -10, saturation: 10, lightness: -12 },
			},
		},
	},
	{
		type: "cozy-xmas",
		name: "Cozy Xmas",
		recipe: {
			adjust: { temperature: 26, glow: 28, contrast: 8 },
			hsl: {
				red: { hue: 0, saturation: 25, lightness: 0 },
				green: { hue: -10, saturation: 10, lightness: -12 },
			},
			tones: { highlights: { hue: 38, amount: 20 } },
		},
	},
	{
		type: "mulled-wine",
		name: "Mulled Wine",
		recipe: {
			adjust: { temperature: 16, exposure: -8, glow: 10 },
			tones: {
				shadows: { hue: 345, amount: 30 },
				highlights: { hue: 30, amount: 22 },
			},
		},
	},
	{
		type: "platinum-bell",
		name: "Platinum Bell",
		recipe: {
			adjust: {
				exposure: 10,
				saturation: -34,
				temperature: -8,
				glow: 22,
				contrast: 8,
			},
			tones: { highlights: { hue: 45, amount: 8 } },
		},
	},
	{
		type: "wreath",
		name: "Wreath",
		recipe: {
			adjust: { temperature: 8, glow: 14, contrast: 8 },
			hsl: {
				red: { hue: 0, saturation: 16, lightness: -6 },
				green: { hue: -14, saturation: 20, lightness: -16 },
			},
		},
	},
	{
		type: "holy-night",
		name: "Holy Night",
		recipe: {
			adjust: { temperature: -14, glow: 20, exposure: -6 },
			tones: {
				shadows: { hue: 228, amount: 30 },
				highlights: { hue: 42, amount: 26 },
			},
		},
	},
	{
		type: "golden-ribbons",
		name: "Golden Ribbons",
		recipe: {
			adjust: { temperature: 16, glow: 26, contrast: 8 },
			tones: { highlights: { hue: 46, amount: 36 } },
		},
	},
	{
		type: "falling-gold-dust",
		name: "Falling Gold Dust",
		recipe: {
			adjust: { temperature: 18, glow: 34 },
			tones: { highlights: { hue: 46, amount: 34 } },
			light: { color: "#ffd87a", x: 0.5, y: 0.0, size: 0.6 },
		},
	},
	{
		type: "snowy-christmas",
		name: "Snowy Christmas",
		recipe: {
			adjust: { temperature: -14, glow: 14, contrast: 8, exposure: 8 },
			hsl: {
				red: { hue: 0, saturation: 25, lightness: 0 },
				green: { hue: -10, saturation: 10, lightness: -12 },
			},
			tones: { highlights: { hue: 205, amount: 12 } },
		},
	},
	{
		type: "champagne-feast",
		name: "Champagne Feast",
		recipe: {
			adjust: { temperature: 14, exposure: 8, glow: 24, saturation: -12 },
			tones: { highlights: { hue: 44, amount: 26 } },
		},
	},
];
