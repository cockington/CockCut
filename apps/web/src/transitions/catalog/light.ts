import { paint, reveal, strobe, swap } from "../shaders/builders";
import { defineTransitions } from "./define";

/** A glowing bar sweeps the frame and leaves the incoming clip behind it. */
function scan({ field, color }: { field: string; color: string }): string {
	return reveal(field, {
		width: 0.004,
		edge: `float lit = smoothstep(0.0, 0.1, k);
	c = screen(c, ${color} * (exp(-abs(d) * 22.0) + exp(-abs(d) * 160.0)) * lit * 1.2);
	c = mix(c, vec3(1.0), exp(-abs(d) * 320.0) * lit);`,
	});
}

/** Bright outlines of whatever is on screen. */
const OUTLINE = `float outline(vec2 uv, float p) {
	vec2 px = 1.5 / u_resolution;
	vec3 gx = both(uv + vec2(px.x, 0.0), p) - both(uv - vec2(px.x, 0.0), p);
	vec3 gy = both(uv + vec2(0.0, px.y), p) - both(uv - vec2(0.0, px.y), p);
	return smoothstep(0.03, 0.3, length(gx) + length(gy));
}`;

export const LIGHT_TRANSITIONS = defineTransitions({
	category: "light",
	entries: {
		beam: [
			"Beam",
			0.5,
			"ray light sweep",
			paint(`float x = uv.x + uv.y * 0.35 - mix(-0.6, 1.9, p);
	float w = 0.05 + 0.35 * k;
	c = p >= 1.0 ? to(uv) : mix(from(uv), to(uv), smoothstep(0.04, -0.04, x) * smoothstep(0.0, 0.05, p));
	c += exp(-x * x / (w * w)) * k * 2.2 * vec3(1.0, 0.92, 0.75);`),
		],
		"glare-2": [
			"Glare II",
			0.5,
			"lens flare anamorphic blue",
			paint(`vec2 at = vec2(mix(-0.8, 0.8, p), 0.12), v = q - at;
	float streak = exp(-abs(v.y) * 26.0) * exp(-abs(v.x) * 1.3);
	float core = 0.05 / (length(v) + 0.04), ghosts = 0.0;
	for (int n = 1; n < 5; n++) {
		float r = 0.04 + 0.04 * float(n);
		ghosts += smoothstep(r, r - 0.02, length(q + at * float(n) * 0.35)) * 0.16;
	}
	c += (streak * vec3(0.3, 0.6, 1.0) * 2.2 + core * vec3(0.9, 0.95, 1.0) + ghosts * vec3(0.5, 0.8, 0.6)) * k * 1.6;
	c += smoothstep(0.75, 1.0, k);`),
		],
		"glare-3": [
			"Glare III",
			0.5,
			"lens flare rainbow ring halo",
			paint(`vec2 v = q - vec2(0.45, 0.3) * (1.0 - p * 1.4);
	float r = length(v), w = 0.15 + p * 0.9;
	float ring = exp(-pow((r - w) * 9.0, 2.0));
	float rays = pow(0.5 + 0.5 * sin(atan(v.y, v.x) * 14.0 + p * 4.0), 6.0) / (1.0 + r * 5.0);
	c = screen(c, rainbow((r - w) * 3.0 + 0.2) * ring * k * 1.3);
	c += (rays + 0.06 / (r + 0.05)) * k * vec3(1.0, 0.95, 0.85) + smoothstep(0.75, 1.0, k);`),
		],
		bloom: [
			"Bloom",
			1,
			"glow overexposed soft",
			paint(`c = screen(both(uv, p), pow(soft(uv, k * 0.09, p), vec3(1.4)) * k * 1.8);
	c = mix(c, vec3(1.0, 0.98, 0.95), pow(k, 4.0) * 0.85);`),
		],
		"glare-dissolve": [
			"Glare Dissolve",
			2,
			"flare slow rainbow dreamy",
			paint(`c = mix(from(uv), to(uv), smoothstep(0.2, 0.8, p));
	float n = fbm(q * 1.2 + vec2(p * 1.5, 0.0));
	vec3 leak = rainbow(n * 1.4 + p) * smoothstep(0.35, 0.85, n + 0.25 * k);
	float sun = exp(-3.0 * length(q - vec2(mix(-0.9, 0.9, p), 0.4)));
	c = screen(c, (leak * 0.7 + sun * vec3(1.0, 0.85, 0.6)) * smoothstep(0.0, 0.8, k));`),
		],
		flashbulb: [
			"Flashbulb",
			0.5,
			"camera photo strobe pop",
			paint(`float pop = p < 0.5 ? smoothstep(0.38, 0.5, p) : exp(-(p - 0.5) * 11.0) * (1.0 - ramp(0.85, 1.0, p));
	c = c * (1.0 + pop * 2.5) + pop * (1.1 - 0.5 * length(q));`),
		],
		"light-spots": [
			"Light Spots",
			0.5,
			"bokeh flicker dots",
			paint(`vec3 glow = vec3(0.0);
	for (int n = 0; n < 16; n++) {
		float h = float(n), r = 0.08 + 0.2 * hash(h + 27.0);
		vec2 at = (vec2(hash(h + 1.0), hash(h + 14.0)) - 0.5) * vec2(aspect(), 1.0);
		float on = smoothstep(0.0, 0.4, k - hash(h + 44.0) * 0.5);
		glow += smoothstep(r, r * 0.7, length(q - at)) * on * mix(vec3(1.0, 0.75, 0.35), vec3(1.0, 0.45, 0.6), hash(h + 60.0)) * 0.5;
	}
	c = screen(screen(c, glow), glow * k) + smoothstep(0.7, 1.0, k) * 0.7;`),
		],
		"light-spots-2": [
			"Light Spots II",
			0.5,
			"bokeh cool dots burst",
			paint(`vec3 glow = vec3(0.0);
	for (int n = 0; n < 26; n++) {
		float h = float(n), a = hash(h) * 6.2832, r = 0.02 + 0.06 * hash(h + 20.0);
		vec2 at = vec2(cos(a), sin(a)) * (0.15 + p * (0.5 + hash(h + 10.0)));
		glow += exp(-pow(length(q - at) / r, 2.0)) * rainbow(0.5 + hash(h + 30.0) * 0.4);
	}
	c = screen(c, glow * smoothstep(0.0, 0.5, k)) + pow(k, 5.0) * 0.8;`),
		],
		strobe: [
			"Strobe",
			0.5,
			"flash flicker white",
			strobe(4, `c = mix(c, vec3(1.0), on * 0.9);`),
		],
		"strobe-2": [
			"Strobe II",
			0.5,
			"flash flicker black",
			strobe(4, `c *= 1.0 - on;`),
		],
		"strobe-3": [
			"Strobe III",
			0.5,
			"flash flicker swap alternate",
			strobe(
				5,
				`c = on > 0.5 ? (p < 0.5 ? to(uv) : from(uv)) * 1.4 + 0.1 : c;`,
			),
		],
		"black-white-flash": [
			"Black & White Flash",
			1.2,
			"mono flicker contrast",
			strobe(
				6,
				`float l = smoothstep(0.3, 0.7, luma(c));
	c = on > 0.5 ? vec3(mod(i, 4.0) < 2.0 ? l : 1.0 - l) : c;`,
			),
		],
		"negative-flash": [
			"Negative Flash",
			1,
			"invert burst strobe",
			strobe(5, `c = on > 0.5 ? 1.0 - vec3(luma(c)) : c;`),
		],
		"color-negative-strobe": [
			"Color Negative Strobe",
			1,
			"invert rainbow flicker",
			strobe(6, `c = on > 0.5 ? abs(rainbow(i * 0.17) - c) : c;`),
		],
		"red-white-flash": [
			"Red & White Flash",
			1,
			"strobe alarm flicker",
			strobe(
				5,
				`vec3 tint = mod(i, 4.0) < 2.0 ? vec3(1.0, 0.05, 0.08) : vec3(1.0);
	c = on > 0.5 ? mix(tint * (0.35 + luma(c)), tint, 0.4) : c;`,
			),
		],
		"fluorescent-scan": [
			"Fluorescent Scan",
			0.8,
			"neon outline edge green",
			reveal("uv.y", {
				width: 0.003,
				functions: OUTLINE,
				edge: `float lit = smoothstep(0.0, 0.15, k);
	c = mix(c, vec3(0.02, 0.05, 0.04) + outline(uv, p) * vec3(0.3, 1.0, 0.6), exp(-abs(d) * 5.0) * lit);
	c += exp(-abs(d) * 120.0) * vec3(0.5, 1.0, 0.7) * lit;`,
			}),
		],
		"light-scan": [
			"Light Scan",
			0.5,
			"sweep shine bar white",
			scan({ field: "uv.x", color: "vec3(1.0, 0.95, 0.85)" }),
		],
		"red-scan": [
			"Red Scan",
			1,
			"laser sweep bar",
			scan({ field: "1.0 - uv.y", color: "vec3(1.0, 0.1, 0.08)" }),
		],
		"blue-scan": [
			"Blue Scan",
			1,
			"laser sweep bar",
			scan({ field: "uv.x", color: "vec3(0.1, 0.45, 1.0)" }),
		],
		"laser-cut": [
			"Laser Cut",
			1.2,
			"beam slice diagonal sword",
			paint(`vec2 n = normalize(vec2(0.45, 1.0));
	float d = dot(q, n), along = dot(q, vec2(n.y, -n.x)) / aspect() + 0.5;
	float cut = ramp(0.0, 0.4, p) * 1.4 - 0.2, open = easeIn(ramp(0.4, 1.0, p)) * 1.2;
	bool gone = p >= 1.0 || abs(d) < open;
	c = gone ? to(uv) : from(unsq(q - n * sign(d) * open));
	float edge = abs(abs(d) - open);
	float lit = smoothstep(0.02, 0.0, along - cut) * step(0.001, p) * (1.0 - ramp(0.85, 1.0, p));
	c += (exp(-edge * 60.0) * vec3(1.0, 0.25, 0.1) + exp(-edge * 400.0)) * lit * 1.3;`),
		],
		lightsaber: [
			"Lightsaber Slash",
			1,
			"sword beam slice neon",
			reveal("uv.x * 0.6 + uv.y * 0.4", {
				width: 0.003,
				edge: `float lit = smoothstep(0.0, 0.1, k);
	c = screen(c, vec3(0.15, 1.0, 0.35) * exp(-abs(d) * 18.0) * lit);
	c = mix(c, vec3(0.95, 1.0, 0.95), smoothstep(0.016, 0.010, abs(d)) * lit);`,
			}),
		],
		"light-leaks": [
			"Light Leaks",
			1,
			"film warm vintage sun",
			paint(`c = both(uv, p);
	float a = fbm(vec2(uv.x * 1.2 - p * 2.0, uv.y * 0.6 + 3.0));
	float b = fbm(vec2(uv.x * 0.9 + p * 1.6, uv.y * 0.9 + 11.0));
	float sides = smoothstep(0.75, 0.0, uv.x) + smoothstep(0.4, 1.1, uv.x);
	vec3 leak = vec3(1.0, 0.35, 0.1) * smoothstep(0.35, 0.75, a) * 1.3 + vec3(1.0, 0.2, 0.5) * smoothstep(0.4, 0.8, b);
	c = screen(c, leak * k * 1.4 * (0.4 + 0.6 * sides)) + pow(k, 4.0) * vec3(0.55, 0.35, 0.2);`),
		],
		"hot-shimmers": [
			"Hot Shimmers",
			1,
			"heat haze golden sparkle",
			paint(`vec2 rise = vec2(0.0, -p * 14.0);
	vec2 haze = vec2(noise(q * 9.0 + rise), noise(q * 9.0 + 40.0 + rise)) - 0.5;
	c = soft(uv + haze * 0.07 * k, 0.012 * k, p);
	vec2 cell = floor(q * 40.0 + vec2(0.0, -p * 10.0));
	float spark = step(0.965, hash(cell)) * (0.5 + 0.5 * sin(p * 50.0 + hash(cell + 2.0) * 9.0));
	c = screen(c, vec3(1.0, 0.55, 0.15) * k * (0.35 + luma(c) * 0.9) + vec3(1.0, 0.85, 0.5) * spark * k);`),
		],
		"dazzle-pulse": [
			"Dazzle Pulse",
			0.7,
			"rays beat burst disco",
			paint(`float a = atan(q.y, q.x), pulse = 0.6 + 0.4 * sin(p * 38.0);
	float rays = pow(0.5 + 0.5 * sin(a * 18.0 + p * 9.0), 3.0);
	c = screen(c, rainbow(a / 6.2832 + p) * rays * k * pulse * (0.3 + length(q)) * 1.8) + pow(k, 5.0);`),
		],
		"light-burst": [
			"Light Burst",
			1,
			"god rays explosion sun",
			paint(`vec3 rays = vec3(0.0);
	float j = jitter(uv);
	for (int n = 0; n < 24; n++) {
		float t = (float(n) + j) / 24.0;
		vec3 tap = both(unsq(q * (1.0 - t * 0.85)), p);
		rays += tap * tap * (1.0 - t);
	}
	c = screen(both(uv, p), rays / 7.0 * k * vec3(1.0, 0.9, 0.7)) + pow(k, 4.0) * 1.1 / (0.6 + length(q));`),
		],
		"star-burst": [
			"Star Burst",
			1.3,
			"explosion sparkle particles",
			paint(`float glow = 0.0;
	for (int n = 0; n < 40; n++) {
		float h = float(n), a = hash(h) * 6.2832;
		vec2 far = vec2(cos(a), sin(a)) * easeOut(p) * (0.3 + hash(h + 50.0)) * 1.2;
		glow += exp(-segment(q, far * 0.75, far) * 160.0) * (1.0 - p);
	}
	float flash = exp(-pow((p - 0.5) * 7.0, 2.0)) * smoothstep(0.0, 0.2, k);
	c = screen(c, vec3(1.0, 0.9, 0.65) * glow * 1.5 * smoothstep(0.0, 0.1, p)) + flash * 0.9 / (0.5 + length(q));`),
		],
		halo: [
			"Icy Halo",
			1.2,
			"ring cold blue circle",
			paint(`float r = length(q), w = p * 1.4;
	float ring = exp(-abs(r - w) * 14.0) + exp(-abs(r - w * 0.7) * 30.0) * 0.5;
	c = mix(from(uv), to(uv), p >= 1.0 ? 1.0 : smoothstep(0.0, -0.12, r - w) * smoothstep(0.0, 0.1, p));
	c = screen(c, mix(vec3(0.3, 0.7, 1.0), rainbow(r * 3.0 - p * 2.0), 0.3) * ring * smoothstep(0.0, 0.3, k) * 1.2);`),
		],
		sunset: [
			"Sunset Flash",
			1.5,
			"orange warm sun glow",
			paint(`c = both(uv, p);
	float sun = length(q - vec2(0.0, mix(0.45, -0.35, p)));
	vec3 sky = mix(vec3(1.0, 0.35, 0.15), vec3(0.75, 0.2, 0.5), uv.y);
	c = mix(c, c * sky * 1.6 + sky * 0.25, smoothstep(0.0, 0.7, k));
	c = screen(c, vec3(1.0, 0.8, 0.45) * (exp(-sun * 5.0) * 1.6 + smoothstep(0.16, 0.15, sun)) * smoothstep(0.0, 0.5, k));`),
		],
		sunlight: [
			"Strong Sunlight",
			2,
			"bright rays window warm",
			paint(`float a = atan(q.y - 0.7, q.x + aspect() * 0.55);
	float rays = fbm(vec2(a * 9.0, p * 1.5)) * 0.9 + 0.1;
	float fall = max(0.0, 1.1 - 0.45 * length(q - vec2(-aspect() * 0.5, 0.5)));
	c = screen(both(uv, p), vec3(1.0, 0.9, 0.65) * rays * fall * smoothstep(0.0, 0.9, k) * 1.5) + pow(k, 5.0) * 0.5;`),
		],
		spotlight: [
			"Spotlight",
			1.1,
			"stage circle dark theatre",
			paint(`vec2 at = vec2(sin(p * 9.0) * 0.45, cos(p * 7.0) * 0.2) * k;
	float dark = smoothstep(0.0, 0.5, k), r = mix(1.6, 0.26, dark);
	float pool = smoothstep(r, r * 0.8, length(q - at));
	c = both(uv, p) * mix(1.0, pool * 1.25 + 0.04, dark);`),
		],
		"rainbow-caustics": [
			"Rainbow Caustics",
			1.5,
			"water light prism pool",
			paint(`vec2 v = q * 4.0;
	float t = p * 5.0, w = 0.0;
	for (int n = 1; n < 4; n++) {
		v += vec2(sin(v.y * 1.4 + t), cos(v.x * 1.3 - t)) * 0.7;
		w += 0.08 / (abs(sin(v.x + v.y)) + 0.08);
	}
	c = both(uv + vec2(sin(v.y), cos(v.x)) * 0.02 * k, p);
	c = screen(c, rainbow(v.x * 0.12 + p) * w * 0.4 * smoothstep(0.0, 0.8, k));`),
		],
		aurora: [
			"Aurora",
			1.5,
			"polar northern green sky",
			paint(`float n = fbm(vec2(q.x * 2.0 + p, p * 2.0));
	float band = exp(-abs(q.y - (n - 0.5) * 1.2 - 0.12) * 3.0) * (0.6 + 0.4 * noise(vec2(q.x * 40.0, p * 6.0)));
	c = mix(from(uv), to(uv), smoothstep(0.25, 0.75, p)) * (1.0 - 0.4 * k);
	c = screen(c, mix(vec3(0.1, 1.0, 0.6), vec3(0.5, 0.2, 1.0), uv.y + n - 0.5) * band * smoothstep(0.0, 0.7, k) * 1.5);`),
		],
		"neon-flash": [
			"Neon",
			0.6,
			"outline edges glow pink",
			paint(
				`vec3 neon = mix(vec3(1.0, 0.1, 0.7), vec3(0.1, 0.8, 1.0), 0.5 + 0.5 * sin(uv.x * 5.0 + p * 12.0));
	c = mix(both(uv, p), vec3(0.03, 0.0, 0.08) + neon * outline(uv, p) * 1.5, smoothstep(0.0, 0.5, k));`,
				OUTLINE,
			),
		],
		"neon-frames": [
			"Neon Frames",
			0.8,
			"tunnel squares outline glow",
			paint(`float glow = 0.0;
	for (int n = 0; n < 6; n++) {
		float t = fract(p * 1.5 + float(n) / 6.0);
		glow += exp(-abs(box(q, vec2(aspect(), 1.0) * 0.6 * t)) * 70.0) * t;
	}
	c = side(unsq(q / (1.0 + punch(p))), p) * (1.0 - 0.5 * smoothstep(0.0, 0.5, k));
	c = screen(c, rainbow(length(q) - p * 2.0) * glow * smoothstep(0.0, 0.3, k) * 1.4);`),
		],
		"lightflow-scan": [
			"Lightflow Scan",
			1.4,
			"streams lines speed glow",
			reveal("uv.x * 0.75 + noise(vec2(uv.y * 34.0, 2.0)) * 0.25", {
				width: 0.01,
				edge: `float tail = exp(-max(d, 0.0) * 7.0) * smoothstep(-0.02, 0.0, d);
	vec3 tone = mix(vec3(0.2, 0.6, 1.0), vec3(1.0, 0.4, 0.8), noise(vec2(uv.y * 12.0, 5.0)));
	c = screen(c, tone * tail * smoothstep(0.0, 0.15, k) * 1.3);`,
			}),
		],
		"elastic-glow": [
			"Elastic & Glowing",
			0.8,
			"spring bounce shine",
			swap(
				`float spring = p < 0.5 ? e : e * cos((p - 0.5) * 28.0);
	q /= 1.0 + spring * 0.7;`,
				{ light: `c = screen(c, pow(c, vec3(1.3)) * e * 1.4 + e * 0.35);` },
			),
		],
		fireworks: [
			"Fireworks",
			1.5,
			"celebration burst party sparks",
			paint(`vec3 glow = vec3(0.0);
	for (int b = 0; b < 6; b++) {
		float h = float(b) * 13.0 + 2.0, t = ramp(float(b) * 0.12, float(b) * 0.12 + 0.4, p);
		vec2 at = (fract(float(b) * vec2(0.618, 0.43) + vec2(0.2, 0.6)) - 0.5) * vec2(aspect() * 0.8, 0.6) + vec2(0.0, 0.1);
		vec2 v = q - at + vec2(0.0, t * t * 0.12);
		float a = (floor(atan(v.y, v.x) / 6.2832 * 24.0) + 0.5) / 24.0 * 6.2832;
		vec2 far = vec2(cos(a), sin(a)) * easeOut(t) * 0.4;
		glow += exp(-segment(v, far * 0.7, far) * 170.0) * rainbow(float(b) * 0.28) * (1.0 - t) * step(0.001, t) * 2.0;
	}
	c = both(uv, p) * (1.0 - 0.6 * smoothstep(0.0, 0.5, k));
	c = screen(c, glow);`),
		],
		"rainbow-smoke": [
			"Rainbow Smoke",
			1.5,
			"colour powder holi cloud",
			paint(`float n = fbm(q * 2.2 + fbm(q * 2.0 + p * 2.0) * 1.6 - p);
	float cover = smoothstep(0.0, 0.35, k * 1.5 - n - length(q) * 0.15);
	vec3 powder = mix(rainbow(n * 1.2 + uv.x * 0.6), vec3(1.0), 0.15) * (0.55 + n * 0.8);
	c = mix(c, powder, cover);`),
		],
	},
});
