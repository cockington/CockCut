import { moving, reveal, strips, tiles } from "../shaders/builders";
import { defineTransitions } from "./define";

/** The outgoing clip is cut along a line and its halves move apart. */
function doors({ normal, shear = "0.0" }: { normal: string; shear?: string }) {
	return moving(
		`vec2 n = normalize(${normal}), along = vec2(-n.y, n.x);
	float e = easeInOut(p), d = dot(q, n), reach = 0.5 * (aspect() * abs(n.x) + abs(n.y)) + 0.01;
	float open = e * reach;
	if (p >= 1.0 || (p > 0.0 && abs(d) < open)) return to(unsq(q * (1.0 + 0.15 * (1.0 - e)))) * (0.55 + 0.45 * e);
	return from(unsq(q - sign(d) * (n * open + along * e * ${shear})));`,
	);
}

/** Pieces of the outgoing clip fall off; `shard` numbers the piece at `uv`. */
function shatter({ shard }: { shard: string }): string {
	return moving(
		`if (p >= 1.0) return to(uv);
	// Pieces overlap while they fall, so search for one that landed here.
	vec2 at = uv, landed = uv;
	for (int n = 0; n < 4; n++) {
		at = landed;
		landed = unsq(q - flight(shard(at), p));
	}
	bool held = distance(at, landed) < 0.0005 && inside(at);
	return held ? from(at) * (1.0 + (hash(shard(at) + 8.0) - 0.5) * p) : to(uv);`,
		{
			samples: 10,
			functions: `vec2 shard(vec2 uv) { vec2 q = sq(uv); return ${shard}; }
vec2 flight(vec2 id, float p) {
	float t = easeIn(ramp(0.25 * hash(id), 1.0, p));
	return vec2((hash(id + 3.0) - 0.5) * 1.2, -1.1 - hash(id + 4.0) * 0.9) * t;
}`,
		},
	);
}

