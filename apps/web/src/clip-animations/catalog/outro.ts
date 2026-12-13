import {
	badge,
	moving,
	paint,
	reveal,
	shape,
} from "@/transitions/shaders/builders";
import {
	cut,
	enter,
	over,
	pass,
	pieces,
	play,
	print,
	rewind,
	slide,
} from "../looks";
import type { AnimationCatalog } from "./define";

/** Animations that only close a clip, or close it differently. */
export const OUTRO_ANIMATIONS: AnimationCatalog = {
	basic: {
		blink: [
			"Blink",
			0.25,
			over(`c = mix(from(uv), c, p >= 1.0 ? 1.0 : step(0.5, fract(p * 4.0)));`),
		],
		"blink-exit": ["Blink Exit", 2, cut("blink", 0.4)],
		"faded-exit": [
			"Faded Exit",
			3,
			over(
				`c = mix(c, grey(c) * 1.15, smoothstep(0.0, 0.6, r)); c = mix(from(uv), c, smoothstep(0.0, 0.6, p));`,
			),
		],
		"fading-tint": [
			"Fading Tint",
			3,
			over(
				`c = mix(c, mix(vec3(0.16, 0.1, 0.3), vec3(1.0, 0.78, 0.5), luma(c)), smoothstep(0.0, 0.5, r)); c = mix(from(uv), c, smoothstep(0.0, 0.5, p));`,
			),
		],
		"flicker-off": [
			"Flicker Off",
			2,
			over(
				`c = mix(c, from(uv), r <= 0.0 ? 0.0 : max(step(hash(floor(r * 12.0) + 11.0), r), step(0.9, r)));`,
			),
		],
	},
	blur: {
		focus: ["Focus", 0.833, cut("focus-zoom", 0.4)],
		"block-blur": ["Block Blur", 1.53, cut("square-blur", 0.4)],
		"blur-shutter": [
			"Blur Shutter",
			2,
			over(`float slat = abs(fract(uv.y * 6.0) - 0.5) * 2.0;
	c = mix(from(uv), smear(uv, vec2(0.0, 0.35 * r), 1.0), p >= 1.0 ? 1.0 : smoothstep(-0.05, 0.05, p * 1.15 - slat));`),
		],
		smear: [
			"Smear",
			1.03,
			over(`float streak = noise(vec2(uv.y * 30.0, uv.x * 2.0)), held = floor(uv.x * 3.0) / 3.0 + 0.1;
	c = to(vec2(mix(uv.x, held, smoothstep(0.0, 0.7, r) * (0.6 + 0.4 * streak)), uv.y + r * r * 0.1));
	c = mix(from(uv), c, p >= 1.0 ? 1.0 : smoothstep(-0.1, 0.1, p * 1.2 - 0.1 - streak));`),
		],
	},
	camera: {
		"swing-up": [
			"Swing Up",
			0.5,
			enter(
				`vec2 hinge = vec2(0.0, 1.3); q = turn(1.6 * r) * (q - hinge) + hinge;`,
				{ ease: "easeInOut(p)" },
			),
		],
		"swing-up-ii": [
			"Swing Up II",
			0.5,
			enter(
				`vec2 hinge = vec2(0.0, 1.3); q = turn(-1.6 * r) * (q - hinge) + hinge;`,
				{ ease: "easeInOut(p)" },
			),
		],
		"zoom-in": [
			"Zoom In",
			0.5,
			enter(`q /= 1.0 + 3.0 * r; shown = ramp(0.0, 0.6, p);`, {
				ease: "1.0 - pow(1.0 - p, 2.0)",
			}),
		],
		"zoom-out": [
			"Zoom Out",
			0.5,
			enter(`q /= max(e, 0.001); shown = ramp(0.0, 0.3, p);`, {
				ease: "easeInOut(p)",
			}),
		],
		"slight-zoom-in": [
			"Slight Zoom In",
			0.5,
			enter(`q /= 1.0 + 0.25 * r; shown = ramp(0.0, 0.7, p);`),
		],
		"crisscross-shake": [
			"Crisscross Shake",
			0.533,
			enter(
				`float n = floor(p * 14.0); q = q / (1.0 + 0.2 * r) + vec2(mod(n, 2.0) * 2.0 - 1.0, mod(floor(n * 0.5), 2.0) * 2.0 - 1.0) * 0.11 * r;`,
				{ isFull: true, ease: "p" },
			),
		],
		"x-shake": [
			"X Shake",
			0.466,
			enter(
				`q = turn(0.28 * r * sin(p * 24.0)) * q / (1.0 + 0.5 * r * abs(cos(p * 24.0)) + 0.2 * r);`,
				{ isFull: true, ease: "p" },
			),
		],
		"shake-zoom": ["Shake Zoom", 0.5, cut("zoom-shake", 0.5)],
		"spin-out": [
			"Spin Out",
			2,
			enter(
				`q = turn(PI * 1.5 * r) * q / (1.0 + 2.0 * r); shown = ramp(0.0, 0.3, p);`,
				{ shutter: 0.08 },
			),
		],
		pulse: ["Pulse", 0.8, cut("heartbeat", 0.48)],
		"gentle-twist-out": [
			"Gentle Twist Out",
			2,
			slide(0.3, -0.15, `q = turn(0.5 * r) * q; shown = ramp(0.0, 0.6, p);`),
		],
		"tremor-wave-iii": [
			"Tremor Wave III",
			0.733,
			enter(
				`float l = length(q); q /= 1.0 + 0.5 * r * sin(l * 9.0 - p * 22.0); shown = ramp(0.0, 0.1, p);`,
				{ isFull: true, ease: "p" },
			),
		],
		"frame-shudder": [
			"Frame Shudder",
			2.96,
			enter(
				`float n = floor(p * 12.0); q = q / (1.0 + 0.35 * r * hash(n)) + vec2(0.0, step(0.6, hash(n + 5.0)) * 0.5 * r); shown = ramp(0.0, 0.15, p);`,
				{ isFull: true, ease: "p" },
			),
		],
		"accelerating-zoom": [
			"Accelerating Zoom",
			1,
			enter(`q /= 1.0 + 9.0 * r * r * r; shown = ramp(0.0, 0.15, p);`, {
				isFull: true,
				ease: "p",
				shutter: 0.12,
			}),
		],
		"time-ramp": [
			"Time Ramp",
			1.21,
			enter(
				`q.x += 2.4 * r * r; q /= 1.0 + 0.4 * r; shown = ramp(0.0, 0.12, p);`,
				{
					isFull: true,
					shutter: 0.18,
					ease: "(p < 0.6 ? 0.35 * easeOut(p / 0.6) : 0.35 + 0.65 * easeInOut((p - 0.6) / 0.4))",
				},
			),
		],
		"buzz-away": [
			"Buzz Away",
			1.42,
			enter(`q = (q + tremor(p * 45.0) * 0.12 * r) / max(1.0 - r, 0.001);`, {
				ease: "p",
			}),
		],
		"punch-out": [
			"Punch Out",
			2,
			enter(
				`q /= (1.0 + 0.35 * sin(ramp(0.55, 1.0, p) * PI)) * max(easeOut(ramp(0.0, 0.6, p)), 0.001);`,
				{ ease: "p", shutter: 0.1 },
			),
		],
	},
	distortion: {
		"smash-ripple": [
			"Smash Ripple",
			1.366,
			over(`float hit = ramp(0.25, 1.0, p), l = length(q);
	float w = sin(l * 30.0 - hit * 26.0) * 0.07 * (1.0 - hit) * smoothstep(0.0, 0.3, hit * 1.8 - l) * step(0.25, p);
	vec2 v = q / (1.0 + 2.5 * (1.0 - ramp(0.0, 0.25, p))) + normalize(q + 0.0001) * w;
	c = mix(from(uv), to(unsq(v)), ramp(0.0, 0.2, p));`),
		],
		"space-warp": ["Space Warp", 0.93, cut("speed-tunnel", 0.45)],
		"wormhole-exit": [
			"Wormhole Exit",
			1.03,
			enter(
				`float l = length(q); q = turn(-7.0 * r * exp(-l * 2.0)) * q / (1.0 + 4.0 * r); shown = ramp(0.0, 0.4, p);`,
				{ isFull: true, ease: "easeInOut(p)" },
			),
		],
		"black-hole": ["Black Hole", 0.733, cut("absorb")],
		waterdrop: ["Waterdrop", 1.2, cut("water-drop")],
		"90s-fisheye": ["90s Fisheye", 2, cut("fisheye-2", 0.5)],
		"twisted-mind": ["Twisted Mind", 2, cut("swirl", 0.4)],
		"water-ripples-vanish": ["Water Ripples Vanish", 0.5, cut("ripple")],
		crumple: [
			"Crumple",
			2,
			play(
				moving(`if (p >= 1.0) return to(uv);
	float r = 1.0 - easeInOut(ramp(0.25, 1.0, p)), gone = 1.0 - easeOut(ramp(0.0, 0.25, p)), size = mix(1.0, 0.2, r);
	vec2 v = turn(2.5 * gone + 0.6 * r) * (q - vec2(0.0, -1.1 * gone)) / size;
	vec2 half_ = vec2(0.5 * aspect(), 0.5), g = v * 5.0;
	float fold = abs(noise(g) - noise(g + 3.7)) + 0.5 * abs(noise(g * 2.3 + 9.0) - 0.5);
	float flat_ = box(v, half_), ball = length(v) - 0.75 - 0.2 * noise(g * 0.7);
	if (mix(flat_, ball, smoothstep(0.0, 0.8, r)) > 0.0) return from(uv);
	vec2 crease = vec2(noise(g + 20.0), noise(g + 50.0)) - 0.5;
	float round_ = sqrt(max(1.0 - dot(v, v), 0.1));
	return to(unsq(v + crease * 0.7 * r)) * mix(1.0, (0.65 + 1.3 * fold) * round_, smoothstep(0.0, 0.5, r));`),
			),
		],
		crystallize: [
			"Crystallize",
			2,
			over(`vec2 g = q * 9.0, best = vec2(0.0);
	float near = 9.0;
	for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) {
		vec2 cell = floor(g) + vec2(float(x), float(y)), at = cell + vec2(hash(cell), hash(cell + 7.0));
		if (distance(g, at) < near) { near = distance(g, at); best = at; }
	}
	float id = hash(floor(best * 50.0));
	c = mix(c, to(unsq(best / 9.0)) * (0.8 + 0.5 * id) + 0.12 * vec3(0.5, 0.8, 1.0), smoothstep(0.0, 0.3, r));
	c = mix(from(uv), c, p >= 1.0 ? 1.0 : step(id * 0.95, p * 1.6));`),
		],
		"psychedelic-flow": [
			"Psychedelic Flow",
			1.5,
			over(`float n = fbm(q * 2.5 + p * 2.0);
	vec3 seen = to(uv + (vec2(n, fbm(q * 2.5 + 8.0)) - 0.45) * 0.3 * r);
	c = mix(seen, grey(seen) * 0.6 + rainbow(n * 2.0 + p) * 0.6, smoothstep(0.0, 0.5, r));
	c = mix(from(uv), c, ramp(0.0, 0.35, p));`),
		],
		"lens-sway": [
			"Lens Sway",
			1,
			over(`float on = smoothstep(0.0, 0.2, r), size = 0.32 * on;
	vec2 mid = vec2(sin(p * 9.0) * 0.5, cos(p * 7.0) * 0.18) * on, v = q - mid;
	float l = length(v);
	vec3 lens = to(unsq(mid + v * (0.45 + 0.5 * l * l / max(size * size, 0.001))));
	c = mix(c * (1.0 - 0.3 * on), lens, smoothstep(0.02, 0.0, l - size + 0.02) * on);
	c = mix(from(uv), c, ramp(0.0, 0.3, p));`),
		],
	},
	effects: {
		"flowing-gold": ["Flowing Gold", 1.133, cut("gold-dust")],
		"burn-out": ["Burn Out", 2.96, cut("burn")],
		"smoke-bomb": ["Smoke Bomb", 0.9, cut("smoke-screen", 0.45)],
		"ember-fade": [
			"Ember Fade",
			2,
			play(
				reveal("0.5 * (1.0 - uv.y) + 0.5 * fbm(q * 5.0)", {
					width: 0.06,
					edge: `c = mix(c, vec3(0.9, 0.25, 0.03) * (0.4 + noise(q * 40.0)), smoothstep(0.1, 0.8, rim));
	vec2 g = q * 30.0 + vec2(0.0, p * 14.0);
	c = screen(c, vec3(1.0, 0.5, 0.1) * step(0.94, hash(floor(g))) * smoothstep(0.4, 0.0, length(fract(g) - 0.5)) * (1.0 - p) * ramp(0.0, 0.2, p));`,
				}),
			),
		],
		"blood-stain": [
			"Blood Stain",
			1,
			over(`float m = smoothstep(0.06, -0.06, fbm(q * 3.0) * 0.8 + length(q) * 0.45 - r * 1.7 + 0.15) * step(0.001, r);
	c = mix(c, c * vec3(0.8, 0.05, 0.06) + vec3(0.2, 0.0, 0.0), m);
	c = mix(c, from(uv), ramp(0.75, 1.0, r));`),
		],
		"drift-apart": [
			"Drift Apart",
			2,
			play(
				moving(
					`if (p >= 1.0) return to(uv);
	float t = ramp(0.45 * uv.x, 0.45 * uv.x + 0.55, p), r = 1.0 - t;
	vec2 at = uv - vec2(0.35, 0.22 + 0.2 * fbm(q * 4.0)) * r * r;
	return mix(from(uv), to(at), step(hash(floor(at * u_resolution / 3.0)), t * 1.3 - 0.15) * ramp(0.0, 0.3, t));`,
					{ samples: 8 },
				),
			),
		],
	},
	fun: {
		"2025": [
			"2025",
			1,
			play(
				paint(`vec2 v = q / (0.3 * easeOut(ramp(0.0, 0.25, p)) + pow(ramp(0.35, 1.0, p), 3.0) * 5.0 + 0.001);
	float d = min(min(digit(v + vec2(1.2, 0.0), 91), digit(v + vec2(0.4, 0.0), 63)), min(digit(v - vec2(0.4, 0.0), 91), digit(v - vec2(1.2, 0.0), 109)));
	c = mix(from(uv), to(uv), max(smoothstep(0.02, -0.02, d), ramp(0.6, 0.95, p)));`),
			),
		],
		"sticky-note": [
			"Sticky Note",
			0.8,
			print(
				`float fall = 1.0 - bounce(ramp(0.0, 0.5, p)); q = turn(0.18 * r) * (q - vec2(0.0, fall * 1.4)) / (1.0 - 0.5 * r);`,
				{
					paper: "vec3(1.0, 0.87, 0.3)",
					border: 0.11,
					ease: "easeInOut(ramp(0.55, 1.0, p))",
				},
			),
		],
		"heart-envelope": [
			"Heart Envelope",
			1.1,
			play(
				moving(`float o = easeIn(ramp(0.4, 1.0, p)) * 1.25, rise = 1.0 - easeOut(ramp(0.0, 0.3, p)), fold = abs(q.x) / aspect();
	vec3 c = p < 0.4 ? from(uv) : to(uv);
	if (p >= 1.0 || rise >= 1.0) return c;
	vec2 v = q + vec2(0.0, rise * 1.1), up = v - vec2(0.0, o), down = v + vec2(0.0, o);
	if (down.y <= fold && down.y > -0.55) c = vec3(0.93, 0.83, 0.72) * (0.88 + 0.12 * smoothstep(0.0, 0.02, abs(down.y + fold)));
	if (up.y > fold && up.y < 0.55) c = vec3(0.98, 0.9, 0.8) * (0.8 + 0.2 * smoothstep(0.0, 0.03, up.y - fold));
	if (heart((up - vec2(0.0, 0.03)) / 0.2) < 0.0) c = vec3(0.9, 0.12, 0.25);
	return c;`),
			),
		],
		"patched-dollar": [
			"Patched Dollar",
			1,
			over(`vec2 cell = floor(q * 5.0), g = abs(fract(q * 5.0) - 0.5);
	c = mix(c, banknote(uv), step(hash(cell + 2.0), ramp(0.0, 0.5, r)) * step(0.001, r));
	c = mix(c, vec3(0.95), step(0.47, max(g.x, g.y)) * ramp(0.0, 0.3, r));
	c = mix(from(uv), c, step(hash(cell + 9.0), p * 2.5));`),
		],
		"cash-out": [
			"Cash Out",
			1.67,
			over(`c = mix(c, banknote(uv), smoothstep(0.0, 0.3, r));
	float sheet = floor((uv.x + 0.06 * sin(uv.y * 9.0 + p * 8.0) * r) * 6.0);
	c = mix(from(uv), c, p >= 1.0 ? 1.0 : step(uv.y, 1.35 * p - 0.35 * hash(sheet) * r));`),
		],
		"crossed-scribble": [
			"Crossed Scribble",
			2,
			play(
				paint(`float t = 1.0 - p, d = 9.0;
	for (int n = 0; n < 2; n++) {
		float s = n == 0 ? 1.0 : -1.0, go = ramp(float(n) * 0.25, float(n) * 0.25 + 0.25, t);
		vec2 a = vec2(-0.55 * s, 0.42);
		if (go > 0.0) d = min(d, segment(q + (noise(q * 9.0) - 0.5) * 0.04, a, mix(a, -a, go)));
	}
	c = mix(to(uv), vec3(0.9, 0.1, 0.12), smoothstep(0.035, 0.028, d));
	c = mix(from(uv), c, ramp(0.0, 0.35, p));`),
			),
		],
		"clone-and-teleport": [
			"Clone & Teleport",
			1.67,
			over(`float n = ramp(0.0, 0.5, r), gone = ramp(0.5, 1.0, r);
	if (n > 0.0) c = (to(uv + vec2(0.28 * n, 0.0)) + c + to(uv - vec2(0.28 * n, 0.0))) / 3.0;
	c = mix(from(uv), c + vec3(0.2, 0.6, 1.0) * gone, step(gone, hash(floor(uv.y * 60.0)) * 0.95 + 0.04));`),
		],
		"shutdown-menu": [
			"Shutdown Menu",
			2,
			pass(
				badge(`float ring = max(abs(length(v) - 0.42) - 0.07, -box(v - vec2(0.0, 0.45), vec2(0.16, 0.2)));
	float icon = min(ring, box(v - vec2(0.0, 0.35), vec2(0.06, 0.24)));
	art = vec4(mix(vec3(0.85, 0.15, 0.15), vec3(1.0), smoothstep(0.02, -0.02, icon)), smoothstep(0.02, -0.02, length(v) - 0.9));
	art.rgb = mix(art.rgb, vec3(0.04), ramp(0.5, 0.62, p));
	art.a = max(art.a, ramp(0.5, 0.62, p));`),
			),
		],
		"newspaper-collage-ii": [
			"Newspaper Collage II",
			1.5,
			pieces(
				6,
				4,
				"(cell.x + cell.y) / 8.0",
				`v.y -= 1.1 * r; v = turn((hash(cell + 4.0) - 0.5) * r) * v;`,
				{
					light: `c = mix(newsprint((cell + v + 0.5) / grid), c, smoothstep(0.75, 1.0, p));`,
				},
			),
		],
		"newspaper-shrink": [
			"Newspaper Shrink",
			1.93,
			print(`q = turn(-7.0 * r) * q / max(1.0 - r, 0.02);`, {
				paper: "vec3(0.85, 0.82, 0.74)",
				ease: "easeOut(p)",
				picture: "newsprint(at)",
			}),
		],
		"poster-flies-out": [
			"Poster Flies Out",
			2,
			print(
				`q = turn(0.9 * r) * (q - vec2(1.5 * r * aspect(), 0.8 * r)) / (1.0 - 0.35 * r);`,
				{ paper: "vec3(0.93, 0.9, 0.82)", border: 0.035 },
			),
		],
		"swipe-select": [
			"Swipe Select",
			3,
			over(`float hit = step(uv.x, r * 1.6 - 0.05), row = step(abs(fract(uv.y * 5.0) - 0.5), 0.42);
	c = mix(c, vec3(0.2, 0.5, 1.0), 0.6 * hit * row * step(0.001, r));
	c = mix(c, from(uv), ramp(0.75, 1.0, r));`),
		],
		"heart-collision": [
			"Heart Collision",
			2.3,
			over(`float meet = easeInOut(ramp(0.0, 0.4, r)), size = 0.3 + pow(ramp(0.4, 0.9, r), 2.0) * 4.0, x = (1.0 - meet) * 0.7 * aspect() + 0.1;
	float d = min(heart((q - vec2(x, 0.0)) / size), heart((q + vec2(x, 0.0)) / size));
	c = mix(c, mix(vec3(1.0, 0.2, 0.4), vec3(0.85, 0.08, 0.3), uv.y), smoothstep(0.02, -0.02, d) * step(0.001, r));
	c = mix(c, from(uv), ramp(0.85, 1.0, r));`),
		],
		"love-scrapbook": [
			"Love Scrapbook",
			2.03,
			print(
				`q = turn(-0.16 * r) * (q + vec2(0.0, 1.6 * easeIn(1.0 - ramp(0.0, 0.45, p)))) / (1.0 - 0.5 * r);`,
				{
					paper:
						"mix(vec3(1.0, 0.78, 0.84), vec3(0.9, 0.25, 0.45), step(heart((fract(q * 9.0) - 0.5) * 1.6), 0.0))",
					border: 0.12,
					ease: "easeInOut(ramp(0.5, 1.0, p))",
				},
			),
		],
		"close-up-error": [
			"Close-Up Error",
			2,
			pass(
				badge(`vec2 w = v + vec2(0.0, 0.12);
	float mark = min(segment(w, vec2(-0.16), vec2(0.16)), segment(w, vec2(-0.16, 0.16), vec2(0.16, -0.16))) - 0.05;
	art = vec4(v.y > 0.4 ? vec3(0.05, 0.15, 0.65) : vec3(0.78), smoothstep(0.01, -0.01, box(v, vec2(1.05, 0.65))));
	art.rgb = mix(art.rgb, vec3(0.85, 0.1, 0.1), smoothstep(0.01, -0.01, length(w) - 0.34));
	art.rgb = mix(art.rgb, vec3(1.0), smoothstep(0.01, -0.01, mark));
	art.rgb = mix(art.rgb, vec3(0.85, 0.1, 0.1), ramp(0.5, 0.6, p));
	art.a = max(art.a, ramp(0.5, 0.6, p));`),
			),
		],
		"magic-pop-up": [
			"Magic Pop-Up",
			0.6,
			print(
				`q /= max(overshoot(ramp(0.0, 0.45, p)) * (1.0 - 0.5 * r), 0.001);`,
				{
					paper: "(q.y > 0.5 ? vec3(0.45, 0.3, 0.95) : vec3(0.96))",
					border: 0.07,
					ease: "easeInOut(ramp(0.5, 1.0, p))",
				},
			),
		],
		"shrinking-card": [
			"Shrinking Card",
			1.9,
			print(`q /= max(easeInOut(p), 0.001);`, { border: 0.04, ease: "p" }),
		],
		"grid-paper": [
			"Grid Paper",
			2,
			over(`vec2 g = abs(fract(q * 14.0) - 0.5), dx = vec2(0.003, 0.0), dy = vec2(0.0, 0.004);
	vec3 paper = mix(vec3(0.95, 0.96, 0.98), vec3(0.45, 0.65, 0.9), smoothstep(0.46, 0.49, max(g.x, g.y)));
	float lines = length(vec2(luma(to(uv + dx)) - luma(to(uv - dx)), luma(to(uv + dy)) - luma(to(uv - dy))));
	c = mix(c, mix(paper, vec3(0.12, 0.2, 0.45), clamp(lines * 5.0, 0.0, 1.0)), smoothstep(0.0, 0.4, r));
	c = mix(from(uv), c, ramp(0.0, 0.25, p));`),
		],
		"flickering-card": [
			"Flickering Card",
			1,
			print(`q /= 1.0 - 0.4 * r;`, {
				border: 0.03,
				ease: "easeInOut(ramp(0.3, 1.0, p))",
				picture: "mix(to(at), vec3(1.0), 0.8 * step(0.5, fract(p * 8.0)))",
			}),
		],
		"magic-show": ["Magic Show", 2, cut("star-burst", 0.4)],
	},
	glitch: {
		"chroma-wave": [
			"Chroma Wave",
			0.767,
			over(
				`float w = sin(uv.y * 14.0 + p * 16.0) * 0.07 * r; c = vec3(to(uv + vec2(w, 0.0)).r, c.g, to(uv - vec2(w, 0.0)).b); c = mix(from(uv), c, ramp(0.0, 0.35, p));`,
			),
		],
		"noise-drag": [
			"Noise Drag",
			1,
			enter(
				`q.x += r * r * (hash(floor(uv.y * u_resolution.y / 4.0)) - 0.2) * 1.6; shown = ramp(0.0, 0.2, p);`,
				{ light: `c += (hash(uv * 91.0 + p) - 0.5) * 0.6 * r;` },
			),
		],
		"noise-fade": [
			"Noise Fade",
			1.8,
			play(reveal("hash(floor(uv * u_resolution / 3.0))", { width: 0.05 })),
		],
		"no-signal-ii": ["No Signal II", 2, cut("tv-fail", 0.4)],
		"old-tv": ["Old TV", 1.6, cut("tv-scrub", 0.5)],
		"glitch-tear": [
			"Glitch Tear",
			2,
			enter(
				`float row = floor(uv.y * 14.0 + hash(floor(p * 10.0)) * 3.0); q.x += (hash(row + floor(p * 10.0)) - 0.5) * 1.8 * r * r; shown = ramp(0.0, 0.12, p);`,
				{
					ease: "p",
					shutter: 0.01,
					light: `c = vec3(to(at + vec2(0.04 * r, 0.0)).r, c.g, to(at - vec2(0.04 * r, 0.0)).b);`,
				},
			),
		],
		"tv-off": ["TV Off", 1, cut("crt-off", 0.5)],
		"pixel-tide": [
			"Pixel Tide",
			2,
			over(`vec2 cell = floor(uv * vec2(48.0, 27.0)) / vec2(48.0, 27.0);
	float tide = p * 1.5 - 0.2 - cell.y + 0.09 * sin(cell.x * 12.0 + p * 10.0) + 0.07 * hash(cell);
	c = p >= 1.0 ? c : mix(from(uv), mix(to(cell), c, smoothstep(0.05, 0.2, tide)), step(0.0, tide));
	c += vec3(0.1, 0.5, 0.7) * smoothstep(0.08, 0.0, abs(tide)) * r;`),
		],
		"pixel-explosion": [
			"Pixel Explosion",
			2,
			play(
				moving(
					`if (p >= 1.0) return to(uv);
	float r = 1.0 - p;
	vec2 grid = vec2(40.0, 22.0), at = uv, landed = uv;
	for (int n = 0; n < 5; n++) {
		at = landed;
		vec2 id = floor(at * grid), mid = (id + 0.5) / grid - 0.5;
		landed = uv - (mid * (1.5 + 2.0 * hash(id)) + (vec2(hash(id + 1.0), hash(id + 2.0)) - 0.5) * 0.5) * r * r * 1.6;
	}
	bool held = distance(floor(at * grid), floor(landed * grid)) < 0.5 && inside(landed);
	return held ? mix(to(landed), to((floor(landed * grid) + 0.5) / grid), ramp(0.0, 0.2, r)) : from(uv);`,
					{ samples: 6 },
				),
			),
		],
		"power-off": ["Power Off", 2, cut("power-cut", 0.4)],
		"vhs-split": ["VHS Split", 2, cut("vhs", 0.4)],
		"horror-exit": [
			"Horror Exit",
			2,
			enter(
				`q = turn(0.06 * sin(p * 40.0) * r) * q / (1.0 + 0.5 * r * step(0.5, hash(floor(p * 9.0)))); shown = ramp(0.0, 0.15, p);`,
				{
					isFull: true,
					ease: "p",
					shutter: 0.02,
					light: `c = mix(c, grey(c) * vec3(0.9, 0.15, 0.12), smoothstep(0.1, 0.7, r));
	c = mix(c, 1.0 - c, step(0.8, hash(floor(p * 14.0) + 3.0)) * step(0.1, r));
	c *= 1.0 - smoothstep(0.55, 1.0, r) * smoothstep(0.1, 0.5, length(q));`,
				},
			),
		],
		"glitch-vanish": ["Glitch Vanish", 1.21, cut("color-glitch", 0.45)],
		"glitch-dissolve": ["Glitch Dissolve", 2, cut("data-crush", 0.2)],
		"glitch-to-black": [
			"Glitch to Black",
			1,
			over(`float n = floor(p * 16.0), row = floor(uv.y * 20.0);
	c = to(uv + vec2((hash(row + n) - 0.5) * 0.3 * r * step(0.6, hash(row + n * 3.0)), 0.0));
	c *= 1.0 - max(step(hash(n + 2.0), r * 1.2 - 0.2), step(0.92, r));`),
		],
		"spin-screen-off": [
			"Spin Screen Off",
			1.72,
			enter(
				`q = turn(PI * r) * q; q.y /= max(ramp(0.25, 0.9, p), 0.006); q.x /= max(ramp(0.0, 0.3, p), 0.001);`,
				{ ease: "p", light: `c += r * 0.8;` },
			),
		],
		"noise-crack": [
			"Noise Crack",
			1,
			play(
				reveal("abs(fbm(q * 3.0) - 0.5) * 1.7 + 0.6 * abs(uv.x - 0.5)", {
					width: 0.03,
					edge: `float grain = hash(floor(uv * u_resolution / 2.0) + floor(p * 20.0)); c = mix(c, vec3(grain), smoothstep(0.0, 0.5, rim));`,
				}),
			),
		],
		"tv-beam-ii": [
			"TV Beam II",
			2,
			over(`float d = abs(q.y) - mix(0.004, 0.52, easeIn(ramp(0.2, 1.0, p)));
	c = mix(from(uv), c + r * r, p >= 1.0 ? 1.0 : fill(d));
	c = screen(c, vec3(0.7, 0.9, 1.0) * exp(-abs(d) * 30.0) * (1.0 - smoothstep(0.8, 1.0, p)) * step(abs(q.x), ramp(0.0, 0.2, p) * aspect()));`),
		],
		"tv-shutdown": [
			"TV Shutdown",
			2,
			enter(
				`q /= vec2(max(ramp(0.0, 0.5, p), 0.002), max(ramp(0.3, 1.0, p), 0.006));`,
				{ ease: "p", light: `c = mix(c, vec3(1.0), smoothstep(0.1, 0.7, r));` },
			),
		],
		"tv-glitch": ["TV Glitch", 2, cut("channel-change", 0.35)],
		"tv-screen-off": [
			"TV Screen Off",
			0.54,
			over(`float l = length(q * vec2(0.7, 1.0)), on = smoothstep(0.0, 0.3, r);
	c = mix(c, grey(c) * vec3(0.7, 0.85, 1.1) * (0.8 + 0.2 * sin(uv.y * u_resolution.y * 1.2)), on);
	c *= p >= 1.0 ? 1.0 : smoothstep(0.08, -0.08, l - 1.05 * easeInOut(p));
	c += vec3(0.8, 0.9, 1.0) * exp(-l * 30.0) * smoothstep(1.0, 0.9, r) * smoothstep(0.4, 0.8, r);`),
		],
		"matrix-fade": ["Matrix Fade", 1, cut("pixel-fade")],
		"pink-glitch": ["Pink Glitch", 1.5, cut("magenta-glitch", 0.4)],
	},
	light: {
		"lumin-flash": ["Lumin Flash", 0.8, cut("flashbulb", 0.5)],
		"lumin-matrix": [
			"Lumin Matrix",
			1.133,
			play(
				reveal("hash(floor(uv * vec2(16.0, 9.0)) + 3.0)", {
					width: 0.16,
					edge: `c += vec3(0.45, 0.8, 1.0) * rim;`,
				}),
			),
		],
		scan: ["Scan", 0.633, cut("light-scan")],
		"exposure-burst": ["Exposure Burst", 0.5, cut("light-burst", 0.5)],
		"flash-out": ["Flash Out", 1, cut("white-flash", 0.5)],
		"screen-flicker": ["Screen Flicker", 0.833, cut("strobe", 0.5)],
		"homing-light": [
			"Homing Light",
			2,
			play(
				paint(`float size = easeInOut(ramp(0.2, 1.0, p)) * 1.15, away = 1.0 - ramp(0.0, 0.2, p), l = length(q - vec2(0.8, 0.4) * away);
	c = mix(from(uv), to(uv), p >= 1.0 ? 1.0 : fill(l - size) * step(0.2, p));
	c = screen(c, vec3(1.0, 0.93, 0.75) * (1.0 - p) * (exp(-abs(l - size) * 16.0) + 0.004 / (l * l + 0.003) * (1.0 - ramp(0.2, 0.5, p))));`),
			),
		],
		"triple-flash-closing": [
			"Triple Flash Closing",
			0.83,
			over(`float step_ = r * 3.0, n = floor(step_), band = floor(uv.x * 3.0);
	c = mix(c, from(uv), step(band + 1.0, step_ + 0.0001) * step(0.001, r));
	if (r > 0.001 && band == n) c = mix(c, vec3(1.0), exp(-fract(step_) * 5.0));`),
		],
		"fading-radiance": ["Fading Radiance", 2, cut("sunlight", 0.5)],
		"card-shine": [
			"Card Shine",
			1.83,
			print(
				`q = turn(-0.1 * r) * (q - vec2(0.0, -1.5 * easeIn(1.0 - ramp(0.0, 0.5, p)))) / (1.0 - 0.4 * r);`,
				{
					border: 0.02,
					ease: "easeInOut(ramp(0.5, 1.0, p))",
					picture:
						"(to(at) + 0.8 * exp(-abs(at.x + at.y * 0.4 - 2.6 * p + 0.5) * 12.0))",
				},
			),
		],
		"quick-light-spots": ["Quick Light Spots", 1, cut("light-spots", 0.4)],
		"spinning-light": ["Spinning Light", 2, cut("dazzle-pulse", 0.5)],
		"bright-reset": ["Bright Reset", 1.17, cut("glare-2", 0.5)],
		"quick-flash-vanish": ["Quick Flash Vanish", 1, cut("strobe-2", 0.5)],
		"glare-bounce": [
			"Glare Bounce",
			1.32,
			enter(
				`q /= 1.0 + 0.4 * r * abs(cos(p * 12.0)); shown = ramp(0.0, 0.2, p);`,
				{
					isFull: true,
					ease: "p",
					light: `c += vec3(1.0, 0.9, 0.7) * r * r * (0.4 + 0.6 * exp(-length(sq(at) - vec2(0.5, 0.3)) * 3.0)) * 1.4;`,
				},
			),
		],
		"glitter-fade": [
			"Glitter Fade",
			1.83,
			over(`float s = hash(floor(uv * u_resolution / 4.0));
	c = mix(from(uv), c, smoothstep(0.0, 0.8, p));
	c = screen(c, vec3(1.0, 0.92, 0.75) * step(0.9, s) * (0.5 + 0.5 * sin(p * 40.0 + s * 900.0)) * 1.4 * sin(p * PI));`),
		],
		"negative-flicker": ["Negative Flicker", 1.5, cut("negative-flash", 0.4)],
		"cyber-rays": [
			"Cyber Rays",
			0.63,
			over(`float a = atan(q.y, q.x), ray = pow(noise(vec2(a * 9.0, p * 5.0)), 3.0);
	vec3 neon = mix(vec3(0.0, 0.9, 1.0), vec3(1.0, 0.1, 0.8), step(0.5, hash(floor(a * 6.0))));
	c = mix(c, neon, smoothstep(0.05, 0.35, ray * r * 2.2));
	c = mix(from(uv), c, p >= 1.0 ? 1.0 : smoothstep(-0.1, 0.1, p * 1.6 - 0.2 - length(q) * 0.7));`),
		],
		"transparent-halo": ["Transparent Halo", 2, rewind("halo")],
	},
	mask: {
		"rotating-closing": [
			"Rotating Closing",
			1,
			play(
				paint(
					`vec2 v = turn((p - 1.0) * PI) * q; float gap = pow(p, 1.5) * 1.1; c = mix(from(uv), to(uv), p <= 0.0 ? 0.0 : fill(abs(v.y) - gap));`,
				),
			),
		],
		"micro-shake-closing": [
			"Micro-Shake Closing",
			0.9,
			play(
				paint(
					`vec2 v = q + tremor(p * 28.0) * 0.05 * (1.0 - p); c = mix(from(uv), to(unsq(v)), p >= 1.0 ? 1.0 : fill(abs(v.x) - 0.56 * aspect() * easeOut(p)) * step(0.001, p));`,
				),
			),
		],
		"draw-a-heart": [
			"Draw a Heart",
			1.1,
			play(
				paint(`float d = heart(q / 0.62) * 0.62, a = abs(atan(q.x, q.y + 0.03)) / PI, drawn = ramp(0.0, 0.5, p), g = pow(ramp(0.5, 1.0, p), 2.0) * 1.1;
	c = mix(from(uv), to(uv), p >= 1.0 ? 1.0 : p > 0.5 ? smoothstep(0.004, -0.004, d - g) : 0.0);
	c = mix(c, vec3(1.0, 0.25, 0.4), smoothstep(0.016, 0.008, abs(d - g)) * step(a, drawn) * step(0.001, p) * (1.0 - smoothstep(0.8, 1.0, p)));`),
			),
		],
		"black-bars-close": [
			"Black Bars Close",
			2,
			over(
				`c = mix(vec3(0.0), c, p >= 1.0 ? 1.0 : fill(abs(q.y) - 0.52 * easeInOut(p)));`,
			),
		],
		"color-block-slide": ["Color Block Slide", 2, cut("color-bars")],
		"square-lens": ["Square Lens", 2, rewind("square-mask")],
		"drop-mask": [
			"Drop Mask",
			1.96,
			play(
				shape("drop(v)", {
					reach: 3.6,
					functions: `float drop(vec2 v) {
	v.y += 0.15;
	float tip = max(v.y, 0.0);
	return length(vec2(v.x * (1.0 + tip * 1.4), v.y * (v.y > 0.0 ? 0.62 : 1.0))) - 0.5;
}`,
					edge: `c += vec3(0.5, 0.8, 1.0) * exp(-abs(d) * 30.0) * 0.6 * (1.0 - p) * ramp(0.0, 0.05, p);`,
				}),
			),
		],
		"scribble-out": ["Scribble Out", 1, cut("reveal-brush")],
		"blue-bricks": [
			"Blue Bricks",
			2,
			over(`vec2 g = uv * vec2(9.0, 8.0);
	g.x += 0.5 * mod(floor(g.y), 2.0);
	vec2 f = abs(fract(g) - 0.5);
	float id = hash(floor(g));
	vec3 brick = vec3(0.12, 0.35, 0.85) * (0.75 + 0.4 * id) * (1.0 - 0.5 * step(0.45, max(f.x, f.y)));
	c = mix(c, brick, step(id * 0.5 + 0.01, r));
	c = mix(c, from(uv), step(0.6 + id * 0.39, r));`),
		],
		"diamond-portal": ["Diamond Portal", 1, rewind("diamond-mask")],
	},
	slide: {
		"drop-down": [
			"Drop Down",
			1,
			slide(0, -1, "", { ease: "1.0 - easeIn(1.0 - p)" }),
		],
		"side-slide": [
			"Side Slide",
			0.4,
			slide(-1.15, 0, `q.x -= q.y * 0.35 * r;`, { ease: "easeInOut(p)" }),
		],
		collision: [
			"Collision",
			0.767,
			slide(
				1,
				0,
				`q += tremor(p * 30.0) * 0.1 * ramp(0.4, 0.6, p) * (1.0 - ramp(0.6, 1.0, p));`,
				{ ease: "1.0 - easeIn(1.0 - ramp(0.0, 0.5, p))" },
			),
		],
		"scroll-up": [
			"Scroll Up",
			1,
			slide(0, 1, "", { ease: "easeInOut(p)", shutter: 0.12 }),
		],
		"flash-up": [
			"Flash Up",
			0.7,
			slide(0, 1, "", { shutter: 0.14, light: `c += r * 0.9;` }),
		],
		"shaky-pan": [
			"Shaky Pan",
			0.4,
			slide(-1, 0, `q.y += 0.14 * r * sin(p * 50.0);`, {
				ease: "easeInOut(p)",
			}),
		],
		"streak-slide": [
			"Streak Slide",
			0.5,
			slide(-1.3, 0, `q.x -= 0.5 * r * noise(vec2(uv.y * 60.0, 2.0));`, {
				shutter: 0.2,
			}),
		],
		"swaying-fall": [
			"Swaying Fall",
			1,
			slide(
				0,
				-1.2,
				`q = turn(0.5 * r * sin(p * 12.0)) * q; q.x += 0.35 * r * sin(p * 12.0);`,
				{ ease: "1.0 - pow(1.0 - p, 2.0)" },
			),
		],
		"tug-out": [
			"Tug Out",
			2,
			slide(
				1,
				0,
				`q.x /= 1.0 + 0.8 * r; q.x += 0.12 * sin(ramp(0.5, 1.0, p) * PI); shown = ramp(0.0, 0.15, p);`,
				{ ease: "1.0 - easeIn(1.0 - p)" },
			),
		],
		"shrink-slide": [
			"Shrink Slide",
			2,
			enter(
				`float s = easeOut(ramp(0.5, 1.0, p)), go = 1.0 - easeOut(ramp(0.0, 0.55, p)); q = (q + vec2(1.4 * go * aspect(), 0.0)) / mix(0.6, 1.0, s);`,
				{ ease: "p" },
			),
		],
		"quick-exit": [
			"Quick Exit",
			2,
			slide(1, 0, "", { ease: "1.0 - pow(1.0 - p, 5.0)", shutter: 0.16 }),
		],
		"smooth-fall": [
			"Smooth Fall",
			2,
			slide(0, -1, `shown = ramp(0.0, 0.3, p);`, { ease: "easeInOut(p)" }),
		],
	},
	space: {
		"floating-card-grid": [
			"Floating Card Grid",
			1,
			play(
				moving(`float r = 1.0 - easeInOut(p); if (p >= 1.0) return to(uv);
	vec3 k = card(uv, vec3(0.0, 0.0, 2.6 * r), rotY(0.6 * r) * rotX(0.35 * r));
	vec2 cell = floor(k.xy), g = fract(k.xy);
	if (k.z <= 0.0 || max(abs(cell.x), abs(cell.y)) > 2.0 || box(sq(g), vec2(aspect(), 1.0) * 0.5 - 0.05 * min(r * 8.0, 1.0)) > 0.0) return from(uv);
	float bob = ramp(0.0, 0.5, p * 1.6 - 0.12 * length(cell)); return mix(from(uv), to(g), bob);`),
			),
		],
		"cube-merge": ["Cube Merge", 1.333, cut("cube-rotate")],
		"fly-away": [
			"Fly Away",
			1.6,
			play(
				moving(`if (p >= 1.0) return to(uv);
	float r = 1.0 - easeInOut(p);
	vec4 best = vec4(VOID, 1e9);
	put(best, card(uv, vec3(-0.9 * r, 1.6 * r, 8.0 * r), rotZ(-0.6 * r) * rotX(0.4 * r)), true, 1.0);
	return mix(from(uv), best.rgb, ramp(0.0, 0.2, p));`),
			),
		],
		"3d-page-turn": ["3D Page Turn", 2, cut("page-turn")],
		"flyer-flies-away": [
			"Flyer Flies Away",
			1.6,
			play(
				moving(`float r = 1.0 - easeInOut(p);
	if (p >= 1.0) return to(uv);
	vec4 best = vec4(VOID, 1e9);
	vec2 bent = uv + vec2(0.0, 0.12 * r * sin(uv.x * 7.0 + p * 9.0));
	put(best, card(bent, vec3(1.7 * r * aspect(), 0.9 * r, 1.4 * r), rotY(2.4 * r) * rotZ(1.2 * r)), true, 1.0 - 0.3 * r);
	return best.rgb;`),
			),
		],
		"flying-layers": [
			"Flying Layers",
			2,
			play(
				moving(`if (p >= 1.0) return to(uv);
	vec4 best = vec4(VOID, 1e9);
	for (int n = 0; n < 4; n++) {
		float r = 1.0 - easeInOut(ramp(0.0, 1.0, p * 1.45 - 0.15 * float(n)));
		if (r < 1.0) put(best, card(uv, vec3(0.5 * r * float(n - 1), 0.35 * r, 6.0 * r + 0.02 * float(3 - n) * (1.0 - p)), rotY(0.4 * r)), true, 1.0 - 0.1 * float(3 - n) * (1.0 - p));
	}
	return best.rgb;`),
			),
		],
		"quick-page-flip": ["Quick Page Flip", 0.2, cut("page-turn-2")],
		fold: ["Fold", 0.3, cut("fold-over")],
		"lift-up": [
			"Lift Up",
			2,
			play(
				moving(`float r = 1.0 - easeInOut(p);
	if (p >= 1.0) return to(uv);
	vec4 best = vec4(VOID, 1e9);
	mat3 m = rotX(-1.5 * r);
	put(best, card(uv, vec3(0.0, 0.5 + 0.6 * r, 0.0) - m[1] * 0.5, m), true, 1.0 - 0.4 * r);
	return best.rgb;`),
			),
		],
		"spinning-ball": [
			"Spinning Ball",
			0.8,
			play(
				moving(`float g = easeInOut(p), size = mix(0.04, 1.3, g);
	if (p >= 1.0) return to(uv);
	vec2 s = (q - vec2(0.0, 0.9 * pow(1.0 - g, 3.0))) / size;
	float l = length(s);
	if (l > 1.0) return from(uv);
	float z = sqrt(1.0 - l * l);
	vec2 ball = vec2(atan(s.x, z), asin(clamp(s.y, -1.0, 1.0))) / PI + 0.5 - vec2((1.0 - g) * 3.0, 0.0);
	return to(mix(ball, uv, smoothstep(0.5, 1.0, g))) * mix(0.3 + 0.7 * z, 1.0, g);`),
			),
		],
		"dimension-jump-ii": ["Dimension Jump II", 2, cut("space-3d")],
	},
	split: {
		"lightning-split": [
			"Lightning Split",
			2,
			pass(
				paint(`float bolt = 0.09 * (abs(fract(q.y * 2.5 + 0.2) - 0.5) * 4.0 - 1.0), gap = easeIn(p) * aspect() * 0.65;
	float s = sign(q.x - bolt), d = abs(q.x - bolt) - gap;
	c = p > 0.0 && d < 0.0 ? to(uv) : from(uv - vec2(s * gap / aspect(), 0.0));
	c += vec3(0.6, 0.8, 1.0) * exp(-abs(d) * 45.0) * smoothstep(0.0, 0.1, p) * (1.0 - p);`),
			),
		],
		"cross-close": ["Cross Close", 1.1, rewind("cross-cut")],
		"cross-meld": ["Cross Meld", 0.67, cut("cross-cut")],
		"oblique-lines": [
			"Oblique Lines",
			0.5,
			play(reveal("0.75 * fract((q.x + q.y) * 5.0) + 0.25 * uv.x")),
		],
		tesseract: ["Tesseract", 1.133, cut("square-split")],
		split: ["Split", 0.9, cut("split-vertical")],
		"split-screen-slide": ["Split Screen Slide", 0.88, cut("split-1")],
		"split-screen-flip": [
			"Split Screen Flip",
			0.56,
			pieces(
				2,
				2,
				"(cell.x + cell.y) * 0.4",
				`v.x /= max(cos(r * PI * 0.5), 0.001);`,
				{ light: `c *= 1.0 - 0.5 * r;` },
			),
		],
		"layered-rings": ["Layered Rings", 1.633, cut("circle-split-2")],
		jigsaw: ["Jigsaw", 1.1, cut("grid-shuffle", 0.3)],
		"bar-fold": [
			"Bar Fold",
			1,
			pieces(12, 1, "cell.x / 11.0", `v.y /= max(1.0 - r, 0.001);`),
		],
		"slide-strips": ["Slide Strips", 1.2, cut("multi-track")],
		"glass-cut": ["Glass Cut", 0.767, cut("tilted-slices")],
		"grid-puzzle": [
			"Grid Puzzle",
			2,
			pieces(
				8,
				5,
				"mod(cell.x + cell.y, 2.0) * 0.5 + 0.5 * hash(cell)",
				`v = turn(r * 1.6) * v / max(1.0 - r, 0.001);`,
			),
		],
		shattered: ["Shattered", 0.733, cut("glass-shatter")],
		"split-flicker": [
			"Split Flicker",
			2,
			over(`float part = step(0.5, uv.y), n = floor(r * 12.0);
	c = mix(c, from(uv), step(0.001, r) * max(step(hash(n * 2.0 + part), r * 1.1 - 0.1), step(0.95, r)));`),
		],
		"split-flicker-ii": [
			"Split Flicker II",
			2,
			over(`float part = floor(uv.x * 4.0), n = floor(r * 14.0);
	c = mix(c, vec3(1.0), step(0.8, hash(n + part * 5.0)) * step(0.01, r));
	c = mix(c, from(uv), step(0.001, r) * max(step(hash(n * 3.0 + part), r * 1.1 - 0.1), step(0.95, r)));`),
		],
		"dynamic-zones": ["Dynamic Zones", 2, cut("geometric-split")],
		"merging-panels": ["Merging Panels", 0.67, cut("horizontal-curtain")],
		"four-way-exit": [
			"Four-Way Exit",
			1.12,
			play(
				moving(`if (p >= 1.0) return to(uv);
	float r = 1.0 - easeOut(p);
	for (int n = 0; n < 4; n++) {
		vec2 s = vec2(n < 2 ? 1.0 : -1.0, mod(float(n), 2.0) < 1.0 ? 1.0 : -1.0);
		vec2 way = s.x * s.y > 0.0 ? vec2(s.x, 0.0) : vec2(0.0, s.y), at = uv - way * r * 0.55;
		if ((at.x - 0.5) * s.x >= 0.0 && (at.y - 0.5) * s.y >= 0.0 && inside(at)) return to(at);
	}
	return from(uv);`),
			),
		],
		"image-array": [
			"Image Array",
			2,
			play(
				moving(
					`if (p >= 1.0) return to(uv);
	float n = pow(2.0, floor((1.0 - p) * 4.5));
	vec2 cell = floor(uv * n);
	return hash(cell + n) < (1.0 - p) * 1.6 - 0.6 ? from(uv) : to(fract(uv * n));`,
					{ shutter: 0.01 },
				),
			),
		],
		curtain: ["Curtain", 2, cut("stage-curtain", 0.45)],
		"curtain-close": [
			"Curtain Close",
			2,
			over(`float gap = easeInOut(p) * 0.56 * aspect(), d = abs(q.x) - gap, fold = q.x * 34.0 / (1.0 + 0.8 * p);
	if (p < 1.0) {
		c *= 1.0 - 0.4 * smoothstep(0.1, 0.0, -d) * (1.0 - smoothstep(0.8, 1.0, p));
		c = mix(c, vec3(0.2, 0.25, 0.6) * (0.55 + 0.45 * sin(fold)), smoothstep(-0.004, 0.004, d));
	}`),
		],
		"blocks-slide-out": ["Blocks Slide Out", 1.53, cut("block-slide")],
		"blow-up-and-fall": ["Blow Up & Fall", 1.5, cut("break-apart")],
		broken: ["Broken", 1.83, cut("triangle-split")],
		"paper-shredder": [
			"Paper Shredder",
			1.53,
			pieces(
				26,
				1,
				"0.5 * hash(cell)",
				`v.y += r * 1.05; v.x += 0.35 * sin(v.y * 9.0 + cell.x) * r;`,
				{ stagger: 0.5 },
			),
		],
		"vertical-stitch": ["Vertical Stitch", 2.46, cut("split-2")],
		"mirror-split": [
			"Mirror Split",
			1.5,
			over(`float o = easeInOut(r) * 0.55;
	vec2 at = uv - vec2(sign(uv.x - 0.5) * o, 0.0);
	if (r > 0.0) c = abs(uv.x - 0.5) < o ? from(uv) : mix(to(at), to(vec2(1.0 - at.x, at.y)), smoothstep(0.0, 0.4, r));`),
		],
	},
};
