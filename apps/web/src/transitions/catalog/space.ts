import { moving, paint, space, tiles } from "../shaders/builders";
import { defineTransitions } from "./define";

/** Two neighbouring faces of a box that turns by a quarter. */
function cube({
	rotate,
	half,
	sign = "1.0",
	pull = "0.5",
}: {
	rotate: "rotY" | "rotX";
	half: string;
	sign?: string;
	pull?: string;
}): string {
	return space(`float h = ${half}, a = e * PI * 0.5;
	vec3 middle = vec3(0.0, 0.0, h + away * ${pull});
	mat3 m = ${rotate}(a * ${sign});
	put(best, card(uv, middle - m[2] * h, m), false, 0.35 + 0.65 * max(m[2].z, 0.0));
	m = ${rotate}((a - PI * 0.5) * ${sign});
	put(best, card(uv, middle - m[2] * h, m), true, 0.35 + 0.65 * max(m[2].z, 0.0));`);
}

/** One card with a clip on each side turns over. */
function flip({
	rotate,
	turns = 1,
	pull = "0.7",
}: {
	rotate: "rotY" | "rotX";
	turns?: 1 | 3;
	pull?: string;
}): string {
	return space(
		`float a = e * PI * ${turns}.0;
	bool back = cos(a) < 0.0;
	mat3 m = ${rotate}(back ? a - PI * ${turns}.0 : a);
	put(best, card(uv, vec3(0.0, 0.0, away * ${pull}), m), back, 0.4 + 0.6 * abs(cos(a)));`,
	);
}

/** Half of the frame turns over like a page in a book, or a folded card. */
function book({ axis }: { axis: "x" | "y" }): string {
	const rotate = axis === "x" ? "rotY(-a)" : "rotX(a)";
	const mirror =
		axis === "x" ? "vec2(1.0 - page.x, page.y)" : "vec2(page.x, 1.0 - page.y)";
	const half = axis === "x" ? "page.x >= 0.5" : "page.y <= 0.5";
	const kept = axis === "x" ? "uv.x < 0.5" : "uv.y > 0.5";
	return moving(
		`float a = easeInOut(p) * PI;
	vec3 page = card(uv, vec3(0.0), ${rotate});
	float fall = sin(a);
	if (hit(page) && ${half}) {
		return a < PI * 0.5 ? from(page.xy) * (1.0 - 0.45 * fall) : to(${mirror}) * (1.0 - 0.45 * fall);
	}
	return ${kept} ? from(uv) * (1.0 - 0.3 * fall * step(PI * 0.5, a)) : to(uv) * (1.0 - 0.4 * fall * step(a, PI * 0.5));`,
		{
			functions: "bool hit(vec3 k) { return k.z > 0.0 && inside(k.xy); }",
		},
	);
}

/** A page peels off around a cylinder moving along `direction`. */
function curl({
	direction,
	radius = 0.12,
}: {
	direction: string;
	radius?: number;
}): string {
	return paint(
		`vec2 n = normalize(${direction});
	float r = ${radius.toFixed(3)}, reach = 0.5 * (aspect() * abs(n.x) + abs(n.y));
	float fold = mix(reach, -reach - r, easeInOut(p)), s = dot(q, n), d = s - fold;
	float angle = asin(clamp(d / r, 0.0, 1.0));
	// Distance along the paper for the flap on top and for the sheet under it.
	float top = fold + (d > 0.0 ? (PI - angle) * r : PI * r - d), under = fold + (d > 0.0 ? angle * r : d);
	vec2 flap = unsq(q + n * (top - s)), sheet = unsq(q + n * (under - s));
	float shadow = exp(-max(d - r, 0.0) * 12.0) * 0.5 * smoothstep(0.0, 0.1, p) * smoothstep(1.0, 0.9, p);
	c = to(uv) * (1.0 - shadow);
	if (d <= r && inside(sheet)) c = from(sheet) * (d > 0.0 ? 0.6 + 0.4 * cos(angle) : 1.0);
	if (d <= r && inside(flap)) c = mix(from(flap), vec3(0.95), 0.72) * (d > 0.0 ? 0.62 + 0.38 * cos(angle) : 1.0);`,
	);
}

