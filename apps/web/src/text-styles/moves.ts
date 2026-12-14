import {
	type Clock,
	clamp01,
	EASE,
	type EaseName,
	type Ghost,
	mix,
	type Motion,
	type MotionOrder,
	type MotionUnit,
	type ParticleKind,
	type Particles,
	type Piece,
	type PieceState,
	type Shine,
	smooth,
} from "./motion";
import { random, randomSigned } from "./random";

/** One ingredient of a text animation; most animations mix a few. */
export interface Move {
	motions?: Motion[];
	shine?: (clock: Clock) => Shine | null;
	particles?: Particles;
	/** A clip animation to run over the finished text. */
	overlay?: { side: "in" | "out"; type: string };
}

interface Timing {
	by?: MotionUnit;
	order?: MotionOrder;
	each?: number;
	ease?: EaseName;
}

const TURN = Math.PI * 2;
const WHITE = "rgba(255,255,255,0.95)";

export function timed(
	{ by = "char", order, each, ease = "out" }: Timing,
	at: Motion["at"],
): Move {
	return { motions: [{ by, order, each, ease: EASE[ease], at }] };
}

interface Start extends Partial<
	Pick<
		PieceState,
		| "x"
		| "y"
		| "screenX"
		| "screenY"
		| "scaleX"
		| "scaleY"
		| "rotate"
		| "skew"
		| "alpha"
		| "blur"
	>
> {
	/** Both ways at once. */
	scale?: number;
	/** Every piece starts up to this far away, in its own direction. */
	scatter?: number;
	/** A different turn for every piece, up to this many degrees. */
	tumble?: number;
}

/** From somewhere else to where the text rests. */
export function from(start: Start, timing: Timing = {}): Move {
	const {
		scale = 1,
		scatter = 0,
		tumble = 0,
		alpha = 0,
		scaleX = scale,
		scaleY = scale,
	} = start;
	return timed(timing, ({ progress, piece }) => {
		const settle = (value: number, rest: number) => mix(value, rest, progress);
		return {
			x: settle((start.x ?? 0) + piece.randomSigned(1) * scatter, 0),
			y: settle((start.y ?? 0) + piece.randomSigned(2) * scatter, 0),
			screenX: settle(start.screenX ?? 0, 0),
			screenY: settle(start.screenY ?? 0, 0),
			scaleX: settle(scaleX, 1),
			scaleY: settle(scaleY, 1),
			rotate: settle((start.rotate ?? 0) + piece.randomSigned(3) * tumble, 0),
			skew: settle(start.skew ?? 0, 0),
			alpha: mix(alpha, 1, smooth(progress * 1.8)),
			blur: Math.max(0, settle(start.blur ?? 0, 0)),
		};
	});
}

/** Nothing moves; the edge of what can be seen does. */
export function wipe(
	direction: "right" | "left" | "up" | "down" | "open" | "unfold",
	timing: Timing = {},
): Move {
	return timed({ by: "text", ease: "inOut", ...timing }, ({ progress }) => {
		if (progress >= 1) return {};
		const clip = { left: 0, top: 0, right: 1, bottom: 1 };
		if (direction === "right") clip.right = progress;
		if (direction === "left") clip.left = 1 - progress;
		if (direction === "down") clip.bottom = progress;
		if (direction === "up") clip.top = 1 - progress;
		if (direction === "open") {
			clip.left = 0.5 - progress / 2;
			clip.right = 0.5 + progress / 2;
		}
		if (direction === "unfold") {
			clip.top = 0.5 - progress / 2;
			clip.bottom = 0.5 + progress / 2;
		}
		return { clip, alpha: progress > 0 ? 1 : 0 };
	});
}

/** Slides out from behind the edge of its own line. */
export function emerge(
	{ x = 0, y = 0 }: { x?: number; y?: number },
	timing: Timing = {},
): Move {
	return timed({ by: "line", ...timing }, ({ progress }) =>
		progress >= 1
			? {}
			: {
					x: x * (1 - progress),
					y: y * (1 - progress),
					clip: {
						left: x < 0 ? 0.0001 : 0,
						right: x > 0 ? 0.9999 : 1,
						top: y < 0 ? 0.0001 : 0,
						bottom: y > 0 ? 0.9999 : 1,
					},
					alpha: progress > 0 ? 1 : 0,
				},
	);
}

/** Letter by letter, with or without a cursor. */
export function type({
	cursor,
	...timing
}: { cursor?: string } & Timing = {}): Move {
	return timed(
		{ each: 0.001, ease: "linear", ...timing },
		({ progress, piece, clock }) => {
			const last = Math.floor(clock.progress * (piece.count - 1) + 0.001);
			const hasCursor =
				cursor !== undefined && clock.progress < 1 && last === piece.index;
			return {
				alpha: progress > 0 || clock.progress >= 1 ? 1 : 0,
				...(hasCursor ? { text: piece.text + cursor } : {}),
			};
		},
	);
}

const SCRAMBLE_LETTERS = "ABCDEFGHJKLMNPRSTUVXYZ0123456789#%&@$*+=?";

