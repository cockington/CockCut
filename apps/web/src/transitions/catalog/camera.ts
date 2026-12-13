import { moving, paint, swap } from "../shaders/builders";
import { defineTransitions } from "./define";

const FRINGE = `c = vec3(side(unsq(q * (1.0 + e * 0.12)), p).r, c.g, side(unsq(q * (1.0 - e * 0.12)), p).b);`;

/** One clip sits inside the other and the camera flies between them. */
function endlessZoom({ inward }: { inward: boolean }): string {
	return moving(
		`float e = easeInOut(${inward ? "p" : "1.0 - p"});
	// The outer clip grows 1 -> 5 while the inner one grows 0.2 -> 1.
	float zoom = pow(5.0, e);
	vec2 outer = unsq(q / zoom), inner = unsq(q / (zoom / 5.0));
	float hole = box(q / (zoom / 5.0), vec2(0.5 * aspect(), 0.5));
	float m = smoothstep(0.06, -0.06, hole) * smoothstep(0.0, 0.25, e);
	m = max(m, smoothstep(0.9, 1.0, e));
	return mix(${inward ? "from(outer), to(inner)" : "to(outer), from(inner)"}, m);`,
		{ shutter: 0.08 },
	);
}

export const CAMERA_TRANSITIONS = defineTransitions({
	category: "camera",
	entries: {
		"rotate-cw": [
			"Rotate CW",
			0.5,
			"clockwise spin turn",
			swap(`q = turn(-s * e * PI * 0.5) * q / (1.0 + e * 0.3);`, {
				shutter: 0.09,
				samples: 20,
			}),
		],
		"rotate-ccw": [
			"Rotate CCW",
			0.5,
			"counterclockwise anticlockwise spin turn",
			swap(`q = turn(s * e * PI * 0.5) * q / (1.0 + e * 0.3);`, {
				shutter: 0.09,
				samples: 20,
			}),
		],
		"rotate-cw-2": [
			"Rotate CW II",
			0.8,
			"clockwise spin zoom",
			swap(`q = turn(-s * e * PI) * q / (1.0 + e * 1.6);`, {
				shutter: 0.08,
				samples: 20,
			}),
		],
		"rotate-ccw-2": [
			"Rotate CCW II",
			0.8,
			"counterclockwise anticlockwise spin zoom",
			swap(`q = turn(s * e * PI) * q / (1.0 + e * 1.6);`, {
				shutter: 0.08,
				samples: 20,
			}),
		],
		"rotate-depth": [
			"Rotate Depth",
			0.9,
			"spin tunnel away",
			swap(`q = turn(-s * e * PI * 0.75) * q * (1.0 + e * 2.5);`, {
				shutter: 0.08,
				samples: 18,
			}),
		],
		"swing-rotate": [
			"Swing Rotate",
			1,
			"pendulum sway tilt",
			swap(
				`float swing = sin(p * PI * 5.0) * k * k * 0.55;
	q = turn(swing) * (q - vec2(0.0, 0.5)) / (1.0 + k * 0.5) + vec2(0.0, 0.5);`,
			),
		],
		"endless-zoom": [
			"Endless Zoom",
			0.5,
			"infinite through pass inside",
			endlessZoom({ inward: true }),
		],
		"endless-zoom-2": [
			"Endless Zoom II",
			0.5,
			"infinite out pass reveal",
			endlessZoom({ inward: false }),
		],
		"pass-through": [
			"Pass Through",
			0.8,
			"fly tunnel depth",
			moving(
				`float e = easeInOut(p);
	float r = length(q) / (0.5 * length(vec2(aspect(), 1.0)));
	vec3 near = from(unsq(q / (1.0 + e * 6.0)));
	vec3 far = to(unsq(q * mix(2.2, 1.0, e)));
	float hole = smoothstep(0.0, 0.35, e * 1.35 - r);
	return mix(near, far * mix(0.5, 1.0, e), hole);`,
				{ shutter: 0.1, samples: 16 },
			),
		],
		"snap-zoom": [
			"Snap Zoom",
			0.9,
			"crash punch fast",
			swap(`q /= 1.0 + e * (p < 0.5 ? 4.0 : 0.9);`, {
				shutter: 0.1,
				samples: 18,
				light: FRINGE,
			}),
		],
		"turbo-zoom": [
			"Turbo Zoom",
			0.8,
			"speed extreme fast hyper",
			swap(`q /= pow(12.0, e * s);`, { shutter: 0.09, samples: 20 }),
		],
		"zoom-to-change": [
			"Zoom to Change",
			0.8,
			"push continuous",
			swap(`q /= pow(3.0, e * s);`, { shutter: 0.09, samples: 18 }),
		],
		"zoom-bounce": [
			"Zoom Bounce",
			0.8,
			"elastic lens spring",
			swap(
				`float spring = p < 0.5 ? e : e * cos((p - 0.5) * 26.0);
	q *= 1.0 + spring * 0.9;`,
			),
		],
		"zoom-shake": [
			"Zoom Shake",
			1,
			"impact hit quake",
			swap(
				`q = turn(tremor(p * 40.0).x * k * k * 0.3) * q / (1.0 + e * 1.5);
	q += tremor(p * 45.0 + 7.0) * k * k * 0.3;`,
			),
		],
		"shaky-inhale": [
			"Shaky Inhale",
			1,
			"suck breath pull shake",
			swap(
				`q *= 1.0 + e * 2.2;
	q += tremor(p * 36.0) * k * 0.25 * (1.0 + e);`,
				{ light: FRINGE },
			),
		],
		"jerky-camera": [
			"Jerky Camera",
			0.9,
			"handheld jump steps",
			swap(
				`float f = floor(p * 14.0);
	vec2 jump = vec2(hash(f), hash(f + 9.0)) - 0.5;
	float b = smoothstep(0.05, 0.5, k);
	q = turn((hash(f + 3.0) - 0.5) * 0.35 * b) * q / (1.0 + b * (0.2 + hash(f + 5.0) * 0.6)) + jump * 0.3 * b;`,
				{ shutter: 0.02 },
			),
		],
		jitter: [
			"Jitter",
			0.8,
			"shake tremble vibrate",
			swap(
				`q = q / (1.0 + k * 0.12) + vec2(sin(p * 95.0), cos(p * 77.0)) * 0.05 * k;`,
			),
		],
		"jitter-2": [
			"Jitter II",
			0.8,
			"shake tremble rotate",
			swap(
				`q = turn(sin(p * 80.0) * 0.12 * k) * q / (1.0 + k * 0.3) + tremor(p * 60.0) * 0.1 * k;`,
			),
		],
		vibrate: [
			"Vibrate",
			0.5,
			"shake vertical buzz",
			swap(
				`q.y = q.y / (1.0 + k * 0.15) + sin(p * 110.0) * 0.07 * k;
	q.x /= 1.0 + k * 0.15;`,
			),
		],
		"shake-down": [
			"Shake Down",
			1.3,
			"drop vertical impact",
			moving(
				`float e = easeInOut(ramp(0.1, 0.6, p)), k = peak(p);
	vec2 shift = vec2(tremor(p * 40.0).x * 0.12 * k, e + tremor(p * 45.0 + 3.0).y * 0.12 * k);
	vec2 a = uv + shift;
	return a.y < 1.0 ? from(a) : to(a - vec2(0.0, 1.0));`,
				{ shutter: 0.05 },
			),
		],
		"quake-zoom-in": [
			"Quake Zoom In",
			1,
			"shock rumble bigger",
			swap(
				`float beat = abs(sin(p * PI * 4.0));
	q = q / (1.0 + k * 0.5 + beat * k * 0.6) + tremor(p * 50.0) * beat * 0.16 * k;`,
			),
		],
		"quake-zoom-out": [
			"Quake Zoom Out",
			1,
			"shock rumble smaller",
			swap(
				`float beat = abs(sin(p * PI * 4.0));
	q = q * (1.0 + k * 0.4 + beat * k * 0.6) + tremor(p * 50.0) * beat * 0.16 * k;`,
			),
		],
		heartbeat: [
			"Heartbeat Zoom",
			1.2,
			"pulse beat love",
			swap(
				`float t = fract(p * 3.0);
	float beat = exp(-9.0 * t) * smoothstep(0.0, 0.05, t) + 0.6 * exp(-9.0 * abs(t - 0.3));
	q /= 1.0 + beat * smoothstep(0.0, 0.3, k) * 0.5;`,
				{
					light: `c = mix(c, c * vec3(1.3, 0.75, 0.75), beat * smoothstep(0.0, 0.3, k) * 0.7);`,
				},
			),
		],
		"flip-zoom": [
			"Flip & Zoom",
			1.2,
			"mirror upside roll",
			swap(
				`q = turn(s * e * PI) * q / (1.0 + e * 0.8);
	q.x += s * e * 0.8;`,
				{ shutter: 0.07, samples: 18 },
			),
		],
		impact: [
			"Impact",
			1,
			"hit smash punch bass",
			swap(
				`float hit = p < 0.5 ? easeIn(p * 2.0) * 0.3 : exp(-(p - 0.5) * 9.0) * (1.0 - ramp(0.8, 1.0, p));
	q = q / (1.0 + hit) + tremor(p * 70.0) * hit * 0.25;`,
				{ light: `c *= 1.0 + hit * 0.9;` },
			),
		],
		"lens-up": [
			"Lens Up",
			1,
			"tilt pan perspective vertical",
			swap(
				`q /= 1.0 + e * 0.6;
	q.x *= 1.0 - q.y * s * e * 0.9;
	q.y -= s * e * 1.3;`,
				{ shutter: 0.08, samples: 18 },
			),
		],
		"lens-down": [
			"Lens Down",
			1,
			"tilt pan perspective vertical",
			swap(
				`q /= 1.0 + e * 0.6;
	q.x *= 1.0 + q.y * s * e * 0.9;
	q.y += s * e * 1.3;`,
				{ shutter: 0.08, samples: 18 },
			),
		],
		sway: [
			"Sway",
			0.7,
			"pan shake side whip",
			swap(
				`q.x += s * e * 1.6 + sin(p * 40.0) * 0.06 * k;
	q = turn(s * e * 0.25) * q / (1.0 + e * 0.25);`,
				{ shutter: 0.08, samples: 18 },
			),
		],
		"micro-shake": [
			"Micro Shake",
			1,
			"subtle handheld tremble",
			swap(
				`float b = smoothstep(0.0, 0.5, k);
	q = q / (1.0 + b * 0.06) + tremor(p * 70.0) * 0.045 * b;`,
			),
		],
		"elastic-tug": [
			"Elastic Tug",
			1.2,
			"spring pull jelly",
			swap(
				`float spring = p < 0.5 ? -e : e * cos((p - 0.5) * 30.0);
	q.x += spring * 0.35 * (1.0 - 1.2 * q.y * q.y);
	q /= 1.0 + e * 0.3;`,
			),
		],
		"twinkle-zoom": [
			"Twinkle Zoom",
			1,
			"star sparkle shine",
			swap(`q /= 1.0 + e * 2.0;`, {
				shutter: 0.09,
				functions: `float glint(vec2 v, float size) {
	v = abs(v) / size;
	return exp(-length(v) * 3.0) + exp(-v.x * 22.0 - v.y * 2.5) + exp(-v.y * 22.0 - v.x * 2.5);
}`,
				light: `float shine = 0.0;
	for (int n = 0; n < 7; n++) {
		float h = float(n);
		vec2 at = (fract(h * vec2(0.755, 0.57) + vec2(0.15, 0.3)) - 0.5) * vec2(aspect(), 1.0) * 0.85;
		shine += 1.5 * glint(sq(v_uv) - at, 0.14 + 0.16 * hash(h + 40.0)) * (0.5 + 0.5 * sin(p * PI * 4.0 + h * 2.4));
	}
	c = screen(c, vec3(1.0, 0.95, 0.8) * shine * smoothstep(0.0, 0.4, k));`,
			}),
		],
		"glow-dolly": [
			"Glow Dolly",
			1,
			"light move shine",
			swap(`q /= pow(2.2, e * s);`, {
				shutter: 0.08,
				light: `c = screen(c, pow(c, vec3(1.5)) * k * 1.3 + vec3(1.0, 0.8, 0.5) * e * 0.5);`,
			}),
		],
		"focus-zoom": [
			"Focus Zoom",
			1,
			"crosshair target aim lens",
			paint(
				`float e = smoothstep(0.0, 1.0, k);
	float r = length(q), ring = 0.42 - 0.16 * e;
	vec3 outer = soft(uv, e * 0.04, p) * (1.0 - 0.55 * e);
	vec3 lens = side(unsq(q / (1.0 + e * 0.9)), p);
	c = mix(outer, lens, mix(1.0, smoothstep(0.004, -0.004, r - ring), smoothstep(0.0, 0.05, e)));
	float mark = fill(abs(r - ring) - 0.004);
	mark += fill(segment(abs(q), vec2(ring - 0.03, 0.0), vec2(ring + 0.04, 0.0)) - 0.003);
	mark += fill(segment(abs(q), vec2(0.0, ring - 0.03), vec2(0.0, ring + 0.04)) - 0.003);
	c = mix(c, vec3(1.0), min(mark, 1.0) * smoothstep(0.0, 0.2, e));`,
			),
		],
	},
});
