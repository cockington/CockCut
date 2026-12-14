import { setCanvasLetterSpacing, type TextCanvasContext } from "@/text/layout";
import { drawBoxRect, getBoxRects } from "./boxes";
import { getTextAnimationDefinition } from "./animations";
import type { Rect, StyledLayout, StyledLine } from "./layout";
import { unionRects } from "./layout";
import {
	buildPiece,
	type Clock,
	getParticles,
	getPieceState,
	type Motion,
	type MotionUnit,
	type ParticleKind,
	type Piece,
	type PieceState,
	REST,
	type TextAnimationSide,
} from "./motion";
import type { WordTime } from "@/subtitles/words";
import { SPOKEN_SHARE } from "./moves";
import { getMainColor, isGradient, resolvePaint } from "./paint";
import { randomSigned } from "./random";
import {
	type ActiveTextAnimation,
	DEFAULT_ACCENT,
	DEFAULT_MARK,
} from "./timing";
import type { Paint, TextLook, TextOutline } from "./types";

const UNIT_SIZE: Record<MotionUnit, number> = {
	text: 0,
	line: 1,
	word: 2,
	char: 3,
};
/** Text whose shadow alone should show is drawn this far off the canvas. */
const OFF_CANVAS_PX = 16384;
const MAX_DEPTH_STEPS = 28;

/** The smallest thing that is drawn in one go. */
interface Fragment {
	text: string;
	left: number;
	rect: Rect;
	line: StyledLine;
	/** Which piece it belongs to, for each size of piece. */
	pieces: Record<MotionUnit, number>;
}

interface PlacedFragment extends Fragment {
	/** Applied from the outside in. */
	steps: { state: PieceState; pivot: Rect; by: MotionUnit }[];
	warp: DOMMatrix | null;
	alpha: number;
	blur: number;
	fill: number;
	color?: string;
	glow?: PieceState["glow"];
	ghosts: NonNullable<PieceState["ghosts"]>;
	box?: PieceState["box"];
}

