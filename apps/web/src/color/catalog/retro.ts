import type { FilterPreset } from "../filters";

export const RETRO_FILTERS: FilterPreset[] = [
	{
		type: "vhs-i",
		name: "VHS I",
		recipe: {
			adjust: { grain: 26, fade: 14, saturation: -10, contrast: 6 },
			tones: { shadows: { hue: 230, amount: 14 } },
			shift: 34,
			lines: 40,
		},
	},
	{
		type: "vhs-ii",
		name: "VHS II",
		recipe: {
			adjust: { grain: 30, fade: 18, temperature: -8, saturation: 12 },
			tones: { highlights: { hue: 180, amount: 10 } },
			shift: 46,
			lines: 55,
		},
	},
	{
		type: "vhs-iii",
		name: "VHS III",
		recipe: {
			adjust: { grain: 36, fade: 22, temperature: 12, saturation: -18 },
			tones: { shadows: { hue: 290, amount: 16 } },
			shift: 26,
			lines: 70,
		},
	},
	{
		type: "1980",
		name: "1980",
		recipe: {
			adjust: {
				fade: 24,
				contrast: 6,
				saturation: -14,
				temperature: 22,
				grain: 20,
			},
			tones: {
				shadows: { hue: 340, amount: 14 },
				highlights: { hue: 50, amount: 24 },
			},
		},
	},
	{
		type: "cowboy-retro",
		name: "Cowboy Retro",
		recipe: {
			adjust: {
				fade: 24,
				contrast: 16,
				saturation: -20,
				temperature: 32,
				grain: 20,
			},
			tones: {
				shadows: { hue: 22, amount: 22 },
				highlights: { hue: 48, amount: 22 },
			},
		},
	},
	{
		type: "vintage-ii",
		name: "Vintage II",
		recipe: {
			adjust: {
				fade: 24,
				contrast: 6,
				saturation: -14,
				temperature: 14,
				grain: 20,
			},
			hsl: { green: { hue: 20, saturation: -20, lightness: 0 } },
			tones: {
				shadows: { hue: 30, amount: 10 },
				highlights: { hue: 48, amount: 22 },
			},
		},
	},
	{
		type: "vintage-iii",
		name: "Vintage III",
		recipe: {
			adjust: {
				fade: 24,
				contrast: 6,
				saturation: -14,
				temperature: 6,
				grain: 20,
			},
			tones: {
				shadows: { hue: 180, amount: 18 },
				highlights: { hue: 50, amount: 22 },
			},
		},
	},
	{
		type: "sepia",
		name: "Sepia",
		recipe: {
			adjust: { contrast: 8, fade: 8 },
			duotone: { dark: "#23130a", light: "#fff0d2", amount: 82 },
		},
	},
	{
		type: "kraft-paper",
		name: "Kraft Paper",
		recipe: {
			adjust: { fade: 10, grain: 16 },
			duotone: { dark: "#2c1c10", light: "#eed6ad", amount: 60 },
		},
	},
	{
		type: "brass",
		name: "Brass",
		recipe: {
			adjust: { temperature: 18, saturation: -18, contrast: 10 },
			tones: {
				shadows: { hue: 35, amount: 24 },
				highlights: { hue: 48, amount: 28 },
			},
		},
	},
	{
		type: "cool-ccd",
		name: "Cool CCD",
		recipe: {
			adjust: {
				temperature: -16,
				exposure: 8,
				contrast: 14,
				saturation: 8,
				sharpen: 26,
				grain: 14,
			},
			tones: { highlights: { hue: 200, amount: 10 } },
		},
	},
	{
		type: "cyber-shot",
		name: "Cyber Shot",
		recipe: {
			adjust: {
				exposure: 10,
				contrast: 16,
				saturation: 10,
				temperature: -8,
				sharpen: 30,
				grain: 10,
				fade: 6,
			},
		},
	},
	{
		type: "cyber-shot-ii",
		name: "Cyber Shot II",
		recipe: {
			adjust: {
				exposure: 14,
				contrast: 10,
				saturation: 4,
				temperature: 8,
				sharpen: 30,
				grain: 14,
				fade: 10,
			},
			tones: { highlights: { hue: 60, amount: 10 } },
		},
	},
	{
		type: "flash-ccd",
		name: "Flash CCD",
		recipe: {
			adjust: {
				exposure: 16,
				contrast: 22,
				sharpen: 28,
				vignette: 34,
				grain: 16,
				temperature: -5,
			},
		},
	},
	{
		type: "lo-fi",
		name: "Lo-Fi",
		recipe: {
			adjust: {
				contrast: 18,
				saturation: 16,
				fade: 14,
				vignette: 28,
				grain: 20,
			},
			tones: { shadows: { hue: 260, amount: 14 } },
		},
	},
	{
		type: "throwback-vintage",
		name: "Throwback Vintage",
		recipe: {
			adjust: {
				fade: 24,
				contrast: 6,
				saturation: -14,
				temperature: 14,
				grain: 30,
				vignette: 24,
			},
			tones: {
				shadows: { hue: 345, amount: 12 },
				highlights: { hue: 48, amount: 22 },
			},
		},
	},
	{
		type: "vintage-pink",
		name: "Vintage Pink",
		recipe: {
			adjust: {
				fade: 24,
				contrast: 6,
				saturation: -14,
				temperature: 6,
				grain: 20,
			},
			tones: {
				shadows: { hue: 30, amount: 10 },
				highlights: { hue: 345, amount: 16 },
				midtones: { hue: 340, amount: 18 },
			},
		},
	},
	{
		type: "yellowed-memories",
		name: "Yellowed Memories",
		recipe: {
			adjust: {
				fade: 32,
				contrast: 6,
				saturation: -14,
				temperature: 36,
				grain: 20,
			},
			tones: {
				shadows: { hue: 30, amount: 10 },
				highlights: { hue: 50, amount: 32 },
			},
		},
	},
	{
		type: "early-feed-ii",
		name: "Early Feed II",
		recipe: {
			adjust: { temperature: 10, fade: 20, contrast: 12, vignette: 22 },
			tones: {
				shadows: { hue: 220, amount: 20 },
				highlights: { hue: 48, amount: 22 },
			},
		},
	},
	{
		type: "holiday-retro",
		name: "Holiday Retro",
		recipe: {
			adjust: {
				fade: 24,
				contrast: 6,
				saturation: -14,
				temperature: 14,
				grain: 20,
				exposure: 6,
			},
			hsl: { cyan: { hue: -6, saturation: 16, lightness: 0 } },
			tones: {
				shadows: { hue: 30, amount: 10 },
				highlights: { hue: 48, amount: 22 },
			},
		},
	},
	{
		type: "old-days",
		name: "Old Days",
		recipe: {
			adjust: {
				fade: 24,
				contrast: 6,
				saturation: -14,
				temperature: 14,
				grain: 20,
			},
			tones: {
				shadows: { hue: 30, amount: 10 },
				highlights: { hue: 48, amount: 22 },
			},
		},
	},
	{
		type: "old-days-glow",
		name: "Old Days Glow",
		recipe: {
			adjust: {
				fade: 24,
				contrast: 6,
				saturation: -14,
				temperature: 14,
				grain: 20,
				glow: 28,
				exposure: 6,
			},
			tones: {
				shadows: { hue: 30, amount: 10 },
				highlights: { hue: 48, amount: 22 },
			},
		},
	},
	{
		type: "old-days-overexposed",
		name: "Old Days Overexposed",
		recipe: {
			adjust: {
				fade: 24,
				contrast: 6,
				saturation: -14,
				temperature: 14,
				grain: 20,
				exposure: 20,
				highlights: 10,
			},
			tones: {
				shadows: { hue: 30, amount: 10 },
				highlights: { hue: 48, amount: 22 },
			},
		},
	},
	{
		type: "old-days-brown",
		name: "Old Days Brown",
		recipe: {
			adjust: {
				fade: 24,
				contrast: 6,
				saturation: -22,
				temperature: 14,
				grain: 20,
			},
			tones: {
				shadows: { hue: 25, amount: 26 },
				highlights: { hue: 48, amount: 22 },
			},
		},
	},
	{
		type: "vintage-i",
		name: "Vintage I",
		recipe: {
			adjust: {
				fade: 24,
				contrast: 10,
				saturation: -14,
				temperature: 18,
				grain: 20,
			},
			tones: {
				shadows: { hue: 30, amount: 10 },
				highlights: { hue: 48, amount: 22 },
			},
		},
	},
	{
		type: "vintage-1968",
		name: "Vintage 1968",
		recipe: {
			adjust: {
				fade: 24,
				contrast: 6,
				saturation: -14,
				temperature: 30,
				grain: 30,
			},
			tones: {
				shadows: { hue: 30, amount: 10 },
				highlights: { hue: 42, amount: 30 },
			},
		},
	},
	{
		type: "vintage-1978",
		name: "Vintage 1978",
		recipe: {
			adjust: {
				fade: 24,
				contrast: 6,
				saturation: -6,
				temperature: 24,
				grain: 20,
			},
			tones: {
				shadows: { hue: 15, amount: 22 },
				highlights: { hue: 48, amount: 22 },
			},
		},
	},
	{
		type: "vintage-1988",
		name: "Vintage 1988",
		recipe: {
			adjust: {
				fade: 24,
				contrast: 6,
				saturation: -2,
				temperature: 8,
				grain: 20,
			},
			tones: {
				shadows: { hue: 285, amount: 18 },
				highlights: { hue: 48, amount: 22 },
			},
		},
	},
	{
		type: "vintage-1998",
		name: "Vintage 1998",
		recipe: {
			adjust: {
				fade: 18,
				contrast: 6,
				saturation: -14,
				temperature: 4,
				grain: 20,
				sharpen: 18,
			},
			tones: {
				shadows: { hue: 195, amount: 18 },
				highlights: { hue: 48, amount: 22 },
			},
		},
	},
	{
		type: "vintage-iv",
		name: "Vintage IV",
		recipe: {
			adjust: {
				fade: 24,
				contrast: 6,
				saturation: -14,
				temperature: 14,
				grain: 20,
			},
			tones: {
				shadows: { hue: 145, amount: 16 },
				highlights: { hue: 45, amount: 24 },
			},
		},
	},
	{
		type: "vintage-90s",
		name: "Vintage 90s",
		recipe: {
			adjust: {
				fade: 24,
				contrast: 12,
				saturation: -6,
				temperature: 10,
				grain: 20,
			},
			tones: {
				shadows: { hue: 205, amount: 16 },
				highlights: { hue: 48, amount: 22 },
			},
		},
	},
	{
		type: "vintage-warm-wave",
		name: "Vintage Warm Wave",
		recipe: {
			adjust: {
				fade: 24,
				contrast: 6,
				saturation: -14,
				temperature: 38,
				grain: 20,
			},
			tones: {
				shadows: { hue: 30, amount: 10 },
				highlights: { hue: 35, amount: 26 },
			},
		},
	},
	{
		type: "vintage-orange-red",
		name: "Vintage Orange Red",
		recipe: {
			adjust: {
				fade: 24,
				contrast: 6,
				saturation: -14,
				temperature: 14,
				grain: 20,
			},
			hsl: {
				red: { hue: 6, saturation: 20, lightness: 0 },
				orange: { hue: -12, saturation: 24, lightness: 0 },
			},
			tones: {
				shadows: { hue: 30, amount: 10 },
				highlights: { hue: 22, amount: 26 },
			},
		},
	},
	{
		type: "vintage-gold",
		name: "Vintage Gold",
		recipe: {
			adjust: {
				fade: 24,
				contrast: 6,
				saturation: -14,
				temperature: 32,
				grain: 20,
				glow: 14,
			},
			tones: {
				shadows: { hue: 30, amount: 10 },
				highlights: { hue: 46, amount: 34 },
			},
		},
	},
	{
		type: "vintage-new-york",
		name: "Vintage New York",
		recipe: {
			adjust: {
				fade: 24,
				contrast: 18,
				saturation: -14,
				temperature: 10,
				grain: 20,
			},
			tones: {
				shadows: { hue: 205, amount: 22 },
				highlights: { hue: 35, amount: 24 },
			},
		},
	},
	{
		type: "vintage-cinnamon",
		name: "Vintage Cinnamon",
		recipe: {
			adjust: {
				fade: 24,
				contrast: 6,
				saturation: -14,
				temperature: 14,
				grain: 20,
			},
			hsl: { orange: { hue: -8, saturation: 14, lightness: -6 } },
			tones: {
				shadows: { hue: 18, amount: 24 },
				highlights: { hue: 48, amount: 22 },
			},
		},
	},
	{
		type: "hippie",
		name: "Hippie",
		recipe: {
			adjust: {
				fade: 24,
				contrast: 6,
				saturation: 10,
				temperature: 14,
				grain: 20,
			},
			tones: {
				shadows: { hue: 315, amount: 16 },
				highlights: { hue: 48, amount: 28 },
			},
		},
	},
	{
		type: "coney-island",
		name: "Coney Island",
		recipe: {
			adjust: { temperature: 12, saturation: 14, fade: 16, grain: 14 },
			hsl: { cyan: { hue: -10, saturation: 20, lightness: 4 } },
			tones: { highlights: { hue: 42, amount: 22 } },
		},
	},
	{
		type: "nostalgia",
		name: "Nostalgia",
		recipe: {
			adjust: {
				fade: 24,
				contrast: 6,
				saturation: -22,
				temperature: 22,
				grain: 20,
			},
			tones: {
				shadows: { hue: 30, amount: 10 },
				highlights: { hue: 48, amount: 22 },
			},
		},
	},
	{
		type: "letter-from-the-past",
		name: "Letter From The Past",
		recipe: {
			adjust: {
				fade: 24,
				contrast: 6,
				saturation: -14,
				temperature: 14,
				grain: 30,
			},
			tones: {
				shadows: { hue: 30, amount: 10 },
				highlights: { hue: 48, amount: 22 },
			},
			duotone: { dark: "#2a1a0e", light: "#f6e3bf", amount: 36 },
		},
	},
	{
		type: "low-key-retro",
		name: "Low Key Retro",
		recipe: {
			adjust: {
				exposure: -14,
				contrast: 18,
				highlights: -14,
				saturation: -14,
				vignette: 22,
				fade: 20,
				grain: 20,
			},
			tones: {
				shadows: { hue: 25, amount: 18 },
				highlights: { hue: 45, amount: 20 },
			},
		},
	},
	{
		type: "pop-90s",
		name: "Pop 90s",
		recipe: {
			adjust: { saturation: 22, contrast: 16, fade: 10, grain: 14 },
			tones: {
				shadows: { hue: 285, amount: 16 },
				highlights: { hue: 50, amount: 14 },
			},
		},
	},
	{
		type: "best-buddies",
		name: "Best Buddies",
		recipe: {
			adjust: { temperature: 14, fade: 16, saturation: 8, grain: 12 },
			tones: {
				highlights: { hue: 42, amount: 18 },
				shadows: { hue: 20, amount: 10 },
			},
		},
	},
	{
		type: "gilded-old-paper",
		name: "Gilded Old Paper",
		recipe: {
			adjust: { grain: 22, vignette: 18 },
			duotone: { dark: "#2a1806", light: "#ffe9b0", amount: 54 },
		},
	},
	{
		type: "vinyl",
		name: "Vinyl",
		recipe: {
			adjust: {
				exposure: -14,
				contrast: 18,
				highlights: -14,
				saturation: -14,
				vignette: 22,
				fade: 24,
				temperature: 12,
				grain: 26,
			},
			tones: { highlights: { hue: 42, amount: 22 } },
		},
	},
];