/** Wrong letters until each one settles. */
export function scramble({
	letters = SCRAMBLE_LETTERS,
	...timing
}: { letters?: string } & Timing = {}): Move {
	return timed(
		{ each: 0.5, ease: "linear", ...timing },
		({ progress, piece, clock }) => {
			if (progress >= 0.85) return {};
			const pick = random(piece.index, Math.floor(clock.progress * 18), 8);
			return {
				alpha: progress > 0.05 ? 1 : 0,
				text: letters[Math.floor(pick * letters.length)],
			};
		},
	);
}

/** On and off at random, more and more on. */
export function flicker({
	steps = 9,
	...timing
}: { steps?: number } & Timing = {}): Move {
	return timed(
		{ by: "text", ease: "linear", each: 0.7, ...timing },
		({ progress, piece }) => ({
			alpha:
				progress >= 1 ||
				random(piece.index, Math.floor(progress * steps), 9) < progress * 1.1
					? 1
					: progress * 0.25,
		}),
	);
}

/** Starts as light and cools down to the text. */
export function light({
	size = 0.8,
	color,
	...timing
}: { size?: number; color?: string } & Timing = {}): Move {
	return timed(timing, ({ progress }) => ({
		glow: { size: size * Math.sin(clamp01(progress) ** 0.6 * Math.PI), color },
		alpha: smooth(progress * 1.6),
	}));
}

/** Other colours that slide back under the text. */
export function split({
	distance = 0.35,
	angle = 0,
	colors = ["#ff0044", "#00e5ff"],
	isJumpy = false,
	...timing
}: {
	distance?: number;
	angle?: number;
	colors?: string[];
	isJumpy?: boolean;
} & Timing = {}): Move {
	const radians = (angle * Math.PI) / 180;
	return timed({ by: "text", ...timing }, ({ progress, clock }) => {
		const jump = isJumpy ? randomSigned(Math.floor(clock.progress * 14), 6) : 1;
		const reach = distance * Math.max(0, 1 - progress) * jump;
		if (Math.abs(reach) < 0.002) return {};
		return {
			ghosts: colors.map((color, index): Ghost => {
				const side =
					colors.length === 1 ? 1 : (index / (colors.length - 1)) * 2 - 1;
				return {
					x: Math.cos(radians) * reach * side,
					y: Math.sin(radians) * reach * side,
					color,
					alpha: 0.85,
				};
			}),
		};
	});
}

/** Fainter and fainter copies towards (x, y). */
export function trail({
	x = 0,
	y = 0,
	count = 5,
	color,
	...timing
}: {
	x?: number;
	y?: number;
	count?: number;
	color?: string;
} & Timing): Move {
	return timed({ by: "text", ...timing }, ({ progress }) => {
		const reach = Math.max(0, 1 - progress);
		if (reach < 0.01) return {};
		return {
			ghosts: Array.from({ length: count }, (_, index): Ghost => {
				const share = (count - index) / count;
				return {
					x: x * share * reach,
					y: y * share * reach,
					color,
					alpha: (1 - share * 0.85) * 0.6,
				};
			}),
		};
	});
}

/** Drawn as an outline first, then filled in. */
export const ink = (timing: Timing = {}): Move =>
	timed(timing, ({ progress }) => ({
		alpha: smooth(progress * 3),
		fill: smooth(progress * 2 - 1),
	}));

/** Around its place in a spiral that closes. */
export function swirl({
	turns = 0.75,
	radius = 2,
	isSpinning = false,
	...timing
}: {
	turns?: number;
	radius?: number;
	isSpinning?: boolean;
} & Timing = {}): Move {
	return timed(timing, ({ progress }) => {
		const reach = 1 - progress;
		const angle = reach * turns * TURN;
		return {
			x: Math.sin(angle) * reach * radius,
			y: -Math.cos(angle) * reach * radius,
			rotate: isSpinning ? -reach * turns * 360 : 0,
			scaleX: mix(0.3, 1, progress),
			scaleY: mix(0.3, 1, progress),
			alpha: smooth(progress * 2),
		};
	});
}

/** Trembles until it is at rest. */
export function tremble({
	amount = 0.2,
	angle = 0,
	steps = 16,
	...timing
}: { amount?: number; angle?: number; steps?: number } & Timing = {}): Move {
	return timed(
		{ by: "text", ease: "linear", ...timing },
		({ progress, piece, clock }) => {
			const frame = Math.floor(clock.progress * steps);
			const reach = 1 - progress;
			return {
				x: randomSigned(frame, piece.index, 1) * amount * reach,
				y: randomSigned(frame, piece.index, 2) * amount * reach,
				rotate: randomSigned(frame, piece.index, 3) * angle * reach,
			};
		},
	);
}

/** A wave that runs through the text once and dies down. */
export const ripple = ({
	amount = 0.5,
	turns = 1,
	...timing
}: { amount?: number; turns?: number } & Timing = {}): Move =>
	timed({ ease: "linear", ...timing }, ({ progress }) => ({
		y: -Math.sin(progress * TURN * turns) * amount * (1 - progress),
		alpha: smooth(progress * 4),
	}));