export function drawStyledText({
	ctx,
	layout,
	look,
	textColor,
	textDecoration = "none",
	animations: activeAnimations,
	canvasSize,
	drawBackground,
	wordTimes,
	marks,
}: {
	ctx: TextCanvasContext;
	layout: StyledLayout;
	look: TextLook;
	textColor: string;
	textDecoration?: string;
	animations: ActiveTextAnimation[];
	canvasSize: { width: number; height: number };
	/** The plain background that any text can have. */
	drawBackground?: () => void;
	/** When each word is said, as shares of the text's time. */
	wordTimes?: WordTime[];
	/** Words that stand out from the others. */
	marks?: number[];
}): void {
	// An unknown type, from a newer version perhaps, just doesn't animate.
	const animations = activeAnimations.flatMap(({ side, type, clock }) => {
		const definition = getTextAnimationDefinition({ side, type });
		return definition ? [{ definition, clock }] : [];
	});
	const em = layout.fontSize;
	const { a, b, c, d } = ctx.getTransform();
	// Shadows and blurs are in pixels whatever the transform.
	const pixelScale = Math.sqrt(Math.abs(a * d - b * c)) || 1;
	const motions = animations.flatMap(({ definition, clock }) =>
		definition.motions.map((motion) => ({
			motion,
			clock,
			side: definition.side,
		})),
	);
	const marked = new Set(marks);
	const unit = getFragmentUnit({
		look,
		motions: motions.map((m) => m.motion),
		hasMarks: marked.size > 0,
	});
	const pieces = buildPieces({ layout, wordTimes });
	const fragments = buildFragments({ layout, unit });
	const placed = fragments.map((fragment) =>
		placeFragment({
			fragment,
			motions,
			pieces,
			layout,
			look,
			color: marked.has(fragment.pieces.word)
				? (look.mark ?? (look.accent ? DEFAULT_MARK : DEFAULT_ACCENT))
				: undefined,
		}),
	);

	ctx.save();
	ctx.textAlign = "left";
	ctx.textBaseline = "middle";
	ctx.lineJoin = "round";
	ctx.lineCap = "round";

	const boxes = look.boxes ?? [];
	if (boxes.length > 0 || drawBackground) {
		const whole = motions.filter(({ motion }) => motion.by === "text");
		let alpha = 1;
		ctx.save();
		for (const { motion, clock, side } of motions) {
			if (motion.by !== "text" && side !== "loop") {
				alpha = Math.min(alpha, clock.progress * 3);
			}
		}
		for (const { motion, clock, side } of whole) {
			const state = {
				...REST,
				...getPieceState({
					motion,
					piece: pieces.text.pieces[0],
					clock,
					side,
				}),
			};
			alpha *= state.alpha;
			applyState({ ctx, state, pivot: layout.rect, em, canvasSize });
		}
		ctx.globalAlpha *= Math.max(0, Math.min(1, alpha));
		if (ctx.globalAlpha > 0) {
			drawBackground?.();
			for (const box of boxes) {
				for (const rect of getBoxRects({ box, layout })) {
					drawBoxRect({ ctx, box, rect, em, scale: pixelScale });
				}
			}
		}
		ctx.restore();
	}

	const baseAlpha = ctx.globalAlpha;
	const forEachFragment = (draw: (fragment: PlacedFragment) => void) => {
		for (const fragment of placed) {
			if (fragment.alpha <= 0.002) continue;
			ctx.save();
			const applySteps = ({ isLetter }: { isLetter: boolean }) => {
				for (const { state, pivot, by } of fragment.steps) {
					if ((by === "char") === isLetter) {
						applyState({ ctx, state, pivot, em, canvasSize });
					}
				}
			};
			applySteps({ isLetter: false });
			if (fragment.warp) {
				const { a, b, c, d, e, f } = fragment.warp;
				ctx.transform(a, b, c, d, e, f);
			}
			// Letters turn around where they ended up.
			applySteps({ isLetter: true });
			ctx.globalAlpha = baseAlpha * Math.min(1, fragment.alpha);
			const blur = fragment.blur * em * pixelScale;
			if (blur > 0.3) ctx.filter = `blur(${blur.toFixed(1)}px)`;
			// `restore` puts the font back, so it has to be set every time.
			ctx.font = fragment.line.font;
			setCanvasLetterSpacing({ ctx, letterSpacingPx: fragment.line.spacing });
			draw(fragment);
			ctx.restore();
		}
	};

	const getReach = (fragment: Fragment, count = Number.POSITIVE_INFINITY) =>
		(fragment.line.look.outlines ?? [])
			.slice(0, count)
			.reduce((total, { width }) => total + width, 0) * fragment.line.fontSize;
	const isHollow = ({ line }: Fragment) => line.look.fill === "transparent";
	const drawShape = ({
		fragment,
		color,
	}: {
		fragment: PlacedFragment;
		color: string;
	}) => {
		const reach = getReach(fragment);
		if (reach > 0) {
			ctx.strokeStyle = color;
			ctx.lineWidth = reach * 2;
			ctx.strokeText(fragment.text, fragment.left, fragment.line.y);
		}
		if (!isHollow(fragment)) {
			ctx.fillStyle = color;
			ctx.fillText(fragment.text, fragment.left, fragment.line.y);
		}
	};
	const drawShadowOnly = ({
		fragment,
		color,
		x,
		y,
		blur,
	}: {
		fragment: PlacedFragment;
		color: string;
		x: number;
		y: number;
		blur: number;
	}) => {
		const transform = ctx.getTransform();
		transform.e -= OFF_CANVAS_PX;
		ctx.setTransform(transform);
		ctx.shadowColor = color;
		ctx.shadowBlur = blur * em * pixelScale;
		ctx.shadowOffsetX = OFF_CANVAS_PX + x * em * pixelScale;
		ctx.shadowOffsetY = y * em * pixelScale;
		drawShape({ fragment, color: "#000000" });
	};

	const getAreaRect = ({
		paint,
		fragment,
	}: {
		paint: Paint;
		fragment: Fragment;
	}): Rect => {
		const by = isGradient(paint) ? (paint.by ?? "text") : "text";
		if (by === "char") return fragment.rect;
		// Letters fill about three quarters of the height of their line.
		if (by === "line" || layout.lines.length === 1) {
			const { left, width, y, fontSize } = fragment.line;
			return { left, width, top: y - fontSize * 0.4, height: fontSize * 0.8 };
		}
		return layout.rect;
	};
	const resolve = ({ paint, fragment }: { paint: Paint; fragment: Fragment }) =>
		resolvePaint({
			ctx,
			paint,
			rect: getAreaRect({ paint, fragment }),
			fontSize: em,
		});

	if (placed.some((fragment) => fragment.box)) {
		forEachFragment((fragment) => {
			if (!fragment.box) return;
			ctx.globalAlpha *= fragment.box.alpha ?? 1;
			const padding = em * 0.14;
			const { left, top, width, height } = fragment.rect;
			drawBoxRect({
				ctx,
				box: {
					shape: fragment.box.shape ?? "rect",
					fill: fragment.box.color,
					radius: 0.16,
				},
				rect: {
					left: left - padding,
					top: top - padding * 0.4,
					width: width + padding * 2,
					height: height + padding * 0.8,
				},
				em,
				scale: pixelScale,
			});
		});
	}

	for (const glow of look.glows ?? []) {
		forEachFragment((fragment) =>
			drawShadowOnly({
				fragment,
				color: glow.color,
				x: 0,
				y: 0,
				blur: glow.size,
			}),
		);
	}
	if (placed.some((fragment) => fragment.glow)) {
		forEachFragment((fragment) => {
			if (!fragment.glow || fragment.glow.size <= 0.01) return;
			for (const share of [1, 0.45]) {
				ctx.save();
				drawShadowOnly({
					fragment,
					color:
						fragment.glow.color ??
						getGlowColor({ look, fragment, color: textColor }),
					x: 0,
					y: 0,
					blur: fragment.glow.size * share,
				});
				ctx.restore();
			}
		});
	}
	for (const shadow of look.shadows ?? []) {
		forEachFragment((fragment) => {
			if (shadow.blur > 0) {
				drawShadowOnly({ fragment, ...shadow });
				return;
			}
			ctx.translate(shadow.x * em, shadow.y * em);
			drawShape({ fragment, color: shadow.color });
		});
	}
	if (look.depth) {
		const { x, y, color } = look.depth;
		const length = Math.hypot(x, y) * em;
		const steps = Math.min(
			MAX_DEPTH_STEPS,
			Math.max(1, Math.ceil(length * pixelScale)),
		);
		forEachFragment((fragment) => {
			for (let step = steps; step > 0; step--) {
				const share = step / steps;
				ctx.save();
				ctx.translate(x * em * share, y * em * share);
				drawShape({ fragment, color });
				ctx.restore();
			}
		});
	}
	if (placed.some((fragment) => fragment.ghosts.length > 0)) {
		forEachFragment((fragment) => {
			for (const ghost of fragment.ghosts) {
				ctx.save();
				ctx.translate(ghost.x * em, ghost.y * em);
				ctx.globalAlpha *= ghost.alpha ?? 1;
				drawShape({
					fragment,
					color:
						ghost.color ??
						fragment.color ??
						getMainColor({ paint: getVisiblePaint({ fragment, textColor }) }),
				});
				ctx.restore();
			}
		});
	}

	const outlineCount = Math.max(
		0,
		...layout.lines.map((line) => line.look.outlines?.length ?? 0),
	);
	for (let index = outlineCount - 1; index >= 0; index--) {
		forEachFragment((fragment) => {
			const outline: TextOutline | undefined =
				fragment.line.look.outlines?.[index];
			if (!outline) return;
			ctx.strokeStyle = resolve({ paint: outline.paint, fragment });
			ctx.lineWidth = getReach(fragment, index + 1) * 2;
			ctx.strokeText(fragment.text, fragment.left, fragment.line.y);
		});
	}

	forEachFragment((fragment) => {
		const paint = fragment.color ?? fragment.line.look.fill ?? textColor;
		const style = resolve({ paint, fragment });
		if (fragment.fill < 1) {
			ctx.save();
			ctx.globalAlpha *= 1 - fragment.fill;
			ctx.strokeStyle = style;
			ctx.lineWidth = fragment.line.fontSize * 0.025;
			ctx.strokeText(fragment.text, fragment.left, fragment.line.y);
			ctx.restore();
		}
		if (fragment.fill <= 0 || paint === "transparent") return;
		ctx.globalAlpha *= fragment.fill;
		ctx.fillStyle = style;
		ctx.fillText(fragment.text, fragment.left, fragment.line.y);
		if (textDecoration === "none") return;
		const { fontSize, y } = fragment.line;
		ctx.fillRect(
			fragment.rect.left,
			textDecoration === "underline"
				? y + fontSize * 0.45
				: y - fontSize * 0.03,
			fragment.rect.width,
			fontSize * 0.07,
		);
	});

	for (const { definition, clock } of animations) {
		const shine = definition.shine?.(clock);
		if (shine) {
			const { rect } = layout;
			const angle = ((shine.angle ?? 20) * Math.PI) / 180;
			const half = Math.max(0.01, shine.width) * (rect.width + em);
			const x = rect.left - em + shine.position * (rect.width + em * 2);
			const gradient = ctx.createLinearGradient(
				x - half * Math.cos(angle),
				-half * Math.sin(angle),
				x + half * Math.cos(angle),
				half * Math.sin(angle),
			);
			gradient.addColorStop(0, "rgba(255,255,255,0)");
			gradient.addColorStop(0.5, shine.color);
			gradient.addColorStop(1, "rgba(255,255,255,0)");
			forEachFragment((fragment) => {
				ctx.fillStyle = gradient;
				ctx.fillText(fragment.text, fragment.left, fragment.line.y);
			});
		}
		if (definition.particles) {
			for (const particle of getParticles({
				particles: definition.particles,
				progress: clock.progress,
				isLoop: definition.side === "loop",
				rect: layout.rect,
				fontSize: em,
			})) {
				if (particle.alpha <= 0.01) continue;
				ctx.save();
				ctx.globalAlpha = baseAlpha * Math.min(1, particle.alpha);
				ctx.translate(particle.x, particle.y);
				ctx.rotate((particle.rotate * Math.PI) / 180);
				drawParticle({
					ctx,
					kind: definition.particles.kind,
					size: particle.size,
					color: particle.color,
					glow: em * 0.15 * pixelScale,
				});
				ctx.restore();
			}
		}
	}
	ctx.restore();
}

