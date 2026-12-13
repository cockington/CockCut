import type { FilterPreset } from "../filters";

export const FOOD_FILTERS: FilterPreset[] = [
	{
		type: "pumpkin",
		name: "Pumpkin",
		recipe: {
			adjust: {
				temperature: 18,
				vibrance: 26,
				exposure: 6,
				sharpen: 16,
				contrast: 8,
			},
			hsl: { orange: { hue: -6, saturation: 24, lightness: 0 } },
			tones: { shadows: { hue: 25, amount: 12 } },
		},
	},
	{
		type: "home-cooking",
		name: "Home Cooking",
		recipe: {
			adjust: {
				temperature: 14,
				vibrance: 26,
				exposure: 10,
				sharpen: 16,
				contrast: 8,
			},
		},
	},
	{
		type: "french-cuisine",
		name: "French Cuisine",
		recipe: {
			adjust: {
				temperature: 10,
				vibrance: 26,
				exposure: 2,
				sharpen: 16,
				contrast: 8,
				saturation: -6,
				fade: 6,
			},
			tones: { shadows: { hue: 22, amount: 14 } },
		},
	},
	{
		type: "bakery",
		name: "Bakery",
		recipe: {
			adjust: {
				temperature: 22,
				vibrance: 26,
				exposure: 6,
				sharpen: 16,
				contrast: 8,
				fade: 6,
			},
			tones: { highlights: { hue: 38, amount: 16 } },
		},
	},
	{
		type: "light-meal",
		name: "Light Meal",
		recipe: {
			adjust: {
				temperature: 10,
				vibrance: 26,
				exposure: 12,
				sharpen: 16,
				contrast: 4,
				saturation: -4,
			},
		},
	},
	{
		type: "food-i",
		name: "Food I",
		recipe: {
			adjust: {
				temperature: 10,
				vibrance: 26,
				exposure: 6,
				sharpen: 16,
				contrast: 8,
			},
		},
	},
	{
		type: "food-ii",
		name: "Food II",
		recipe: {
			adjust: {
				temperature: 18,
				vibrance: 26,
				exposure: 6,
				sharpen: 16,
				contrast: 12,
				saturation: 8,
			},
		},
	},
	{
		type: "western-food",
		name: "Western Food",
		recipe: {
			adjust: {
				temperature: 10,
				vibrance: 26,
				exposure: 0,
				sharpen: 16,
				contrast: 18,
			},
			tones: { shadows: { hue: 20, amount: 14 } },
		},
	},
	{
		type: "nordic-kitchen",
		name: "Nordic Kitchen",
		recipe: {
			adjust: {
				exposure: 12,
				temperature: -6,
				saturation: -12,
				vibrance: 14,
				sharpen: 12,
			},
		},
	},
	{
		type: "sunny-picnic",
		name: "Sunny Picnic",
		recipe: {
			adjust: {
				temperature: 10,
				vibrance: 26,
				exposure: 12,
				sharpen: 16,
				contrast: 8,
			},
			hsl: { green: { hue: 4, saturation: 18, lightness: 4 } },
		},
	},
	{
		type: "baguette",
		name: "Baguette",
		recipe: {
			adjust: {
				temperature: 24,
				vibrance: 26,
				exposure: 6,
				sharpen: 16,
				contrast: 8,
				fade: 8,
			},
			tones: { highlights: { hue: 40, amount: 20 } },
		},
	},
	{
		type: "country-picnic",
		name: "Country Picnic",
		recipe: {
			adjust: {
				temperature: 10,
				vibrance: 26,
				exposure: 6,
				sharpen: 16,
				contrast: 8,
				fade: 8,
			},
			hsl: { green: { hue: -8, saturation: 14, lightness: 2 } },
			tones: { highlights: { hue: 48, amount: 14 } },
		},
	},
	{
		type: "sirloin",
		name: "Sirloin",
		recipe: {
			adjust: {
				temperature: 10,
				vibrance: 26,
				exposure: 2,
				sharpen: 16,
				contrast: 22,
			},
			hsl: { red: { hue: 0, saturation: 20, lightness: -4 } },
			tones: { shadows: { hue: 18, amount: 18 } },
		},
	},
	{
		type: "bagel",
		name: "Bagel",
		recipe: {
			adjust: {
				temperature: 20,
				vibrance: 26,
				exposure: 6,
				sharpen: 16,
				contrast: 8,
				saturation: -8,
				fade: 10,
			},
			tones: { highlights: { hue: 38, amount: 14 } },
		},
	},
	{
		type: "picnic",
		name: "Picnic",
		recipe: {
			adjust: {
				temperature: 10,
				vibrance: 26,
				exposure: 12,
				sharpen: 16,
				contrast: 8,
				fade: 6,
			},
		},
	},
	{
		type: "appetite",
		name: "Appetite",
		recipe: {
			adjust: {
				temperature: 10,
				vibrance: 26,
				exposure: 6,
				sharpen: 16,
				contrast: 8,
				saturation: 12,
			},
			hsl: {
				red: { hue: 0, saturation: 12, lightness: 0 },
				orange: { hue: 0, saturation: 14, lightness: 0 },
			},
		},
	},
];
