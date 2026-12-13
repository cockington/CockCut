import type { TextCanvasContext } from "@/text/layout";
import { type Rect, type StyledLayout, unionRects } from "./layout";
import { addHeartPath, resolvePaint } from "./paint";
import { randomSigned } from "./random";
import type { BoxShape, TextBox } from "./types";

const DEFAULT_PADDING: [number, number] = [0.45, 0.18];
/** Shapes drawn as strokes: they have no inside to fill. */
const LINE_SHAPES = new Set<BoxShape>(["brackets", "corners"]);
/** Made of overlapping pieces. */
const SPLIT_SHAPES = new Set<BoxShape>([
	"bubble",
	"bubble-right",
	"cloud",
	"thought",
]);
const LINE_WIDTH = 0.06;

/** The rectangles a box goes around, with its padding. */
export function getBoxRects({
	box,
	layout,
}: {
	box: TextBox;
	layout: StyledLayout;
}): Rect[] {
	const [padX, padY] = box.padding ?? DEFAULT_PADDING;
	const [x, y] = box.offset ?? [0, 0];
	const em = layout.fontSize;
	return getAreas({ by: box.by ?? "text", layout }).map((rect) => ({
		left: rect.left + (x - padX) * em,
		top: rect.top + (y - padY) * em,
		width: rect.width + padX * 2 * em,
		height: rect.height + padY * 2 * em,
	}));
}

function getAreas({
	by,
	layout,
}: {
	by: NonNullable<TextBox["by"]>;
	layout: StyledLayout;
}): Rect[] {
	if (by === "text") return [layout.rect];
	if (by === "line") {
		return layout.lines
			.filter((line) => line.text.trim() !== "")
			.map((line) => ({
				left: line.left,
				top: line.y - line.fontSize * 0.55,
				width: line.width,
				height: line.fontSize * 1.1,
			}));
	}
	return Array.from({ length: layout.wordCount }, (_, word) =>
		getWordRect({ layout, word }),
	);
}

export function getWordRect({
	layout,
	word,
}: {
	layout: StyledLayout;
	word: number;
}): Rect {
	const glyphs = layout.glyphs.filter((glyph) => glyph.word === word);
	const line = layout.lines[glyphs[0].line];
	const last = glyphs[glyphs.length - 1];
	return {
		left: glyphs[0].left,
		top: line.y - line.fontSize * 0.55,
		width: last.left + last.width - glyphs[0].left,
		height: line.fontSize * 1.1,
	};
}

/** How far boxes reach, for the selection outline in the preview. */
export function getStyledRect({
	boxes,
	layout,
}: {
	boxes: TextBox[];
	layout: StyledLayout;
}): Rect {
	return unionRects({
		rects: [
			layout.rect,
			...boxes.flatMap((box) => getBoxRects({ box, layout })),
		],
	});
}

