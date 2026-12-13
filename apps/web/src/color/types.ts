/** Sliders that only change colours, each from -100 to 100. */
export const COLOR_ADJUSTMENTS = [
	"temperature",
	"tint",
	"saturation",
	"vibrance",
	"exposure",
	"brightness",
	"contrast",
	"highlights",
	"shadows",
	"whites",
	"blacks",
	"fade",
] as const;

/** Sliders that look at the pixels around each one, or at where it is. */
export const DETAIL_ADJUSTMENTS = [
	"sharpen",
	"clarity",
	"soften",
	"glow",
	"grain",
	"vignette",
] as const;

export type ColorAdjustment = (typeof COLOR_ADJUSTMENTS)[number];
export type DetailAdjustment = (typeof DETAIL_ADJUSTMENTS)[number];
export type AdjustmentKey = ColorAdjustment | DetailAdjustment;
export type Adjustments = Partial<Record<AdjustmentKey, number>>;

export const HSL_RANGES = [
	"red",
	"orange",
	"yellow",
	"green",
	"cyan",
	"blue",
	"purple",
	"magenta",
] as const;
export type HslRange = (typeof HSL_RANGES)[number];
/** How far to move one range of colours, each from -100 to 100. */
export interface HslShift {
	hue: number;
	saturation: number;
	lightness: number;
}

export const TONES = ["shadows", "midtones", "highlights"] as const;
export type Tone = (typeof TONES)[number];
export interface ToneTint {
	/** Degrees around the color wheel. */
	hue: number;
	/** From 0 to 100. */
	amount: number;
	/** From -100 to 100. */
	light?: number;
}

export const CURVE_CHANNELS = ["rgb", "red", "green", "blue"] as const;
export type CurveChannel = (typeof CURVE_CHANNELS)[number];
/** From input to output, both 0 to 1, sorted by input. */
export type CurvePoint = [number, number];

/** A table from a .cube file: `size`³ colours as base64 bytes, red fastest. */
export interface CustomLut {
	name: string;
	size: number;
	data: string;
	/** From 0 to 1. */
	amount: number;
}

/** Everything that can happen to the colours of a picture. */
export interface ColorRecipe {
	adjust?: Adjustments;
	hsl?: Partial<Record<HslRange, HslShift>>;
	tones?: Partial<Record<Tone, ToneTint>>;
	curves?: Partial<Record<CurveChannel, CurvePoint[]>>;
}

/** Only filters have these. */
export interface FilterRecipe extends ColorRecipe {
	/** How close to black and white, from 0 to 100. */
	mono?: number;
	/** Replaces dark and light by two colours. */
	duotone?: { dark: string; light: string; amount: number };
	/** Red and blue slide apart, from 0 to 100. */
	shift?: number;
	/** The lines of an old screen, from 0 to 100. */
	lines?: number;
	/** Everything but the middle goes out of focus, from 0 to 100. */
	edgeBlur?: number;
	/** A coloured light. Its position goes from 0 to 1, from the top left. */
	light?: { color: string; x: number; y: number; size: number };
}

/** What the user has done to a clip or an adjustment layer. */
export interface Grade extends ColorRecipe {
	/** `amount` goes from 0 to 1. */
	filter?: { type: string; amount: number };
	lut?: CustomLut;
}