function getVisiblePaint({
	fragment,
	textColor,
}: {
	fragment: Fragment;
	textColor: string;
}): Paint {
	const { fill, outlines } = fragment.line.look;
	return fill === "transparent"
		? (outlines?.[0]?.paint ?? textColor)
		: (fill ?? textColor);
}

function getGlowColor({
	look,
	fragment,
	color,
}: {
	look: TextLook;
	fragment: Fragment;
	color: string;
}): string {
	return (
		look.glows?.[0]?.color ??
		getMainColor({ paint: getVisiblePaint({ fragment, textColor: color }) })
	);
}

/** Letters only get drawn one by one if something needs that. */
function getFragmentUnit({
	look,
	motions,
	hasMarks,
}: {
	look: TextLook;
	motions: Motion[];
	hasMarks: boolean;
}): MotionUnit {
	const paints = [look.fill, ...(look.lines ?? []).map((line) => line.fill)];
	const needsLetters =
		look.warp !== undefined ||
		paints.some((paint) => isGradient(paint) && paint.by === "char");
	return motions.reduce<MotionUnit>(
		(finest, { by }) => (UNIT_SIZE[by] > UNIT_SIZE[finest] ? by : finest),
		needsLetters ? "char" : hasMarks ? "word" : "line",
	);
}

