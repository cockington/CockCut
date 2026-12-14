/** What the drawn stickers share. Sizes are on a picture 100 high. */

export type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

export interface StickerFont {
	family: string;
	weight: number;
}

export const UI_FONT: StickerFont = { family: "Poppins", weight: 700 };
export const COMIC_FONT: StickerFont = { family: "Bangers", weight: 400 };
export const HAND_FONT: StickerFont = {
	family: "Permanent Marker",
	weight: 400,
};

export const TAU = Math.PI * 2;
export const INK = "#1c1917";

export const clamp = (x: number) => Math.min(1, Math.max(0, x));

/** How far `t` is between two moments, from 0 to 1. */
export const part = (t: number, from: number, to: number) =>
	clamp((t - from) / (to - from));

export const easeOut = (x: number) => 1 - (1 - x) ** 3;

export const easeInOut = (x: number) =>
	x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2;

/** Goes past the end and comes back. */
export const overshoot = (x: number) =>
	x === 0 ? 0 : 1 + 2.7 * (x - 1) ** 3 + 1.7 * (x - 1) ** 2;

/** Comes in with a jump, stays, and leaves at the end of the round. */
export const popInOut = (t: number, inEnd = 0.15, outStart = 0.9) =>
	overshoot(part(t, 0, inEnd)) * (1 - easeOut(part(t, outStart, 1)));

/** Back and forth between -1 and 1, so many times per round. */
export const wave = (t: number, times = 1, offset = 0) =>
	Math.sin((t * times + offset) * TAU);

/** Always the same number from 0 to 1 for the same seed. */
export function chance(seed: number): number {
	const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
	return x - Math.floor(x);
}

export function place(
	ctx: Ctx,
	{
		x = 0,
		y = 0,
		turn = 0,
		scale = 1,
		scaleX = scale,
		scaleY = scale,
		alpha = 1,
	}: {
		x?: number;
		y?: number;
		/** In whole turns. */
		turn?: number;
		scale?: number;
		scaleX?: number;
		scaleY?: number;
		alpha?: number;
	},
	draw: () => void,
): void {
	if (alpha <= 0 || scaleX === 0 || scaleY === 0) return;
	ctx.save();
	ctx.translate(x, y);
	ctx.rotate(turn * TAU);
	ctx.scale(scaleX, scaleY);
	ctx.globalAlpha *= clamp(alpha);
	draw();
	ctx.restore();
}

/** Fills the current path, with a line around the outside of it. */
export function paint(
	ctx: Ctx,
	{
		fill,
		line = INK,
		width = 0,
	}: {
		fill?: string | CanvasGradient;
		line?: string;
		width?: number;
	},
): void {
	ctx.lineJoin = "round";
	ctx.lineCap = "round";
	if (width > 0) {
		ctx.strokeStyle = line;
		ctx.lineWidth = width * 2;
		ctx.stroke();
	}
	if (fill) {
		ctx.fillStyle = fill;
		ctx.fill();
	}
}

export function circle(ctx: Ctx, x: number, y: number, r: number): void {
	ctx.beginPath();
	ctx.arc(x, y, Math.max(0, r), 0, TAU);
}

export function box(
	ctx: Ctx,
	x: number,
	y: number,
	width: number,
	height: number,
	radius: number,
): void {
	ctx.beginPath();
	ctx.roundRect(x, y, width, height, radius);
}

export function polygon(ctx: Ctx, points: readonly number[]): void {
	ctx.beginPath();
	for (let i = 0; i < points.length; i += 2) {
		ctx.lineTo(points[i], points[i + 1]);
	}
	ctx.closePath();
}

export function star(
	ctx: Ctx,
	{
		r,
		points = 5,
		inner = 0.48,
		uneven = 0,
	}: { r: number; points?: number; inner?: number; uneven?: number },
): void {
	ctx.beginPath();
	for (let i = 0; i < points * 2; i++) {
		const angle = (i / (points * 2)) * TAU - TAU / 4;
		const size = (i % 2 === 0 ? r : r * inner) * (1 - uneven * chance(i * 3.7));
		ctx.lineTo(Math.cos(angle) * size, Math.sin(angle) * size);
	}
	ctx.closePath();
}

/** A four-pointed glint with curved sides. */
export function glint(ctx: Ctx, r: number): void {
	const k = r * 0.12;
	ctx.beginPath();
	ctx.moveTo(0, -r);
	ctx.quadraticCurveTo(k, -k, r, 0);
	ctx.quadraticCurveTo(k, k, 0, r);
	ctx.quadraticCurveTo(-k, k, -r, 0);
	ctx.quadraticCurveTo(-k, -k, 0, -r);
	ctx.closePath();
}

export function heart(ctx: Ctx, r: number): void {
	ctx.beginPath();
	ctx.moveTo(0, r * 0.95);
	ctx.bezierCurveTo(-r * 1.5, -r * 0.1, -r * 0.85, -r * 1.2, 0, -r * 0.45);
	ctx.bezierCurveTo(r * 0.85, -r * 1.2, r * 1.5, -r * 0.1, 0, r * 0.95);
	ctx.closePath();
}

/** Strokes the current path from its start up to `shown` of `length`. */
export function strokePart(
	ctx: Ctx,
	{
		length,
		shown,
		color,
		width,
		rim = 0,
	}: {
		/** At least how long the path is. */
		length: number;
		shown: number;
		color: string;
		width: number;
		/** A white edge on both sides. */
		rim?: number;
	},
): void {
	if (shown <= 0) return;
	ctx.save();
	ctx.lineCap = "round";
	ctx.lineJoin = "round";
	if (shown < 1) ctx.setLineDash([length * shown, length * 2]);
	if (rim > 0) {
		ctx.strokeStyle = "#ffffff";
		ctx.lineWidth = width + rim * 2;
		ctx.stroke();
	}
	ctx.strokeStyle = color;
	ctx.lineWidth = width;
	ctx.stroke();
	ctx.restore();
}

export function write(
	ctx: Ctx,
	text: string,
	{
		x = 0,
		y = 0,
		size,
		font = UI_FONT,
		fill = "#ffffff",
		line = INK,
		width = 0,
		maxWidth,
	}: {
		x?: number;
		y?: number;
		size: number;
		font?: StickerFont;
		fill?: string | CanvasGradient;
		line?: string;
		width?: number;
		maxWidth?: number;
	},
): void {
	ctx.save();
	ctx.font = `${font.weight} ${size}px "${font.family}", "Arial Black", sans-serif`;
	ctx.textAlign = "center";
	ctx.textBaseline = "alphabetic";
	ctx.lineJoin = "round";
	ctx.translate(x, y);
	const { width: textWidth } = ctx.measureText(text);
	if (maxWidth !== undefined && textWidth > maxWidth) {
		ctx.scale(maxWidth / textWidth, maxWidth / textWidth);
	}
	// Fonts sit differently on their line, so it's centered by its capitals.
	const { actualBoundingBoxAscent: top } = ctx.measureText("H");
	ctx.translate(0, top / 2);
	if (width > 0) {
		ctx.strokeStyle = line;
		ctx.lineWidth = width * 2;
		ctx.strokeText(text, 0, 0);
	}
	ctx.fillStyle = fill;
	ctx.fillText(text, 0, 0);
	ctx.restore();
}

export function vertical(
	ctx: Ctx,
	from: number,
	to: number,
	...colors: string[]
): CanvasGradient {
	const gradient = ctx.createLinearGradient(0, from, 0, to);
	colors.forEach((color, i) => {
		gradient.addColorStop(i / Math.max(1, colors.length - 1), color);
	});
	return gradient;
}
