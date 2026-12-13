/**
 * Builds the `vec4 transition(vec2 uv, float p)` body for the shapes most
 * transitions share. Every one shows exactly the outgoing clip at p = 0 and the
 * incoming one at p = 1.
 */

/**
 * Free-form drawing. In scope: `q` (centred coordinates), `k` (0..1..0, peaks
 * on the cut) and `c`, the colour to set.
 */
export function paint(body: string, functions = ""): string {
	return `${functions}
vec4 transition(vec2 uv, float p) {
	vec2 q = sq(uv);
	float k = peak(p);
	vec3 c = side(uv, p);
	${body}
	return vec4(c, 1.0);
}`;
}

/**
 * Real motion blur: averages `vec3 scene(vec2 uv, float p)` over a slice of
 * time, which also smooths the edges.
 */
export function moving(
	body: string,
	{
		shutter = 0.06,
		samples = 14,
		functions = "",
	}: { shutter?: number; samples?: number; functions?: string } = {},
): string {
	return `${functions}
vec3 scene(vec2 uv, float p) {
	vec2 q = sq(uv);
	${body}
}
vec4 transition(vec2 uv, float p) {
	float open = smoothstep(0.0, 0.15, peak(p));
	float j = jitter(uv);
	vec3 sum = vec3(0.0);
	for (int i = 0; i < ${samples}; i++) {
		float t = (float(i) + j) / ${samples}.0 - 0.5;
		vec2 shift = vec2(t, hash(float(i) + j * 7.0) - 0.5) / u_resolution * open;
		sum += scene(uv + shift, clamp(p + t * ${shutter.toFixed(3)} * open, 0.0, 1.0));
	}
	return vec4(sum / ${samples}.0, 1.0);
}`;
}

/**
 * The camera moves hard into the cut and settles after it. `move` changes `q`;
 * `e` is the strength (0..1..0) and `s` is 1 before the cut, -1 after it.
 * `light` may then change the colour `c`.
 */
export function swap(
	move: string,
	{
		light = "",
		shutter,
		samples,
		functions,
	}: {
		light?: string;
		shutter?: number;
		samples?: number;
		functions?: string;
	} = {},
): string {
	return moving(
		`float e = punch(p), k = peak(p), s = p < 0.5 ? 1.0 : -1.0;
	${move}
	uv = unsq(q);
	vec3 c = side(uv, p);
	${light}
	return c;`,
		{ shutter, samples, functions },
	);
}

/**
 * Reveals the incoming clip in the order given by `field` (0 first, 1 last).
 * `m` is how far each pixel is and `rim` is 1 on the moving edge.
 */
export function reveal(
	field: string,
	{
		width = 0.02,
		edge = "",
		functions = "",
	}: { width?: number; edge?: string; functions?: string } = {},
): string {
	const w = width.toFixed(4);
	return paint(
		`float f = clamp(${field}, 0.0, 1.0);
	float d = mix(-${w}, 1.0 + ${w}, p) - f;
	float m = smoothstep(-${w}, ${w}, d);
	float rim = 1.0 - abs(m * 2.0 - 1.0);
	c = mix(from(uv), to(uv), m);
	${edge}`,
		functions,
	);
}

/**
 * A shape grows until the incoming clip inside it fills the frame. `sdf` reads
 * `v`, the position relative to a shape of size 1.
 */
export function shape(
	sdf: string,
	{
		reach = 4,
		turns = 0,
		edge = "",
		functions = "",
	}: {
		reach?: number;
		turns?: number;
		edge?: string;
		functions?: string;
	} = {},
): string {
	return paint(
		`float size = (p * 0.25 + pow(p, 3.0) * 0.75) * ${reach.toFixed(2)} + 0.0001;
	vec2 v = turn(${(turns * 6.2832).toFixed(4)} * (1.0 - p)) * q / size;
	float d = (${sdf}) * size;
	c = mix(from(uv), to(uv), p <= 0.0 ? 0.0 : fill(d));
	${edge}`,
		functions,
	);
}

/** Both clips travel together by one frame along `direction`. */
export function push(
	direction: string,
	{ ease = "easeInOut(p)", shutter = 0.05 } = {},
): string {
	return moving(
		`vec2 d = ${direction};
	float e = ${ease};
	vec2 a = uv - d * e, b = a + d;
	if (inside(a)) return from(a);
	if (inside(b)) return to(b);
	return e < 0.5 ? from(a) : to(b);`,
		{ shutter },
	);
}