type Pieces = Record<MotionUnit, { pieces: Piece[]; rects: Rect[] }>;

function buildPieces({
	layout,
	wordTimes,
}: {
	layout: StyledLayout;
	wordTimes?: WordTime[];
}): Pieces {
	const { glyphs, lines } = layout;
	const rects = glyphs.map((glyph) => getGlyphRect({ glyph, layout }));
	const total = Math.max(1, glyphs.length);
	const times =
		wordTimes?.length === layout.wordCount
			? getGlyphTimes({ layout, wordTimes })
			: glyphs.map((_, index) => ({
					start: index / total,
					end: (index + 1) / total,
				}));
	const group = ({
		count,
		getIndex,
	}: {
		count: number;
		getIndex: (index: number) => number;
	}) => {
		const members: number[][] = Array.from({ length: count }, () => []);
		glyphs.forEach((_, index) => {
			members[getIndex(index)]?.push(index);
		});
		const areas = members.map((indices) =>
			indices.length === 0
				? layout.rect
				: unionRects({ rects: indices.map((member) => rects[member]) }),
		);
		return {
			pieces: members.map((indices, index) =>
				buildPiece({
					index,
					count,
					start: times[indices[0]]?.start ?? 0,
					end: times[indices[indices.length - 1]]?.end ?? 1,
					text: indices.map((member) => glyphs[member].text).join(""),
					toMiddle: getDistance({
						from: areas[index],
						to: layout.rect,
						em: layout.fontSize,
					}),
				}),
			),
			rects: areas,
		};
	};
	const whole = group({ count: 1, getIndex: () => 0 });
	return {
		text: { ...whole, rects: [layout.rect] },
		line: group({
			count: lines.length,
			getIndex: (index) => glyphs[index].line,
		}),
		word: group({
			count: layout.wordCount,
			getIndex: (index) => glyphs[index].word,
		}),
		char: group({ count: glyphs.length, getIndex: (index) => index }),
	};
}

