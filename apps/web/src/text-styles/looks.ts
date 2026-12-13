import type {
	BoxShape,
	Gradient,
	Paint,
	Pattern,
	PatternName,
	TextBox,
	TextDepth,
	TextLook,
	TextOutline,
	TextShadow,
	WarpName,
} from "./types";

/** Short ways to write the parts of a look, for the catalogs. */

export const line = (paint: Paint, width = 0.06): TextOutline => ({
	paint,
	width,
});

export const shadow = (
	color: string,
	x = 0.05,
	y = 0.05,
	blur = 0,
): TextShadow => ({ color, x, y, blur });

/** Top to bottom. */
export const fade = (
	colors: string[],
	options: Partial<Gradient> = {},
): Gradient => ({ colors, angle: 90, by: "line", ...options });

/** Left to right. */
export const blend = (
	colors: string[],
	options: Partial<Gradient> = {},
): Gradient => ({ colors, angle: 0, ...options });

/** A different flat colour for every letter. */
export const bands = (
	colors: string[],
	options: Partial<Gradient> = {},
): Gradient => ({ colors, angle: 90, by: "line", isHard: true, ...options });

export const pattern = (
	name: PatternName,
	colors: string[],
	size?: number,
): Pattern => ({ pattern: name, colors, size });

export const depth = (color: string, x = 0.08, y = 0.08): TextDepth => ({
	color,
	x,
	y,
});

export const box = (
	shape: BoxShape,
	fill: Paint | undefined,
	options: Partial<TextBox> = {},
): TextBox => ({ shape, fill, ...options });

export const warp = (name: WarpName, amount = 1) => ({ name, amount });

/** A lit tube: a pale core with its light around it. */
export const neon = (
	color: string,
	{ core = "#ffffff", width = 0.03 }: { core?: string; width?: number } = {},
): TextLook => ({
	fill: core,
	outlines: [line(color, width)],
	glows: [
		{ color, size: 0.75 },
		{ color, size: 0.35 },
		{ color, size: 0.14 },
	],
	accent: color,
});

/** The tube alone, open in the middle. */
export const tube = (color: string, core = "#ffffff"): TextLook => ({
	fill: "transparent",
	outlines: [line(core, 0.022)],
	glows: [
		{ color, size: 0.6 },
		{ color, size: 0.28 },
		{ color, size: 0.1 },
	],
	accent: color,
});

/** Light behind a text that isn't lit itself. */
export const glow = (fill: Paint, color: string, size = 0.5): TextLook => ({
	fill,
	glows: [
		{ color, size },
		{ color, size: size * 0.45 },
	],
	accent: color,
});

/** A fill with one or more outlines around it. */
export const outlined = (
	fill: Paint,
	...outlines: [Paint, number][]
): TextLook => ({
	fill,
	outlines: outlines.map(([paint, width]) => line(paint, width)),
});

export const block = (
	fill: Paint,
	side: string,
	{
		x = 0.09,
		y = 0.09,
		edge,
		edgeWidth = 0.035,
	}: { x?: number; y?: number; edge?: Paint; edgeWidth?: number } = {},
): TextLook => ({
	fill,
	outlines: edge ? [line(edge, edgeWidth)] : undefined,
	depth: depth(side, x, y),
});

/** Text on a label. */
export const label = (
	color: Paint,
	shape: BoxShape,
	fill: Paint | undefined,
	options: Partial<TextBox> = {},
): TextLook => ({ fill: color, boxes: [box(shape, fill, options)] });
