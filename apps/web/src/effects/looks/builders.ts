import { getSpriteId, type SpriteName } from "./sprites";

/** A number as GLSL wants it, always with a decimal point. */
export function f(value: number): string {
	return Number.isInteger(value) ? `${value}.0` : String(value);
}

/** A colour as GLSL. Anything but grey follows the Color slider. */
export function color(hex: string): string {
	const digits =
		hex.length === 4 ? [...hex.slice(1)].map((d) => d + d).join("") : hex.slice(1);
	const channels = [0, 2, 4].map(
		(at) => Number.parseInt(digits.slice(at, at + 2), 16) / 255,
	);
	const vector = `vec3(${channels.map((c) => f(Number(c.toFixed(3)))).join(", ")})`;
	return new Set(channels).size === 1 ? vector : `hued(${vector})`;
}

/** A sprite's place in the atlas, for shaders that call `stamp()` themselves. */
export function id(sprite: SpriteName): string {
	return f(getSpriteId({ name: sprite }));
}

/**
 * An effect written as statements that change `c`, the colour at `uv`. `q` is
 * the same place in undistorted coordinates around the middle.
 */
export function fx(body: string, functions = ""): string {
	return `${functions}
vec3 effect(vec2 uv) {
	vec2 q = sq(uv);
	vec3 c = src(uv);
	${body}
	return c;
}`;
}

/**
 * Moves the picture: `move` changes `q` for the time `t`. The frames in between
 * are blended, like a shutter that stays open.
 */
export function camera(
	move: string,
	{
		shutter = 0.03,
		samples = 10,
		after = "",
		functions = "",
	}: {
		shutter?: number;
		samples?: number;
		after?: string;
		functions?: string;
	} = {},
): string {
	return fx(
		`c = vec3(0.0);
	float j = jitter(uv);
	for (int i = 0; i < ${samples}; i++) c += shot(uv, TIME - (float(i) + j) / ${samples}.0 * ${f(shutter)});
	c /= ${samples}.0;
	${after}`,
		`${functions}
vec3 shot(vec2 uv, float t) {
	vec2 q = sq(uv);
	${move}
	return src(unsq(q));
}`,
	);
}

interface SwarmOptions {
	/** One sprite, or the first of `count` neighbours to mix. */
	sprite: SpriteName;
	count?: number;
	colors?: [string, string];
	/** How many fit in the height of the picture, in the front layer. */
	cells?: number;
	/** In heights per second, x to the right and y up. */
	speed?: [number, number];
	/** Share of a cell. */
	size?: number;
	density?: number;
	spin?: number;
	sway?: number;
	/** 1 makes them come and go. */
	blink?: number;
	/** 1 makes them turn over, like leaves and wings. */
	flap?: number;
	/** Layers further back are smaller and slower. */
	layers?: number;
	/** Light adds up; anything else covers the picture. */
	isLight?: boolean;
	strength?: number;
	seed?: number;
	/** Where they show, as a GLSL expression from 0 to 1. */
	where?: string;
}

/** Statements that cover the picture in moving sprites. */
export function swarm({
	sprite,
	count = 1,
	colors = ["#fff", "#fff"],
	cells = 5,
	speed = [0, 0],
	size = 0.5,
	density = 0.5,
	spin = 0,
	sway = 0.1,
	blink = 0,
	flap = 0,
	layers = 3,
	isLight = false,
	strength = 1,
	seed = 1,
	where = "1.0",
}: SwarmOptions): string {
	return `for (float i = ${layers - 1}.0; i >= 0.0; i--) {
		vec4 s = drift(q, TIME, vec2(${f(speed[0])}, ${f(speed[1])}) / (1.0 + i * 0.5), ${f(cells)} * (1.0 + i * 0.55) / SIZE, ${f(size)}, ${f(density)}, ${f(spin)}, ${f(sway)}, ${f(blink)}, ${f(flap)}, vec2(${id(sprite)}, ${count}.0), ${color(colors[0])}, ${color(colors[1])}, ${f(seed)} + i) * ${f(strength)} * (${where});
		c = ${isLight ? "screen(c, s.rgb)" : "lay(c, s)"};
	}`;
}

/** One sprite. Position, size and angle are GLSL expressions. */
export function stamp({
	sprite,
	at,
	size,
	angle = "0.0",
	tint = "#fff",
	strength = "1.0",
	isLight = false,
}: {
	sprite: SpriteName;
	at: string;
	size: string;
	angle?: string;
	tint?: string;
	strength?: string;
	isLight?: boolean;
}): string {
	return `{ vec4 s = stamp(q, ${at}, ${size}, ${angle}, ${id(sprite)}, ${color(tint)}) * (${strength}); c = ${isLight ? "screen(c, s.rgb)" : "lay(c, s)"}; }`;
}

interface TextOptions {
	/** In uv, from the bottom left. */
	x: number;
	y: number;
	/** Letter height as a share of the picture's. */
	size: number;
	align?: "left" | "center" | "right";
	tint?: string;
	strength?: string;
}

/** A line of text. Keep it to ASCII. */
export function text(
	line: string,
	{ x, y, size, align = "left", tint = "#fff", strength = "1.0" }: TextOptions,
): string {
	const codes = [...line].map((letter) => letter.charCodeAt(0)).join(", ");
	return writeLine({
		length: line.length,
		code: `int[${line.length}](${codes})[i]`,
		options: { x, y, size, align, tint, strength },
	});
}

/** A running clock as 00:00:00:00, or only `from` to `to` of those characters. */
export function clock({
	time = "TIME",
	from = 0,
	to = 11,
	...options
}: TextOptions & { time?: string; from?: number; to?: number }): string {
	return writeLine({
		length: to - from,
		code: `clockDigit(i + ${from}, ${time})`,
		options,
	});
}

function writeLine({
	length,
	code,
	options: { x, y, size, align = "left", tint = "#fff", strength = "1.0" },
}: {
	length: number;
	code: string;
	options: TextOptions;
}): string {
	// Narrow pictures have no room for long lines.
	const room = `aspect() * ${f(Number(((align === "center" ? 0.9 : 0.5) / (length * 0.6)).toFixed(4)))}`;
	const shift = { left: 0, center: 0.5, right: 1 }[align];
	return `{ vec2 v = (q - spot(${f(x)}, ${f(y)})) / min(${f(size)} * ui(), ${room}) + vec2(${f(Number((shift * length * 0.6).toFixed(3)))}, 0.5);
		int i = clamp(int(floor(v.x / LETTER)), 0, ${length - 1});
		c = mix(c, ${color(tint)}, letter(v, ${length}, ${code}) * (${strength})); }`;
}

/** Draws whatever is inside a signed distance in one colour. */
export function solid({
	distance,
	tint = "#fff",
	strength = "1.0",
}: {
	distance: string;
	tint?: string;
	strength?: string;
}): string {
	return `c = mix(c, ${color(tint)}, fill(${distance}) * (${strength}));`;
}

/** Uncovers the picture in the first second: `k` runs from 0 to 1. */
export function opening(body: string, functions = ""): string {
	return fx(
		`float k = easeInOut(ramp(0.0, 1.2, TIME));
	${body}`,
		functions,
	);
}

/** The reverse, in the last second. */
export function closing(body: string, functions = ""): string {
	return fx(
		`float k = easeInOut(ramp(0.0, 1.2, LEFT));
	${body}`,
		functions,
	);
}
