import type { FilterPreset } from "../filters";

export const SCENERY_FILTERS: FilterPreset[] = [
	{
		type: "purple-sunset",
		name: "Purple Sunset",
		recipe: {
			adjust: { contrast: 8, vibrance: 14 },
			tones: {
				shadows: { hue: 265, amount: 28 },
				midtones: { hue: 300, amount: 14 },
				highlights: { hue: 25, amount: 22 },
			},
		},
	},
	{
		type: "tropical-velvet",
		name: "Tropical Velvet",
		recipe: {
			adjust: { temperature: 10, contrast: 12, fade: 6 },
			hsl: {
				cyan: { hue: -8, saturation: 24, lightness: 0 },
				green: { hue: -12, saturation: 10, lightness: -6 },
			},
			tones: { highlights: { hue: 35, amount: 14 } },
		},
	},
	{
		type: "dusk",
		name: "Dusk",
		recipe: {
			adjust: { exposure: -6, temperature: 6, contrast: 8 },
			tones: {
				shadows: { hue: 240, amount: 22 },
				highlights: { hue: 28, amount: 26 },
			},
		},
	},
	{
		type: "ice-city",
		name: "Ice City",
		recipe: {
			adjust: { temperature: -30, exposure: 8, saturation: -12, contrast: 8 },
			tones: { highlights: { hue: 205, amount: 14 } },
		},
	},
	{
		type: "clear-sky",
		name: "Clear Sky",
		recipe: {
			adjust: {
				contrast: 6,
				vibrance: 14,
				exposure: 6,
				sharpen: 10,
				temperature: -6,
			},
			hsl: {
				blue: { hue: -4, saturation: 24, lightness: 4 },
				cyan: { hue: 0, saturation: 16, lightness: 0 },
			},
		},
	},
	{
		type: "clear-sky-ii",
		name: "Clear Sky II",
		recipe: {
			adjust: { contrast: 14, vibrance: 14, exposure: 6, sharpen: 10 },
			hsl: {
				blue: { hue: -10, saturation: 34, lightness: 0 },
				cyan: { hue: -6, saturation: 24, lightness: 0 },
			},
		},
	},
	{
		type: "beverly-hills",
		name: "Beverly Hills",
		recipe: {
			adjust: { temperature: 12, exposure: 8, vibrance: 20 },
			hsl: { cyan: { hue: -6, saturation: 18, lightness: 4 } },
			tones: { highlights: { hue: 40, amount: 16 } },
		},
	},
	{
		type: "river-towns",
		name: "River Towns",
		recipe: {
			adjust: {
				temperature: -8,
				exposure: 8,
				saturation: -16,
				fade: 12,
				contrast: -6,
			},
			tones: { midtones: { hue: 150, amount: 10 } },
		},
	},
	{
		type: "autumn",
		name: "Autumn",
		recipe: {
			adjust: { temperature: 16 },
			hsl: {
				green: { hue: -40, saturation: 10, lightness: -4 },
				yellow: { hue: -16, saturation: 18, lightness: 0 },
			},
			tones: { shadows: { hue: 20, amount: 12 } },
		},
	},
	{
		type: "green-lake",
		name: "Green Lake",
		recipe: {
			adjust: { temperature: -8 },
			hsl: {
				green: { hue: 12, saturation: 22, lightness: -6 },
				cyan: { hue: -12, saturation: 18, lightness: -4 },
			},
			tones: { shadows: { hue: 165, amount: 16 } },
		},
	},
	{
		type: "freedom",
		name: "Freedom",
		recipe: {
			adjust: { temperature: 6, exposure: 6, vibrance: 22 },
			tones: {
				shadows: { hue: 195, amount: 14 },
				highlights: { hue: 42, amount: 14 },
			},
		},
	},
	{
		type: "voyage",
		name: "Voyage",
		recipe: {
			adjust: { temperature: -8, contrast: 10, fade: 6 },
			tones: {
				shadows: { hue: 205, amount: 24 },
				highlights: { hue: 40, amount: 16 },
			},
		},
	},
	{
		type: "sunset",
		name: "Sunset",
		recipe: {
			adjust: { temperature: 24, tint: 6, vibrance: 10 },
			tones: {
				shadows: { hue: 275, amount: 16 },
				highlights: { hue: 25, amount: 30 },
			},
		},
	},
	{
		type: "lost-forest",
		name: "Lost Forest",
		recipe: {
			adjust: { temperature: -10, exposure: -10, fade: 8 },
			hsl: { green: { hue: 10, saturation: -14, lightness: -14 } },
			tones: { shadows: { hue: 165, amount: 24 } },
		},
	},
	{
		type: "blue-hour",
		name: "Blue Hour",
		recipe: {
			adjust: { temperature: -24, exposure: -6, vibrance: 10 },
			tones: {
				shadows: { hue: 225, amount: 28 },
				highlights: { hue: 25, amount: 14 },
			},
		},
	},
	{
		type: "cyan-nature",
		name: "Cyan Nature",
		recipe: {
			adjust: { temperature: -6 },
			hsl: {
				green: { hue: 30, saturation: 10, lightness: -4 },
				cyan: { hue: 0, saturation: 26, lightness: 0 },
			},
			tones: { shadows: { hue: 180, amount: 22 } },
		},
	},
	{
		type: "fall-foliage",
		name: "Fall Foliage",
		recipe: {
			adjust: { temperature: 8, contrast: 6 },
			hsl: {
				green: { hue: -46, saturation: 24, lightness: 0 },
				yellow: { hue: -20, saturation: 26, lightness: 0 },
				orange: { hue: -6, saturation: 18, lightness: 0 },
			},
		},
	},
	{
		type: "leaf-gaze",
		name: "Leaf Gaze",
		recipe: {
			adjust: { exposure: 6, temperature: 4, glow: 10 },
			hsl: { green: { hue: 8, saturation: 22, lightness: 4 } },
			tones: { midtones: { hue: 110, amount: 8 } },
		},
	},
	{
		type: "moody-fall",
		name: "Moody Fall",
		recipe: {
			adjust: {
				exposure: -14,
				contrast: 18,
				highlights: -14,
				saturation: -14,
				vignette: 22,
				fade: 6,
			},
			hsl: {
				green: { hue: -44, saturation: -10, lightness: -8 },
				yellow: { hue: -18, saturation: 10, lightness: -6 },
			},
			tones: { shadows: { hue: 22, amount: 18 } },
		},
	},
	{
		type: "sea-blue",
		name: "Sea Blue",
		recipe: {
			adjust: { temperature: -12 },
			hsl: {
				blue: { hue: -12, saturation: 30, lightness: 0 },
				cyan: { hue: 6, saturation: 30, lightness: 0 },
			},
			tones: { shadows: { hue: 200, amount: 14 } },
		},
	},
	{
		type: "summer-shine",
		name: "Summer Shine",
		recipe: {
			adjust: { temperature: 12, exposure: 10, vibrance: 26, glow: 14 },
			tones: { highlights: { hue: 48, amount: 14 } },
		},
	},
	{
		type: "sun-drenched",
		name: "Sun-drenched",
		recipe: {
			adjust: { temperature: 22, exposure: 10, glow: 20, fade: 6 },
			tones: { highlights: { hue: 44, amount: 26 } },
		},
	},
	{
		type: "sunsoaked",
		name: "Sunsoaked",
		recipe: {
			adjust: { temperature: 26, exposure: 8, fade: 6 },
			light: { color: "#ffb45a", x: 0.9, y: 0.05, size: 0.75 },
		},
	},
	{
		type: "wild-venture",
		name: "Wild Venture",
		recipe: {
			adjust: { temperature: 10, clarity: 20, contrast: 14 },
			hsl: { green: { hue: -18, saturation: -8, lightness: -10 } },
			tones: {
				shadows: { hue: 195, amount: 14 },
				highlights: { hue: 40, amount: 16 },
			},
		},
	},
	{
		type: "florida",
		name: "Florida",
		recipe: {
			adjust: { temperature: 12, vibrance: 26, exposure: 6 },
			hsl: { cyan: { hue: -8, saturation: 26, lightness: 4 } },
			tones: { highlights: { hue: 335, amount: 12 } },
		},
	},
	{
		type: "florida-fun-park",
		name: "Florida Fun Park",
		recipe: {
			adjust: { temperature: 14, saturation: 18, exposure: 8, fade: 8 },
			hsl: {
				magenta: { hue: 0, saturation: 20, lightness: 6 },
				cyan: { hue: -8, saturation: 24, lightness: 6 },
			},
		},
	},
	{
		type: "california-sun",
		name: "California Sun",
		recipe: {
			adjust: { temperature: 18, exposure: 10, vibrance: 20, fade: 6 },
			tones: {
				highlights: { hue: 44, amount: 22 },
				shadows: { hue: 195, amount: 10 },
			},
		},
	},
	{
		type: "riviera-holiday",
		name: "Riviera Holiday",
		recipe: {
			adjust: { temperature: 14, exposure: 10, fade: 8 },
			hsl: { blue: { hue: -6, saturation: 18, lightness: 6 } },
			tones: { highlights: { hue: 44, amount: 20 } },
		},
	},
	{
		type: "riviera-afternoon",
		name: "Riviera Afternoon",
		recipe: {
			adjust: { temperature: 20, exposure: 6, fade: 10 },
			tones: {
				highlights: { hue: 40, amount: 26 },
				shadows: { hue: 30, amount: 10 },
			},
		},
	},
	{
		type: "santa-monica",
		name: "Santa Monica",
		recipe: {
			adjust: { temperature: 10, exposure: 8, fade: 10 },
			hsl: { cyan: { hue: -4, saturation: 18, lightness: 4 } },
			tones: { highlights: { hue: 20, amount: 18 } },
		},
	},
	{
		type: "hawaii",
		name: "Hawaii",
		recipe: {
			adjust: { temperature: 10, vibrance: 30, exposure: 6 },
			hsl: {
				cyan: { hue: -8, saturation: 30, lightness: 0 },
				blue: { hue: -8, saturation: 22, lightness: 0 },
			},
		},
	},
	{
		type: "hiking",
		name: "Hiking",
		recipe: {
			adjust: { clarity: 18, vibrance: 18, temperature: 5, contrast: 8 },
			hsl: { green: { hue: -8, saturation: 6, lightness: -6 } },
		},
	},
	{
		type: "long-summer",
		name: "Long Summer",
		recipe: {
			adjust: { temperature: 16, exposure: 8, fade: 10 },
			hsl: { green: { hue: -10, saturation: 8, lightness: 0 } },
			tones: { highlights: { hue: 50, amount: 22 } },
		},
	},
	{
		type: "outdoor-vivid",
		name: "Outdoor Vivid",
		recipe: {
			adjust: { saturation: 24, vibrance: 20, temperature: 10, contrast: 10 },
			hsl: { blue: { hue: -6, saturation: 14, lightness: 0 } },
		},
	},
	{
		type: "sardinia",
		name: "Sardinia",
		recipe: {
			adjust: { temperature: 8, exposure: 8 },
			hsl: {
				cyan: { hue: -6, saturation: 30, lightness: 4 },
				blue: { hue: -8, saturation: 24, lightness: 0 },
			},
			tones: { highlights: { hue: 45, amount: 12 } },
		},
	},
	{
		type: "bright-early-summer",
		name: "Bright Early Summer",
		recipe: {
			adjust: { exposure: 12, vibrance: 24, temperature: 6 },
			hsl: { green: { hue: 4, saturation: 16, lightness: 8 } },
		},
	},
	{
		type: "spring-warm-yellow",
		name: "Spring Warm Yellow",
		recipe: {
			adjust: { temperature: 18, exposure: 8, fade: 6 },
			hsl: { yellow: { hue: 0, saturation: 18, lightness: 8 } },
			tones: { highlights: { hue: 52, amount: 18 } },
		},
	},
	{
		type: "fine-holiday",
		name: "Fine Holiday",
		recipe: {
			adjust: {
				contrast: 6,
				vibrance: 14,
				exposure: 10,
				sharpen: 10,
				temperature: 8,
			},
			hsl: { blue: { hue: -6, saturation: 18, lightness: 0 } },
		},
	},
	{
		type: "twilight",
		name: "Twilight",
		recipe: {
			adjust: { temperature: -8, fade: 6 },
			tones: {
				shadows: { hue: 240, amount: 28 },
				highlights: { hue: 22, amount: 24 },
			},
		},
	},
	{
		type: "tuileries",
		name: "Tuileries",
		recipe: {
			adjust: { temperature: 8, fade: 14, exposure: 6 },
			hsl: { green: { hue: -12, saturation: -10, lightness: 6 } },
			tones: { highlights: { hue: 38, amount: 14 } },
		},
	},
	{
		type: "palm-world",
		name: "Palm World",
		recipe: {
			adjust: { temperature: 12, fade: 8 },
			hsl: {
				green: { hue: -10, saturation: 20, lightness: -4 },
				cyan: { hue: -8, saturation: 24, lightness: 0 },
			},
			tones: { highlights: { hue: 38, amount: 18 } },
		},
	},
	{
		type: "orange-sea",
		name: "Orange Sea",
		recipe: {
			adjust: { temperature: 26 },
			hsl: { orange: { hue: 0, saturation: 16, lightness: 0 } },
			tones: {
				shadows: { hue: 250, amount: 20 },
				highlights: { hue: 26, amount: 38 },
			},
		},
	},
	{
		type: "ocean-eye",
		name: "Ocean Eye",
		recipe: {
			adjust: { temperature: -16, contrast: 12 },
			hsl: {
				blue: { hue: -10, saturation: 30, lightness: -6 },
				cyan: { hue: 4, saturation: 30, lightness: -4 },
			},
			tones: { shadows: { hue: 205, amount: 26 } },
		},
	},
	{
		type: "seaside-getaway",
		name: "Seaside Getaway",
		recipe: {
			adjust: { temperature: 8, exposure: 10, fade: 6 },
			hsl: {
				cyan: { hue: -4, saturation: 22, lightness: 6 },
				blue: { hue: -6, saturation: 18, lightness: 6 },
			},
		},
	},
	{
		type: "cool-summer",
		name: "Cool Summer",
		recipe: {
			adjust: { temperature: -14, exposure: 10, vibrance: 14 },
			hsl: { cyan: { hue: 0, saturation: 20, lightness: 6 } },
		},
	},
	{
		type: "green-fields",
		name: "Green Fields",
		recipe: {
			adjust: { exposure: 8, temperature: -4 },
			hsl: { green: { hue: 6, saturation: 24, lightness: 4 } },
			tones: { midtones: { hue: 120, amount: 8 } },
		},
	},
	{
		type: "warm-savanna",
		name: "Warm Savanna",
		recipe: {
			adjust: { temperature: 24, contrast: 10 },
			hsl: {
				yellow: { hue: -8, saturation: 16, lightness: 0 },
				green: { hue: -30, saturation: -10, lightness: -4 },
			},
			tones: { highlights: { hue: 40, amount: 26 } },
		},
	},
	{
		type: "midsummer-holiday",
		name: "Midsummer Holiday",
		recipe: {
			adjust: { temperature: 20, exposure: 10, saturation: 14 },
			hsl: { blue: { hue: -8, saturation: 18, lightness: 0 } },
			tones: { highlights: { hue: 46, amount: 22 } },
		},
	},
	{
		type: "autumn-maple",
		name: "Autumn Maple",
		recipe: {
			adjust: { temperature: 8 },
			hsl: {
				green: { hue: -56, saturation: 30, lightness: 0 },
				yellow: { hue: -34, saturation: 30, lightness: 0 },
				orange: { hue: -10, saturation: 26, lightness: 0 },
			},
		},
	},
	{
		type: "empty-valley",
		name: "Empty Valley",
		recipe: {
			adjust: { temperature: -12, saturation: -22, fade: 12, contrast: 4 },
			tones: { midtones: { hue: 170, amount: 10 } },
		},
	},
	{
		type: "oasis",
		name: "Oasis",
		recipe: {
			adjust: { temperature: 10 },
			hsl: {
				green: { hue: 6, saturation: 24, lightness: -4 },
				cyan: { hue: -10, saturation: 20, lightness: 0 },
			},
			tones: { highlights: { hue: 42, amount: 16 } },
		},
	},
	{
		type: "garden",
		name: "Garden",
		recipe: {
			adjust: { exposure: 6 },
			hsl: {
				green: { hue: 4, saturation: 18, lightness: 4 },
				magenta: { hue: 0, saturation: 22, lightness: 4 },
				red: { hue: 0, saturation: 14, lightness: 0 },
			},
		},
	},
	{
		type: "sunny-flower-field",
		name: "Sunny Flower Field",
		recipe: {
			adjust: { temperature: 16, glow: 16 },
			hsl: {
				magenta: { hue: 0, saturation: 24, lightness: 4 },
				yellow: { hue: 0, saturation: 18, lightness: 4 },
			},
			tones: { highlights: { hue: 46, amount: 18 } },
		},
	},
	{
		type: "fallen-leaf-brown",
		name: "Fallen Leaf Brown",
		recipe: {
			adjust: { temperature: 16, fade: 8 },
			hsl: { green: { hue: -40, saturation: -6, lightness: -8 } },
			tones: { shadows: { hue: 24, amount: 22 } },
		},
	},
	{
		type: "miami",
		name: "Miami",
		recipe: {
			adjust: { temperature: 8, exposure: 6 },
			hsl: {
				magenta: { hue: 0, saturation: 24, lightness: 6 },
				cyan: { hue: -6, saturation: 28, lightness: 4 },
			},
			tones: {
				highlights: { hue: 340, amount: 16 },
				shadows: { hue: 195, amount: 14 },
			},
		},
	},
	{
		type: "nordic-train",
		name: "Nordic Train",
		recipe: {
			adjust: { exposure: 12, temperature: -10, vibrance: 22, clarity: 12 },
			hsl: { green: { hue: 10, saturation: 10, lightness: 4 } },
		},
	},
	{
		type: "maldives",
		name: "Maldives",
		recipe: {
			adjust: { exposure: 8, temperature: -4 },
			hsl: {
				cyan: { hue: -4, saturation: 36, lightness: 6 },
				blue: { hue: -12, saturation: 26, lightness: 4 },
			},
		},
	},
	{
		type: "yellowstone",
		name: "Yellowstone",
		recipe: {
			adjust: { temperature: 16, clarity: 18, contrast: 12 },
			hsl: { yellow: { hue: -4, saturation: 20, lightness: 0 } },
			tones: {
				shadows: { hue: 200, amount: 14 },
				highlights: { hue: 44, amount: 20 },
			},
		},
	},
	{
		type: "golden-hour",
		name: "Golden Hour",
		recipe: {
			adjust: { temperature: 26, glow: 18 },
			tones: {
				highlights: { hue: 40, amount: 32 },
				shadows: { hue: 20, amount: 10 },
			},
			light: { color: "#ff9a3d", x: 0.85, y: 0.15, size: 0.6 },
		},
	},
	{
		type: "gold-coast",
		name: "Gold Coast",
		recipe: {
			adjust: { temperature: 18, exposure: 6 },
			hsl: {
				cyan: { hue: -6, saturation: 24, lightness: 0 },
				blue: { hue: -8, saturation: 18, lightness: 0 },
			},
			tones: { highlights: { hue: 44, amount: 24 } },
		},
	},
	{
		type: "black-forest",
		name: "Black Forest",
		recipe: {
			adjust: {
				exposure: -14,
				contrast: 18,
				highlights: -14,
				saturation: -14,
				vignette: 22,
				fade: 6,
				temperature: -8,
			},
			hsl: { green: { hue: 14, saturation: -24, lightness: -22 } },
			tones: { shadows: { hue: 170, amount: 22 } },
		},
	},
];