function addBoxPath({
	ctx,
	shape,
	rect: { left, top, width, height },
	em,
	radius,
}: {
	ctx: TextCanvasContext;
	shape: BoxShape;
	rect: Rect;
	em: number;
	radius: number;
}) {
	const right = left + width;
	const bottom = top + height;
	const centerX = left + width / 2;
	const centerY = top + height / 2;
	const polygon = (...points: [number, number][]) => {
		for (const [index, [x, y]] of points.entries()) {
			if (index === 0) ctx.moveTo(x, y);
			else ctx.lineTo(x, y);
		}
		ctx.closePath();
	};
	/** The outline of the rectangle with every point moved by `wobble`. */
	const rough = ({
		step,
		wobble,
		isOnlySides = false,
	}: {
		step: number;
		wobble: (seed: number) => number;
		isOnlySides?: boolean;
	}) => {
		const points: [number, number][] = [];
		const columns = Math.max(2, Math.round(width / step));
		const rows = Math.max(2, Math.round(height / step));
		const flat = isOnlySides ? () => 0 : wobble;
		for (let i = 0; i < columns; i++)
			points.push([left + (width * i) / columns, top + flat(i)]);
		for (let i = 0; i < rows; i++)
			points.push([right + wobble(i + 100), top + (height * i) / rows]);
		for (let i = 0; i < columns; i++)
			points.push([right - (width * i) / columns, bottom + flat(i + 200)]);
		for (let i = 0; i < rows; i++)
			points.push([left + wobble(i + 300), bottom - (height * i) / rows]);
		polygon(...points);
	};

	ctx.beginPath();
	switch (shape) {
		case "rect":
		case "window":
			ctx.roundRect(left, top, width, height, radius);
			return;
		case "pill":
			ctx.roundRect(left, top, width, height, height / 2);
			return;
		case "ellipse":
			ctx.ellipse(centerX, centerY, width * 0.62, height * 0.68, 0, 0, 7);
			return;
		case "slant": {
			const lean = height * 0.22;
			polygon(
				[left + lean, top],
				[right + lean, top],
				[right - lean, bottom],
				[left - lean, bottom],
			);
			return;
		}
		case "ribbon": {
			const tail = height * 0.55;
			polygon(
				[left - tail, top],
				[right + tail, top],
				[right + tail * 0.4, centerY],
				[right + tail, bottom],
				[left - tail, bottom],
				[left - tail * 0.4, centerY],
			);
			return;
		}
		case "tag":
			polygon(
				[left, top],
				[right, top],
				[right + height * 0.45, centerY],
				[right, bottom],
				[left, bottom],
			);
			return;
		case "brush":
			rough({
				step: em * 0.16,
				wobble: (seed) =>
					randomSigned(seed) * em * (seed >= 100 && seed < 200 ? 0.28 : 0.06),
			});
			return;
		case "torn":
			rough({
				step: em * 0.12,
				wobble: (seed) => randomSigned(seed, 4) * em * 0.06,
			});
			return;
		case "tape":
			rough({
				step: em * 0.13,
				wobble: (seed) => (seed % 2 === 0 ? -1 : 1) * em * 0.05,
				isOnlySides: true,
			});
			return;
		case "underline":
			ctx.roundRect(left, bottom, width, em * 0.1, radius);
			return;
		case "strike":
			// A marker line that the text sits on.
			ctx.rect(left, centerY + height * 0.06, width, height * 0.4);
			return;
		case "bar":
			ctx.roundRect(left - em * 0.12, top, em * 0.12, height, radius);
			return;
		case "brackets": {
			const arm = em * 0.28;
			ctx.moveTo(left + arm, top);
			ctx.lineTo(left, top);
			ctx.lineTo(left, bottom);
			ctx.lineTo(left + arm, bottom);
			ctx.moveTo(right - arm, top);
			ctx.lineTo(right, top);
			ctx.lineTo(right, bottom);
			ctx.lineTo(right - arm, bottom);
			return;
		}
		case "corners": {
			const arm = em * 0.4;
			ctx.moveTo(left, top + arm);
			ctx.lineTo(left, top);
			ctx.lineTo(left + arm, top);
			ctx.moveTo(right - arm, bottom);
			ctx.lineTo(right, bottom);
			ctx.lineTo(right, bottom - arm);
			return;
		}
		case "bubble":
		case "bubble-right": {
			const side = shape === "bubble" ? 1 : -1;
			const start = shape === "bubble" ? left : right;
			const round = Math.min(height / 2, radius || em * 0.35);
			ctx.roundRect(left, top, width, height, round);
			const base = start + side * (round + em * 0.1);
			ctx.moveTo(base, bottom - 1);
			ctx.lineTo(base - side * em * 0.25, bottom + em * 0.5);
			ctx.lineTo(base + side * em * 0.6, bottom - 1);
			ctx.closePath();
			return;
		}
		case "thought":
		case "cloud": {
			const puffs = Math.max(5, Math.round(width / (height * 0.55)));
			const size = height * 0.36;
			for (let index = 0; index <= puffs; index++) {
				const x = left + (width * index) / puffs;
				for (const [y, scale] of [
					[top + height * 0.2, 1],
					[bottom - height * 0.2, 0.95],
				]) {
					const puff =
						size *
						scale *
						(1 + randomSigned(index, y > centerY ? 1 : 2) * 0.12);
					ctx.moveTo(x + puff, y);
					ctx.arc(x, y, puff, 0, Math.PI * 2);
				}
			}
			ctx.rect(left, top + height * 0.1, width, height * 0.8);
			if (shape === "thought") {
				for (const [x, y, dot] of [
					[0.1, 0.5, 0.17],
					[-0.15, 0.85, 0.1],
				]) {
					ctx.moveTo(left + (x + dot) * em, bottom + y * em);
					ctx.arc(left + x * em, bottom + y * em, dot * em, 0, Math.PI * 2);
				}
			}
			return;
		}
		case "burst": {
			const points = 22;
			polygon(
				...Array.from({ length: points * 2 }, (_, index): [number, number] => {
					const angle = (index * Math.PI) / points;
					const reach =
						index % 2 === 0 ? 1.02 + Math.abs(randomSigned(index)) * 0.22 : 0.8;
					return [
						centerX + Math.cos(angle) * width * 0.68 * reach,
						centerY + Math.sin(angle) * height * 0.9 * reach,
					];
				}),
			);
			return;
		}
		case "heart":
			ctx.save();
			ctx.translate(centerX, centerY + height * 0.05);
			ctx.scale(Math.max(1, width / height), 1);
			addHeartPath({ ctx, radius: height * 0.95 });
			ctx.restore();
			return;
		case "ticket": {
			const notch = Math.min(height * 0.2, em * 0.3);
			ctx.moveTo(left, top);
			ctx.lineTo(right, top);
			ctx.arc(right, centerY, notch, -Math.PI / 2, Math.PI / 2, true);
			ctx.lineTo(right, bottom);
			ctx.lineTo(left, bottom);
			ctx.arc(left, centerY, notch, Math.PI / 2, -Math.PI / 2, true);
			ctx.closePath();
			return;
		}
		case "film": {
			ctx.rect(left, top, width, height);
			const hole = em * 0.16;
			const count = Math.max(3, Math.floor(width / (hole * 2)));
			for (let index = 0; index < count; index++) {
				const x = left + ((index + 0.5) * width) / count - hole / 2;
				// Drawn the other way round, which cuts them out.
				for (const y of [top + hole * 0.5, bottom - hole * 1.5]) {
					ctx.moveTo(x, y);
					ctx.lineTo(x, y + hole);
					ctx.lineTo(x + hole, y + hole);
					ctx.lineTo(x + hole, y);
					ctx.closePath();
				}
			}
		}
	}
}

