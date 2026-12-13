import { moving, paint, reveal } from "@/transitions/shaders/builders";
import { cut, enter, over, pieces, play, print, rewind, slide } from "../looks";
import type { AnimationCatalog } from "./define";

/** Animations that only open a clip, or open it differently. */
export const INTRO_ANIMATIONS: AnimationCatalog = {
	basic: {
		"wake-up": ["Wake Up", 2, cut("blink", 0.4)],
		blink: [
			"Blink",
			1,
			over(`c = mix(from(uv), c, p >= 1.0 ? 1.0 : step(0.5, fract(p * 4.0)));`),
		],
	},
	blur: {
		focus: ["Focus", 1.2, cut("focus-zoom", 0.4)],
		"spin-focus": ["Spin Focus", 2, cut("spin-focus", 0.4)],
		"endless-focus": ["Endless Focus", 1, cut("autofocus", 0.4)],
		"blurred-memory": ["Blurred Memory", 2, cut("memories", 0.4)],
		"shockwave-in": ["Shockwave In", 2, cut("blur-shockwave", 0.4)],
		"jagged-blur": [
			"Jagged Blur",
			2,
			enter(
				`q.y += (abs(fract(q.x * 7.0) - 0.5) - 0.25) * 0.35 * r; shown = ramp(0.0, 0.4, p);`,
				{ isFull: true, light: `c = soft(at, 0.07 * r, 1.0);` },
			),
		],
	},
	camera: {
		"shake-up-and-down": [
			"Shake Up & Down",
			0.5,
			enter(`q /= 1.0 + 0.25 * r; q.y += 0.16 * r * sin(p * 38.0);`, {
				isFull: true,
				ease: "p",
			}),
		],
		"dynamic-zoom-in": [
			"Dynamic Zoom In",
			0.5,
			enter(`q /= 0.2 + 0.8 * overshoot(p); shown = ramp(0.0, 0.2, p);`, {
				ease: "p",
				shutter: 0.12,
			}),
		],
		"dynamic-zoom-out": [
			"Dynamic Zoom Out",
			0.5,
			enter(`q /= 1.0 + 2.5 * r; shown = ramp(0.0, 0.15, p);`, {
				shutter: 0.14,
			}),
		],
		"flip-upright": [
			"Flip Upright",
			1.33,
			enter(`q = turn(PI * r) * q / (1.0 + 0.6 * r);`, {
				isFull: true,
				ease: "easeInOut(p)",
			}),
		],
		"swing-up": [
			"Swing Up",
			0.5,
			enter(
				`vec2 hinge = vec2(0.0, -1.3); q = turn(1.6 * r) * (q - hinge) + hinge;`,
			),
		],
		"swing-up-ii": [
			"Swing Up II",
			0.5,
			enter(
				`vec2 hinge = vec2(0.0, -1.3); q = turn(-1.6 * r) * (q - hinge) + hinge;`,
			),
		],
		"whip-down": ["Whip Down", 0.5, cut("whip-down", 0.5)],
		"whip-right": ["Whip Right", 0.5, cut("whip-right", 0.5)],
		"whip-up-right": [
			"Whip Up Right",
			0.5,
			enter(`q += vec2(1.6, 1.0) * r * r;`, { isFull: true, shutter: 0.16 }),
		],
		"whip-down-right": [
			"Whip Down Right",
			0.5,
			enter(`q += vec2(1.6, -1.0) * r * r;`, { isFull: true, shutter: 0.16 }),
		],
		"whip-up-left": [
			"Whip Up Left",
			0.5,
			enter(`q += vec2(-1.6, 1.0) * r * r;`, { isFull: true, shutter: 0.16 }),
		],
		"whip-down-left": [
			"Whip Down Left",
			0.5,
			enter(`q += vec2(-1.6, -1.0) * r * r;`, { isFull: true, shutter: 0.16 }),
		],
		"turn-in-right": [
			"Turn In Right",
			0.5,
			enter(
				`vec2 hinge = vec2(-0.5 * aspect(), -0.5); q = turn(1.7 * r) * (q - hinge) + hinge;`,
			),
		],
		"turn-in-left": [
			"Turn In Left",
			0.5,
			enter(
				`vec2 hinge = vec2(0.5 * aspect(), -0.5); q = turn(-1.7 * r) * (q - hinge) + hinge;`,
			),
		],
		"shake-left-and-right": [
			"Shake Left & Right",
			0.5,
			enter(`q /= 1.0 + 0.25 * r; q.x += 0.2 * r * sin(p * 38.0);`, {
				isFull: true,
				ease: "p",
			}),
		],
		"shaky-drop": [
			"Shaky Drop",
			0.5,
			slide(0, 1, `q.x += 0.12 * r * sin(p * 45.0);`, { ease: "easeOut(p)" }),
		],
		"zoom-in": [
			"Zoom In",
			0.5,
			enter(`q /= max(e, 0.001); shown = ramp(0.0, 0.3, p);`),
		],
		"zoom-out": [
			"Zoom Out",
			0.5,
			enter(`q /= 1.0 + 1.2 * r; shown = ramp(0.0, 0.5, p);`),
		],
		"light-shake": [
			"Light Shake",
			0.5,
			enter(`q = q / (1.0 + 0.08 * r) + tremor(p * 18.0) * 0.1 * r;`, {
				isFull: true,
				ease: "p",
			}),
		],
		"light-shake-ii": [
			"Light Shake II",
			0.5,
			enter(`q = turn(0.1 * r * sin(p * 30.0)) * q / (1.0 + 0.14 * r);`, {
				isFull: true,
				ease: "p",
			}),
		],
		"light-shake-iii": [
			"Light Shake III",
			0.5,
			enter(`q /= 1.06 + 0.06 * sin(p * 34.0) * r - 0.06 * e;`, {
				isFull: true,
				ease: "p",
			}),
		],
		pendulum: [
			"Pendulum",
			0.5,
			enter(
				`vec2 hinge = vec2(0.0, 0.9); q = turn(0.8 * r * cos(p * 13.0)) * (q - hinge) + hinge; shown = ramp(0.0, 0.1, p);`,
				{ ease: "p" },
			),
		],
		"crisscross-shake": [
			"Crisscross Shake",
			0.8,
			enter(
				`float n = floor(p * 14.0); q = q / (1.0 + 0.2 * r) + vec2(mod(n, 2.0) * 2.0 - 1.0, mod(floor(n * 0.5), 2.0) * 2.0 - 1.0) * 0.11 * r;`,
				{ isFull: true, ease: "p" },
			),
		],
		"x-shake": [
			"X Shake",
			0.833,
			enter(
				`q = turn(0.28 * r * sin(p * 24.0)) * q / (1.0 + 0.5 * r * abs(cos(p * 24.0)) + 0.2 * r);`,
				{ isFull: true, ease: "p" },
			),
		],
		"screen-rush": [
			"Screen Rush",
			1,
			enter(`q /= 1.0 + 5.0 * r;`, { shutter: 0.16, light: `c += r * 1.2;` }),
		],
		"stacked-bounce": [
			"Stacked Bounce",
			1,
			over(
				`c = vec3(0.0); for (int n = 0; n < 4; n++) c += to(scaled(uv, 1.0 + 0.35 * float(n) * abs(cos(p * 9.0)) * r)) * 0.25; c = mix(from(uv), c, ramp(0.0, 0.2, p));`,
			),
		],
		"fast-zoom-away": [
			"Fast Zoom Away",
			2,
			enter(`q /= 1.0 + 7.0 * r * r;`, { isFull: true, shutter: 0.2 }),
		],
		"shake-zoom": ["Shake Zoom", 0.8, cut("zoom-shake", 0.5)],
		"shake-it": [
			"Shake It",
			1.03,
			enter(
				`q = turn(0.5 * r * sin(p * 20.0)) * q / (1.0 - 0.25 * r); shown = ramp(0.0, 0.12, p);`,
				{ ease: "p" },
			),
		],
		"spin-in": [
			"Spin In",
			2,
			enter(
				`q = turn(-PI * 1.5 * r) * q / (1.0 + 2.0 * r); shown = ramp(0.0, 0.2, p);`,
				{ shutter: 0.08 },
			),
		],
		"dizzy-spin": ["Dizzy Spin", 2, cut("swing-rotate", 0.5)],
		"space-shuttle": ["Space Shuttle", 1.67, cut("pass-through", 0.4)],
		pulse: ["Pulse", 0.9, cut("heartbeat", 0.48)],
		"gentle-sway-in": [
			"Gentle Sway In",
			1,
			slide(0.35, 0, `q = turn(-0.12 * r) * q; shown = ramp(0.0, 0.5, p);`),
		],
		"slight-zoom-in": [
			"Slight Zoom In",
			0.5,
			enter(`q /= 1.0 - 0.18 * r; shown = ramp(0.0, 0.5, p);`),
		],
		disoriented: ["Disoriented", 2, cut("rotate-depth", 0.5)],
		"camera-shake": ["Camera Shake", 2, cut("shake", 0.5)],
		"lightning-pull": ["Lightning Pull", 1.97, cut("elastic-tug", 0.5)],
		"tremor-wave-i": [
			"Tremor Wave I",
			0.8,
			enter(
				`q.y += 0.3 * r * sin(q.x * 3.0 - p * 22.0); shown = ramp(0.0, 0.1, p);`,
				{ isFull: true, ease: "p" },
			),
		],
		"tremor-wave-ii": [
			"Tremor Wave II",
			0.833,
			enter(
				`q.x += 0.3 * r * sin(q.y * 6.0 - p * 24.0); shown = ramp(0.0, 0.1, p);`,
				{ isFull: true, ease: "p" },
			),
		],
		"tremor-wave-iii": [
			"Tremor Wave III",
			1.7,
			enter(
				`float l = length(q); q /= 1.0 + 0.5 * r * sin(l * 9.0 - p * 22.0); shown = ramp(0.0, 0.1, p);`,
				{ isFull: true, ease: "p" },
			),
		],
	},
	distortion: {
		"liquid-glass": [
			"Liquid Glass",
			1.2,
			play(
				paint(`vec2 b = mix(vec2(0.12), vec2(0.5 * aspect(), 0.5) + 0.12, easeInOut(p));
	float d = box(q, b - 0.1) - 0.1, bend = smoothstep(-0.12, 0.0, d) * (1.0 - smoothstep(0.85, 1.0, p));
	vec2 away = normalize(q + 0.0001) * bend * 0.12;
	vec3 glass = vec3(to(unsq(q - away * 1.15)).r, to(unsq(q - away)).g, to(unsq(q - away * 0.85)).b) + 0.25 * pow(bend, 4.0);
	c = mix(from(uv), glass, p >= 1.0 ? 1.0 : fill(d) * ramp(0.0, 0.1, p));`),
			),
		],
		"shockwave-entrance": ["Shockwave Entrance", 2, cut("shockwave")],
		"antimatter-shockwave": [
			"Antimatter Shockwave",
			2,
			over(`float l = length(q), front = p * 1.5, ring = smoothstep(0.3, 0.0, abs(l - front)) * (1.0 - smoothstep(0.8, 1.0, p));
	vec3 seen = to(unsq(q + normalize(q + 0.0001) * ring * 0.15)); c = mix(seen, 1.0 - seen, ring); c = mix(from(uv), c, p >= 1.0 ? 1.0 : smoothstep(0.02, -0.02, l - front));`),
		],
		"color-shake-wave": ["Color Shake Wave", 1.96, cut("color-ripple", 0.4)],
		"mind-portal": [
			"Mind Portal",
			2,
			play(
				paint(`float l = length(q), size = easeInOut(p) * 1.15; vec2 v = turn((1.0 - p) * 8.0 * exp(-l * 1.5)) * q;
	float edge = size + 0.05 * sin(atan(q.y, q.x) * 6.0 + p * 18.0) * (1.0 - p); c = mix(from(uv), to(unsq(v)), p >= 1.0 ? 1.0 : fill(l - edge));
	c += vec3(0.7, 0.3, 1.0) * exp(-abs(l - edge) * 22.0) * (1.0 - p) * ramp(0.0, 0.1, p);`),
			),
		],
		"jelly-i": [
			"Jelly I",
			0.8,
			enter(
				`float s = 0.4 * r * cos(p * 18.0); q /= vec2(1.0 + s, 1.0 - s) * (1.0 - 0.3 * r); shown = ramp(0.0, 0.1, p);`,
				{ ease: "1.0 - pow(1.0 - p, 2.0)" },
			),
		],
		"jelly-ii": [
			"Jelly II",
			0.8,
			enter(
				`q.x += sin(q.y * 5.0 + p * 20.0) * 0.16 * r; q.y += sin(q.x * 4.0 + p * 17.0) * 0.1 * r; q /= overshoot(p) * 0.6 + 0.4; shown = ramp(0.0, 0.1, p);`,
				{ ease: "p" },
			),
		],
		"blurry-ripple": [
			"Blurry Ripple",
			1.15,
			over(`float w = sin(length(q) * 26.0 - p * 22.0) * 0.06 * r;
	c = mix(from(uv), soft(uv + normalize(q + 0.0001) * w, 0.05 * r, 1.0), ramp(0.0, 0.4, p));`),
		],
		"wave-shake": [
			"Wave Shake",
			1,
			enter(
				`q += vec2(sin(q.y * 22.0 + p * 50.0), sin(q.x * 18.0 + p * 44.0)) * 0.06 * r;`,
				{ isFull: true, ease: "p" },
			),
		],
		"smear-spin": ["Smear Spin", 1, cut("twist", 0.5)],
		"cool-focus": ["Cool Focus", 1.02, cut("fisheye", 0.48)],
		"smash-ripple": [
			"Smash Ripple",
			1.56,
			over(`float hit = ramp(0.25, 1.0, p), l = length(q);
	float w = sin(l * 30.0 - hit * 26.0) * 0.07 * (1.0 - hit) * smoothstep(0.0, 0.3, hit * 1.8 - l) * step(0.25, p);
	vec2 v = q / (1.0 + 2.5 * (1.0 - ramp(0.0, 0.25, p))) + normalize(q + 0.0001) * w;
	c = mix(from(uv), to(unsq(v)), ramp(0.0, 0.2, p));`),
		],
		"space-warp": ["Space Warp", 1.16, cut("speed-tunnel", 0.45)],
		"space-pull": ["Space Pull", 1, cut("stretch", 0.48)],
		"through-the-wormhole": [
			"Through the Wormhole",
			2,
			cut("blur-vortex", 0.5),
		],
		"wormhole-entrance": [
			"Wormhole Entrance",
			1,
			enter(
				`float l = length(q); q = turn(7.0 * r * exp(-l * 2.0)) * q / (0.05 + 0.95 * e); shown = ramp(0.0, 0.25, p);`,
				{ ease: "easeInOut(p)" },
			),
		],
		"jagged-speed-zoom": [
			"Jagged Speed Zoom",
			3,
			enter(
				`q.x += (abs(fract(q.y * 9.0) - 0.5) - 0.25) * 0.7 * r; q /= 1.0 - 0.75 * r; shown = ramp(0.0, 0.15, p);`,
				{
					ease: "(p < 0.5 ? 0.7 * easeOut(p * 2.0) : 0.7 + 0.3 * easeInOut(p * 2.0 - 1.0))",
				},
			),
		],
		"black-hole": ["Black Hole", 0.73, rewind("absorb")],
		"bandw-ripple": [
			"B&W Ripple",
			2,
			over(`float l = length(q), front = p * 1.5 - 0.15;
	vec2 v = unsq(q + normalize(q + 0.0001) * sin((l - front) * 40.0) * 0.04 * exp(-abs(l - front) * 6.0) * (1.0 - smoothstep(0.8, 1.0, p)));
	c = mix(grey(to(v)), to(v), p >= 1.0 ? 1.0 : smoothstep(0.05, -0.05, l - front));
	c = mix(from(uv), c, ramp(0.0, 0.2, p));`),
		],
	},
	effects: {
		"ink-reveal": ["Ink Reveal", 2, cut("ink")],
		"night-flame": ["Night Flame", 2, cut("burn-3")],
		"scattered-petals": ["Scattered Petals", 2, cut("petals", 0.4)],
		"spinning-flame": [
			"Spinning Flame",
			2,
			play(
				reveal(
					"fract(atan(q.y, q.x) / (2.0 * PI) + length(q) * 0.5) * 0.7 + fbm(q * 6.0) * 0.3",
					{
						width: 0.05,
						edge: `c = mix(c, vec3(1.0, 0.45, 0.05), smoothstep(0.0, 0.7, rim)); c += vec3(1.0, 0.8, 0.3) * pow(rim, 4.0);`,
					},
				),
			),
		],
		"blizzard-zoom": ["Blizzard Zoom", 2, cut("snow", 0.45)],
		"blizzard-tunnel": [
			"Blizzard Tunnel",
			1,
			over(`float l = length(q), a = floor(atan(q.y, q.x) * 26.0);
	float flake = smoothstep(0.75, 1.0, fract(hash(a) + 1.2 / (l + 0.25) + p * 3.0)) * step(0.4, hash(a + 5.0));
	c = mix(c, vec3(0.93, 0.97, 1.0), clamp(flake * r * 1.5 + smoothstep(0.35, 1.0, r) * (1.1 - l * 0.5), 0.0, 1.0));`),
		],
		"flowing-gold": ["Flowing Gold", 1.5, cut("gold-dust")],
		"gentle-flame": ["Gentle Flame", 2, cut("burn-2")],
		"sizzling-hit": ["Sizzling Hit", 1.17, cut("electric", 0.5)],
		"flame-impact": ["Flame Impact", 2, cut("flame-wall", 0.3)],
		"burn-in": ["Burn In", 2.88, cut("burn")],
		"smoke-bomb": ["Smoke Bomb", 1.2, cut("smoke-screen", 0.45)],
		"film-clutter": ["Film Clutter", 2, cut("old-film", 0.5)],
		"worn-film": ["Worn Film", 2, cut("dirty-frame", 0.5)],
		"lightning-shards": ["Lightning Shards", 2, cut("anime-lightning", 0.5)],
	},
	fun: {
		"2025": [
			"2025",
			1.5,
			play(
				paint(`vec2 v = q / (0.3 * easeOut(ramp(0.0, 0.25, p)) + pow(ramp(0.35, 1.0, p), 3.0) * 5.0 + 0.001);
	float d = min(min(digit(v + vec2(1.2, 0.0), 91), digit(v + vec2(0.4, 0.0), 63)), min(digit(v - vec2(0.4, 0.0), 91), digit(v - vec2(1.2, 0.0), 109)));
	c = mix(from(uv), to(uv), max(smoothstep(0.02, -0.02, d), ramp(0.6, 0.95, p)));`),
			),
		],
		"album-cover": [
			"Album Cover",
			2,
			play(
				moving(`float pop = overshoot(ramp(0.0, 0.3, p)), g = easeInOut(ramp(0.6, 1.0, p));
	vec2 b = mix(vec2(0.3) * pop, vec2(0.5 * aspect(), 0.5) + 0.001, g), v = q + vec2(0.18 * ramp(0.25, 0.5, p) * (1.0 - g), 0.0);
	if (box(v, b) < 0.0) return to(unsq(mix(v, q, g)));
	vec2 w = v - vec2(0.36 * easeOut(ramp(0.25, 0.5, p)) * (1.0 - g), 0.0); float l = length(w);
	if (p < 0.3 || l > 0.28) return from(uv);
	float shine = pow(abs(sin(atan(w.y, w.x) + p * 5.0)), 12.0);
	return l < 0.015 ? from(uv) : l < 0.09 ? vec3(0.95, 0.75, 0.1) : vec3(0.05 + 0.03 * sin(l * 600.0) + 0.16 * shine);`),
			),
		],
		"sticky-note": [
			"Sticky Note",
			0.9,
			print(
				`float fall = 1.0 - bounce(ramp(0.0, 0.5, p)); q = turn(0.18 * r) * (q - vec2(0.0, fall * 1.4)) / (1.0 - 0.5 * r);`,
				{
					paper: "vec3(1.0, 0.87, 0.3)",
					border: 0.11,
					ease: "easeInOut(ramp(0.55, 1.0, p))",
				},
			),
		],
		"bulky-monitor": [
			"Bulky Monitor",
			2,
			print(`q /= 1.0 - 0.55 * r;`, {
				paper: "vec3(0.72, 0.69, 0.6) * (0.8 + 0.2 * smoothstep(0.1, 0.0, d))",
				border: 0.12,
				picture: "to(at) * (0.8 + 0.2 * sin(at.y * 500.0))",
			}),
		],
		"newspaper-zoom": [
			"Newspaper Zoom",
			1.67,
			print(`q = turn(9.0 * r) * q / max(1.0 - r, 0.02);`, {
				paper: "vec3(0.85, 0.82, 0.74)",
				ease: "easeOut(p)",
				picture: "newsprint(at)",
			}),
		],
		"math-formula": [
			"Math Formula",
			1.97,
			over(`vec2 g = abs(fract(q * 8.0) - 0.5); vec3 board = vec3(0.07, 0.2, 0.17) + 0.06 * smoothstep(0.47, 0.5, max(g.x, g.y));
	float far = ramp(0.0, 0.6, p), x = uv.x; float w = min(abs(q.y - 0.25 * sin(q.x * 9.0)), abs(q.y + 0.15 - q.x * q.x)); w = min(w, min(abs(length(q - vec2(0.45, 0.2)) - 0.16), min(abs(q.y), abs(q.x)) + 0.002));
	board += vec3(0.9) * smoothstep(0.008, 0.003, w) * step(x, far); c = mix(board, c, smoothstep(0.6, 1.0, p));`),
		],
		"floating-polaroid": [
			"Floating Polaroid",
			2,
			print(
				`q = turn(0.3 * sin(p * 5.0 + 1.0) * r) * (q - vec2(0.3 * sin(p * 4.0), -1.3 * easeIn(1.0 - ramp(0.0, 0.5, p)) + 0.05 * sin(p * 9.0)) * r) / (1.0 - 0.45 * r);`,
				{ border: 0.08, ease: "easeInOut(ramp(0.45, 1.0, p))" },
			),
		],
		"heart-envelope": [
			"Heart Envelope",
			1.02,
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
		"heartbeat-monitor": [
			"Heartbeat Monitor",
			2,
			over(`float x = fract(q.x * 1.6 + 0.5) - 0.5, beat = 0.28 * exp(-x * x * 500.0) - 0.14 * exp(-(x - 0.07) * (x - 0.07) * 700.0);
	float front = (p * 1.2 - 0.6) * aspect(), line = exp(-abs(q.y - beat) * 60.0) * smoothstep(0.02, 0.0, q.x - front);
	c = mix(from(uv), c, smoothstep(0.3, 1.0, p));
	c = screen(c, vec3(1.0, 0.2, 0.35) * line * (1.0 - smoothstep(0.75, 1.0, p)) * 1.5);`),
		],
		"torn-dollar": [
			"Torn Dollar",
			2,
			play(
				reveal("uv.x * 0.7 + 0.3 * fbm(vec2(uv.y * 7.0, 2.0))", {
					width: 0.004,
					edge: `c = mix(banknote(uv), to(uv), m);
	c = mix(c, vec3(0.97), smoothstep(0.035, 0.02, abs(d + 0.015)) * step(0.001, p) * step(p, 0.95));
	c = mix(from(uv), c, ramp(0.0, 0.12, p));`,
				}),
			),
		],
		"corner-focus": ["Corner Focus", 1, cut("recorder", 0.4)],
		"shaking-countdown": [
			"Shaking Countdown",
			3,
			over(`float t = min(p / 0.8, 0.999) * 3.0, n = floor(t), f = fract(t);
	float d = digit((q + tremor(p * 40.0) * 0.12 * (1.0 - f)) / (0.45 + 0.4 * easeIn(1.0 - f)), n < 1.0 ? 79 : n < 2.0 ? 91 : 6);
	c = mix(mix(vec3(0.05), vec3(1.0, 0.85, 0.15), smoothstep(0.015, -0.015, d)), c, ramp(0.8, 0.95, p));`),
		],
		"airplane-mode": [
			"Airplane Mode",
			2,
			play(
				paint(`float x = (p * 1.6 - 0.8) * aspect(), height = 0.12 * sin(p * 6.0), behind = q.x - x + 0.06;
	vec2 v = turn(-0.15) * (q - vec2(x, height)) / 0.14;
	float y = abs(v.y), d = max(y - (1.0 - v.x) * 0.3, -(v.x + 0.6 + y * 0.7));
	c = mix(from(uv), to(uv), p >= 1.0 ? 1.0 : smoothstep(0.03, -0.03, behind - 0.05 * sin(q.y * 14.0)));
	c = mix(c, vec3(1.0), exp(-abs(q.y - height) * 60.0) * step(behind, 0.0) * 0.5 * (1.0 - smoothstep(0.7, 1.0, p)));
	c = mix(c, v.y > 0.0 ? vec3(1.0) : vec3(0.78, 0.84, 0.92), smoothstep(0.04, -0.04, d) * step(0.001, p) * step(p, 0.999));`),
			),
		],
		"highlighted-error": ["Highlighted Error", 2, cut("retro-windows", 0.15)],
		"bandw-countdown": ["B&W Countdown", 3, cut("countdown")],
	},
	glitch: {
		"chroma-wave": [
			"Chroma Wave",
			0.83,
			over(
				`float w = sin(uv.y * 14.0 + p * 16.0) * 0.07 * r; c = vec3(to(uv + vec2(w, 0.0)).r, c.g, to(uv - vec2(w, 0.0)).b); c = mix(from(uv), c, ramp(0.0, 0.35, p));`,
			),
		],
		"tv-on": ["TV On", 1, cut("crt-off", 0.5)],
		"tv-on-ii": ["TV On II", 2, cut("tv-flickers", 0.4)],
		"glitch-repair": ["Glitch Repair", 2, cut("data-crush", 0.45)],
		"noise-drag": [
			"Noise Drag",
			0.97,
			enter(
				`q.x += r * r * (hash(floor(uv.y * u_resolution.y / 4.0)) - 0.2) * 1.6; shown = ramp(0.0, 0.2, p);`,
				{ light: `c += (hash(uv * 91.0 + p) - 0.5) * 0.6 * r;` },
			),
		],
		"noise-fade": [
			"Noise Fade",
			1.88,
			play(reveal("hash(floor(uv * u_resolution / 3.0))", { width: 0.05 })),
		],
		"glitch-opening": ["Glitch Opening", 2, cut("glitch-burst", 0.5)],
		"digital-space": ["Digital Space", 2, cut("pixel-rain")],
		"no-signal": ["No Signal", 1, cut("tv-fail", 0.4)],
		"brutal-glitch": ["Brutal Glitch", 1.5, cut("color-glitch", 0.45)],
		"aggressive-glitch": ["Aggressive Glitch", 2, cut("cyberpunk", 0.5)],
		"electric-heatwave": ["Electric Heatwave", 2, cut("thermal", 0.4)],
		"white-buzz": [
			"White Buzz",
			2,
			over(`float row = hash(floor(uv.y * 90.0) + floor(p * 24.0) * 7.0);
	c = to(uv + vec2((row - 0.5) * 0.12 * r, 0.0));
	c = mix(c, vec3(0.85 + 0.15 * row), smoothstep(0.1, 1.0, r) * (0.65 + 0.35 * step(0.4, row)));`),
		],
		"old-monitor": [
			"Old Monitor",
			2,
			over(`float lines = 0.7 + 0.3 * sin(uv.y * u_resolution.y * 1.5);
	c = mix(c, grey(c) * vec3(0.25, 1.5, 0.45) * lines + vec3(0.0, 0.07, 0.02), smoothstep(0.0, 0.6, r));
	c = mix(from(uv), c, step(1.0 - uv.y, p * 2.5));`),
		],
		"old-tv": ["Old TV", 1.4, cut("tv-scrub", 0.5)],
		"dark-tremor": [
			"Dark Tremor",
			2,
			enter(`q = q / (1.0 + 0.1 * r) + tremor(p * 34.0) * 0.18 * r;`, {
				isFull: true,
				ease: "p",
				light: `c *= mix(1.0, step(0.5, hash(floor(p * 18.0))) * 0.6, smoothstep(0.0, 0.5, r));`,
			}),
		],
	},
	light: {
		"lumin-flash": ["Lumin Flash", 1, cut("flashbulb", 0.5)],
		"lumin-matrix": [
			"Lumin Matrix",
			1.033,
			play(
				reveal("hash(floor(uv * vec2(16.0, 9.0)) + 3.0)", {
					width: 0.16,
					edge: `c += vec3(0.45, 0.8, 1.0) * rim;`,
				}),
			),
		],
		"zigzag-flash": [
			"Zigzag Flash",
			1,
			play(
				reveal("uv.x * 0.8 + 0.2 * abs(fract(uv.y * 4.0) - 0.5) * 2.0", {
					width: 0.02,
					edge: `c += vec3(1.0, 0.95, 0.7) * (rim + exp(-abs(d) * 18.0) * step(0.001, r_(p)));`,
					functions: `float r_(float p) { return p * (1.0 - p); }`,
				}),
			),
		],
		"fairy-comet": [
			"Fairy Comet",
			2,
			play(
				reveal("uv.x * 0.85 + 0.15 * uv.y", {
					width: 0.04,
					edge: `float on = smoothstep(0.0, 0.1, p * (1.0 - p) * 4.0);
	vec2 head = vec2((p * 1.3 - 0.15 - 0.5) * aspect(), 0.12 * sin(p * 7.0)), v = q - head;
	c = screen(c, vec3(1.0, 0.9, 0.7) * on * (0.012 / (dot(v, v) + 0.004) + exp(-abs(v.y) * 30.0) * smoothstep(-0.9, 0.0, v.x) * step(v.x, 0.0)));
	vec2 g = q * 22.0; float s = hash(floor(g)); c = screen(c, vec3(1.0, 0.85, 1.0) * on * step(0.8, s) * smoothstep(0.35, 0.0, length(fract(g) - 0.5)) * smoothstep(0.5, 0.0, d) * step(0.0, d));`,
				}),
			),
		],
		"quick-shake-strobe": [
			"Quick Shake Strobe",
			1.03,
			enter(`q = q / (1.0 + 0.15 * r) + tremor(p * 40.0) * 0.22 * r;`, {
				isFull: true,
				ease: "p",
				light: `c += step(0.5, fract(p * 9.0)) * r;`,
			}),
		],
		scan: ["Scan", 0.6, cut("light-scan")],
		"radioactive-red": [
			"Radioactive Red",
			2,
			enter(`q /= 1.0 + 0.5 * r;`, {
				isFull: true,
				shutter: 0.12,
				light: `c = mix(c, grey(c) * vec3(1.9, 0.12, 0.08) + vec3(0.35, 0.0, 0.0) * length(q), r);`,
			}),
		],
		"rotating-rays": ["Rotating Rays", 2, cut("dazzle-pulse", 0.5)],
		"exposure-burst": ["Exposure Burst", 0.8, cut("light-burst", 0.5)],
		"streaming-light": [
			"Streaming Light",
			2,
			over(`float d = q.x + q.y * 0.5 - (p * 2.6 - 1.3);
	c += vec3(1.0, 0.9, 0.75) * (exp(-abs(d) * 9.0) + exp(-abs(d + 0.2) * 24.0)) * (1.0 - smoothstep(0.85, 1.0, p));
	c = mix(from(uv), c, p >= 1.0 ? 1.0 : smoothstep(0.1, -0.1, d));`),
		],
		"strobe-zoom-out": [
			"Strobe Zoom Out",
			2,
			enter(`q /= 1.0 + 2.2 * r;`, {
				isFull: true,
				shutter: 0.1,
				light: `c = mix(c, vec3(1.0), clamp(step(0.55, fract(p * 7.0)) * r * 1.4, 0.0, 1.0));`,
			}),
		],
		"close-up-flash": [
			"Close-Up Flash",
			2,
			enter(
				`float n = min(floor(p * 4.0), 3.0);
	q = (q - vec2(hash(n) - 0.5, hash(n + 4.0) - 0.5) * 0.5 * (3.0 - n) / 3.0) / (1.0 + 0.6 * (3.0 - n));
	r = 1.0 - fract(min(p * 4.0, 3.999));`,
				{
					isFull: true,
					ease: "p",
					shutter: 0.01,
					light: `c += pow(r, 4.0) * step(p, 0.99);`,
				},
			),
		],
		teleport: [
			"Teleport",
			2,
			over(`float beam = mix(0.02, 1.0, easeInOut(ramp(0.35, 0.95, p))) * 0.5 * aspect(), d = abs(q.x) - beam - 0.01, rise = ramp(0.0, 0.3, p);
	c = mix(from(uv), c, p >= 1.0 ? 1.0 : fill(d) * step(0.35, p));
	float spark = hash(floor(vec2(q.x * 60.0, q.y * 20.0 + p * 30.0)));
	c = screen(c, vec3(0.5, 0.85, 1.0) * (1.0 - p) * step(abs(q.y), rise * 0.6) * (exp(-abs(d) * 20.0) * 1.6 + fill(d) * (0.4 + 0.6 * spark)));`),
		],
		"red-lens": [
			"Red Lens",
			2,
			over(`c = mix(c, grey(c) * vec3(1.6, 0.1, 0.1), smoothstep(0.0, 0.5, r));
	c = mix(from(uv), c, p >= 1.0 ? 1.0 : smoothstep(0.1, -0.1, length(q) - p * 1.6));`),
		],
		"flare-shake": ["Flare Shake", 1.17, cut("floodlight", 0.5)],
		"spotlight-in": ["Spotlight In", 2, cut("spotlight", 0.5)],
		backlight: ["Backlight", 2, cut("sunlight", 0.5)],
		"blue-flash": [
			"Blue Flash",
			1,
			over(`c = mix(c, grey(c) * vec3(0.2, 0.6, 1.8) + vec3(0.0, 0.1, 0.4), r);
	c += vec3(0.2, 0.5, 1.0) * pow(r, 3.0);
	c = mix(from(uv), c, p >= 0.5 ? 1.0 : step(0.35, fract(p * 6.0 + 0.4)));`),
		],
		"flash-halo": ["Flash Halo", 1.8, cut("halo")],
		"flash-in": ["Flash In", 1, cut("white-flash", 0.5)],
		flashbang: [
			"Flashbang",
			2,
			over(`c = mix(c, to(uv + vec2(0.04 * r, 0.0)), 0.5 * smoothstep(0.0, 0.2, r));
	c = mix(c, soft(uv, 0.05 * r, 1.0), 0.5 * smoothstep(0.0, 0.3, r));
	c = mix(c, vec3(1.0), smoothstep(0.15, 0.75, r));`),
		],
		"screen-flicker": ["Screen Flicker", 1.2, cut("strobe", 0.5)],
		"meteor-convergence": [
			"Meteor Convergence",
			2,
			over(`vec3 glow = vec3(0.0);
	for (int n = 0; n < 12; n++) {
		float h = float(n), t = ramp(hash(h) * 0.3, hash(h) * 0.3 + 0.35, p), far = (1.0 - t) * 1.2;
		vec2 way = vec2(cos(h * 2.4), sin(h * 2.4));
		glow += vec3(1.0, 0.65, 0.3) * exp(-segment(q, way * far, way * (far + 0.25)) * 90.0) * step(0.001, t) * step(t, 0.999);
	}
	float g = ramp(0.55, 1.0, p), size = g * g * 1.2;
	c = mix(from(uv), c, p >= 1.0 ? 1.0 : fill(length(q) - size) * step(0.001, g));
	c = screen(c, glow + vec3(1.0, 0.8, 0.5) * exp(-abs(length(q) - size) * 14.0) * smoothstep(0.4, 0.6, p) * (1.0 - g));`),
		],
		"hidden-flashlight": [
			"Hidden Flashlight",
			2,
			over(`vec2 spot = vec2(sin(p * 8.0) * 0.6, cos(p * 6.0) * 0.25) * (1.0 - smoothstep(0.5, 0.75, p));
	float size = 0.17 + pow(ramp(0.65, 1.0, p), 2.0) * 1.9, lit = smoothstep(size, size * 0.6, length(q - spot));
	c *= p >= 1.0 ? 1.0 : mix(0.02, 1.0, lit * ramp(0.0, 0.08, p));`),
		],
		"magic-appear": [
			"Magic Appear",
			2,
			play(
				paint(`float l = length(q), size = easeInOut(p) * 1.15, on = ramp(0.0, 0.1, p) * (1.0 - smoothstep(0.8, 1.0, p));
	c = mix(from(uv), to(uv), p >= 1.0 ? 1.0 : smoothstep(0.1, -0.1, l - size) * step(0.001, p));
	vec2 g = turn(p) * q * 16.0, f = abs(fract(g) - 0.5);
	c = screen(c, vec3(1.0, 0.85, 0.5) * on * step(0.55, hash(floor(g))) * exp(-(f.x * f.y) * 260.0 - length(f) * 5.0) * 2.0 * smoothstep(0.25, 0.0, abs(l - size)));`),
			),
		],
		"magic-burst": ["Magic Burst", 2, cut("rainbow-smoke", 0.45)],
	},
	mask: {
		"rotating-opening": [
			"Rotating Opening",
			1,
			play(
				paint(
					`vec2 v = turn((1.0 - p) * PI) * q; float gap = pow(p, 1.5) * 1.1; c = mix(from(uv), to(uv), p <= 0.0 ? 0.0 : fill(abs(v.y) - gap));`,
				),
			),
		],
		"windshield-wiper": ["Windshield Wiper", 0.5, cut("windshield-wiper")],
		"falling-circle": [
			"Falling Circle",
			1,
			play(
				paint(`float g = pow(ramp(0.55, 1.0, p), 2.0); vec2 v = q - vec2(0.0, 1.0 - bounce(ramp(0.0, 0.5, p)));
	c = mix(from(uv), to(uv), p >= 1.0 ? 1.0 : fill(length(v) - 0.2 - g * 1.1));`),
			),
		],
		"eye-of-the-universe": [
			"Eye of the Universe",
			2,
			play(
				paint(`float open = easeInOut(p) * 1.3, x = q.x / aspect() * 2.0, d = abs(q.y) - open * (1.0 - 0.6 * x * x) + 0.02 * (1.0 - p);
	float l = length(q); vec3 iris = rainbow(l * 1.5 - p) * (0.5 + 0.5 * cloudy(vec2(atan(q.y, q.x) * 3.0, l * 6.0 - p * 3.0))) * smoothstep(0.07, 0.1, l);
	c = mix(from(uv), mix(iris * vec3(0.6, 0.4, 1.0), to(uv), smoothstep(0.35, 0.8, p)), p >= 1.0 ? 1.0 : fill(d));`),
			),
		],
		"micro-shake-opening": [
			"Micro-Shake Opening",
			0.93,
			play(
				paint(
					`vec2 v = q + tremor(p * 28.0) * 0.05 * (1.0 - p); c = mix(from(uv), to(unsq(v)), p >= 1.0 ? 1.0 : fill(abs(v.y) - 0.55 * easeOut(p)) * step(0.001, p));`,
				),
			),
		],
		"tear-open": ["Tear Open", 1, cut("diagonal-tear")],
		"time-countdown": [
			"Time Countdown",
			2,
			play(
				reveal("fract(0.25 - atan(q.y, q.x) / (2.0 * PI))", {
					width: 0.004,
					edge: `float l = length(q), tick = step(0.94, cos(atan(q.y, q.x) * 12.0)); float on = 1.0 - smoothstep(0.85, 1.0, p);
	c = mix(c, vec3(1.0), on * (smoothstep(0.006, 0.0, abs(l - 0.36)) + tick * step(0.32, l) * step(l, 0.36)));`,
				}),
			),
		],
		"time-scroll": [
			"Time Scroll",
			2,
			play(
				paint(`float x = (easeInOut(p) * 1.16 - 0.08 - 0.5) * aspect(), d = q.x - x, w = 0.07;
	c = d < 0.0 || p >= 1.0 ? to(uv) : from(uv);
	if (p < 1.0 && abs(d) < w) { float z = d / w; c = vec3(0.78, 0.62, 0.38) * (0.35 + 0.75 * sqrt(1.0 - z * z)); }
	else if (d < 0.0) c *= 1.0 - 0.4 * smoothstep(0.2, 0.06, -d) * (1.0 - smoothstep(0.9, 1.0, p));`),
			),
		],
		"tap-to-open": [
			"Tap to Open",
			1.3,
			play(
				paint(`float press = ramp(0.0, 0.2, p) * (1.0 - ramp(0.25, 0.35, p)), size = pow(ramp(0.3, 1.0, p), 2.0) * 1.15, l = length(q);
	c = mix(from(uv), to(uv), size > 0.0 ? fill(l - size) : 0.0);
	c = mix(c, vec3(1.0), smoothstep(0.02, 0.0, l - 0.07 * press) * press * 0.9);
	c = mix(c, vec3(1.0), smoothstep(0.012, 0.0, abs(l - size * 1.12)) * step(0.001, size) * (1.0 - p));`),
			),
		],
		"draw-a-heart": [
			"Draw a Heart",
			1.6,
			play(
				paint(`float d = heart(q / 0.62) * 0.62, a = abs(atan(q.x, q.y + 0.03)) / PI, drawn = ramp(0.0, 0.5, p), g = pow(ramp(0.5, 1.0, p), 2.0) * 1.1;
	c = mix(from(uv), to(uv), p >= 1.0 ? 1.0 : p > 0.5 ? smoothstep(0.004, -0.004, d - g) : 0.0);
	c = mix(c, vec3(1.0, 0.25, 0.4), smoothstep(0.016, 0.008, abs(d - g)) * step(a, drawn) * step(0.001, p) * (1.0 - smoothstep(0.8, 1.0, p)));`),
			),
		],
		"magic-eye-open": [
			"Magic Eye Open",
			2,
			play(
				paint(`float open = p < 0.45 ? 0.22 * sin(ramp(0.0, 0.45, p) * PI) : easeInOut(ramp(0.45, 1.0, p)) * 1.3;
	float x = q.x / aspect() * 2.0, d = abs(q.y) - open * (1.0 - 0.6 * x * x);
	c = mix(from(uv), soft(uv, 0.04 * (1.0 - p), 1.0), p >= 1.0 ? 1.0 : smoothstep(0.02, -0.02, d + 0.02));
	c += vec3(0.5, 0.35, 1.0) * exp(-abs(d) * 25.0) * (1.0 - p) * step(0.02, open);`),
			),
		],
		"bandw-quick-brush": [
			"B&W Quick Brush",
			0.5,
			play(
				reveal("uv.x * 0.8 + 0.2 * noise(vec2(uv.y * 26.0, uv.x * 2.0))", {
					width: 0.015,
					edge: `float late = p >= 1.0 ? 1.0 : smoothstep(0.1, 0.5, d + p - 0.45);
	c = mix(from(uv), mix(grey(to(uv)) * 1.15, to(uv), late), m);`,
				}),
			),
		],
		"black-bars-open": [
			"Black Bars Open",
			2,
			over(
				`c = mix(vec3(0.0), c, p >= 1.0 ? 1.0 : fill(abs(q.y) - 0.52 * easeInOut(p)));`,
			),
		],
	},
	slide: {
		"drop-down": [
			"Drop Down",
			1.4,
			slide(0, 1, "", { ease: "bounce(p)", shutter: 0.02 }),
		],
		"side-slide": ["Side Slide", 0.6, slide(1.15, 0, `q.x += q.y * 0.35 * r;`)],
		collision: [
			"Collision",
			2,
			slide(
				-1,
				0,
				`q += tremor(p * 30.0) * 0.16 * ramp(0.28, 0.32, p) * (1.0 - ramp(0.32, 1.0, p));`,
				{ ease: "easeIn(ramp(0.0, 0.3, p))", isFull: false },
			),
		],
		"card-scroll": ["Card Scroll", 2, cut("film-roll", 0.3)],
		"scroll-up": [
			"Scroll Up",
			1,
			enter(`q.y += 3.0 * r;`, {
				shutter: 0.08,
				isFull: false,
				light: ``,
				ease: "easeOut(p)",
			}),
		],
		"flash-up": [
			"Flash Up",
			0.7,
			slide(0, -1, "", { shutter: 0.14, light: `c += r * 0.9;` }),
		],
		"shaky-pan": [
			"Shaky Pan",
			0.567,
			slide(1, 0, `q.y += 0.14 * r * sin(p * 50.0);`),
		],
		"streak-slide": [
			"Streak Slide",
			0.5,
			slide(1.3, 0, `q.x += 0.5 * r * noise(vec2(uv.y * 60.0, 2.0));`, {
				shutter: 0.2,
			}),
		],
		"swaying-fall": [
			"Swaying Fall",
			1.3,
			slide(
				0,
				1.2,
				`q = turn(0.5 * r * sin(p * 12.0)) * q; q.x += 0.35 * r * sin(p * 12.0);`,
				{ ease: "1.0 - pow(1.0 - p, 2.0)" },
			),
		],
		"roll-in": ["Roll In", 1.63, slide(-1.1, 0, `q = turn(2.0 * PI * r) * q;`)],
		"crawl-in": [
			"Crawl In",
			1.5,
			slide(0, -1, `q = turn(0.07 * sin(p * 25.0) * step(0.01, r)) * q;`, {
				ease: "(floor(p * 5.0) + easeInOut(fract(p * 5.0))) / 5.0",
			}),
		],
		bump: [
			"Bump",
			2,
			slide(
				1,
				0,
				`q.x -= 0.16 * sin(ramp(0.35, 0.75, p) * PI); q.x /= 1.0 - 0.2 * sin(ramp(0.35, 0.75, p) * PI);`,
				{ ease: "easeIn(ramp(0.0, 0.35, p))" },
			),
		],
		"slow-fall": [
			"Slow Fall",
			2,
			slide(0, 0.45, `shown = p;`, { ease: "1.0 - pow(1.0 - p, 2.0)" }),
		],
	},
	space: {
		"3d-phone": [
			"3D Phone",
			2,
			play(
				moving(`float r = 1.0 - easeInOut(p); if (p >= 1.0) return to(uv);
	vec3 k = card(uv, vec3(0.0, -0.4 * r, 1.5 * r), rotY(1.3 * r) * rotX(0.3 * r));
	vec2 v = sq(k.xy); float d = box(v, vec2(aspect(), 1.0) * 0.5 - 0.03) - 0.03;
	if (k.z <= 0.0 || d > 0.045) return from(uv);
	return d > 0.0 ? vec3(d > 0.035 ? 0.55 : 0.04) : to(k.xy);`),
			),
		],
		"floating-card-grid": [
			"Floating Card Grid",
			2,
			play(
				moving(`float r = 1.0 - easeInOut(p); if (p >= 1.0) return to(uv);
	vec3 k = card(uv, vec3(0.0, 0.0, 2.6 * r), rotY(0.6 * r) * rotX(0.35 * r));
	vec2 cell = floor(k.xy), g = fract(k.xy);
	if (k.z <= 0.0 || max(abs(cell.x), abs(cell.y)) > 2.0 || box(sq(g), vec2(aspect(), 1.0) * 0.5 - 0.05 * min(r * 8.0, 1.0)) > 0.0) return from(uv);
	float bob = ramp(0.0, 0.5, p * 1.6 - 0.12 * length(cell)); return mix(from(uv), to(g), bob);`),
			),
		],
		"earth-zoom": [
			"Earth Zoom",
			1.7,
			play(
				moving(`float g = easeInOut(p), size = mix(0.12, 1.3, g), l = length(q) / size; if (p >= 1.0) return to(uv);
	if (l > 1.0) return from(uv) + vec3(0.2, 0.5, 1.0) * exp(-(l - 1.0) * 14.0) * (1.0 - g);
	float z = sqrt(1.0 - l * l); vec2 s = q / size; vec2 ball = vec2(atan(s.x, z), asin(clamp(s.y, -1.0, 1.0))) / PI + vec2((1.0 - g) * 2.0, 0.0);
	vec3 c = to(mix(ball + 0.5, uv, smoothstep(0.45, 1.0, g))); return c * mix(0.35 + 0.65 * z, 1.0, g);`),
			),
		],
		unfold: [
			"Unfold",
			0.5,
			enter(
				`q.x /= max(ramp(0.3, 1.0, p), 0.004); q.y /= max(easeOut(ramp(0.0, 0.35, p)), 0.004);`,
				{ ease: "p" },
			),
		],
		"3d-switch": ["3D Switch", 1.1, cut("rolling-cube")],
		"3d-card": [
			"3D Card",
			1.63,
			play(
				moving(`if (p >= 1.0) return to(uv);
	float r = 1.0 - easeOut(p);
	vec4 best = vec4(VOID, 1e9);
	put(best, card(uv, vec3(0.0, 0.0, 1.2 * r), rotY(1.2 * r * cos(p * 5.0)) * rotX(0.5 * r)), true, 1.0 - 0.3 * r);
	return mix(from(uv), best.rgb, ramp(0.0, 0.15, p));`),
			),
		],
		"cube-split": ["Cube Split", 1.5, cut("tile-flip")],
		"dimension-crossing": ["Dimension Crossing", 2, cut("inner-cube")],
		"flip-book": ["Flip Book", 1.6, rewind("page-turn")],
		"fly-closer": [
			"Fly Closer",
			1.6,
			play(
				moving(`if (p >= 1.0) return to(uv);
	float r = 1.0 - easeOut(p);
	vec4 best = vec4(VOID, 1e9);
	put(best, card(uv, vec3(0.9 * r, 1.2 * r, 7.0 * r), rotZ(0.5 * r) * rotX(0.4 * r)), true, 1.0);
	return best.rgb;`),
			),
		],
		"magic-cube-iii": [
			"Magic Cube III",
			1.1,
			pieces(
				3,
				3,
				"mod(cell.x * 2.0 + cell.y, 3.0) / 2.0",
				`v.x /= max(cos(r * PI * 0.5), 0.001); v.y *= 1.0 + 0.5 * r * v.x;`,
				{ light: `c *= 1.0 - 0.6 * r;` },
			),
		],
	},
	split: {
		"block-explosion": ["Block Explosion", 2, rewind("break-apart")],
		blinds: ["Blinds", 0.5, cut("blinds")],
		"sliding-blocks": ["Sliding Blocks", 0.5, cut("block-slide")],
		"cross-open": ["Cross Open", 1.1, cut("cross-cut")],
		"oblique-lines": [
			"Oblique Lines",
			0.667,
			play(reveal("0.75 * fract((q.x + q.y) * 5.0) + 0.25 * uv.x")),
		],
		"puzzled-up": ["Puzzled Up", 1.7, cut("puzzle-pieces")],
		tesseract: ["Tesseract", 1.333, cut("square-split")],
		"triple-pop": [
			"Triple Pop",
			1.18,
			play(
				moving(`if (p >= 1.0) return to(uv); vec3 c = from(uv);
	for (int n = 0; n < 3; n++) {
		float s = overshoot(ramp(float(n) * 0.22, float(n) * 0.22 + 0.5, p)) * (0.4 + 0.3 * float(n));
		vec2 at = scaled(uv, max(s, 0.001));
		if (inside(at)) c = to(at) * (0.6 + 0.2 * float(n));
		if (n < 2 && inside(at)) return mix(c, to(uv), ramp(0.8, 1.0, p));
	}
	return c;`),
			),
		],
		"pixel-puzzle": [
			"Pixel Puzzle",
			2,
			pieces(24, 14, "hash(cell)", `v += 0.0;`, {
				light: `c = mix(to(at), c, step(0.6, t));`,
			}),
		],
		split: ["Split", 1, cut("split-vertical")],
		"split-buzz": [
			"Split Buzz",
			2,
			enter(
				`float row = floor(uv.y * 7.0); q.x += (hash(row + floor(p * 18.0)) - 0.5) * 0.7 * r; shown = ramp(0.0, 0.1, p);`,
				{ ease: "p" },
			),
		],
		"split-screen-slide": ["Split Screen Slide", 1, cut("split-1")],
		"split-screen-flip": [
			"Split Screen Flip",
			0.7,
			pieces(
				2,
				2,
				"(cell.x + cell.y) * 0.4",
				`v.x /= max(cos(r * PI * 0.5), 0.001);`,
				{ light: `c *= 1.0 - 0.5 * r;` },
			),
		],
		"layered-rings": ["Layered Rings", 2, cut("circle-split-2")],
		"curtain-open": ["Curtain Open", 2, cut("stage-curtain", 0.45)],
		jigsaw: ["Jigsaw", 1.067, cut("grid-shuffle", 0.3)],
		"diagonal-opening": ["Diagonal Opening", 1.67, cut("split-diagonal")],
		"bar-unfold": [
			"Bar Unfold",
			1,
			pieces(1, 9, "abs(cell.y - 4.0) / 4.0", `v.x /= max(1.0 - r, 0.001);`),
		],
		"slide-strips": ["Slide Strips", 1.4, cut("multi-track")],
		"glass-cut": ["Glass Cut", 1, cut("tilted-slices")],
		"mended-mirror": ["Mended Mirror", 1.7, rewind("glass-shatter")],
		converge: [
			"Converge",
			2,
			play(
				moving(
					`if (p >= 1.0) return to(uv);
	vec3 c = from(uv);
	float r = 1.0 - easeOut(p);
	for (int x = 0; x < 4; x++) for (int y = 0; y < 3; y++) {
		vec2 grid = vec2(4.0, 3.0), mid = (vec2(float(x), float(y)) + 0.5) / grid - 0.5;
		vec2 at = uv - mid * 4.0 * r, local = (at - 0.5 - mid) * grid;
		if (max(abs(local.x), abs(local.y)) <= 0.5) c = to(at);
	}
	return c;`,
					{ samples: 8 },
				),
			),
		],
		"negative-shatter": [
			"Negative Shatter",
			1,
			play(
				moving(`if (p >= 1.0) return to(uv);
	vec2 g = q * 3.5 + vec2(noise(q * 3.0), noise(q * 3.0 + 9.0)) * 1.6, id = floor(g);
	float t = ramp(hash(id) * 0.55, hash(id) * 0.55 + 0.45, p), r = 1.0 - easeOut(t);
	if (t <= 0.0) return from(uv);
	vec3 c = to(unsq(turn((hash(id + 3.0) - 0.5) * r) * q / (1.0 + 0.5 * r)));
	return mix(1.0 - c, c, step(0.75, t));`),
			),
		],
	},
};
