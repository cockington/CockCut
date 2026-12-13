import { paint, reveal, swap } from "../shaders/builders";
import { defineTransitions } from "./define";

/** Smoke billows in, hides the cut and thins out. */
function smoke({
	color,
	flow = "vec2(p * 1.2, -p * 0.8)",
	thick = 1.6,
}: {
	color: string;
	flow?: string;
	thick?: number;
}): string {
	return paint(`vec2 v = q * 1.8 + ${flow};
	float n = fbm(v + fbm(v * 1.3 + p * 1.5) * 1.5), fine = fbm(v * 3.0 - p * 2.0);
	float cover = smoothstep(0.0, 0.5, k * ${thick.toFixed(2)} - (1.0 - n) * 0.9);
	c = mix(c, ${color} * (0.65 + 0.5 * fine), cover);`);
}

/** The outgoing clip burns away behind a glowing edge. */
function burn({
	field,
	glow,
	ash = "vec3(0.04, 0.02, 0.01)",
}: {
	field: string;
	glow: string;
	ash?: string;
}): string {
	return reveal(field, {
		width: 0.008,
		edge: `float lit = smoothstep(0.0, 0.1, k);
	c = mix(c, ${ash}, smoothstep(-0.1, -0.01, d) * step(d, 0.0) * lit * 0.95);
	c += ${glow} * (exp(-abs(d) * 45.0) * 1.5 + exp(-abs(d) * 14.0) * 0.4) * lit;
	c += vec3(1.0, 0.95, 0.7) * exp(-abs(d) * 190.0) * lit;`,
	});
}

/** Flat cartoon layers sweep over the frame one after another. */
function toon({ front, tones }: { front: string; tones: string }): string {
	return paint(`vec3 tones[3] = vec3[3](${tones});
	float f = floor(p * 16.0) / 16.0, jag = ${front};
	c = from(uv);
	if (p > 0.0) {
		for (int n = 0; n < 3; n++) if (jag < p * 2.3 - float(n) * 0.16) c = tones[n];
		if (jag < p * 2.3 - 0.75 || p >= 1.0) c = to(uv);
	}`);
}

/** Scratches, dust and gate weave of an old print. */
const OLD_FILM = `vec3 print_(vec3 c, vec2 uv, float f, float w) {
	float scratch = 0.0;
	for (int n = 0; n < 3; n++) {
		float h = hash(f + float(n) * 17.0);
		scratch += smoothstep(0.0018, 0.0, abs(uv.x - h - sin(uv.y * 3.0) * 0.004)) * step(0.4, hash(f + float(n) * 5.0));
	}
	vec2 cell = floor(uv * vec2(22.0, 13.0));
	vec2 g = fract(uv * vec2(22.0, 13.0)) - vec2(hash(cell + f), hash(cell + f + 4.0));
	float dust = step(0.985, hash(cell * 1.3 + f)) * smoothstep(0.16, 0.1, length(g) + noise(g * 14.0) * 0.1);
	float vignette = 1.0 - dot(uv - 0.5, uv - 0.5) * 1.5;
	vec3 tone = luma(c) * vec3(1.12, 0.98, 0.74) * (0.9 + 0.2 * hash(f)) * vignette;
	tone += scratch * 0.5 - dust * 0.8 + (hash(uv * 700.0 + f) - 0.5) * 0.16;
	return mix(c, tone, w);
}`;

