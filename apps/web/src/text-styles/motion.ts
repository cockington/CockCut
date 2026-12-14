import type { Rect } from "./layout";
import { random, randomSigned } from "./random";
import type { BoxShape } from "./types";

/** What an animation moves as one piece. */
export type MotionUnit = "text" | "line" | "word" | "char";
export type TextAnimationSide = "in" | "out" | "loop";
export type MotionOrder = "forward" | "reverse" | "random" | "center" | "edges";

export interface Ghost {
	x: number;
	y: number;
	/** Missing: the colours of the text. */
	color?: string;
	alpha?: number;
}

/** How a piece differs from where it rests. Distances are in ems. */
export interface PieceState {
	x: number;
	y: number;
	/** Shares of the canvas, for flights from the edge of the picture. */
	screenX: number;
	screenY: number;
	scaleX: number;
	scaleY: number;
	/** In degrees. */
	rotate: number;
	skew: number;
	alpha: number;
	blur: number;
	/** 0 shows only the outline of the letters, 1 their fill. */
	fill: number;
	color?: string;
	text?: string;
	/** The visible share, measured where the piece rests. */
	clip?: { left: number; top: number; right: number; bottom: number };
	ghosts?: Ghost[];
	glow?: { size: number; color?: string };
	box?: { color: string; shape?: BoxShape; alpha?: number };
}

export interface Piece {
	index: number;
	count: number;
	/** The same for every piece and frame; `key` tells several numbers apart. */
	random: (key?: number) => number;
	randomSigned: (key?: number) => number;
	/** The share of the text that comes before this piece and up to its end. */
	start: number;
	end: number;
	text: string;
	/** How far the middle of the whole text is, in font sizes. */
	toMiddle: { x: number; y: number };
}

export interface Clock {
	/** 0 is gone and 1 at rest. In loops, the share of the cycle so far. */
	progress: number;
	/** Seconds since the text appeared. */
	seconds: number;
	/** The share of the text's whole duration so far. */
	elapsed: number;
	accent: string;
}

export interface Motion {
	by: MotionUnit;
	order?: MotionOrder;
	/** The share of the time each piece takes; the rest staggers them. */
	each?: number;
	ease?: (progress: number) => number;
	at: (args: {
		progress: number;
		piece: Piece;
		clock: Clock;
	}) => Partial<PieceState>;
}

export const REST: PieceState = {
	x: 0,
	y: 0,
	screenX: 0,
	screenY: 0,
	scaleX: 1,
	scaleY: 1,
	rotate: 0,
	skew: 0,
	alpha: 1,
	blur: 0,
	fill: 1,
};

export const clamp01 = (value: number): number =>
	Math.max(0, Math.min(1, value));
export const mix = (from: number, to: number, share: number): number =>
	from + (to - from) * share;
export const smooth = (value: number): number => {
	const t = clamp01(value);
	return t * t * (3 - 2 * t);
};

