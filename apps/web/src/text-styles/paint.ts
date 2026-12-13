import type { TextCanvasContext } from "@/text/layout";
import type { Rect } from "./layout";
import { random } from "./random";
import type { Gradient, Paint, Pattern, PatternName } from "./types";

const TILE_SIZE = 128;
const tiles = new Map<string, OffscreenCanvas>();

export const isGradient = (paint: Paint | undefined): paint is Gradient =>
	typeof paint === "object" && !("pattern" in paint);

type DrawTile = (args: {
	ctx: OffscreenCanvasRenderingContext2D;
	/** Draws at a point and wherever it wraps around the edges. */
	wrap: (args: {
		x: number;
		y: number;
		radius: number;
		draw: () => void;
	}) => void;
	colors: string[];
}) => void;

function drawPolygon({
	ctx,
	points,
}: {
	ctx: OffscreenCanvasRenderingContext2D;
	points: [number, number][];
}) {
	ctx.beginPath();
	for (const [x, y] of points) ctx.lineTo(x, y);
	ctx.closePath();
	ctx.fill();
}

function starPoints({ radius }: { radius: number }): [number, number][] {
	return Array.from({ length: 10 }, (_, index) => {
		const angle = (index * Math.PI) / 5 - Math.PI / 2;
		const reach = index % 2 === 0 ? radius : radius * 0.42;
		return [Math.cos(angle) * reach, Math.sin(angle) * reach];
	});
}

export function addHeartPath({
	ctx,
	radius,
}: {
	ctx: TextCanvasContext;
	radius: number;
}) {
	ctx.moveTo(0, radius);
	ctx.bezierCurveTo(
		-radius * 1.6,
		-radius * 0.1,
		-radius * 0.9,
		-radius * 1.25,
		0,
		-radius * 0.45,
	);
	ctx.bezierCurveTo(
		radius * 0.9,
		-radius * 1.25,
		radius * 1.6,
		-radius * 0.1,
		0,
		radius,
	);
}

/** Specks of `color`, or holes when it is the background that is transparent. */
function scatter({
	count,
	minRadius,
	maxRadius,
	seed,
}: {
	count: number;
	minRadius: number;
	maxRadius: number;
	seed: number;
}): DrawTile {
	return ({ ctx, wrap, colors }) => {
		for (let index = 0; index < count; index++) {
			const radius =
				minRadius + (maxRadius - minRadius) * random(seed, index, 3) ** 2;
			const squash = 0.5 + random(seed, index, 4) * 0.5;
			const angle = random(seed, index, 5) * Math.PI;
			ctx.fillStyle = colors[1 + (index % Math.max(1, colors.length - 1))];
			wrap({
				x: random(seed, index, 1) * TILE_SIZE,
				y: random(seed, index, 2) * TILE_SIZE,
				radius,
				draw: () => {
					ctx.beginPath();
					ctx.ellipse(0, 0, radius, radius * squash, angle, 0, Math.PI * 2);
					ctx.fill();
				},
			});
		}
	};
}