export const EFFECTS_TRANSITIONS = defineTransitions({
	category: "effects",
	entries: {
		"white-smoke": [
			"White Smoke",
			0.5,
			"fog cloud puff",
			smoke({ color: "vec3(0.95, 0.96, 0.98)" }),
		],
		"black-smoke": [
			"Black Smoke",
			0.5,
			"dark fog soot",
			smoke({ color: "vec3(0.08, 0.08, 0.09)" }),
		],
		"smoke-screen": [
			"Smoke",
			1.5,
			"grey fog billow slow",
			smoke({
				color: "vec3(0.55, 0.56, 0.6)",
				flow: "vec2(0.0, -p * 2.2)",
				thick: 1.9,
			}),
		],
		"clouds-2": [
			"Clouds II",
			0.5,
			"sky fly through white",
			paint(`float n = 0.0;
	for (int l = 0; l < 3; l++) n = max(n, cloudy(q * (2.4 - float(l) * 0.5) / (1.0 + p * (1.0 + float(l))) + float(l) * 9.0));
	float cover = smoothstep(0.0, 0.4, k * 1.7 - (1.0 - n) * 1.1);
	c = side(unsq(q / (p < 0.5 ? 1.0 + p * 0.4 : 1.0 + (1.0 - p) * 0.4)), p);
	c = mix(c, mix(vec3(0.72, 0.82, 0.94), vec3(1.0), n), cover);`),
		],
		ink: [
			"Ink",
			0.5,
			"water black drop chinese spread",
			reveal(
				"length(q + (vec2(fbm(q * 3.0), fbm(q * 3.0 + 9.0)) - 0.45) * 0.7) * 0.72 + (fbm(q * 9.0) - 0.45) * 0.16",
				{
					width: 0.05,
					edge: `c = mix(c, vec3(0.03, 0.03, 0.05), smoothstep(0.0, 0.6, rim) * 0.9 * smoothstep(0.0, 0.1, k));`,
				},
			),
		],
		"white-ink": [
			"White Ink",
			0.5,
			"milk water bloom flower",
			reveal(
				"length(q + (vec2(fbm(q * 4.0 + 5.0), fbm(q * 4.0 + 14.0)) - 0.45) * 0.8) * 0.72 + (fbm(q * 11.0) - 0.45) * 0.2",
				{
					width: 0.09,
					edge: `c = mix(c, vec3(0.97), smoothstep(0.0, 0.7, rim) * smoothstep(0.0, 0.1, k));`,
				},
			),
		],
		"ink-splash": [
			"Ink Splatter",
			1,
			"paint blots spray drops",
			paint(`float d = 9.0;
	for (int n = 0; n < 12; n++) {
		float h = float(n), t = ramp(hash(h) * 0.55, hash(h) * 0.55 + 0.45, p);
		vec2 v = q - (vec2(hash(h + 3.0), hash(h + 6.0)) - 0.5) * vec2(aspect(), 1.0);
		float a = atan(v.y, v.x), r = 0.46 * pow(t, 0.6) * (0.6 + hash(h + 9.0));
		float spike = pow(noise(vec2(a * 5.0 + h * 9.0, h)), 3.0) * 0.5 + noise(vec2(a * 2.0, h * 4.0)) * 0.35;
		d = min(d, t <= 0.0 ? 9.0 : length(v) - r * (0.6 + spike));
	}
	float ink = fill(d), open = smoothstep(0.0, 0.25, p * 1.35 - 0.35 - cloudy(q * 2.5) * 0.75);
	c = mix(from(uv), vec3(0.04, 0.03, 0.07), max(ink, smoothstep(0.4, 0.55, p)) * step(0.001, p));
	c = mix(c, to(uv), p >= 1.0 ? 1.0 : open * smoothstep(0.5, 0.6, p));`),
		],
		burn: [
			"Burn",
			0.5,
			"fire paper ember hole",
			burn({ field: "cloudy(q * 3.0)", glow: "vec3(1.0, 0.4, 0.05)" }),
		],
		"burn-2": [
			"Burn II",
			0.5,
			"fire paper ember sweep edge",
			burn({
				field: "uv.y * 0.6 + cloudy(q * 4.0) * 0.4",
				glow: "vec3(1.0, 0.3, 0.03)",
			}),
		],
		"burn-3": [
			"Burn III",
			0.5,
			"blue fire flame center",
			burn({
				field: "length(q) * 0.65 + cloudy(q * 4.0 + 7.0) * 0.35",
				glow: "vec3(0.15, 0.45, 1.0)",
				ash: "vec3(0.0, 0.01, 0.05)",
			}),
		],
		"flame-wall": [
			"Flames",
			0.8,
			"fire wall rise inferno hot",
			paint(`float n = fbm(vec2(q.x * 3.5, q.y * 1.8 - p * 6.0)) * 0.6 + fbm(vec2(q.x * 8.0, q.y * 4.0 - p * 11.0)) * 0.4;
	float height = mix(-0.5, 2.3, p), heat = (height - uv.y) * 1.6 + (n - 0.45) * 1.6;
	float gone = (height - 1.15 - uv.y) * 1.8 + (n - 0.45) * 1.4;
	float fire = smoothstep(0.0, 0.25, heat) * (1.0 - smoothstep(0.0, 0.3, gone));
	vec3 tone = mix(vec3(0.75, 0.06, 0.0), vec3(1.0, 0.55, 0.05), smoothstep(0.1, 0.6, heat));
	tone = mix(tone, vec3(1.0, 0.93, 0.55), smoothstep(0.6, 1.3, heat + n * 0.4 - 0.2));
	c = mix(mix(from(uv), to(uv), smoothstep(0.0, 0.2, gone)), tone, fire);
	c = p <= 0.0 ? from(uv) : p >= 1.0 ? to(uv) : c;`),
		],
		"anime-cloud": [
			"Anime Clouds",
			0.5,
			"cartoon puff flat comic",
			toon({
				front:
					"uv.x * 1.1 + 0.35 - 0.16 * abs(sin(uv.y * 11.0 + 0.5)) - 0.1 * abs(sin(uv.y * 23.0 + f * 3.0))",
				tones: "vec3(0.55, 0.78, 1.0), vec3(0.82, 0.92, 1.0), vec3(1.0)",
			}),
		],
		"anime-swirl": [
			"Anime Swirl",
			0.5,
			"cartoon vortex flat comic",
			toon({
				front:
					"fract(atan(q.y, q.x) / 6.2832 * 3.0 + length(q) * 1.3 - f * 1.5) * 0.5 + length(q) * 0.85",
				tones:
					"vec3(0.2, 0.15, 0.6), vec3(0.35, 0.5, 1.0), vec3(0.85, 0.95, 1.0)",
			}),
		],
		"anime-flame": [
			"Anime Flame",
			0.5,
			"cartoon fire flat comic",
			toon({
				front:
					"uv.y + 0.4 - 0.45 * abs(fract(uv.x * 6.0 + sin(uv.y * 5.0 + f * 12.0) * 0.25) - 0.5) - 0.3 * noise(vec2(uv.x * 9.0, f * 16.0))",
				tones:
					"vec3(0.95, 0.15, 0.05), vec3(1.0, 0.55, 0.05), vec3(1.0, 0.95, 0.45)",
			}),
		],
		"anime-lightning": [
			"Anime Lightning",
			0.5,
			"cartoon thunder bolt electric flat",
			paint(`float f = floor(p * 16.0), d = 9.0;
	for (int n = 0; n < 3; n++) {
		float h = float(n) * 7.0 + f, x = (hash(h) - 0.5) * aspect() * 0.9;
		float y = q.y * 7.0, i0 = floor(y), t = fract(y);
		float zig = mix(hash(i0 + h * 3.0), hash(i0 + 1.0 + h * 3.0), t) - 0.5;
		d = min(d, abs(q.x - x - zig * 0.45) - 0.018 * (1.0 + q.y));
	}
	float w = smoothstep(0.0, 0.25, k);
	c = mix(c, c * 0.25 + vec3(0.1, 0.05, 0.3), w);
	c = mix(c, vec3(1.0, 0.85, 0.1), fill(d - 0.02) * step(0.08, k));
	c = mix(c, vec3(1.0), fill(d) * step(0.08, k));
	c = mod(f, 4.0) == 3.0 && k > 0.35 ? vec3(1.0) - c * 0.5 : c;`),
		],
		"speed-lines": [
			"Anime Speed",
			1,
			"manga lines rush focus comic",
			paint(`float a = atan(q.y, q.x) / 6.2832 * 110.0, f = floor(p * 18.0), r = length(q);
	float id = floor(a), len = 0.28 + 0.4 * hash(vec2(id, f));
	float line = step(0.45, hash(vec2(id, f + 8.0))) * step(len, r + 0.35 * (k - 0.6)) * smoothstep(0.5, 0.2, abs(fract(a) - 0.5) / (0.2 + r));
	c = side(unsq(q / (1.0 + punch(p) * 0.8)), p);
	c = mix(c, vec3(1.0), line * smoothstep(0.05, 0.3, k));`),
		],
		electric: [
			"Electric",
			0.6,
			"lightning plasma current arcs",
			paint(`float glow = 0.0, f = floor(p * 20.0);
	for (int n = 0; n < 4; n++) {
		float h = float(n) * 3.7 + f;
		float y = (fbm(vec2(q.x * 2.5 + h * 5.0, h)) - 0.47) * 1.5 + (hash(h) - 0.5) * 0.5;
		glow += 0.007 / (abs(q.y - y) + 0.003) * (0.4 + 0.6 * hash(h + 1.0));
	}
	float w = smoothstep(0.0, 0.4, k);
	c = fringed(uv + (vec2(hash(f), hash(f + 1.0)) - 0.5) * 0.05 * w, vec2(0.01 * w, 0.0), p);
	c = c * (1.0 - 0.5 * w) + vec3(0.45, 0.65, 1.0) * glow * w + pow(k, 6.0) * 0.8;`),
		],
		"old-film": [
			"Old Film",
			0.5,
			"vintage scratches sepia cinema projector",
			paint(
				`float f = floor(p * 14.0), w = smoothstep(0.0, 0.3, k);
	vec2 at = uv + vec2(hash(f) - 0.5, (hash(f + 2.0) - 0.5) * 2.0) * 0.02 * w;
	c = print_(side(at, p), uv, f, w);
	c += smoothstep(0.8, 1.0, k) * 0.5 * vec3(1.0, 0.9, 0.7);`,
				OLD_FILM,
			),
		],
		"traces-of-time": [
			"Traces of Time",
			0.8,
			"vintage dissolve dust aged years",
			paint(
				`float f = floor(p * 14.0), w = smoothstep(0.0, 0.4, k);
	c = mix(from(uv), to(uv), smoothstep(-0.12, 0.12, p * 1.24 - 0.12 - cloudy(q * 2.0)));
	c = print_(c, uv, f, w);
	float stain = smoothstep(0.55, 0.75, fbm(q * 2.5 + floor(p * 5.0)));
	c = mix(c, vec3(0.45, 0.28, 0.12), stain * w * 0.45);`,
				OLD_FILM,
			),
		],
		"retro-projector": [
			"Retro Projector",
			0.6,
			"slide show carousel film gate",
			paint(
				`float f = floor(p * 14.0), w = smoothstep(0.0, 0.2, k);
	float e = easeInOut(ramp(0.2, 0.8, p)), y = (uv.y - 0.5) * (1.0 + 0.12 * w) + 0.5 + e * 1.18;
	float x = (uv.x - 0.5) * (1.0 + 0.12 * w) + 0.5;
	bool second = y > 1.09;
	vec2 at = vec2(x, second ? y - 1.18 : y);
	c = inside(at) ? (second ? to(at) : from(at)) : vec3(0.02);
	c = print_(c, uv, f, w * 0.8);`,
				OLD_FILM,
			),
		],
		"dirty-frame": [
			"Dirty Frame",
			1.4,
			"grunge scratched frames stutter",
			paint(
				`float f = floor(p * 18.0), w = smoothstep(0.0, 0.3, k), jump = hash(f + 3.0);
	vec2 at = uv + vec2(hash(f) - 0.5, hash(f + 1.0) - 0.5) * 0.07 * w;
	c = side(at, jump > 0.75 && w > 0.5 ? 1.0 - p : p);
	c = print_(c, uv, f, w * 0.7);
	float grime = smoothstep(0.5, 0.75, fbm(q * 4.0 + f * 3.0));
	c = mix(c, vec3(hash(f + 9.0) > 0.5 ? 0.95 : 0.02), grime * w * 0.75);`,
				OLD_FILM,
			),
		],
		particles: [
			"Particles",
			0.5,
			"dust disintegrate sand scatter",
			paint(`vec2 cell = floor(q * 90.0);
	float h = hash(cell), order = uv.x * 0.65 + cloudy(q * 3.0) * 0.25 + h * 0.1;
	float t = clamp((p * 1.5 - order) * 2.0, 0.0, 1.0);
	c = t > 0.0 || p >= 1.0 ? to(uv) : from(uv);
	// Grains that left earlier drift over the incoming clip.
	for (int n = 1; n < 7; n++) {
		float g = float(n) / 7.0;
		vec2 src = q - vec2(0.45, 0.22 * sin(h * 6.0 + q.x * 5.0)) * g * g;
		vec2 id = floor(src * 90.0), su = unsq((id + 0.5) / 90.0);
		float o = su.x * 0.65 + cloudy(src * 3.0) * 0.25 + hash(id) * 0.1, age = (p * 1.5 - o) * 2.0;
		if (p < 1.0 && inside(su) && abs(age - g) < 0.09 && hash(id + float(n)) > 0.35 + g * 0.5) c = from(su) * 1.15;
	}
	c = p <= 0.0 ? from(uv) : c;`),
		],
		"gold-dust": [
			"Gold Dust",
			1.5,
			"glitter sparkle luxury sand",
			paint(`vec2 v = q + vec2(p * 0.5, -p * 0.12);
	float wave = exp(-pow((uv.x - mix(-0.3, 1.3, p) + (fbm(q * 3.0) - 0.45) * 0.5) * 3.2, 2.0));
	float glint = 0.0;
	for (int l = 0; l < 3; l++) {
		float s = 45.0 + 35.0 * float(l);
		vec2 cell = floor(v * s), g = fract(v * s) - 0.5;
		float h = hash(cell + float(l) * 7.0);
		glint += step(0.72, h) * smoothstep(0.45, 0.0, length(g)) * (0.35 + 0.65 * pow(abs(sin(p * 30.0 + h * 90.0)), 4.0));
	}
	c = mix(from(uv), to(uv), smoothstep(-0.12, 0.12, mix(-0.3, 1.3, p) - uv.x));
	c = p <= 0.0 ? from(uv) : p >= 1.0 ? to(uv) : c;
	c = screen(c, vec3(1.0, 0.78, 0.3) * wave * (0.3 + glint * 1.5) * smoothstep(0.0, 0.15, k));`),
		],
		snow: [
			"Snow",
			0.5,
			"winter flakes blizzard cold",
			paint(`float flakes = 0.0;
	for (int l = 0; l < 4; l++) {
		float s = 6.0 + 5.0 * float(l);
		vec2 v = q * s + vec2(sin(p * 4.0 + float(l)), p * (10.0 - float(l)));
		vec2 cell = floor(v), g = fract(v) - 0.25 - 0.5 * vec2(hash(cell), hash(cell + 3.0));
		flakes += smoothstep(0.22, 0.05, length(g)) * step(0.3, hash(cell + 6.0));
	}
	c = mix(both(uv, p), vec3(0.93, 0.96, 1.0), smoothstep(0.2, 1.0, k) * 0.85);
	c = mix(c, vec3(1.0), min(flakes, 1.0) * smoothstep(0.0, 0.35, k));`),
		],
		snowflake: [
			"Snowflake",
			1.2,
			"ice crystal frost freeze winter",
			paint(`float size = 0.12 + easeIn(p) * 5.0, r = length(q) / size;
	float a = abs(mod(atan(q.y, q.x) + p * 1.5, PI / 3.0) - PI / 6.0);
	vec2 v = vec2(cos(a), sin(a)) * r;
	float d = segment(v, vec2(0.0), vec2(1.0, 0.0)) - 0.05;
	for (int n = 1; n < 4; n++) {
		vec2 o = vec2(float(n) * 0.25, 0.0);
		d = min(d, segment(v, o, o + vec2(0.16, 0.22) * (1.2 - 0.2 * float(n))) - 0.04);
	}
	float frost = smoothstep(0.0, 0.5, k) * cloudy(q * 5.0) * smoothstep(0.2, 0.9, length(q));
	c = mix(both(uv, p), vec3(0.85, 0.94, 1.0), frost * 0.8);
	c = mix(c, vec3(0.95, 0.99, 1.0), fill(d * size) * smoothstep(0.0, 0.12, p) * smoothstep(1.0, 0.65, p));`),
		],
		petals: [
			"Falling Petals",
			1.5,
			"sakura cherry blossom flower pink",
			paint(`c = both(uv, p);
	float w = smoothstep(0.0, 0.4, k);
	c = mix(c, vec3(1.0, 0.86, 0.9), pow(k, 2.0) * 0.7);
	for (int n = 0; n < 34; n++) {
		float h = float(n), s = 0.03 + 0.06 * hash(h + 4.0);
		vec2 at = vec2(fract(hash(h) + p * (0.4 + 0.4 * hash(h + 1.0))), fract(hash(h + 2.0) - p * (0.8 + hash(h + 3.0))));
		vec2 v = turn(h + p * 9.0 * (hash(h + 5.0) - 0.3)) * (q - (at - 0.5) * vec2(aspect(), 1.0) * 1.25) / s;
		v.y /= 0.35 + 0.65 * abs(cos(p * 12.0 + h));
		float d = length(vec2(v.x * 1.5, v.y + 0.25 * abs(v.x))) - 0.8 + 0.35 * smoothstep(0.25, 0.0, abs(v.x)) * step(0.3, v.y);
		c = mix(c, mix(vec3(1.0, 0.62, 0.74), vec3(1.0, 0.88, 0.92), clamp(v.y * 0.5 + 0.5, 0.0, 1.0)), smoothstep(0.08, -0.02, d) * w);
	}`),
		],
		"blue-lines": [
			"Blue Lines",
			0.5,
			"streaks tech speed glow stripes",
			reveal("uv.x * 0.7 + hash(floor(uv.y * 46.0)) * 0.3", {
				width: 0.004,
				edge: `float lit = smoothstep(0.0, 0.1, k), thin = smoothstep(0.5, 0.2, abs(fract(uv.y * 46.0) - 0.5));
	c = mix(c, vec3(0.08, 0.35, 1.0), exp(-max(d, 0.0) * 9.0) * step(0.0, d) * lit);
	c += vec3(0.5, 0.85, 1.0) * exp(-abs(d) * 50.0) * thin * lit;`,
			}),
		],
		"speed-tunnel": [
			"Time Warp",
			1.1,
			"hyperspace warp tunnel stars wormhole",
			swap(`q /= 1.0 + e * 3.0;`, {
				shutter: 0.1,
				light: `vec2 o = sq(v_uv);
	float a = atan(o.y, o.x) / 6.2832 * 90.0, r = length(o);
	float streak = pow(hash(floor(a)), 3.0) * smoothstep(0.5, 0.1, abs(fract(a) - 0.5));
	float run = fract(0.16 / (r + 0.05) + p * 6.0 + hash(floor(a) + 4.0));
	c = mix(c, vec3(0.02, 0.03, 0.12), smoothstep(0.2, 0.8, k) * 0.85);
	c += mix(vec3(0.4, 0.6, 1.0), vec3(1.0), run) * streak * run * smoothstep(0.1, 0.6, k) * smoothstep(0.0, 0.25, r) * 2.2;`,
			}),
		],
	},
});