/** From the middle of one to the middle of the other. */
function getDistance({
	from,
	to,
	em,
}: {
	from: Rect;
	to: Rect;
	em: number;
}): { x: number; y: number } {
	return {
		x: (to.left + to.width / 2 - from.left - from.width / 2) / em,
		y: (to.top + to.height / 2 - from.top - from.height / 2) / em,
	};
}

/** Shares the time of each word out between its letters. */
function getGlyphTimes({
	layout: { glyphs, wordCount },
	wordTimes,
}: {
	layout: StyledLayout;
	wordTimes: WordTime[];
}): WordTime[] {
	const sizes = new Array<number>(wordCount).fill(0);
	const places = glyphs.map(({ word }) => sizes[word]++);
	return glyphs.map(({ word }, index) => {
		const { start, end } = wordTimes[word];
		const at = (place: number) =>
			(start + ((end - start) * place) / sizes[word]) / SPOKEN_SHARE;
		return { start: at(places[index]), end: at(places[index] + 1) };
	});
}

function getGlyphRect({
	glyph,
	layout,
}: {
	glyph: StyledLayout["glyphs"][number];
	layout: StyledLayout;
}): Rect {
	const { y, fontSize } = layout.lines[glyph.line];
	return {
		left: glyph.left,
		top: y - fontSize * 0.55,
		width: glyph.width,
		height: fontSize * 1.1,
	};
}

function buildFragments({
	layout,
	unit,
}: {
	layout: StyledLayout;
	unit: MotionUnit;
}): Fragment[] {
	const fragments: Fragment[] = [];
	const { glyphs, lines } = layout;
	if (unit === "line" || unit === "text") {
		lines.forEach((line, index) => {
			if (line.text === "") return;
			const char = glyphs.findIndex((glyph) => glyph.line === index);
			fragments.push({
				text: line.text,
				left: line.left,
				line,
				rect: {
					left: line.left,
					top: line.y - line.fontSize * 0.55,
					width: line.width,
					height: line.fontSize * 1.1,
				},
				pieces: {
					text: 0,
					line: index,
					word: glyphs[char]?.word ?? 0,
					char: Math.max(0, char),
				},
			});
		});
		return fragments;
	}
	for (const [index, glyph] of glyphs.entries()) {
		const rect = getGlyphRect({ glyph, layout });
		const last = fragments[fragments.length - 1];
		if (unit === "word" && last?.pieces.word === glyph.word) {
			last.text += glyph.text;
			last.rect = unionRects({ rects: [last.rect, rect] });
			continue;
		}
		fragments.push({
			text: glyph.text,
			left: glyph.left,
			rect,
			line: lines[glyph.line],
			pieces: { text: 0, line: glyph.line, word: glyph.word, char: index },
		});
	}
	return fragments;
}

