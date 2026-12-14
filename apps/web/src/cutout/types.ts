import type { OutlineStyle } from "./outlines";

export type CutoutModelId = "people" | "anything";

/** What a model found, kept as a black and white file among the media. */
export interface CutoutMatte {
	model: CutoutModelId;
	/** The file with the result. */
	assetId: string;
	/** The file it was made from, and which part of it in ticks. */
	mediaId: string;
	start: number;
	end: number;
}

/** Takes away everything in one color, such as a green screen. */
export interface ColorKey {
	/** "#rrggbb". */
	color: string;
	strength: number;
	softness: number;
	/** How much of the color's reflection to take off what stays. */
	spill: number;
}

export interface BrushStroke {
	mode: "keep" | "erase";
	/** The width, as a part of the shorter side of the picture. */
	size: number;
	softness: number;
	/** x and y in turn, from 0 to 1 across the picture. */
	points: number[];
}

export interface CutoutOutline {
	style: OutlineStyle;
	color: string;
	/** All from 0 to 1. */
	width: number;
	distance: number;
	opacity: number;
}

/** Which parts of a clip can be seen. */
export interface Cutout {
	/** Keeps the settings, but shows everything. */
	isOff?: boolean;
	matte?: CutoutMatte;
	key?: ColorKey;
	strokes?: BrushStroke[];
	/** From -1 to 1. */
	grow?: number;
	feather?: number;
	isInverted?: boolean;
	outline?: CutoutOutline;
}