const DRAW_TILE: Record<PatternName, DrawTile> = {
	stripes: ({ ctx, colors }) => {
		// Two slanted bands per colour, so that the tile repeats seamlessly.
		const width = TILE_SIZE / colors.length;
		for (let index = 0; index < colors.length * 3; index++) {
			ctx.fillStyle = colors[index % colors.length];
			const x = index * width - TILE_SIZE;
			drawPolygon({
				ctx,
				points: [
					[x, TILE_SIZE],
					[x + width + 0.5, TILE_SIZE],
					[x + width + TILE_SIZE + 0.5, 0],
					[x + TILE_SIZE, 0],
				],
			});
		}
	},
	lines: ({ ctx, colors }) => {
		const height = TILE_SIZE / 8;
		ctx.fillStyle = colors[1];
		for (let index = 0; index < 8; index += 2) {
			ctx.fillRect(0, index * height, TILE_SIZE, height);
		}
	},
	dots: ({ ctx, wrap, colors }) => {
		const step = TILE_SIZE / 4;
		for (let row = 0; row < 8; row++) {
			for (let column = 0; column < 4; column++) {
				ctx.fillStyle = colors[1 + ((row + column) % (colors.length - 1))];
				wrap({
					x: (column + (row % 2) / 2) * step,
					y: (row * step) / 2,
					radius: step * 0.24,
					draw: () => {
						ctx.beginPath();
						ctx.arc(0, 0, step * 0.24, 0, Math.PI * 2);
						ctx.fill();
					},
				});
			}
		}
	},
	checks: ({ ctx, colors }) => {
		const step = TILE_SIZE / 4;
		for (let row = 0; row < 4; row++) {
			for (let column = 0; column < 4; column++) {
				ctx.fillStyle = colors[(row + column) % colors.length];
				ctx.fillRect(column * step, row * step, step, step);
			}
		}
	},
	zigzag: ({ ctx, colors }) => {
		const step = TILE_SIZE / 4;
		ctx.strokeStyle = colors[1];
		ctx.lineWidth = step * 0.45;
		for (let row = -1; row < 5; row++) {
			ctx.beginPath();
			for (let column = -1; column <= 9; column++) {
				ctx.lineTo(
					(column * step) / 2,
					row * step + (column % 2 === 0 ? 0 : step / 2),
				);
			}
			ctx.stroke();
		}
	},
	waves: ({ ctx, colors }) => {
		const step = TILE_SIZE / 4;
		for (let row = -1; row < 5; row++) {
			ctx.strokeStyle = colors[1 + ((row + 4) % (colors.length - 1))];
			ctx.lineWidth = step * 0.4;
			ctx.beginPath();
			for (let x = -4; x <= TILE_SIZE + 4; x += 4) {
				ctx.lineTo(
					x,
					row * step + Math.sin((x / TILE_SIZE) * Math.PI * 4) * step * 0.3,
				);
			}
			ctx.stroke();
		}
	},
	spots: ({ ctx, wrap, colors }) => {
		// Rings with gaps around a darker heart, like a leopard's.
		for (let index = 0; index < 16; index++) {
			const radius = 9 + random(7, index, 3) * 6;
			wrap({
				x: ((index % 4) + random(7, index, 1) * 0.7) * 32,
				y: (Math.floor(index / 4) + random(7, index, 2) * 0.7) * 32,
				radius: radius + 4,
				draw: () => {
					ctx.rotate(random(7, index, 4) * 6);
					ctx.scale(1, 0.75);
					ctx.fillStyle = colors[2] ?? colors[1];
					ctx.beginPath();
					ctx.arc(0, 0, radius * 0.75, 0, 7);
					ctx.fill();
					ctx.strokeStyle = colors[1];
					ctx.lineWidth = 6;
					for (const start of [0, 2.3, 4.2]) {
						ctx.beginPath();
						ctx.arc(0, 0, radius, start, start + 1.4);
						ctx.stroke();
					}
				},
			});
		}
	},
	stars: ({ ctx, wrap, colors }) => {
		for (let index = 0; index < 10; index++) {
			const radius = 5 + random(5, index, 3) * 9;
			ctx.fillStyle = colors[1 + (index % (colors.length - 1))];
			wrap({
				x: random(5, index, 1) * TILE_SIZE,
				y: ((index + random(5, index, 2)) / 10) * TILE_SIZE,
				radius,
				draw: () => drawPolygon({ ctx, points: starPoints({ radius }) }),
			});
		}
	},
	hearts: ({ ctx, wrap, colors }) => {
		for (let index = 0; index < 8; index++) {
			const row = Math.floor(index / 2);
			ctx.fillStyle = colors[1 + (index % (colors.length - 1))];
			wrap({
				x: ((index % 2) + (row % 2) / 2 + 0.25) * 64,
				y: (row + 0.5) * 32,
				radius: 12,
				draw: () => {
					ctx.beginPath();
					addHeartPath({ ctx, radius: 10 });
					ctx.fill();
				},
			});
		}
	},
	glitter: scatter({ count: 420, minRadius: 0.8, maxRadius: 3.4, seed: 1 }),
	chalk: scatter({ count: 520, minRadius: 0.5, maxRadius: 2.6, seed: 2 }),
	grunge: scatter({ count: 90, minRadius: 0.8, maxRadius: 9, seed: 3 }),
};