function placeFragment({
	fragment,
	motions,
	pieces,
	layout,
	look,
	color,
}: {
	fragment: Fragment;
	motions: { motion: Motion; clock: Clock; side: TextAnimationSide }[];
	pieces: Pieces;
	layout: StyledLayout;
	look: TextLook;
	color?: string;
}): PlacedFragment {
	const placed: PlacedFragment = {
		...fragment,
		steps: [],
		warp: look.warp
			? getWarp({ warp: look.warp, rect: fragment.rect, layout })
			: null,
		alpha: 1,
		blur: 0,
		fill: 1,
		color,
		ghosts: [],
	};
	for (const { motion, clock, side } of motions) {
		const index = fragment.pieces[motion.by];
		const group = pieces[motion.by];
		const state: PieceState = {
			...REST,
			...getPieceState({ motion, piece: group.pieces[index], clock, side }),
		};
		placed.steps.push({ state, pivot: group.rects[index], by: motion.by });
		placed.alpha *= state.alpha;
		placed.blur += state.blur;
		placed.fill *= state.fill;
		placed.color = state.color ?? placed.color;
		placed.text = state.text ?? placed.text;
		placed.glow = state.glow ?? placed.glow;
		placed.box = state.box ?? placed.box;
		placed.ghosts.push(...(state.ghosts ?? []));
	}
	// Whole texts move around lines, lines around words and so on.
	placed.steps.sort((a, b) => UNIT_SIZE[a.by] - UNIT_SIZE[b.by]);
	return placed;
}

function applyState({
	ctx,
	state,
	pivot,
	em,
	canvasSize,
}: {
	ctx: TextCanvasContext;
	state: PieceState;
	pivot: Rect;
	em: number;
	canvasSize: { width: number; height: number };
}) {
	if (state.clip) {
		// Outlines and tails stick out, so open edges get some room.
		const { left, top, right, bottom } = state.clip;
		const room = em * 0.5;
		const x0 = left <= 0 ? pivot.left - room : pivot.left + pivot.width * left;
		const y0 =
			top <= 0 ? pivot.top - room * 0.2 : pivot.top + pivot.height * top;
		const x1 =
			right >= 1
				? pivot.left + pivot.width + room
				: pivot.left + pivot.width * right;
		const y1 =
			bottom >= 1
				? pivot.top + pivot.height + room * 0.2
				: pivot.top + pivot.height * bottom;
		ctx.beginPath();
		ctx.rect(x0, y0, Math.max(0, x1 - x0), Math.max(0, y1 - y0));
		ctx.clip();
	}
	const x = state.x * em + state.screenX * canvasSize.width;
	const y = state.y * em + state.screenY * canvasSize.height;
	const isMoved =
		x !== 0 ||
		y !== 0 ||
		state.scaleX !== 1 ||
		state.scaleY !== 1 ||
		state.rotate !== 0 ||
		state.skew !== 0;
	if (!isMoved) return;
	const centerX = pivot.left + pivot.width / 2;
	const centerY = pivot.top + pivot.height / 2;
	ctx.translate(centerX + x, centerY + y);
	if (state.rotate !== 0) ctx.rotate((state.rotate * Math.PI) / 180);
	if (state.skew !== 0) {
		ctx.transform(1, 0, Math.tan((-state.skew * Math.PI) / 180), 1, 0, 0);
	}
	ctx.scale(state.scaleX, state.scaleY);
	ctx.translate(-centerX, -centerY);
}

