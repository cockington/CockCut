import { paint, reveal, shape } from "../shaders/builders";
import { defineTransitions } from "./define";

const CLOCK = "atan(-q.x, -q.y) / 6.2832 + 0.5";
const WHITE_RIM = `c = mix(c, vec3(1.0), smoothstep(0.014, 0.01, abs(d)) * smoothstep(0.0, 0.1, p) * smoothstep(1.0, 0.8, p));`;

/** Repeated shapes grow in place until they touch. `v` is centred in a cell. */
function pattern({
	cells,
	sdf,
	order,
	spread = 0.5,
}: {
	cells: number;
	sdf: string;
	order: string;
	spread?: number;
}): string {
	return paint(`vec2 grid = q * ${cells}.0;
	vec2 cell = floor(grid), v = fract(grid) - 0.5;
	vec2 mid = unsq((cell + 0.5) / ${cells}.0);
	float t = clamp(p * ${(1 + spread).toFixed(2)} - ${spread.toFixed(2)} * clamp(${order}, 0.0, 1.0), 0.0, 1.0);
	float d = (${sdf}) / ${cells}.0;
	c = mix(from(uv), to(uv), t <= 0.0 ? 0.0 : t >= 1.0 ? 1.0 : fill(d));`);
}

export const MASK_TRANSITIONS = defineTransitions({
	category: "mask",
	entries: {
		"circle-mask-2": [
			"Circle Mask II",
			0.5,
			"round close ring iris",
			paint(`float r = (1.0 - easeInOut(p)) * (0.5 * length(vec2(aspect(), 1.0)) + 0.02), d = length(q) - r;
	c = mix(to(uv), from(uv), p >= 1.0 ? 0.0 : fill(d));
	c = mix(c, vec3(1.0), fill(abs(d) - 0.008) * smoothstep(0.0, 0.1, p) * smoothstep(1.0, 0.9, p));`),
		],
		"clock-wipe": [
			"Circular Scan",
			0.5,
			"clock radar sweep round wipe",
			reveal(CLOCK, { width: 0.004 }),
		],
		windmill: [
			"Windmill",
			0.5,
			"fan blades pinwheel sweep",
			reveal(`fract((${CLOCK}) * 6.0)`, { width: 0.01 }),
		],
		star: [
			"Star",
			0.5,
			"shape five point",
			shape("star(v, 0.5, 0.5)", { reach: 7, turns: 0.2, edge: WHITE_RIM }),
		],
		"star-2": [
			"Star II",
			0.5,
			"many stars pattern",
			pattern({
				cells: 7,
				sdf: "star(turn(t * 2.0) * v, t * 2.2, 0.5)",
				order: "length(mid - 0.5)",
			}),
		],
		heart: [
			"Heart",
			0.5,
			"love shape valentine",
			shape("heart(v * 1.2) / 1.2", { reach: 6, edge: WHITE_RIM }),
		],
		"heart-2": [
			"Heart II",
			0.5,
			"love many pattern valentine",
			pattern({
				cells: 7,
				sdf: "heart(v / (t * 2.6)) * t * 2.6",
				order: "uv.x * 0.5 + uv.y * 0.5",
			}),
		],
		"hexagon-zoom": [
			"Hexagon",
			0.5,
			"shape six honeycomb",
			shape("hexagon(v, 0.5)", { reach: 5, turns: 0.15, edge: WHITE_RIM }),
		],
		"diamond-mask": [
			"Diamond",
			0.6,
			"rhombus shape gem",
			shape("(abs(v.x) + abs(v.y) - 0.5) * 0.7071", {
				reach: 6,
				edge: WHITE_RIM,
			}),
		],
		"square-mask": [
			"Square Zoom",
			0.6,
			"box shape rotate",
			shape("box(v, vec2(0.35))", { reach: 6, turns: 0.25, edge: WHITE_RIM }),
		],
		"dots-right": [
			"Dots Right",
			0.5,
			"polka circles wipe pattern",
			pattern({ cells: 16, sdf: "length(v) - t * 0.72", order: "mid.x" }),
		],
		halftone: [
			"Halftone Wipe",
			1,
			"comic print dots pop art",
			paint(`vec2 grid = turn(0.4) * q * 34.0, v = fract(grid) - 0.5;
	float t = p * 1.9 - 0.9 * (uv.x * 0.7 + (1.0 - uv.y) * 0.3), l = luma(from(uv));
	float ink = p <= 0.0 ? 0.0 : fill((length(v) - 0.75 * clamp(t * 1.6, 0.0, 1.0)) / 34.0);
	float clear = p >= 1.0 ? 1.0 : fill((length(v) - 0.75 * clamp(t * 1.6 - 0.6, 0.0, 1.0)) / 34.0) * step(0.001, t * 1.6 - 0.6);
	c = mix(from(uv), vec3(0.06), ink * step(0.001, t));
	c = mix(c, to(uv), clear);`),
		],
		honeycomb: [
			"Honeycomb",
			1.2,
			"hexagons cells bees grid",
			paint(`vec2 s = vec2(1.0, 1.7320508), v = q * 8.0;
	vec2 a = mod(v, s) - s * 0.5, b = mod(v - s * 0.5, s) - s * 0.5;
	vec2 g = dot(a, a) < dot(b, b) ? a : b, mid = (v - g) / 8.0;
	float t = clamp(p * 1.8 - 0.8 * length(mid) / (0.5 * length(vec2(aspect(), 1.0)) + 0.1), 0.0, 1.0);
	float edge = 0.5 - max(dot(abs(g), vec2(0.5, 0.8660254)), abs(g.x));
	float lit = sin(t * PI);
	c = mix(from(uv), to(uv), smoothstep(0.35, 0.65, t)) * (1.0 - lit * 0.25);
	c = mix(c, vec3(1.0, 0.8, 0.25), smoothstep(0.06, 0.03, edge) * lit);`),
		],
		"diamond-grid": [
			"Diamond Dissolve",
			1,
			"rhombus tiles pattern sparkle",
			pattern({
				cells: 12,
				sdf: "(abs(v.x) + abs(v.y) - t * 1.05) * 0.7071",
				order: "uv.x * 0.6 + (1.0 - uv.y) * 0.4",
			}),
		],
		rings: [
			"Donut Rings",
			1,
			"circles concentric target ripple",
			reveal(
				"fract(length(q) * 5.0) * 0.7 + 0.3 * length(q) / (0.5 * length(vec2(aspect(), 1.0)))",
				{ width: 0.012 },
			),
		],
		"black-blocks": [
			"Black Blocks",
			0.5,
			"bars cover close rectangles",
			paint(`float id = floor(uv.y * 5.0), t = p * 1.4 - 0.1 * id;
	float close = easeInOut(ramp(0.0, 0.5, t)), open = easeInOut(ramp(0.5, 1.0, t));
	float x = mod(id, 2.0) < 1.0 ? uv.x : 1.0 - uv.x;
	c = x < open || t >= 1.0 ? to(uv) : x < close ? vec3(0.02) : from(uv);`),
		],
		"color-bars": [
			"Color Slides",
			1,
			"bars stripes layers solid palette",
			paint(`float slope = uv.x + (uv.y - 0.5) * 0.25;
	c = from(uv);
	vec3 tones[4] = vec3[4](vec3(1.0, 0.82, 0.1), vec3(1.0, 0.35, 0.35), vec3(0.25, 0.55, 1.0), vec3(0.1, 0.1, 0.14));
	for (int n = 0; n < 4; n++) {
		float at = mix(-0.2, 1.9, easeInOut(ramp(float(n) * 0.06, 0.7 + float(n) * 0.06, p)));
		if (slope < at && p > 0.0) c = tones[n];
	}
	float at = mix(-0.2, 1.2, easeInOut(ramp(0.26, 1.0, p)));
	if (slope < at && p > 0.26 || p >= 1.0) c = to(uv);`),
		],
		"windshield-wiper": [
			"Windshield Wiper",
			1.2,
			"car rain blade arc clean",
			paint(`vec2 pivot = vec2(0.0, -0.62), v = q - pivot;
	float a = atan(v.x, v.y), reach = 1.5, hand = mix(-reach, reach, easeInOut(p));
	float d = (a - hand) * length(v);
	c = d < 0.0 ? to(uv) : from(uv);
	float on = smoothstep(0.0, 0.05, p) * smoothstep(1.0, 0.95, p);
	c = mix(c, vec3(0.04), fill(abs(d) - 0.012) * step(0.35, length(v)) * on);
	c = mix(c, vec3(0.12), fill(abs(d) - 0.005) * on);
	c += exp(-max(-d, 0.0) * 10.0) * step(d, 0.0) * 0.14 * on;
	c = p <= 0.0 ? from(uv) : p >= 1.0 ? to(uv) : c;`),
		],
		"brush-wipe": [
			"Brush Wipe",
			0.5,
			"paint stroke bristle",
			reveal(
				"uv.x * 0.72 + noise(vec2(uv.y * 70.0, uv.x * 3.0)) * 0.18 + fbm(vec2(uv.y * 4.0, 2.0)) * 0.1",
				{ width: 0.02, edge: `c *= 1.0 - rim * 0.25;` },
			),
		],
		"reveal-brush": [
			"Reveal Brush",
			2,
			"paint zigzag strokes roller",
			reveal(
				`(4.0 - min(floor((1.0 - uv.y) * 5.0), 4.0)) * -0.2 + 0.8 + 0.2 * (mod(floor((1.0 - uv.y + (fbm(q * 6.0) - 0.45) * 0.08) * 5.0), 2.0) < 1.0 ? uv.x : 1.0 - uv.x) + (noise(vec2(uv.y * 90.0, uv.x * 4.0)) - 0.5) * 0.03`,
				{ width: 0.006, edge: `c = mix(c, vec3(1.0), rim * 0.5);` },
			),
		],
		"eraser-wipe": [
			"Chalkboard Eraser",
			1.4,
			"scribble rub blackboard chalk",
			reveal("uv.x * 0.8 + 0.1 + 0.1 * sin(uv.y * 26.0 + uv.x * 18.0)", {
				width: 0.05,
				edge: `float dust = fbm(q * 14.0 + 3.0) * exp(-max(d, 0.0) * 6.0) * step(0.0, d);
	c = mix(c, vec3(0.92), dust * smoothstep(0.0, 0.15, k) * smoothstep(1.0, 0.85, p) * 0.9);`,
			}),
		],
		"diagonal-tear": [
			"Diagonal Tear",
			1,
			"rip paper torn slash",
			paint(`vec2 n = normalize(vec2(0.55, 1.0));
	float ragged = (fbm(q * 6.0) - 0.45) * 0.09 + (noise(q * 45.0) - 0.5) * 0.012;
	float open = easeInOut(ramp(0.12, 1.0, p)) * 1.2, rip = ramp(0.0, 0.35, p) * 1.5 - 0.25;
	float reached = smoothstep(0.0, 0.25, rip - uv.x);
	open = max(open, reached * 0.03 * step(0.001, p));
	float s = sign(dot(q, n) + ragged);
	vec2 at = q - n * s * open * reached;
	// The edge travels with its half of the paper.
	float d = abs(dot(q, n) + (fbm(at * 6.0) - 0.45) * 0.09 + (noise(at * 45.0) - 0.5) * 0.012) - open * reached;
	c = from(unsq(at));
	float shown_ = step(0.001, reached);
	c = mix(c, vec3(0.96, 0.95, 0.92), smoothstep(0.022, 0.014, d) * shown_);
	if (d < 0.0 && shown_ > 0.0) c = to(uv) * (1.0 - 0.35 * exp(d * 24.0) * (1.0 - p));
	if (p >= 1.0) c = to(uv);`),
		],
		"torn-layers": [
			"Torn Layers",
			1.2,
			"rip paper side collage edge",
			paint(`float edge = mix(1.15, -0.15, easeInOut(p));
	float ragged = (fbm(vec2(uv.y * 5.0, 1.0)) - 0.45) * 0.14 + (noise(vec2(uv.y * 60.0, 4.0)) - 0.5) * 0.015;
	float under = (fbm(vec2(uv.y * 7.0, 9.0)) - 0.45) * 0.08 + (noise(vec2(uv.y * 80.0, 2.0)) - 0.5) * 0.015;
	float d = uv.x - edge - ragged * 0.8, w = 0.035 + under * 0.4;
	c = d < 0.0 ? from(uv) * (1.0 - 0.45 * exp(d * 22.0) * k) : d < max(w, 0.006) ? vec3(0.95, 0.93, 0.89) * (0.9 + 0.1 * noise(q * 60.0)) : to(uv);
	c = p <= 0.0 ? from(uv) : p >= 1.0 ? to(uv) : c;`),
		],
		"brick-build": [
			"Brick Build",
			1.4,
			"wall blocks stack pile",
			reveal(
				`(floor(uv.y * 9.0) + hash(vec2(floor(uv.x * 10.0 + mod(floor(uv.y * 9.0), 2.0) * 0.5), floor(uv.y * 9.0))) * 1.4) / 9.4`,
				{
					width: 0.006,
					edge: `vec2 g = fract(vec2(uv.x * 10.0 + mod(floor(uv.y * 9.0), 2.0) * 0.5, uv.y * 9.0));
	float mortar = step(0.9, max(abs(g.x - 0.5) * 2.0 + 0.04, abs(g.y - 0.5) * 2.0));
	c = mix(c, vec3(1.0), mortar * smoothstep(0.35, 0.0, d) * step(0.0, d) * k);`,
				},
			),
		],
	},
});
