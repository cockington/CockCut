import { moving, paint, swap } from "../shaders/builders";
import { defineTransitions } from "./define";

/** Both clips ride one wave that sweeps across the frame. */
function ripplePush({ direction }: { direction: string }): string {
	return moving(
		`float k = peak(p), e = easeInOut(p);
	vec2 d = ${direction};
	vec2 w = vec2(sin(uv.y * 14.0 + p * 18.0), sin(uv.x * 12.0 + p * 16.0)) * 0.05 * k;
	vec2 a = uv - d * e + w;
	float over = d.x != 0.0 ? (d.x < 0.0 ? a.x - 1.0 : -a.x) : (d.y < 0.0 ? a.y - 1.0 : -a.y);
	return over < 0.0 || p <= 0.0 ? from(a) : to(a + d);`,
	);
}

export const DISTORTION_TRANSITIONS = defineTransitions({
	category: "distortion",
	entries: {
		twist: [
			"Twist",
			0.5,
			"warp bend wring",
			swap(
				`q = turn(s * e * 3.0 * (q.y + 0.1)) * q;
	q /= 1.0 + e * 0.5;`,
				{ shutter: 0.04 },
			),
		],
		swirl: [
			"Swirl",
			0.5,
			"vortex whirlpool spiral",
			paint(
				`float a = k * k * 9.0 * exp(-length(q) * 2.6);
	c = both(unsq(turn(a) * q), p);`,
			),
		],
		"color-swirl": [
			"Color Swirl",
			1,
			"vortex rainbow spiral rgb",
			paint(`float r = length(q), w = k * k * 8.0 * exp(-r * 2.2);
	c = vec3(both(unsq(turn(w * 1.15) * q), p).r, both(unsq(turn(w) * q), p).g, both(unsq(turn(w * 0.85) * q), p).b);
	float arm = 0.5 + 0.5 * sin(atan(q.y, q.x) * 3.0 + w + r * 14.0);
	c = screen(c, rainbow(atan(q.y, q.x) / 6.2832 + w * 0.2) * arm * k * 0.6);`),
		],
		"color-ripple": [
			"Color Ripple",
			1,
			"rings water rainbow wave",
			paint(`float r = length(q), wave = sin(r * 34.0 - p * 26.0) * k;
	vec2 d = q / max(r, 0.001) * wave * 0.05;
	c = vec3(both(unsq(q + d * 1.5), p).r, both(unsq(q + d), p).g, both(unsq(q + d * 0.5), p).b);
	c = screen(c, rainbow(r * 2.0 - p * 2.0) * max(wave, 0.0) * 0.5);`),
		],
		ripple: [
			"Wide Ripple",
			1.5,
			"water drop rings pond",
			paint(`float r = length(q), front = p * 1.9;
	float wave = sin((r - front) * 24.0) * exp(-abs(r - front + 0.2) * 4.0) * smoothstep(0.0, 0.3, k);
	vec2 at = unsq(q + q / max(r, 0.001) * wave * 0.09);
	float m = p >= 1.0 ? 1.0 : smoothstep(0.0, 0.5, front - 0.15 - r) * step(0.001, p);
	c = mix(from(at), to(at), m) + wave * 0.12;`),
		],
		"water-left": [
			"Water Wave Left",
			0.5,
			"liquid push wobble",
			ripplePush({ direction: "vec2(-1.0, 0.0)" }),
		],
		"water-right": [
			"Water Wave Right",
			0.5,
			"liquid push wobble",
			ripplePush({ direction: "vec2(1.0, 0.0)" }),
		],
		"water-roll": [
			"Water Roll",
			0.5,
			"liquid vertical curl wobble",
			ripplePush({ direction: "vec2(0.0, 1.0)" }),
		],
		slosh: [
			"Slosh",
			0.6,
			"liquid jelly sway tilt",
			swap(
				`q.y += sin(q.x * 4.0 + p * 14.0) * 0.16 * k + q.x * s * e * 0.5;
	q.x += sin(q.y * 5.0 - p * 12.0) * 0.1 * k;
	q /= 1.0 + k * 0.2;`,
			),
		],
		"big-wave": [
			"Big Wave",
			0.83,
			"sea surge bend curve",
			moving(
				`float front = mix(-0.35, 1.35, easeInOut(p)) + sin(uv.y * 5.0 + p * 6.0) * 0.16 * peak(p);
	float d = front - uv.x;
	vec2 at = uv + vec2(0.35 * exp(-abs(d) * 7.0) * sign(d) * peak(p), 0.0);
	if (p <= 0.0) return from(uv);
	if (p >= 1.0) return to(uv);
	vec3 c = d > 0.0 ? to(at) : from(at);
	return c * (1.0 - 0.45 * exp(-abs(d) * 18.0));`,
			),
		],
		whirl: [
			"Whirl",
			1.5,
			"black hole spin collapse",
			swap(
				`float r = length(q);
	q = turn(s * e * 10.0 / (1.0 + r * 3.0)) * q * (1.0 + e * 2.0);`,
				{
					shutter: 0.03,
					light: `c *= 1.0 - e * smoothstep(0.35, 0.0, length(sq(v_uv)) - 0.1) * 0.8;`,
				},
			),
		],
		"rainbow-twist": [
			"Rainbow Twist",
			1,
			"ribbon colour bend",
			paint(`float b = sin(q.x * 3.0 + p * 9.0) * k;
	vec2 at = q + vec2(0.0, b * 0.25);
	at = turn(b * 0.6) * at / (1.0 + k * 0.3);
	c = both(unsq(at), p);
	float ribbon = exp(-pow((q.y + b * 0.25) * 4.0, 2.0));
	c = screen(c, rainbow(q.y * 2.2 + b * 0.6) * ribbon * smoothstep(0.0, 0.5, k));`),
		],
		kaleidoscope: [
			"Kaleidoscope",
			1.45,
			"mirror symmetry pattern trippy",
			paint(`float w = smoothstep(0.0, 0.45, k), a = atan(q.y, q.x) + p * 3.0, r = length(q);
	float wedge = PI / 4.0;
	a = abs(mod(a, wedge) - wedge * 0.5);
	vec2 folded = vec2(cos(a), sin(a)) * r * 1.3 - vec2(0.25, 0.1);
	c = mix(both(uv, p), both(unsq(folded), p), w);`),
		],
		fisheye: [
			"Fisheye",
			0.5,
			"bulge lens barrel wide",
			swap(
				`float r = length(q);
	q *= mix(1.0, 0.35 + r * r * 1.6, smoothstep(0.0, 1.0, k));`,
			),
		],
		"fisheye-2": [
			"Fisheye II",
			0.5,
			"lens ball round globe",
			paint(`float w = smoothstep(0.0, 0.6, k), r = length(q), edge = mix(1.3, 0.48, w);
	float z = sqrt(max(0.0, 1.0 - r * r / (edge * edge)));
	vec2 at = q / mix(1.0, 0.35 + z * 1.1, w);
	c = fringed(unsq(at), (uv - 0.5) * 0.04 * w, p) * mix(1.0, smoothstep(0.0, 0.35, z), w);`),
		],
		"fisheye-spin": [
			"Fisheye Spin",
			1,
			"lens ball rotate",
			swap(
				`float r = length(q);
	q = turn(s * e * PI) * q * mix(1.0, 0.4 + r * r * 1.7, smoothstep(0.0, 0.8, k));`,
				{ shutter: 0.07, samples: 16 },
			),
		],
		"water-drop": [
			"Water Drop",
			0.5,
			"droplet lens refract",
			paint(`float radius = easeInOut(p) * 1.3 + 0.0001, r = length(q);
	float rim = smoothstep(0.35, 0.0, (radius - r) / radius) * step(r, radius);
	vec2 at = unsq(q * (1.0 - rim * 0.45 * smoothstep(0.0, 0.3, k)));
	c = p > 0.0 && (r < radius || p >= 1.0) ? to(at) * (1.0 - rim * 0.25 * k) : from(uv);
	vec2 n = q / radius - vec2(-0.45, 0.5);
	c += smoothstep(0.12, 0.0, length(n)) * k * 0.9;`),
		],
		"water-drops": [
			"Raindrops",
			1,
			"rain window droplets wet glass",
			paint(`float w = smoothstep(0.0, 0.4, k);
	vec2 bend = vec2(0.0);
	float glint = 0.0;
	for (int n = 0; n < 2; n++) {
		float size = n == 0 ? 7.0 : 15.0;
		vec2 v = q * size + vec2(0.0, p * 3.0), cell = floor(v);
		vec2 g = fract(v) - 0.3 - 0.4 * vec2(hash(cell), hash(cell + 5.0));
		float r = 0.12 + 0.2 * hash(cell + 9.0), d = length(g);
		if (d < r) { bend = g / r * 0.22; glint = smoothstep(0.4, 0.0, length(g / r - vec2(-0.35, 0.4))); }
	}
	vec3 fog = soft(uv, 0.03 * w, p) * (1.0 - 0.12 * w);
	c = length(bend) > 0.0 ? mix(fog, both(uv - bend * w, p) + glint * 0.6, w) : fog;`),
		],
		melt: [
			"Melt",
			1.5,
			"drip liquid wax slide down",
			paint(`float column = noise(vec2(q.x * 9.0, 1.0)) * 0.6 + noise(vec2(q.x * 26.0, 7.0)) * 0.25;
	float drop = easeIn(ramp(0.0, 1.35, p * 2.0 - column)) * 1.2;
	float y = uv.y + drop;
	float edge = 1.0 - y;
	c = y < 1.0 && p < 1.0 ? from(vec2(uv.x, y)) * (1.0 + 0.5 * exp(-edge * 60.0) * step(0.001, drop)) : to(uv) * (1.0 - 0.3 * exp(edge * 16.0) * (1.0 - p));`),
		],
		"glass-refraction": [
			"Glass Refraction",
			1.01,
			"prism pane bevel shift",
			paint(`float x = uv.x - mix(-0.35, 1.35, easeInOut(p));
	float pane = smoothstep(0.3, 0.28, abs(x));
	float edge = smoothstep(0.2, 0.29, abs(x)) * pane;
	vec2 bend = vec2(-x * 0.5 - sign(x) * edge * 0.15, 0.0);
	vec3 a = vec3(from(uv + bend * 1.1).r, from(uv + bend).g, from(uv + bend * 0.9).b);
	vec3 b = vec3(to(uv + bend * 1.1).r, to(uv + bend).g, to(uv + bend * 0.9).b);
	vec3 glass = mix(a, b, smoothstep(0.1, -0.1, x)) * 1.08 + edge * 0.2;
	c = mix(x > 0.0 ? from(uv) : to(uv), glass, pane);`),
		],
		"glass-blocks": [
			"Glass Blocks",
			1.3,
			"bathroom tiles refract squares",
			paint(`float w = smoothstep(0.0, 0.5, k);
	vec2 g = fract(q * 7.0) - 0.5;
	vec2 bend = g * abs(g) * 2.0;
	float seam = smoothstep(0.42, 0.5, max(abs(g.x), abs(g.y)));
	c = both(uv + bend * 0.35 * w, p) * (1.0 + (bend.y - bend.x) * 0.5 * w) + seam * 0.18 * w;`),
		],
		bulge: [
			"Bulge",
			1,
			"inflate balloon swell pop",
			swap(
				`float r = length(q);
	q *= 1.0 - smoothstep(0.75, 0.0, r) * e * (p < 0.5 ? 0.92 : -0.8);`,
			),
		],
		absorb: [
			"Absorb",
			1,
			"suck vacuum black hole genie",
			moving(
				`float e = easeIn(ramp(0.0, 0.85, p));
	vec2 hole = vec2(0.0, -0.1), v = q - hole;
	float r = length(v), pull = e * 2.4;
	vec2 at = unsq(hole + turn(pull * 1.2 * exp(-r * 2.0)) * v * (1.0 + pull * pull * (0.6 + r)));
	bool held = inside(at) && p < 0.85;
	return held ? from(at) * (1.0 - 0.4 * e) : to(unsq(q / (1.0 + 0.12 * (1.0 - ramp(0.5, 1.0, p)))));`,
			),
		],
		"wave-left": [
			"Flutter Left",
			0.5,
			"flag cloth wave side",
			swap(
				`q.x += s * e * 1.4;
	q.y += sin(q.x * 9.0 + p * 10.0) * 0.1 * k;`,
				{ shutter: 0.07, samples: 18 },
			),
		],
		"wave-up": [
			"Flutter Up",
			0.5,
			"flag cloth wave vertical",
			swap(
				`q.y -= s * e * 1.2;
	q.x += sin(q.y * 9.0 + p * 10.0) * 0.1 * k;`,
				{ shutter: 0.07, samples: 18 },
			),
		],
		hypnotic: [
			"Hypnotic Spiral",
			1.5,
			"swirl black white dizzy clown",
			paint(`float r = length(q), a = atan(q.y, q.x) / 6.2832;
	float spiral = fract(a * 2.0 + log(r + 0.05) * 1.4 + p * 3.0);
	float ink = smoothstep(0.48, 0.5, spiral) * smoothstep(1.0, 0.98, spiral);
	float w = smoothstep(0.05, 0.6, k);
	vec3 base = side(unsq(turn(k * k * 2.0) * q / (1.0 + k * 0.4)), p);
	c = mix(base, mix(base * 0.15, vec3(0.97), ink), w * 0.9);`),
		],
		shockwave: [
			"Shockwave",
			0.9,
			"explosion blast ring force",
			paint(`float front = (1.0 - pow(1.0 - p, 1.5)) * 1.4, r = length(q);
	float ring = exp(-pow((r - front) * 8.0, 2.0)) * smoothstep(0.0, 0.1, k);
	vec2 n = q / max(r, 0.001);
	vec2 at = unsq(q - n * ring * 0.28);
	bool passed = p > 0.0 && (r < front || p >= 1.0);
	vec2 split = n / vec2(aspect(), 1.0) * ring * 0.04;
	c = passed ? vec3(to(at + split).r, to(at).g, to(at - split).b) : vec3(from(at + split).r, from(at).g, from(at - split).b);
	c += ring * 0.3;`),
		],
		liquify: [
			"Liquify",
			1.2,
			"fluid flow marble morph",
			paint(`vec2 v = q * 1.6;
	vec2 warp = vec2(fbm(v + p), fbm(v + 20.0 - p)) - 0.45;
	warp = vec2(fbm(v + warp * 3.0), fbm(v + warp * 3.0 + 9.0)) - 0.45;
	float w = pow(k, 1.3) * 0.7;
	c = mix(from(uv + warp * w), to(uv - warp * w), smoothstep(0.3, 0.7, p + warp.x * 0.4 * k));`),
		],
		morph: [
			"Morph",
			1,
			"shape warp melt face luma",
			paint(`vec3 a = from(uv), b = to(uv);
	vec2 da = (a.rg + a.b) * 0.5 - 0.5, db = (b.rg + b.b) * 0.5 - 0.5;
	float m = smoothstep(0.1, 0.9, p);
	vec2 d = mix(da, db, 0.5) * 0.35;
	c = mix(from(uv + d * m), to(uv - d * (1.0 - m)), m);`),
		],
		"stretch-pixels": [
			"Pixel Stretch",
			1,
			"smear lines drag streak",
			paint(`// Everything beyond the edge repeats the column of pixels at the edge.
	float edge = 0.5 * (1.0 - easeInOut(ramp(0.0, 0.45, p))), back = 0.5 * easeInOut(ramp(0.55, 1.0, p));
	float x = uv.x - 0.5;
	vec3 a = from(vec2(0.5 + sign(x) * min(abs(x), edge), uv.y));
	vec3 b = to(vec2(0.5 + sign(x) * min(abs(x), back), uv.y));
	c = mix(a, b, smoothstep(0.42, 0.58, p));`),
		],
	},
});
