import { TRANSITIONS } from "@/transitions/definitions";
import { moving, paint } from "@/transitions/shaders/builders";
import type { AnimationSide, ClipAnimationDefinition } from "./types";

/**
 * How an animation looks, whichever side of the clip it is on:
 * - `cut`: the shader is a transition between the clip and nothing. An intro
 *   uses the half that brings a clip in, an outro the half that takes it away.
 * - `rewind`: the same, but backwards, so a clip that shatters assembles itself.
 * - `enter`: the shader brings the clip in, and an outro plays it backwards.
 */
export interface Look {
	mode: "cut" | "rewind" | "enter";
	shader: string;
	/** Share of the shader to skip where nothing of the clip is visible yet. */
	skip: number;
	/** See `ClipAnimationDefinition`. */
	isFaded: boolean;
	keywords: string[];
}

const transitions = new Map(TRANSITIONS.map((entry) => [entry.type, entry]));

function fromTransition({
	type,
	mode,
	skip,
}: {
	type: string;
	mode: Look["mode"];
	skip: number;
}): Look {
	const definition = transitions.get(type);
	if (!definition) throw new Error(`Unknown transition '${type}'`);
	const { shader, keywords } = definition;
	return { mode, shader, skip, isFaded: skip > 0, keywords };
}

export const cut = (type: string, skip = 0): Look =>
	fromTransition({ type, mode: "cut", skip });

export const rewind = (type: string, skip = 0): Look =>
	fromTransition({ type, mode: "rewind", skip });

/** Any transition body where `to` is the clip and `from` is nothing. */
export const play = (shader: string): Look => ({
	mode: "enter",
	shader,
	skip: 0,
	isFaded: false,
	keywords: [],
});

/** Like `play`, but an outro runs it forwards from the clip to nothing. */
export const pass = (shader: string): Look => ({
	mode: "cut",
	shader,
	skip: 0,
	isFaded: false,
	keywords: [],
});

/**
 * The clip moves into place. `move` changes `q`, going from `e` = 0 to 1 while
 * `r` goes from 1 to 0; it has to leave `q` alone once `r` is 0. `shown` is the
 * opacity, and `light` may change the colour `c`.
 */
export function enter(
	move: string,
	{
		ease = "easeOut(p)",
		shutter = 0.05,
		light = "",
		isFull = false,
		functions = "",
	}: {
		ease?: string;
		shutter?: number;
		light?: string;
		/** Repeat the picture past its edges instead of showing them. */
		isFull?: boolean;
		functions?: string;
	} = {},
): Look {
	return play(
		moving(
			`float e = ${ease}, r = 1.0 - e, shown = 1.0;
	${move}
	vec2 at = unsq(q);
	${isFull ? "" : "if (p < 1.0 && !inside(at)) return from(uv);"}
	vec3 c = to(at);
	${light}
	return mix(from(uv), c, clamp(shown, 0.0, 1.0));`,
			{ shutter, functions },
		),
	);
}

/** From outside the frame; (1, 0) comes in from the right. */
export const slide = (
	x: number,
	y: number,
	extra = "",
	options: Parameters<typeof enter>[1] = {},
): Look =>
	enter(
		`q -= vec2(${x.toFixed(2)} * aspect(), ${y.toFixed(2)}) * r;
	${extra}`,
		options,
	);

/** A print with a border moves into place and grows to fill the frame. */
export function print(
	move: string,
	{
		paper = "vec3(0.96)",
		border = 0.05,
		ease = "easeInOut(p)",
		picture = "to(at)",
	}: {
		paper?: string;
		border?: number;
		ease?: string;
		picture?: string;
	} = {},
): Look {
	const look = play(
		moving(
			`float e = ${ease}, r = 1.0 - e;
	if (p >= 1.0) return to(uv);
	${move}
	vec2 at = unsq(q);
	if (inside(at)) return mix(${picture}, to(at), smoothstep(0.6, 1.0, p));
	float d = box(q, vec2(aspect(), 1.0) * 0.5);
	if (d < ${border.toFixed(3)}) return ${paper};
	return from(uv) * (1.0 - 0.35 * smoothstep(0.14, 0.0, d - ${border.toFixed(3)}));`,
			{ shutter: 0.04 },
		),
	);
	return { ...look, isFaded: true };
}

/** Changes the picture in place: `c` starts as the clip, `r` goes from 1 to 0. */
export const over = (body: string, functions = ""): Look =>
	play(
		paint(
			`float r = 1.0 - p;
	c = to(uv);
	${body}`,
			functions,
		),
	);

/**
 * Tiles that each arrive at their own time. `move` changes `v`, the position
 * inside the tile (-0.5..0.5), as `r` goes from 1 to 0.
 */
export function pieces(
	columns: number,
	rows: number,
	delay: string,
	move: string,
	{ stagger = 1, light = "" }: { stagger?: number; light?: string } = {},
): Look {
	return play(
		moving(
			`if (p >= 1.0) return to(uv);
	vec2 grid = vec2(${columns}.0, ${rows}.0);
	vec2 cell = clamp(floor(uv * grid), vec2(0.0), grid - 1.0), v = uv * grid - cell - 0.5;
	vec2 at = (cell + 0.5) / grid;
	float t = clamp(p * ${(1 + stagger).toFixed(2)} - ${stagger.toFixed(2)} * clamp(${delay}, 0.0, 1.0), 0.0, 1.0);
	float r = 1.0 - easeOut(t);
	${move}
	if (t <= 0.0 || max(abs(v.x), abs(v.y)) > 0.5) return from(uv);
	vec3 c = to((cell + v + 0.5) / grid);
	${light}
	return c;`,
			{ samples: 10 },
		),
	);
}

export function resolveLook({
	look: { mode, shader, skip, isFaded },
	side,
}: {
	look: Look;
	side: AnimationSide;
}): Pick<ClipAnimationDefinition, "shader" | "clipIs" | "range" | "isFaded"> {
	const isIn = side === "in";
	switch (mode) {
		case "cut":
			return isIn
				? { shader, isFaded, clipIs: "to", range: [skip, 1] }
				: { shader, isFaded, clipIs: "from", range: [0, 1 - skip] };
		case "rewind":
			return isIn
				? { shader, isFaded, clipIs: "from", range: [1 - skip, 0] }
				: { shader, isFaded, clipIs: "to", range: [1, skip] };
		case "enter":
			return { shader, isFaded, clipIs: "to", range: isIn ? [0, 1] : [1, 0] };
	}
}