export function drawBoxRect({
	ctx,
	box,
	rect,
	em,
	scale,
}: {
	ctx: TextCanvasContext;
	box: TextBox;
	rect: Rect;
	em: number;
	/** Pixels per unit: shadows ignore the transform of the canvas. */
	scale: number;
}) {
	ctx.save();
	if (box.shadow) {
		ctx.shadowColor = box.shadow.color;
		ctx.shadowBlur = box.shadow.blur * em * scale;
		ctx.shadowOffsetX = box.shadow.x * em * scale;
		ctx.shadowOffsetY = box.shadow.y * em * scale;
	}
	addBoxPath({
		ctx,
		shape: box.shape,
		rect,
		em,
		radius: Math.min((box.radius ?? 0) * em, rect.height / 2),
	});
	const isLine = LINE_SHAPES.has(box.shape);
	const isSplit = SPLIT_SHAPES.has(box.shape);
	const fill = box.fill
		? resolvePaint({ ctx, paint: box.fill, rect, fontSize: em })
		: null;
	const drawFill = () => {
		if (!fill || isLine) return;
		ctx.fillStyle = fill;
		ctx.fill();
		ctx.shadowColor = "transparent";
	};
	const drawOutline = () => {
		const color = box.outline?.color ?? (isLine ? fill : null);
		if (!color) return;
		ctx.strokeStyle = color;
		ctx.lineWidth =
			(box.outline?.width ?? LINE_WIDTH) * em * (isSplit && fill ? 2 : 1);
		ctx.lineJoin = "round";
		if (box.outline?.isDashed) ctx.setLineDash([em * 0.18, em * 0.12]);
		ctx.stroke();
		ctx.shadowColor = "transparent";
	};
	// The fill hides the lines inside a shape made of several pieces.
	for (const draw of isSplit
		? [drawOutline, drawFill]
		: [drawFill, drawOutline]) {
		draw();
	}
	if (box.shape === "window") {
		drawWindowBar({ ctx, box, rect, em });
	}
	ctx.restore();
}

function drawWindowBar({
	ctx,
	box,
	rect,
	em,
}: {
	ctx: TextCanvasContext;
	box: TextBox;
	rect: Rect;
	em: number;
}) {
	const color = box.outline?.color ?? "#000000";
	const height = em * 0.32;
	ctx.shadowColor = "transparent";
	ctx.setLineDash([]);
	ctx.fillStyle = color;
	const radius = Math.min((box.radius ?? 0) * em, rect.height / 2);
	ctx.beginPath();
	ctx.roundRect(rect.left, rect.top, rect.width, height, [
		radius,
		radius,
		0,
		0,
	]);
	ctx.fill();
	for (const [index, dot] of ["#ff5f57", "#febc2e", "#28c840"].entries()) {
		ctx.fillStyle = dot;
		ctx.beginPath();
		ctx.arc(
			rect.left + em * (0.26 + index * 0.24),
			rect.top + height / 2,
			em * 0.07,
			0,
			Math.PI * 2,
		);
		ctx.fill();
	}
}
