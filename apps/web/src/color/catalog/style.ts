import type { FilterPreset } from "../filters";

export const STYLE_FILTERS: FilterPreset[] = [
	{
		type: "reggaeton-pink",
		name: "Reggaeton Pink",
		recipe: {
			adjust: { temperature: 8, saturation: 14, contrast: 10, fade: 8 },
			tones: {
				shadows: { hue: 290, amount: 18 },
				highlights: { hue: 340, amount: 20 },
			},
		},
	},
	{
		type: "flower-boy",
		name: "Flower Boy",
		recipe: {
			adjust: { temperature: 16, saturation: 16, fade: 12, grain: 12 },
			hsl: { yellow: { hue: 6, saturation: 20, lightness: 4 } },
			tones: { midtones: { hue: 40, amount: 10 } },
		},
	},
	{
		type: "night-vision",
		name: "Night Vision",
		recipe: {
			adjust: { exposure: 16, grain: 40, vignette: 50 },
			duotone: { dark: "#021a08", light: "#8dff9a", amount: 94 },
			lines: 24,
		},
	},
	{
		type: "wonderland",
		name: "Wonderland",
		recipe: {
			adjust: { glow: 30, vibrance: 20 },
			tones: {
				shadows: { hue: 260, amount: 30 },
				highlights: { hue: 180, amount: 20 },
			},
		},
	},
	{
		type: "liquid-metal",
		name: "Liquid Metal",
		recipe: {
			adjust: { saturation: -40, contrast: 30, clarity: 34, sharpen: 16 },
			tones: {
				shadows: { hue: 225, amount: 16 },
				highlights: { hue: 45, amount: 14 },
			},
		},
	},
	{
		type: "flame",
		name: "Flame",
		recipe: {
			adjust: { temperature: 26, saturation: 14, contrast: 14 },
			tones: {
				shadows: { hue: 355, amount: 28 },
				highlights: { hue: 35, amount: 28 },
			},
		},
	},
	{
		type: "molten-gold",
		name: "Molten Gold",
		recipe: {
			adjust: { contrast: 16, glow: 18 },
			duotone: { dark: "#1c0d02", light: "#ffdf8a", amount: 58 },
		},
	},
	{
		type: "red-and-blue",
		name: "Red & Blue",
		recipe: {
			adjust: { contrast: 14, saturation: 10 },
			tones: {
				shadows: { hue: 225, amount: 42 },
				highlights: { hue: 0, amount: 38 },
			},
		},
	},
	{
		type: "absolute-red",
		name: "Absolute Red",
		recipe: {
			adjust: { contrast: 14 },
			hsl: {
				red: { hue: 0, saturation: 44, lightness: 0 },
				orange: { hue: -20, saturation: 10, lightness: 0 },
				green: { hue: 0, saturation: -60, lightness: 0 },
				cyan: { hue: 0, saturation: -60, lightness: 0 },
				blue: { hue: 0, saturation: -60, lightness: 0 },
			},
		},
	},
	{
		type: "vaporwave",
		name: "Vaporwave",
		recipe: {
			adjust: { saturation: 14, fade: 8 },
			tones: {
				shadows: { hue: 265, amount: 46 },
				midtones: { hue: 310, amount: 22 },
				highlights: { hue: 180, amount: 34 },
			},
			shift: 14,
		},
	},
	{
		type: "blue-demon",
		name: "Blue Demon",
		recipe: {
			adjust: { contrast: 18, exposure: -8 },
			tones: {
				shadows: { hue: 228, amount: 50 },
				midtones: { hue: 222, amount: 26 },
				highlights: { hue: 200, amount: 20 },
			},
		},
	},
	{
		type: "metal",
		name: "Metal",
		recipe: {
			adjust: { saturation: -60, contrast: 28, clarity: 26 },
			tones: { shadows: { hue: 215, amount: 14 } },
		},
	},
	{
		type: "pride",
		name: "Pride",
		recipe: { adjust: { saturation: 30, vibrance: 20, contrast: 8, glow: 10 } },
	},
	{
		type: "saturation-warrior",
		name: "Saturation Warrior",
		recipe: { adjust: { saturation: 44, vibrance: 24, contrast: 12 } },
	},
	{ type: "blur", name: "Blur", recipe: { edgeBlur: 60 } },
	{
		type: "center-light",
		name: "Center Light",
		recipe: {
			adjust: { vignette: 46, exposure: -8 },
			light: { color: "#4a4030", x: 0.5, y: 0.45, size: 0.5 },
		},
	},
	{
		type: "focus",
		name: "Focus",
		recipe: { adjust: { vignette: 20, clarity: 12 }, edgeBlur: 46 },
	},
	{
		type: "street-game-i",
		name: "Street Game I",
		recipe: {
			adjust: {
				saturation: 20,
				contrast: 28,
				clarity: 34,
				temperature: 14,
				sharpen: 24,
			},
			tones: { shadows: { hue: 205, amount: 16 } },
		},
	},
	{
		type: "street-game-ii",
		name: "Street Game II",
		recipe: {
			adjust: { saturation: 28, contrast: 30, clarity: 40, sharpen: 24 },
			tones: {
				shadows: { hue: 275, amount: 24 },
				highlights: { hue: 35, amount: 28 },
			},
		},
	},
	{
		type: "street-game-iii",
		name: "Street Game III",
		recipe: {
			adjust: { saturation: 14, contrast: 34, clarity: 40, sharpen: 24 },
			tones: {
				shadows: { hue: 165, amount: 22 },
				highlights: { hue: 48, amount: 26 },
			},
		},
	},
	{
		type: "pink-world",
		name: "Pink World",
		recipe: {
			adjust: { exposure: 6 },
			tones: {
				midtones: { hue: 335, amount: 34 },
				highlights: { hue: 340, amount: 30 },
				shadows: { hue: 320, amount: 20 },
			},
		},
	},
	{
		type: "tangerine-dream",
		name: "Tangerine Dream",
		recipe: {
			adjust: { temperature: 20, glow: 12 },
			hsl: { orange: { hue: -6, saturation: 30, lightness: 4 } },
			tones: {
				highlights: { hue: 28, amount: 30 },
				shadows: { hue: 320, amount: 14 },
			},
		},
	},
	{
		type: "glowing-orange",
		name: "Glowing Orange",
		recipe: {
			adjust: { temperature: 14, glow: 30 },
			hsl: { orange: { hue: 0, saturation: 34, lightness: 4 } },
			tones: { highlights: { hue: 30, amount: 22 } },
		},
	},
	{
		type: "blazing-hot",
		name: "Blazing Hot",
		recipe: {
			adjust: { temperature: 34, contrast: 14, saturation: 10 },
			tones: { highlights: { hue: 36, amount: 28 } },
		},
	},
	{
		type: "rainbow",
		name: "Rainbow",
		recipe: { adjust: { saturation: 36, vibrance: 30, glow: 8 } },
	},
	{
		type: "grotesque",
		name: "Grotesque",
		recipe: {
			adjust: { contrast: 18, clarity: 20 },
			tones: {
				shadows: { hue: 285, amount: 34 },
				highlights: { hue: 90, amount: 30 },
			},
		},
	},
	{
		type: "lollipop",
		name: "Lollipop",
		recipe: {
			adjust: { saturation: 26, exposure: 8 },
			hsl: {
				magenta: { hue: 0, saturation: 24, lightness: 6 },
				cyan: { hue: 0, saturation: 20, lightness: 6 },
			},
			tones: { highlights: { hue: 335, amount: 18 } },
		},
	},
	{ type: "blur-ii", name: "Blur II", recipe: { edgeBlur: 95 } },
	{
		type: "intense",
		name: "Intense",
		recipe: { adjust: { contrast: 28, saturation: 26, clarity: 16 } },
	},
	{
		type: "scorching",
		name: "Scorching",
		recipe: {
			adjust: { temperature: 36, saturation: 12, contrast: 18 },
			tones: {
				shadows: { hue: 5, amount: 24 },
				highlights: { hue: 38, amount: 30 },
			},
		},
	},
	{
		type: "biohazard-red",
		name: "Biohazard Red",
		recipe: {
			adjust: { contrast: 26, vignette: 34, grain: 24 },
			duotone: { dark: "#100002", light: "#ff6b55", amount: 62 },
		},
	},
	{
		type: "yandere",
		name: "Yandere",
		recipe: {
			adjust: { saturation: -10, contrast: 12, glow: 16 },
			tones: {
				shadows: { hue: 300, amount: 30 },
				highlights: { hue: 350, amount: 24 },
			},
		},
	},
	{
		type: "violet-dream",
		name: "Violet Dream",
		recipe: {
			adjust: { glow: 22 },
			tones: {
				shadows: { hue: 265, amount: 34 },
				midtones: { hue: 280, amount: 18 },
				highlights: { hue: 310, amount: 18 },
			},
		},
	},
	{
		type: "red-demon",
		name: "Red Demon",
		recipe: {
			adjust: { contrast: 20, exposure: -8 },
			tones: {
				shadows: { hue: 355, amount: 46 },
				midtones: { hue: 0, amount: 28 },
				highlights: { hue: 15, amount: 20 },
			},
		},
	},
	{
		type: "surveillance-green",
		name: "Surveillance Green",
		recipe: {
			adjust: { grain: 40, vignette: 30 },
			duotone: { dark: "#04140a", light: "#b6ffc0", amount: 78 },
			lines: 50,
		},
	},
	{
		type: "green-phantom",
		name: "Green Phantom",
		recipe: {
			adjust: { glow: 24, contrast: 10 },
			tones: {
				shadows: { hue: 150, amount: 36 },
				highlights: { hue: 110, amount: 24 },
			},
		},
	},
	{
		type: "background-blur",
		name: "Background Blur",
		recipe: { adjust: { vignette: 8 }, edgeBlur: 75 },
	},
	{
		type: "doll-pink",
		name: "Doll Pink",
		recipe: {
			adjust: { exposure: 8, saturation: 16 },
			hsl: {
				magenta: { hue: 0, saturation: 40, lightness: 4 },
				red: { hue: -14, saturation: 20, lightness: 4 },
			},
			tones: { highlights: { hue: 330, amount: 28 } },
		},
	},
	{
		type: "indigo-rust",
		name: "Indigo Rust",
		recipe: {
			adjust: { contrast: 14, fade: 6 },
			tones: {
				shadows: { hue: 258, amount: 34 },
				highlights: { hue: 20, amount: 28 },
			},
		},
	},
	{
		type: "negative",
		name: "Negative",
		recipe: {
			curves: {
				rgb: [
					[0, 1],
					[1, 0],
				],
			},
		},
	},
	{
		type: "impressionist",
		name: "Impressionist",
		recipe: {
			adjust: { soften: 40, saturation: 16, fade: 10, glow: 16 },
			tones: {
				highlights: { hue: 42, amount: 20 },
				shadows: { hue: 255, amount: 20 },
			},
		},
	},
	{
		type: "cyan-and-red",
		name: "Cyan & Red",
		recipe: {
			adjust: { contrast: 12 },
			tones: {
				shadows: { hue: 182, amount: 44 },
				highlights: { hue: 5, amount: 34 },
			},
		},
	},
	{
		type: "yellow-and-purple",
		name: "Yellow & Purple",
		recipe: {
			adjust: { contrast: 10 },
			tones: {
				shadows: { hue: 272, amount: 42 },
				highlights: { hue: 52, amount: 36 },
			},
		},
	},
	{
		type: "black-and-gold",
		name: "Black & Gold",
		recipe: {
			adjust: { contrast: 26, exposure: -4 },
			hsl: {
				orange: { hue: 0, saturation: 10, lightness: 0 },
				yellow: { hue: -14, saturation: 24, lightness: 0 },
				red: { hue: 20, saturation: -40, lightness: 0 },
				green: { hue: 0, saturation: -95, lightness: -20 },
				cyan: { hue: 0, saturation: -95, lightness: -20 },
				blue: { hue: 0, saturation: -95, lightness: -30 },
				purple: { hue: 0, saturation: -95, lightness: -20 },
				magenta: { hue: 0, saturation: -80, lightness: -20 },
			},
			tones: { highlights: { hue: 42, amount: 26 } },
		},
	},
	{
		type: "black-and-yellow",
		name: "Black & Yellow",
		recipe: {
			adjust: { contrast: 24 },
			duotone: { dark: "#0c0a04", light: "#ffe04a", amount: 56 },
		},
	},
];