export const EASE = {
	linear: (t: number) => t,
	in: (t: number) => t ** 3,
	out: (t: number) => 1 - (1 - t) ** 3,
	inOut: smooth,
	expo: (t: number) => (t >= 1 ? 1 : 1 - 2 ** (-10 * t)),
	back: (t: number) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2,
	elastic: (t: number) =>
		t <= 0
			? 0
			: t >= 1
				? 1
				: 2 ** (-9 * t) * Math.sin((t * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1,
	bounce: (t: number) => {
		const n = 7.5625;
		const d = 2.75;
		if (t < 1 / d) return n * t * t;
		if (t < 2 / d) return n * (t - 1.5 / d) ** 2 + 0.75;
		if (t < 2.5 / d) return n * (t - 2.25 / d) ** 2 + 0.9375;
		return n * (t - 2.625 / d) ** 2 + 0.984375;
	},
} satisfies Record<string, (t: number) => number>;
export type EaseName = keyof typeof EASE;

function getRank({
	order,
	index,
	count,
}: {
	order: MotionOrder;
	index: number;
	count: number;
}): number {
	const last = Math.max(1, count - 1);
	switch (order) {
		case "forward":
			return index / last;
		case "reverse":
			return 1 - index / last;
		case "random":
			return random(index, count, 17);
		case "center":
			return Math.abs(index / last - 0.5) * 2;
		case "edges":
			return 1 - Math.abs(index / last - 0.5) * 2;
	}
}

export function getPieceState({
	motion,
	piece,
	clock,
	side,
}: {
	motion: Motion;
	piece: Piece;
	clock: Clock;
	side: TextAnimationSide;
}): Partial<PieceState> {
	let { progress } = clock;
	if (side !== "loop") {
		const each = piece.count === 1 ? 1 : (motion.each ?? 0.45);
		const entering = getRank({
			order: motion.order ?? "forward",
			index: piece.index,
			count: piece.count,
		});
		// Outros run backwards, and then the first to leave has to go last.
		const rank = side === "in" ? entering : 1 - entering;
		progress = clamp01((progress - rank * (1 - each)) / each);
		// Rounding errors would leave some eases just short of the end.
		if (progress > 0.9999) progress = 1;
		progress = (motion.ease ?? EASE.linear)(progress);
	}
	return motion.at({ progress, piece, clock });
}

export function buildPiece({
	index,
	count,
	start,
	end,
	text,
	toMiddle = { x: 0, y: 0 },
}: Pick<Piece, "index" | "count" | "start" | "end" | "text"> &
	Partial<Pick<Piece, "toMiddle">>): Piece {
	return {
		index,
		count,
		start,
		end,
		text,
		toMiddle,
		random: (key = 0) => random(index, key, 3),
		randomSigned: (key = 0) => randomSigned(index, key, 5),
	};
}

export interface Shine {
	/** Across the text, from 0 to 1. Outside of that it can't be seen. */
	position: number;
	width: number;
	color: string;
	/** Reaches from this far behind instead of being a narrow band. */
	angle?: number;
}

export type ParticleKind =
	| "spark"
	| "star"
	| "snow"
	| "dust"
	| "note"
	| "shard";

export interface Particles {
	kind: ParticleKind;
	colors: string[];
	count: number;
	/** "gather" ends on the text, "burst" starts there, "float" just drifts. */
	move: "gather" | "burst" | "fall" | "float";
}

export interface ParticleState {
	x: number;
	y: number;
	size: number;
	alpha: number;
	rotate: number;
	color: string;
}

export function getParticles({
	particles,
	progress,
	isLoop,
	rect,
	fontSize,
}: {
	particles: Particles;
	progress: number;
	isLoop: boolean;
	rect: Rect;
	fontSize: number;
}): ParticleState[] {
	return Array.from({ length: particles.count }, (_, index) => {
		const homeX = rect.left + random(index, 1) * rect.width;
		const homeY = rect.top + random(index, 2) * rect.height;
		const size = fontSize * (0.05 + random(index, 3) * 0.12);
		const color = particles.colors[index % particles.colors.length];
		const offset = random(index, 4);
		const angle = random(index, 5) * Math.PI * 2;
		const spin = randomSigned(index, 6) * 200;

		if (isLoop || particles.move === "float" || particles.move === "fall") {
			const share = isLoop
				? (progress + offset) % 1
				: progress * 0.7 + offset * 0.3;
			const drift = particles.move === "fall" ? share * 2.4 - 1.2 : -share;
			return {
				x: homeX + Math.sin(share * 6 + angle) * fontSize * 0.2,
				y: homeY + drift * fontSize,
				size,
				alpha:
					Math.sin(share * Math.PI) * (isLoop ? 1 : smooth((1 - progress) * 5)),
				rotate: share * spin,
				color,
			};
		}
		// 0 is far away in both: outros are played backwards.
		const reach =
			particles.move === "gather" ? 1 - progress : EASE.out(progress);
		const distance = fontSize * (0.6 + offset * 2.4) * reach;
		return {
			x: homeX + Math.cos(angle) * distance,
			y: homeY + Math.sin(angle) * distance,
			size,
			alpha:
				particles.move === "gather"
					? smooth(progress * 4) * smooth((1 - progress) * 3)
					: smooth(progress * 12) * smooth((1 - progress) * 2),
			rotate: reach * spin,
			color,
		};
	});
}
