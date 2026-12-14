/** Sizes are in ems, so a look keeps its proportions at any font size. */

export type PaintArea = "text" | "line" | "char";

export interface Gradient {
	colors: string[];
	/** In degrees: 0 runs left to right, 90 top to bottom. */
	angle?: number;
	by?: PaintArea;
	/** Bands of flat colour instead of a smooth blend. */
	isHard?: boolean;
}

export type PatternName =
	| "stripes"
	| "dots"
	| "checks"
	| "spots"
	| "zigzag"
	| "glitter"
	| "stars"
	| "hearts"
	| "chalk"
	| "grunge"
	| "lines"
	| "waves";

export interface Pattern {
	pattern: PatternName;
	/** The background first; "transparent" leaves holes. */
	colors: string[];
	size?: number;
}

export type Paint = string | Gradient | Pattern;

export interface TextOutline {
	paint: Paint;
	/** How far it reaches past the letters. */
	width: number;
}

export interface TextShadow {
	color: string;
	x: number;
	y: number;
	blur: number;
}

export interface TextGlow {
	color: string;
	size: number;
}

/** Turns the letters into blocks that stretch towards (x, y). */
export interface TextDepth {
	color: string;
	x: number;
	y: number;
}

export type BoxShape =
	| "rect"
	| "pill"
	| "slant"
	| "ribbon"
	| "tag"
	| "brush"
	| "tape"
	| "torn"
	| "underline"
	| "strike"
	| "bar"
	| "brackets"
	| "corners"
	| "bubble"
	| "bubble-right"
	| "thought"
	| "burst"
	| "cloud"
	| "ellipse"
	| "heart"
	| "window"
	| "ticket"
	| "film";

export interface TextBox {
	shape: BoxShape;
	by?: "text" | "line" | "word";
	fill?: Paint;
	outline?: { color: string; width: number; isDashed?: boolean };
	padding?: [x: number, y: number];
	offset?: [x: number, y: number];
	radius?: number;
	shadow?: TextShadow;
}

export type WarpName =
	| "arc-up"
	| "arc-down"
	| "wave"
	| "rise"
	| "fall"
	| "bulge"
	| "pinch"
	| "jumble"
	| "steps";

/** What can differ from one line of a text to the next. */
export interface LineLook {
	/** Relative to the font size of the text. */
	size?: number;
	font?: string;
	isBold?: boolean;
	isItalic?: boolean;
	/** In ems. */
	spacing?: number;
	fill?: Paint;
	outlines?: TextOutline[];
}

export interface TextLook extends Omit<LineLook, "size" | "font"> {
	/** The preset it came from, to show which one is in use. */
	preset?: string;
	/** Missing: the colour of the text. "transparent": only the outline. */
	fill?: Paint;
	/** From the inside out. */
	outlines?: TextOutline[];
	shadows?: TextShadow[];
	glows?: TextGlow[];
	depth?: TextDepth;
	boxes?: TextBox[];
	warp?: { name: WarpName; amount: number };
	isUppercase?: boolean;
	/** The colour of the word being spoken, in caption animations. */
	accent?: string;
	/** The colour of marked words, which shouldn't look like the spoken one. */
	mark?: string;
	/** By line; the last one also applies to any line after it. */
	lines?: LineLook[];
}