function getWarp({
	warp: { name, amount },
	rect,
	layout,
}: {
	warp: NonNullable<TextLook["warp"]>;
	rect: Rect;
	layout: StyledLayout;
}): DOMMatrix {
	const em = layout.fontSize;
	const centerX = rect.left + rect.width / 2;
	const centerY = rect.top + rect.height / 2;
	const middle = layout.rect.left + layout.rect.width / 2;
	const half = Math.max(1, layout.rect.width / 2);
	const along = (centerX - middle) / half;
	const matrix = new DOMMatrix();
	const pivot = ({
		x = 0,
		y = 0,
		rotate = 0,
		scale = 1,
	}: {
		x?: number;
		y?: number;
		rotate?: number;
		scale?: number;
	}) =>
		matrix
			.translate(centerX + x, centerY + y)
			.rotate(rotate)
			.scale(scale)
			.translate(-centerX, -centerY);

	switch (name) {
		case "arc-up":
		case "arc-down": {
			const side = name === "arc-up" ? 1 : -1;
			const reach = Math.max(0.05, amount) * 1.05;
			const angle = along * reach;
			const radius = half / reach;
			const distance = radius - side * centerY;
			const sag = (radius * (1 - Math.cos(reach))) / 2;
			return pivot({
				x: middle + Math.sin(angle) * distance - centerX,
				y: side * (radius - Math.cos(angle) * distance - sag) - centerY,
				rotate: (side * angle * 180) / Math.PI,
			});
		}
		case "wave":
			return pivot({
				y: Math.sin(along * Math.PI * 1.5) * em * 0.35 * amount,
				rotate: Math.cos(along * Math.PI * 1.5) * 14 * amount,
			});
		case "rise":
		case "fall": {
			const side = name === "rise" ? 1 : -1;
			const scale = 1 + side * along * 0.35 * amount;
			return pivot({ scale, y: ((1 - scale) * em) / 3 });
		}
		case "bulge":
			return pivot({ scale: 1 + (0.45 - along ** 2 * 0.65) * amount });
		case "pinch":
			return pivot({ scale: 1 + (along ** 2 * 0.65 - 0.3) * amount });
		case "jumble":
			return pivot({
				y: randomSigned(Math.round(along * 100), 1) * em * 0.14 * amount,
				rotate: randomSigned(Math.round(along * 100), 2) * 14 * amount,
				scale: 1 + randomSigned(Math.round(along * 100), 3) * 0.14 * amount,
			});
		case "steps":
			return pivot({
				y:
					randomSigned(Math.round(along * 100), 9) > 0
						? -em * 0.1 * amount
						: em * 0.1 * amount,
			});
	}
}

function drawParticle({
	ctx,
	kind,
	size,
	color,
	glow,
}: {
	ctx: TextCanvasContext;
	kind: ParticleKind;
	size: number;
	color: string;
	glow: number;
}) {
	ctx.fillStyle = color;
	if (kind === "spark" || kind === "star" || kind === "dust") {
		ctx.shadowColor = color;
		ctx.shadowBlur = glow;
	}
	ctx.beginPath();
	switch (kind) {
		case "spark":
		case "star": {
			// Four thin rays, like a lens flare.
			const inner = size * 0.2;
			for (let index = 0; index < 8; index++) {
				const angle = (index * Math.PI) / 4;
				const reach = index % 2 === 0 ? size * 1.5 : inner;
				ctx.lineTo(Math.cos(angle) * reach, Math.sin(angle) * reach);
			}
			break;
		}
		case "dust":
		case "snow":
			ctx.arc(0, 0, size * (kind === "dust" ? 0.35 : 0.5), 0, Math.PI * 2);
			break;
		case "note":
			ctx.font = `${size * 5}px sans-serif`;
			ctx.fillText(size * 1000 > 50 ? "♪" : "♫", 0, 0);
			return;
		case "shard":
			ctx.moveTo(-size, size * 0.6);
			ctx.lineTo(size * 0.9, size * 0.3);
			ctx.lineTo(0, -size);
			break;
	}
	ctx.closePath();
	ctx.fill();
}