/** Tiles that each turn over, showing the incoming clip on their back. */
function tileFlip({
	columns,
	rows,
	delay,
	axis = "x",
}: {
	columns: number;
	rows: number;
	delay: string;
	axis?: "x" | "y";
}): string {
	return tiles({
		columns,
		rows,
		delay,
		body: `float a = easeInOut(t) * PI, w = abs(cos(a));
	vec2 b = g;
	b.${axis} = (g.${axis} - 0.5) / max(w, 0.001) + 0.5;
	vec2 at_ = (cell + b) / grid;
	c = inside(b) ? (t < 0.5 ? from(at_) : to(at_)) * (0.45 + 0.55 * w) : VOID;`,
	});
}

export const SPACE_TRANSITIONS = defineTransitions({
	category: "space",
	entries: {
		"space-3d": [
			"3D Space",
			0.5,
			"fly depth cards back front",
			space(`put(best, card(uv, vec3(-e * 2.6, 0.0, away * 1.2), rotY(-away * 0.6)), false, 1.0);
	put(best, card(uv, vec3((1.0 - e) * 2.6, 0.0, away * 1.2), rotY(away * 0.6)), true, 1.0);`),
		],
		cube: [
			"Cube",
			0.5,
			"box rotate 3d side",
			cube({ rotate: "rotY", half: "0.5 * aspect()" }),
		],
		"cube-rotate": [
			"Cube Rotate",
			1,
			"box 3d far reverse",
			cube({
				rotate: "rotY",
				half: "0.5 * aspect()",
				sign: "-1.0",
				pull: "1.6",
			}),
		],
		"rolling-cube": [
			"Rolling Cube",
			0.73,
			"box 3d vertical up dice",
			cube({ rotate: "rotX", half: "0.5" }),
		],
		"inner-cube": [
			"Inner Cube",
			1,
			"room inside box corner 3d",
			space(`float h = 0.5 * aspect(), a = e * PI * 0.5;
	vec3 middle = vec3(0.0, 0.0, -h + away * 0.35);
	mat3 m = rotY(a);
	put(best, card(uv, middle + m[2] * h, m), false, 0.4 + 0.6 * max(m[2].z, 0.0));
	m = rotY(a - PI * 0.5);
	put(best, card(uv, middle + m[2] * h, m), true, 0.4 + 0.6 * max(m[2].z, 0.0));`),
		],
		"axis-flip": [
			"Axis Rotate",
			0.8,
			"flip turn card 3d middle",
			flip({ rotate: "rotY" }),
		],
		"axis-flip-vertical": [
			"Vertical Flip",
			1,
			"turn over card 3d down",
			flip({ rotate: "rotX" }),
		],
		"double-flip": [
			"Double Flip",
			1.2,
			"spin turn card coin 3d",
			flip({ rotate: "rotY", turns: 3, pull: "1.3" }),
		],
		"cutout-flip": [
			"Cutout Flip",
			0.8,
			"paper sticker white border turn",
			space(
				`float a = e * PI, w = smoothstep(0.0, 0.2, p) * smoothstep(1.0, 0.8, p);
	bool back = cos(a) < 0.0;
	mat3 m = rotY(back ? a - PI : a) * rotZ(sin(a * 2.0) * 0.12);
	vec3 k = card(uv, vec3(0.0, 0.0, 0.8 * w), m);
	vec2 v = abs(k.xy - 0.5) * vec2(aspect(), 1.0);
	float d = box(v, vec2(0.5 * aspect(), 0.5));
	vec3 paper = vec3(0.98, 0.85, 0.2) * (0.94 + 0.06 * step(0.5, fract((q.x + q.y) * 9.0)));
	if (d < 0.0) return back ? to(k.xy) : from(k.xy);
	if (d < 0.035 * w) return vec3(1.0);
	best.rgb = paper * (1.0 - 0.25 * exp(-max(d, 0.0) * 12.0));`,
			),
		],
		"fold-over": [
			"Fold Over",
			1,
			"book half page close 3d",
			book({ axis: "x" }),
		],
		"fold-up": [
			"Fold in Half",
			1,
			"card calendar flip 3d",
			book({ axis: "y" }),
		],
		"page-turn": [
			"Page Turn",
			0.5,
			"peel curl book paper",
			curl({ direction: "vec2(1.0, -0.35)" }),
		],
		"page-turn-2": [
			"Page Turn II",
			0.9,
			"peel curl flat side book",
			curl({ direction: "vec2(1.0, 0.0)", radius: 0.2 }),
		],
		"page-up": [
			"Notepad Flip",
			1,
			"peel curl calendar up tear off",
			curl({ direction: "vec2(0.15, -1.0)", radius: 0.1 }),
		],
		"paper-flip": [
			"Paper Flip",
			1,
			"corner curl sheet peel",
			curl({ direction: "vec2(-0.7, -0.7)", radius: 0.07 }),
		],
		"turn-table": [
			"Turn Table",
			0.7,
			"vinyl disc rotate round record",
			moving(
				`float a = easeInOut(p) * PI, r = length(q);
	vec2 pivot = vec2(0.0, -0.5 - 0.6);
	vec2 v = turn(a) * (q - pivot) + pivot, w = turn(a - PI) * (q - pivot) + pivot;
	vec2 fa = unsq(v), fb = unsq(w);
	if (inside(fa)) return from(fa);
	if (inside(fb)) return to(fb);
	float groove = 0.5 + 0.5 * sin(length(q - pivot) * 160.0);
	return vec3(0.05 + 0.05 * groove);`,
				{ shutter: 0.04 },
			),
		],
		"center-rotate": [
			"Center Rotate",
			1,
			"pinwheel corner pivot spin",
			space(
				`put(best, card(uv, vec3(0.0, 0.0, away * 1.1), rotZ(-e * PI)), false, 1.0);
	vec4 next = vec4(VOID, 1e9);
	put(next, card(uv, vec3(0.0, 0.0, away * 1.1), rotZ((1.0 - e) * PI)), true, 1.0);
	best = mix(best, next, smoothstep(0.35, 0.65, e));`,
			),
		],
		"corner-swing": [
			"Corner Swing",
			1,
			"hinge door hang fall",
			moving(
				`float a = easeIn(p) * PI * 0.75;
	vec2 pivot = vec2(-0.5 * aspect(), 0.5);
	vec2 b = unsq(turn(a) * (q - pivot) + pivot);
	return p < 1.0 && inside(b) ? from(b) : to(uv) * (0.6 + 0.4 * easeOut(p));`,
				{ shutter: 0.05 },
			),
		],
		"door-open": [
			"Door Open",
			1.2,
			"double doors swing enter 3d",
			moving(
				`float a = easeInOut(p) * PI * 0.7;
	vec3 inner = to(unsq(q * (1.0 + 0.5 * (1.0 - easeInOut(p))))) * (0.4 + 0.6 * p);
	if (p >= 1.0) return to(uv);
	for (int n = 0; n < 2; n++) {
		float s = n == 0 ? -1.0 : 1.0;
		mat3 m = rotY(-a * s);
		// Hinged on the outer edge of the frame.
		vec3 hinge = vec3(s * 0.5 * aspect(), 0.0, 0.0);
		vec3 k = card(uv, hinge - m[0] * s * 0.5 * aspect(), m);
		if (k.z > 0.0 && inside(k.xy) && (k.x - 0.5) * s >= 0.0) return from(k.xy) * (1.0 - 0.5 * sin(min(a, PI * 0.5)));
	}
	return inner;`,
			),
		],
		carousel: [
			"3D Carousel",
			1.4,
			"merry-go-round ring gallery rotate",
			space(
				`float w = smoothstep(0.0, 0.25, p) * smoothstep(1.0, 0.75, p), radius = 1.25 * aspect() * 0.62;
	if (w <= 0.0) return both(uv, p);
	best.rgb = mix(VOID, vec3(0.10, 0.09, 0.14) * (1.2 - length(q)), w);
	for (int n = 0; n < 6; n++) {
		float a = (float(n) / 6.0 + e * 5.0 / 6.0) * 2.0 * PI;
		mat3 m = rotY(a);
		vec3 at = vec3(0.0, 0.0, radius + w * 1.1) - m[2] * radius;
		if (m[2].z > -0.2) put(best, card(uv, at, m), n == 1 || n == 3, 0.45 + 0.55 * max(m[2].z, 0.0));
	}`,
				{ shutter: 0.03 },
			),
		],
		"tile-flip": [
			"Tile Flip",
			1.1,
			"squares turn board diagonal",
			tileFlip({ columns: 6, rows: 4, delay: "(cell.x + cell.y) / 8.0" }),
		],
		"checker-flip": [
			"Checkerboard Flip",
			1.2,
			"chess squares alternate turn",
			tileFlip({
				columns: 8,
				rows: 5,
				delay: "mod(cell.x + cell.y, 2.0) * 0.8",
				axis: "y",
			}),
		],
		"blind-flip": [
			"Blind Flip",
			1,
			"louvre slats turn vertical",
			tileFlip({ columns: 9, rows: 1, delay: "cell.x / 8.0" }),
		],
		"departure-board": [
			"Departure Board",
			1.4,
			"airport split flap letters sign",
			tiles({
				columns: 14,
				rows: 7,
				delay: "cell.x / 13.0 * 0.6 + hash(cell) * 0.4",
				body: `float flaps = t * 4.0, n = min(floor(flaps), 3.0), f = t >= 1.0 ? 1.0 : fract(flaps);
	vec2 at_ = uv;
	bool next = g.y > 0.5 ? true : f > 0.5 && abs(g.y - 0.5) < (f - 0.5);
	float seen = n + (next ? 1.0 : 0.0);
	seen = t <= 0.0 ? 0.0 : t >= 1.0 ? 4.0 : seen;
	float busy = step(0.5, seen) * step(seen, 3.5);
	c = mix(seen > 3.5 ? to(at_) : from(at_), vec3(0.09) + 0.16 * hash(cell + seen), busy);
	float seam = smoothstep(0.04, 0.0, abs(g.y - 0.5)) + step(0.96, max(abs(g.x - 0.5), abs(g.y - 0.5)) * 2.0);
	c *= 1.0 - 0.7 * min(seam, 1.0) * smoothstep(0.0, 0.1, p) * smoothstep(1.0, 0.9, p);`,
			}),
		],
		"space-flip": [
			"Space Flip",
			1.2,
			"tumble fly away cards 3d",
			space(`put(best, card(uv, vec3(0.0, easeIn(p) * 2.4, easeIn(p) * 1.6), rotX(-easeIn(p) * 2.2)), false, 1.0);
	put(best, card(uv, vec3(0.0, -easeIn(1.0 - p) * 2.4, easeIn(1.0 - p) * 1.6), rotX(easeIn(1.0 - p) * 2.2)), true, 1.0);`),
		],
		"space-push": [
			"Space Push",
			1.2,
			"tunnel corridor walls depth fast",
			space(`float go = e * 4.0;
	put(best, card(uv, vec3(0.0, 0.0, 4.0 - go), rotY(0.0)), true, 1.0);
	for (int n = 0; n < 2; n++) {
		float s = n == 0 ? -1.0 : 1.0;
		vec3 k = card(uv, vec3(s * 0.62 * aspect(), 0.0, 2.0 - go), rotY(s * PI * 0.5));
		if (k.z > 0.0 && k.z < best.w && abs(k.y - 0.5) < 0.5 && abs(k.x - 0.5) < 1.2 && p > 0.0 && p < 1.0) best = vec4(from(fract(k.xy)) * 0.45, k.z);
	}
	if (e < 0.25) put(best, card(uv, vec3(0.0, 0.0, -go), rotY(0.0)), false, 1.0);`),
		],
	},
});