/** Each letter runs through some colours before it gets its own. */
export const tint = ({
	colors,
	...timing
}: { colors: string[] } & Timing): Move =>
	timed({ ease: "linear", ...timing }, ({ progress, piece }) =>
		progress >= 0.95
			? {}
			: {
					color:
						colors[(piece.index + Math.floor(progress * 5)) % colors.length],
					alpha: progress > 0 ? 1 : 0,
				},
	);

export const RAINBOW = [
	"#ff3b5c",
	"#ff9f1c",
	"#ffe14d",
	"#2ee59d",
	"#2aa8ff",
	"#a259ff",
];

/** A band of light across the letters. */
export const shine = ({
	color = WHITE,
	width = 0.2,
	angle = 20,
	isLate = false,
}: {
	color?: string;
	width?: number;
	angle?: number;
	/** Waits until the text is half there. */
	isLate?: boolean;
} = {}): Move => ({
	shine: ({ progress }) => ({
		position: isLate ? progress * 2 - 1 : progress,
		color,
		width,
		angle,
	}),
});

export const particles = (
	kind: ParticleKind,
	colors: string[],
	move: Particles["move"] = "gather",
	count = 46,
): Move => ({ particles: { kind, colors, move, count } });

/** A clip animation over the whole text. */
export const overlay = (type: string, side: "in" | "out" = "in"): Move => ({
	overlay: { side, type },
});

/** Other texts in its place first, like a countdown. */
export const instead = (texts: string[], share = 0.75): Move =>
	timed({ each: 1 }, ({ piece, clock }) => {
		const position = (clock.progress / share) * texts.length;
		const step = Math.floor(position);
		if (step >= texts.length) return {};
		// Only the middle letter shows, which keeps the others' place empty.
		if (piece.index !== Math.floor((piece.count - 1) / 2)) return { alpha: 0 };
		const within = position % 1;
		const scale = 2 - smooth(within * 3);
		return {
			text: texts[step],
			scaleX: scale,
			scaleY: scale,
			alpha: smooth((1 - within) * 4),
		};
	});

/** For loops: repeats `at`, with every piece a bit behind the one before. */
export function cycle(
	at: (args: {
		/** 0 to 1, round and round. */
		phase: number;
		/** Up to 1, down to -1 and back, once per cycle. */
		wave: number;
		index: number;
		clock: Clock;
		random: (key?: number) => number;
		randomSigned: (key?: number) => number;
		/** A number that changes `count` times per cycle. */
		step: (count: number) => number;
	}) => Partial<PieceState>,
	{ by = "char", lag = 0.08 }: { by?: MotionUnit; lag?: number } = {},
): Move {
	return timed({ by, ease: "linear" }, ({ progress, piece, clock }) => {
		const phase = (((progress - piece.index * lag) % 1) + 1) % 1;
		return at({
			phase,
			wave: Math.sin(phase * TURN),
			index: piece.index,
			clock,
			random: piece.random,
			randomSigned: piece.randomSigned,
			step: (count) => Math.floor(phase * count),
		});
	});
}

/** For loops: plays an entrance again and again, resting in between. */
export function repeated(move: Move, rest = 0.5): Move {
	return {
		...move,
		motions: move.motions?.map((motion) => ({
			...motion,
			at: ({ piece, clock }) => {
				const each = piece.count === 1 ? 1 : (motion.each ?? 0.45);
				const rank = piece.count === 1 ? 0 : piece.index / (piece.count - 1);
				const entered = clamp01(clock.progress / (1 - rest));
				const progress = clamp01((entered - rank * (1 - each)) / each);
				return motion.at({
					progress: (motion.ease ?? EASE.linear)(progress),
					piece,
					clock: { ...clock, progress: entered },
				});
			},
		})),
	};
}

/** Without real times, the last word is done a bit before the text goes. */
export const SPOKEN_SHARE = 0.96;

/** For loops: follows the words as if spoken, over the text's whole time. */
export function spoken(
	at: (args: {
		/** 0 before the word and 1 once it has been said. */
		said: number;
		isActive: boolean;
		/** Rises quickly when the word starts and eases off as it ends. */
		focus: number;
		accent: string;
		piece: Piece;
	}) => Partial<PieceState>,
	by: MotionUnit = "word",
): Move {
	return timed({ by, ease: "linear" }, ({ piece, clock }) => {
		const now = clock.elapsed / SPOKEN_SHARE;
		// A share of the text's time, but never too slow for the eye.
		const rise = clock.seconds > 0 ? (0.1 * clock.elapsed) / clock.seconds : 1;
		const isActive = now >= piece.start && now < piece.end;
		return at({
			said: clamp01(
				(now - piece.start) / Math.max(0.0001, piece.end - piece.start),
			),
			isActive,
			focus: isActive
				? smooth((now - piece.start) / Math.min(0.04, rise)) *
					(0.5 + 0.5 * smooth((piece.end - now) / 0.03))
				: 0,
			accent: clock.accent,
			piece,
		});
	});
}