/** The incoming clip slides in over the outgoing one. */
export function cover(
	direction: string,
	{ ease = "easeInOut(p)" } = {},
): string {
	return moving(
		`vec2 d = ${direction};
	float e = ${ease};
	vec2 b = uv + d * (1.0 - e);
	if (e >= 1.0 || inside(b)) return to(b);
	float shadow = smoothstep(0.12, 0.0, length(max(abs(b - 0.5) - 0.5, 0.0))) * 0.4;
	return from(uv - d * e * 0.2) * (1.0 - 0.35 * e) * (1.0 - shadow * smoothstep(0.0, 0.1, e));`,
	);
}

/**
 * The frame is cut in strips that each push through at their own time. `along`
 * picks the strip (0..1), `direction` may depend on its `id`, and `delay` is
 * 0..1.
 */
export function strips({
	along,
	count,
	direction,
	delay = "0.0",
	stagger = 0.6,
	ease = "easeInOut(t)",
}: {
	along: string;
	count: number;
	direction: string;
	delay?: string;
	stagger?: number;
	ease?: string;
}): string {
	return moving(
		`float id = clamp(floor((${along}) * ${count}.0), 0.0, ${count - 1}.0);
	float t = clamp(p * ${(1 + stagger).toFixed(2)} - ${stagger.toFixed(2)} * (${delay}), 0.0, 1.0);
	vec2 d = ${direction};
	vec2 a = uv - d * (${ease}), b = a + d;
	return inside(a) ? from(a) : to(b);`,
	);
}

/**
 * The frame is a grid of tiles. `body` sets `c` from `cell`, `g` (0..1 inside
 * the tile) and the tile's own progress `t`.
 */
export function tiles({
	columns,
	rows,
	delay,
	stagger = 1,
	body,
	functions,
}: {
	columns: number;
	rows: number;
	delay: string;
	stagger?: number;
	body: string;
	functions?: string;
}): string {
	return moving(
		`vec2 grid = vec2(${columns}.0, ${rows}.0);
	vec2 cell = clamp(floor(uv * grid), vec2(0.0), grid - 1.0), g = uv * grid - cell;
	vec2 at = (cell + 0.5) / grid;
	float t = clamp(p * ${(1 + stagger).toFixed(2)} - ${stagger.toFixed(2)} * clamp(${delay}, 0.0, 1.0), 0.0, 1.0);
	vec3 c = t < 0.5 ? from(uv) : to(uv);
	${body}
	return c;`,
		{ samples: 10, functions },
	);
}

/** Cards in space: draw them with `put(best, card(...), incoming, light)`. */
export function space(body: string, { shutter = 0.05, samples = 12 } = {}) {
	return moving(
		`vec4 best = vec4(VOID, 1e9);
	float e = easeInOut(p), away = 0.5 - 0.5 * cos(p * 2.0 * PI);
	${body}
	return best.rgb;`,
		{ shutter, samples },
	);
}

/**
 * Cuts back and forth between flashes. `on` is 1 during a flash and `i` counts
 * them; it starts and ends on a calm frame.
 */
export function strobe(flashes: number, body: string, functions = ""): string {
	return paint(
		`float i = min(floor(p * ${flashes * 2 + 1}.0), ${flashes * 2}.0);
	float on = mod(i, 2.0);
	${body}`,
		functions,
	);
}

/** Flat artwork pops in, swallows the frame, then opens onto the next clip. */
export function badge(art: string, functions = ""): string {
	return paint(
		`float size = 0.3 * overshoot(ramp(0.0, 0.3, p)) + pow(ramp(0.4, 0.7, p), 3.0) * 4.5;
	float hole = pow(ramp(0.6, 1.0, p), 2.0) * 1.5;
	vec2 v = q / max(size, 0.0001);
	vec4 art = vec4(0.0);
	${art}
	c = mix(p < 0.65 ? from(uv) : to(uv), art.rgb, p < 0.65 ? clamp(art.a, 0.0, 1.0) : 1.0);
	c = mix(c, to(uv), hole > 0.0 ? fill(length(q) - hole) : 0.0);`,
		functions,
	);
}