/** The patterns that wear holes into the letters rather than adding colours. */
const WORN_PATTERNS = new Set<PatternName>(["chalk", "grunge"]);

function getTile({ pattern, colors }: Pattern): OffscreenCanvas {
	const key = `${pattern}:${colors.join()}`;
	const known = tiles.get(key);
	if (known) return known;

	const tile = new OffscreenCanvas(TILE_SIZE, TILE_SIZE);
	const ctx = tile.getContext("2d");
	if (!ctx) throw new Error("Failed to create a pattern");
	if (colors[0] !== "transparent") {
		ctx.fillStyle = colors[0];
		ctx.fillRect(0, 0, TILE_SIZE, TILE_SIZE);
	}
	const isWorn = WORN_PATTERNS.has(pattern) && colors.length === 1;
	if (isWorn) ctx.globalCompositeOperation = "destination-out";
	DRAW_TILE[pattern]({
		ctx,
		colors: isWorn ? [colors[0], "#000"] : colors,
		wrap: ({ x, y, radius, draw }) => {
			for (const dx of [-TILE_SIZE, 0, TILE_SIZE]) {
				for (const dy of [-TILE_SIZE, 0, TILE_SIZE]) {
					const isInside =
						x + dx > -radius &&
						x + dx < TILE_SIZE + radius &&
						y + dy > -radius &&
						y + dy < TILE_SIZE + radius;
					if (!isInside) continue;
					ctx.save();
					ctx.translate(x + dx, y + dy);
					draw();
					ctx.restore();
				}
			}
		},
	});
	tiles.set(key, tile);
	return tile;
}

/** `rect` is the area that a gradient spans. */
export function resolvePaint({
	ctx,
	paint,
	rect,
	fontSize,
}: {
	ctx: TextCanvasContext;
	paint: Paint;
	rect: Rect;
	fontSize: number;
}): string | CanvasGradient | CanvasPattern {
	if (typeof paint === "string") return paint;
	if (!isGradient(paint)) {
		const pattern = ctx.createPattern(getTile(paint), "repeat");
		if (!pattern) return paint.colors[0];
		const scale = ((paint.size ?? 1) * fontSize) / TILE_SIZE;
		pattern.setTransform(new DOMMatrix().scale(scale));
		return pattern;
	}

	const angle = ((paint.angle ?? 90) * Math.PI) / 180;
	const [dx, dy] = [Math.cos(angle), Math.sin(angle)];
	const reach =
		(Math.abs(dx) * Math.max(1, rect.width) +
			Math.abs(dy) * Math.max(1, rect.height)) /
		2;
	const x = rect.left + rect.width / 2;
	const y = rect.top + rect.height / 2;
	const gradient = ctx.createLinearGradient(
		x - dx * reach,
		y - dy * reach,
		x + dx * reach,
		y + dy * reach,
	);
	const { colors } = paint;
	colors.forEach((color, index) => {
		if (paint.isHard) {
			gradient.addColorStop(index / colors.length, color);
			gradient.addColorStop((index + 1) / colors.length, color);
		} else {
			gradient.addColorStop(index / Math.max(1, colors.length - 1), color);
		}
	});
	return gradient;
}

/** One colour to stand for a paint where only a flat one will do. */
export function getMainColor({ paint }: { paint: Paint }): string {
	if (typeof paint === "string") return paint;
	const colors = paint.colors.filter((color) => color !== "transparent");
	return colors[Math.floor((colors.length - 1) / 2)] ?? "#ffffff";
}