export const SPLIT_TRANSITIONS = defineTransitions({
	category: "split",
	entries: {
		"split-1": [
			"Split I",
			0.5,
			"halves opposite slide rows",
			strips({
				along: "uv.y",
				count: 2,
				direction: "vec2(id * 2.0 - 1.0, 0.0)",
				stagger: 0,
			}),
		],
		"split-2": [
			"Split II",
			0.5,
			"halves opposite slide columns",
			strips({
				along: "uv.x",
				count: 2,
				direction: "vec2(0.0, id * 2.0 - 1.0)",
				stagger: 0,
			}),
		],
		"split-3": [
			"Split III",
			0.5,
			"thirds columns alternate",
			strips({
				along: "uv.x",
				count: 3,
				direction: "vec2(0.0, mod(id, 2.0) * 2.0 - 1.0)",
				delay: "id / 2.0",
				stagger: 0.3,
			}),
		],
		"split-4": [
			"Split IV",
			0.5,
			"quarters rows alternate",
			strips({
				along: "uv.y",
				count: 4,
				direction: "vec2(mod(id, 2.0) * 2.0 - 1.0, 0.0)",
				delay: "id / 3.0",
				stagger: 0.3,
			}),
		],
		"split-horizontal": [
			"Horizontal Split",
			0.5,
			"doors open halves up down",
			doors({ normal: "vec2(0.0, 1.0)" }),
		],
		"split-vertical": [
			"Vertical Split",
			0.5,
			"doors open halves left right",
			doors({ normal: "vec2(1.0, 0.0)" }),
		],
		"split-diagonal": [
			"Diagonal Split",
			0.5,
			"slash halves slant open",
			doors({ normal: "vec2(0.6, 0.8)" }),
		],
		"split-shear": [
			"Tilted Split",
			1,
			"slash halves slide sheared",
			doors({ normal: "vec2(0.35, 0.94)", shear: "0.8" }),
		],
		"circle-split": [
			"Circle Split",
			0.5,
			"round ring slice",
			moving(
				`float e = easeInOut(p), r = length(q), open = e * 0.62;
	// The disc shrinks while the two sides around it part.
	if (p >= 1.0) return to(uv);
	if (r < 0.36) return r > 0.36 * e ? from(uv) : to(uv);
	return abs(uv.x - 0.5) < open ? to(uv) : from(uv - vec2(sign(q.x) * open, 0.0));`,
			),
		],
		"circle-split-2": [
			"Circle Split II",
			0.8,
			"rings rotate round disc",
			moving(
				`float r = length(q), id = min(floor(r * 9.0), 9.0);
	float t = easeInOut(ramp(id * 0.045, id * 0.045 + 0.55, p));
	float way = mod(id, 2.0) * 2.0 - 1.0;
	return t < 0.5 ? from(unsq(turn(t * PI * way) * q)) : to(unsq(turn((t - 1.0) * PI * way) * q));`,
			),
		],
		"horizontal-lines": [
			"Horizontal Lines",
			0.5,
			"stripes thin rows interlace",
			strips({
				along: "uv.y",
				count: 24,
				direction: "vec2(mod(id, 2.0) * 2.0 - 1.0, 0.0)",
				delay: "hash(id)",
				stagger: 0.5,
			}),
		],
		"vertical-lines": [
			"Vertical Lines",
			0.5,
			"stripes thin columns interlace",
			strips({
				along: "uv.x",
				count: 32,
				direction: "vec2(0.0, mod(id, 2.0) * 2.0 - 1.0)",
				delay: "hash(id)",
				stagger: 0.5,
			}),
		],
		blinds: [
			"Blinds",
			0.5,
			"shutters window slats",
			reveal("fract(uv.y * 8.0)", { width: 0.06 }),
		],
		"blinds-2": [
			"Blinds II",
			0.8,
			"vertical slats cascade",
			reveal("fract(uv.x * 10.0) * 0.5 + floor(uv.x * 10.0) * 0.0555", {
				width: 0.03,
				edge: `c *= 1.0 - rim * 0.5;`,
			}),
		],
		panes: [
			"Window Panes",
			0.5,
			"grid squares windows open",
			reveal(
				"max(abs(fract(uv.x * 4.0) - 0.5), abs(fract(uv.y * 3.0) - 0.5)) * 2.0",
				{
					width: 0.03,
					edge: `c = mix(c, vec3(1.0), rim * 0.4);`,
				},
			),
		],
		"horizontal-curtain": [
			"Horizontal Curtain",
			0.5,
			"barn close open bars",
			reveal("1.0 - abs(uv.x * 2.0 - 1.0)"),
		],
		"vertical-curtain": [
			"Vertical Curtain",
			0.5,
			"barn close open bars",
			reveal("1.0 - abs(uv.y * 2.0 - 1.0)"),
		],
		"stage-curtain": [
			"Curtains Up",
			0.8,
			"theatre stage red opening show",
			moving(
				`float close = easeOut(ramp(0.0, 0.42, p)), open = easeInOut(ramp(0.55, 1.0, p));
	float edge = 0.5 * close * (1.0 - open);
	float x = min(uv.x, 1.0 - uv.x);
	float wave = sin(uv.y * 7.0 + p * 9.0) * 0.012 * (1.0 - abs(close - open));
	if (x < edge + wave * step(0.001, edge) && edge > 0.0) {
		float fold = 0.5 + 0.5 * sin(x / max(edge, 0.05) * 36.0);
		return mix(vec3(0.28, 0.0, 0.03), vec3(0.85, 0.08, 0.1), fold) * (0.75 + 0.35 * uv.y);
	}
	return p < 0.5 ? from(uv) : to(uv);`,
			),
		],
		staggered: [
			"Staggered Slide",
			1.17,
			"cascade columns stairs steps",
			strips({
				along: "uv.x",
				count: 6,
				direction: "vec2(0.0, 1.0)",
				delay: "id / 5.0",
				stagger: 1,
			}),
		],
		"tilted-slices": [
			"Tilted Slices",
			1.2,
			"slant strips diagonal cascade",
			strips({
				along: "(uv.x + (uv.y - 0.5) * 0.3 + 0.15) / 1.3",
				count: 7,
				direction: "vec2(0.0, mod(id, 2.0) * 2.0 - 1.0)",
				delay: "id / 6.0",
				stagger: 0.7,
			}),
		],
		"multi-track": [
			"Multi-Track Slide",
			1.3,
			"lanes parallel speeds rows",
			strips({
				along: "uv.y",
				count: 5,
				direction: "vec2(-1.0, 0.0)",
				delay: "hash(id + 4.0)",
				stagger: 0.9,
			}),
		],
		triptych: [
			"Horizontal Triptych",
			1,
			"three panels strips thirds",
			moving(
				`float id = min(floor(uv.y * 3.0), 2.0), gap = smoothstep(0.0, 0.2, p) * smoothstep(1.0, 0.8, p);
	float t = easeInOut(ramp(0.12 * id + 0.1, 0.12 * id + 0.66, p)), dir = mod(id, 2.0) * 2.0 - 1.0;
	float y = abs(fract(uv.y * 3.0) - 0.5) * 2.0;
	if (y > 1.0 - 0.06 * gap) return vec3(1.0);
	vec2 a = uv + vec2(t * dir, 0.0), b = a - vec2(dir, 0.0);
	return inside(a) ? from(a) : to(b);`,
			),
		],
		"triple-frame": [
			"Triple Frame",
			1.2,
			"three columns panels multi",
			moving(
				`float id = min(floor(uv.x * 3.0), 2.0), x = fract(uv.x * 3.0);
	float w = smoothstep(0.0, 0.15, p) * smoothstep(1.0, 0.85, p);
	float t = easeInOut(ramp(0.2 + id * 0.12, 0.5 + id * 0.12, p));
	if (abs(x - 0.5) > 0.5 - 0.03 * w) return vec3(1.0);
	vec2 at = vec2(mix(uv.x, 0.5 + (x - 0.5) / 2.2, w), uv.y + t);
	return at.y <= 1.0 ? from(at) : to(at - vec2(0.0, 1.0));`,
			),
		],
		"four-panel": [
			"Four Panel",
			1.2,
			"quad grid multiply screens",
			tiles({
				columns: 2,
				rows: 2,
				delay: "(cell.x + cell.y * 2.0) / 3.0",
				stagger: 0.8,
				body: `float w = smoothstep(0.0, 0.2, p) * smoothstep(1.0, 0.8, p);
	vec2 at_ = mix(uv, g, w);
	c = mix(from(at_), to(at_), step(0.5, t));
	c += exp(-abs(t - 0.5) * 16.0) * step(0.001, t) * (1.0 - step(1.0, t)) * 0.6;
	c = mix(c, vec3(1.0), w * step(0.495, max(abs(g.x - 0.5), abs(g.y - 0.5))));`,
			}),
		],
		"block-slide": [
			"Block Slide",
			1.2,
			"tiles squares push grid",
			tiles({
				columns: 6,
				rows: 4,
				delay: "(cell.x + cell.y) / 8.0",
				body: `vec2 d = mod(cell.x + cell.y, 2.0) < 1.0 ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
	vec2 a = g + d * easeInOut(t), b = a - d;
	c = inside(a) ? from((cell + a) / grid) : to((cell + b) / grid);`,
			}),
		],
		"grid-shuffle": [
			"Grid Shuffle",
			1.2,
			"scramble tiles puzzle mix",
			tiles({
				columns: 5,
				rows: 3,
				delay: "0.0",
				stagger: 0,
				body: `float f = floor(p * 9.0);
	bool busy = f > 0.0 && f < 8.0;
	vec2 other = floor(vec2(hash(cell + f * 5.0), hash(cell + f * 5.0 + 9.0)) * grid);
	vec2 at_ = busy ? (other + g) / grid : uv;
	float m = busy ? step(hash(cell + f + 2.0), f / 8.0) : step(0.5, p);
	c = mix(from(at_), to(at_), m);`,
			}),
		],
		"tile-expand": [
			"Tile Expand",
			1.2,
			"squares grow appear mosaic",
			tiles({
				columns: 8,
				rows: 5,
				delay: "hash(cell)",
				body: `float s = easeInOut(t);
	vec2 b = (g - 0.5) / max(s, 0.0001) + 0.5;
	c = t > 0.0 && inside(b) ? to((cell + b) / grid) : from(uv);`,
			}),
		],
		"puzzle-pieces": [
			"Puzzle Pieces",
			1.4,
			"jigsaw tabs fit",
			moving(
				`vec2 grid = vec2(6.0, 4.0), v = uv * grid, cell = floor(v), g = fract(v);
	// Round tabs lend their spot to the neighbouring piece.
	if (length(g - vec2(0.93, 0.5)) < 0.17) cell.x += hash(cell) < 0.5 || cell.x > 4.5 ? 0.0 : 1.0;
	else if (length(g - vec2(0.5, 0.93)) < 0.17) cell.y += hash(cell + 2.0) < 0.5 || cell.y > 2.5 ? 0.0 : 1.0;
	float t = ramp(hash(cell + 6.0) * 0.7, hash(cell + 6.0) * 0.7 + 0.3, p);
	float lift = sin(t * PI);
	vec2 mid = (cell + 0.5) / grid, at = mid + (uv - mid) / (1.0 + lift * 0.3);
	vec3 c = t < 0.5 ? from(at) : to(at);
	return c * (1.0 + lift * 0.35);`,
			),
		],
		"center-cut": [
			"Center Cut",
			1,
			"middle strip slide out",
			moving(
				`float y = abs(uv.y - 0.5), mid = step(y, 0.1667);
	float t = mid > 0.5 ? easeInOut(ramp(0.0, 0.55, p)) : easeInOut(ramp(0.4, 1.0, p));
	vec2 d = mid > 0.5 ? vec2(1.0, 0.0) : vec2(0.0, sign(uv.y - 0.5) * 0.36);
	vec2 a = uv - d * t;
	bool gone = mid > 0.5 ? !inside(a) : y < 0.1667 + 0.36 * t;
	return p >= 1.0 || (gone && t > 0.0) ? to(uv) : from(a);`,
			),
		],
		"cross-cut": [
			"Cross Cut",
			1,
			"quarters four corners plus",
			moving(
				`float e = easeInOut(p);
	vec2 s = sign(uv - 0.5);
	vec2 a = uv - s * e * 0.5;
	bool held = all(greaterThan((a - 0.5) * s, vec2(0.0)));
	return p < 1.0 && held ? from(a) : to(unsq(q * (1.0 + 0.2 * (1.0 - e)))) * (0.6 + 0.4 * e);`,
			),
		],
		"triangle-split": [
			"Triangle Split",
			0.6,
			"four triangles corners x",
			moving(
				`float e = easeInOut(p);
	vec2 v = uv - 0.5;
	vec2 d = abs(v.x) > abs(v.y) ? vec2(sign(v.x), 0.0) : vec2(0.0, sign(v.y));
	vec2 a = v - d * e * 0.5;
	bool held = dot(a, d) > 0.0 && dot(a, d) >= abs(d.x != 0.0 ? a.y : a.x);
	return p < 1.0 && (held || p <= 0.0) ? from(a + 0.5) : to(uv) * (0.6 + 0.4 * e);`,
			),
		],
		"geometric-split": [
			"Geometric Split",
			0.5,
			"shards polygons slices angular",
			moving(
				`float part = step(0.0, q.x * 0.5 + q.y - 0.06) + 2.0 * step(0.0, q.x - q.y * 0.45 + 0.12);
	float t = easeInOut(ramp(part * 0.09, part * 0.09 + 0.73, p));
	vec2 d = part < 0.5 ? vec2(-1.0, 0.0) : part < 1.5 ? vec2(0.0, 1.0) : part < 2.5 ? vec2(0.0, -1.0) : vec2(1.0, 0.0);
	vec2 a = uv - d * t;
	return inside(a) ? from(a) : to(a + d);`,
			),
		],
		"square-split": [
			"Square Split",
			0.5,
			"nested frames concentric boxes",
			moving(
				`float r = max(abs(uv.x - 0.5), abs(uv.y - 0.5)) * 2.0, id = min(floor(r * 5.0), 4.0);
	float t = easeInOut(ramp(id * 0.09, id * 0.09 + 0.64, p));
	float way = (mod(id, 2.0) * 2.0 - 1.0) * PI * 0.5;
	return t < 0.5 ? from(turn(t * way) * (uv - 0.5) + 0.5) : to(turn((t - 1.0) * way) * (uv - 0.5) + 0.5);`,
			),
		],
		zipper: [
			"Zipper",
			1,
			"zip teeth jacket open",
			moving(
				`float head = mix(1.15, -1.6, p);
	float gap = max(0.0, uv.y - head) * 0.42 * aspect();
	gap = p <= 0.0 ? 0.0 : gap;
	float x = abs(q.x), tooth = step(0.5, fract(uv.y * 26.0 + step(0.0, q.x) * 0.5));
	if (p >= 1.0 || x < gap) return to(uv);
	float shown_ = smoothstep(0.0, 0.08, p) * smoothstep(1.0, 0.85, p);
	float pull = box(q - vec2(0.0, head - 0.5 - 0.03), vec2(0.025, 0.04)) - 0.01;
	if (pull < 0.0 && shown_ > 0.0) return vec3(0.95, 0.78, 0.25);
	if (x < gap + (0.008 + 0.016 * tooth) * shown_) return vec3(0.75, 0.6, 0.2) + tooth * 0.2;
	return from(unsq(vec2(q.x - sign(q.x) * gap, q.y))) * (1.0 - 0.35 * exp(-(x - gap) * 30.0) * shown_);`,
			),
		],
		"glass-shatter": [
			"Glass Shatter",
			1.2,
			"broken pieces smash crack shards",
			shatter({
				shard:
					"floor(vec2(atan(q.y, q.x) * 2.2 + floor(length(q) * 4.0 + 0.6) * 1.7, length(q) * 4.0 + 0.6 + sin(atan(q.y, q.x) * 7.0) * 0.2))",
			}),
		],
		"break-apart": [
			"Break Apart",
			1.2,
			"pieces fall blocks crumble collapse",
			shatter({ shard: "floor(uv * vec2(9.0, 6.0))" }),
		],
	},
});
