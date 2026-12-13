import { paint, reveal, strobe, swap } from "../shaders/builders";
import { defineTransitions } from "./define";

/** Colour channels turn by different amounts. */
function chromaSpin({ sign }: { sign: string }): string {
	return swap(`q = turn(${sign} * s * e * PI * 0.5) * q / (1.0 + e * 0.3);`, {
		shutter: 0.05,
		light: `c = vec3(side(unsq(turn(e * 0.35) * q), p).r, c.g, side(unsq(turn(-e * 0.35) * q), p).b);`,
	});
}

export const GLITCH_TRANSITIONS = defineTransitions({
	category: "glitch",
	entries: {
		"color-glitch": [
			"Color Glitch",
			1,
			"digital rgb blocks error",
			paint(`float w = smoothstep(0.0, 0.5, k), f = floor(p * 18.0);
	vec2 cell = floor(uv * vec2(5.0, 16.0));
	float h = hash(cell + f * 3.0);
	vec2 shift = h < 0.35 * w ? vec2(hash(cell + f) - 0.5, 0.0) * 0.4 : vec2(0.0);
	c = fringed(uv + shift, vec2(0.025 * w, 0.0), p);
	c = h > 1.0 - 0.14 * w ? mix(c, rainbow(hash(cell + f + 4.0)), 0.75) : c;`),
		],
		"chroma-glitch": [
			"Chroma Glitch",
			0.5,
			"rgb shift aberration jump",
			paint(`float f = floor(p * 12.0);
	vec2 d = (vec2(hash(f), hash(f + 7.0)) - 0.5) * vec2(0.22, 0.08) * k;
	c = fringed(uv + (vec2(hash(f + 2.0), hash(f + 3.0)) - 0.5) * 0.06 * k, d, p);`),
		],
		"glitch-burst": [
			"Glitch Burst",
			1,
			"strobe flash error",
			strobe(
				6,
				`float row = floor(uv.y * (5.0 + hash(i) * 20.0));
	vec2 at = uv + vec2((hash(vec2(row, i)) - 0.5) * 0.3 * on, 0.0);
	c = fringed(at, vec2(0.03 * on, 0.0), p);
	c = on > 0.5 && mod(i, 4.0) > 2.0 ? 1.0 - c : c * (1.0 + on * 0.5);`,
			),
		],
		"chroma-cw": [
			"Chroma Rotate CW",
			0.5,
			"rgb spin clockwise",
			chromaSpin({ sign: "-1.0" }),
		],
		"chroma-ccw": [
			"Chroma Rotate CCW",
			0.5,
			"rgb spin counterclockwise",
			chromaSpin({ sign: "1.0" }),
		],
		"signal-glitch": [
			"Signal Glitch",
			0.67,
			"tv analog roll lost",
			paint(`float w = smoothstep(0.0, 0.6, k);
	float bend = (noise(vec2(uv.y * 8.0, p * 30.0)) - 0.5) * 0.3 * w;
	float roll = fract(uv.y + (p < 0.5 ? easeIn(p * 2.0) : -easeIn(2.0 - p * 2.0)) * 0.7);
	vec2 at = vec2(uv.x + bend, k <= 0.0 ? uv.y : roll);
	c = fringed(at, vec2(0.015 * w, 0.0), p);
	float bar = smoothstep(0.03, 0.0, min(roll, 1.0 - roll));
	c = mix(c, vec3(hash(floor(uv * u_resolution / 3.0) + p)), (bar * 0.9 + 0.18) * w);`),
		],
		"crt-scan": [
			"CRT Scan",
			1,
			"tube monitor retro lines curve",
			paint(`float w = smoothstep(0.0, 0.4, k);
	vec2 at = unsq(q * (1.0 + dot(q, q) * 0.28 * w));
	c = inside(at) || w <= 0.0 ? fringed(at, vec2(0.004 * w, 0.0), p) : vec3(0.0);
	float line = 0.5 + 0.5 * sin(at.y * 180.0 * PI);
	float sweep = exp(-abs(fract(p * 3.0) - 1.0 + at.y) * 14.0);
	c *= mix(1.0, 0.55 + 0.6 * line, w);
	c += (sweep * 0.35 * vec3(0.6, 1.0, 0.8)) * w + pow(k, 6.0) * 0.6;`),
		],
		"crt-off": [
			"CRT Snap",
			1,
			"tube tv switch off on line",
			paint(`float t = p < 0.5 ? p * 2.0 : 2.0 - p * 2.0;
	float h = mix(1.0, 0.006, easeIn(ramp(0.0, 0.7, t))), w = mix(1.0, 0.004, easeIn(ramp(0.65, 1.0, t)));
	vec2 at = (uv - 0.5) / vec2(w, h) + 0.5;
	float glow = ramp(0.2, 0.8, t);
	c = inside(at) ? side(at, p) * (1.0 + glow * 2.0) + glow * glow * 0.8 : vec3(0.0);
	c += exp(-abs(uv.y - 0.5) / (h * 0.5 + 0.01) * 3.0) * smoothstep(0.5, 0.0, abs(uv.x - 0.5) / max(w, 0.05)) * glow * vec3(0.5, 0.7, 1.0) * 0.6;`),
		],
		"tv-flickers": [
			"TV Flickers",
			1,
			"static noise snow channel",
			strobe(
				6,
				`vec2 px = floor(uv * u_resolution / 4.0);
	float snow = hash(px + floor(p * 40.0) * 3.0);
	float band = smoothstep(0.1, 0.0, abs(fract(uv.y + p * 2.0) - 0.5));
	c = on > 0.5 ? mix(c, vec3(snow), 0.55 + 0.4 * band) * (0.7 + 0.5 * hash(i)) : c;`,
			),
		],
		"channel-change": [
			"Channel Change",
			0.4,
			"tv static zap switch",
			paint(`vec2 px = floor(uv * u_resolution / 3.0);
	float snow = hash(px + floor(p * 30.0) * 7.0);
	float on = step(0.2, k);
	float shift = (noise(vec2(uv.y * 14.0, p * 20.0)) - 0.5) * 0.2 * smoothstep(0.0, 0.2, k);
	c = mix(side(uv + vec2(shift, 0.0), p), vec3(snow) * (0.75 + 0.25 * sin(uv.y * 300.0)), on * smoothstep(0.2, 0.45, k));`),
		],
		"tv-fail": [
			"No Signal",
			1.2,
			"color bars test card broken",
			paint(`float f = floor(p * 16.0), on = step(0.35, k) * step(0.25, hash(f + 2.0) + step(0.6, k));
	float bar = floor(uv.x * 7.0);
	vec3 bars = vec3(mod(floor(bar / 2.0) + 1.0, 2.0), step(bar, 3.5), mod(bar + 1.0, 2.0)) * 0.75;
	bars = uv.y < 0.22 ? vec3(uv.x) * step(0.08, uv.y) : bars;
	float tear = hash(vec2(floor(uv.y * 30.0), f)) < 0.25 * k ? 0.12 : 0.0;
	c = mix(fringed(uv + vec2(tear, 0.0), vec2(0.012 * k, 0.0), p), bars, on);
	c += (hash(floor(uv * u_resolution / 2.0) + f) - 0.5) * 0.2 * smoothstep(0.0, 0.3, k);`),
		],
		"power-cut": [
			"Power Cut",
			1.14,
			"lights out flicker dark electricity",
			paint(`float f = floor(p * 20.0);
	float lamp = p < 0.3 ? mix(1.0, step(0.5, hash(f)), step(0.08, p)) : p < 0.6 ? 0.0 : mix(1.0, step(0.45, hash(f + 5.0)), step(p, 0.88));
	c = side(uv, p) * mix(0.04, 1.0, lamp);
	c += vec3(0.5, 0.7, 1.0) * (1.0 - lamp) * 0.06 * exp(-length(q) * 2.0);`),
		],
		"rgb-eject": [
			"RGB Eject",
			1,
			"channels fly apart",
			paint(`float e = punch(p), s = p < 0.5 ? 1.0 : -1.0;
	vec2 a = vec2(e * 0.7, 0.0) * s, b = vec2(-e * 0.35, e * 0.6) * s, d = vec2(-e * 0.35, -e * 0.6) * s;
	vec2 ra = uv + a, ga = uv + b, ba = uv + d;
	c = vec3(inside(ra) || e <= 0.0 ? side(ra, p).r : 0.0, inside(ga) || e <= 0.0 ? side(ga, p).g : 0.0, inside(ba) || e <= 0.0 ? side(ba, p).b : 0.0);`),
		],
		"rgb-shadow": [
			"RGB Shadow",
			1,
			"ghost echo trail color",
			paint(`float w = smoothstep(0.0, 0.7, k);
	vec2 a = vec2(sin(p * 14.0), cos(p * 11.0)) * 0.07 * w;
	vec3 base = both(uv, p);
	vec3 ghosts = luma(both(uv + a, p)) * vec3(1.0, 0.1, 0.25) + luma(both(uv - a, p)) * vec3(0.0, 0.85, 1.0);
	c = mix(base, max(base * 0.6, ghosts), w);`),
		],
		"rgb-spin": [
			"RGB Spin",
			1.33,
			"channels rotate orbit",
			paint(`float w = pow(k, 1.4) * 0.16, a = p * 12.0;
	vec2 r = vec2(cos(a), sin(a)) * w, g = vec2(cos(a + 2.094), sin(a + 2.094)) * w, b = vec2(cos(a + 4.189), sin(a + 4.189)) * w;
	c = vec3(both(unsq(q + r), p).r, both(unsq(q + g), p).g, both(unsq(q + b), p).b);`),
		],
		thermal: [
			"Thermal Imaging",
			1,
			"heat infrared predator camera",
			paint(`float w = smoothstep(0.0, 0.4, k);
	float l = luma(soft(uv, 0.008 * w, p));
	c = mix(both(uv, p), heatmap(smoothstep(0.05, 0.9, l)), w);`),
		],
		"thermal-scan": [
			"Thermal Scan",
			1,
			"heat infrared sweep",
			reveal("uv.x", {
				width: 0.003,
				edge: `float lit = smoothstep(0.0, 0.1, k);
	c = mix(c, heatmap(smoothstep(0.05, 0.9, luma(c))), smoothstep(0.35, 0.3, abs(d)) * lit);
	c = mix(c, vec3(1.0), exp(-abs(d) * 250.0) * lit);`,
			}),
		],
		mosaic: [
			"Mosaic",
			0.5,
			"pixel blocks censored",
			paint(`float n = mix(160.0, 7.0, pow(smoothstep(0.0, 1.0, k), 0.4));
	vec2 grid = vec2(floor(n * aspect()), floor(n));
	c = k < 0.04 ? both(uv, p) : both((floor(uv * grid) + 0.5) / grid, p);`),
		],
		"mosaic-smooth": [
			"Silky Mosaic",
			1.17,
			"pixel steps dissolve tiles",
			paint(`float level = floor(smoothstep(0.0, 1.0, k) * 5.0);
	vec2 grid = floor(vec2(aspect(), 1.0) * 96.0 / pow(2.0, level));
	vec2 cell = floor(uv * grid);
	float m = smoothstep(0.0, 0.2, p * 1.2 - hash(cell + level));
	vec2 at = level < 1.0 ? uv : (cell + 0.5) / grid;
	c = level < 1.0 ? side(uv, p) : mix(from(at), to(at), m);`),
		],
		"pixel-fade": [
			"Pixel Fade",
			1.2,
			"blocks random dissolve squares",
			reveal("hash(floor(q * 32.0) + 3.0)", {
				width: 0.05,
				edge: `c = mix(c, vec3(1.0), rim * 0.35);`,
			}),
		],
		"pixel-hole": [
			"Pixel Hole",
			1,
			"blocks circle open eight bit",
			reveal(
				"length(floor(q * 18.0) + 0.5) / 18.0 / (0.55 * length(vec2(aspect(), 1.0)))",
				{
					width: 0.004,
					edge: `c = mix(c, vec3(0.0), smoothstep(0.07, 0.06, abs(d + 0.06)) * smoothstep(0.0, 0.08, k));`,
				},
			),
		],
		"pixel-rain": [
			"Digital Matrix",
			1.3,
			"code green columns falling hacker",
			reveal("(1.0 - uv.y) * 0.6 + hash(floor(q.x * 40.0)) * 0.4", {
				width: 0.003,
				edge: `float lit = smoothstep(0.0, 0.1, k);
	vec2 v = q * vec2(40.0, 26.0), cell = floor(v), g = floor(fract(v) * vec2(5.0, 6.0));
	float glyph = step(0.5, hash(cell * 3.0 + g + floor(p * 14.0 + hash(cell) * 5.0))) * step(g.x, 3.5) * step(g.y, 4.5);
	float tail = exp(-max(d, 0.0) * 5.0) * step(0.0, d);
	c = mix(c, c * 0.15 + vec3(0.15, 1.0, 0.35) * glyph, tail * lit);
	c += vec3(0.7, 1.0, 0.8) * glyph * exp(-abs(d) * 60.0) * lit;`,
			}),
		],
		barcode: [
			"Barcode Glitch",
			1.03,
			"stripes vertical scan lines",
			paint(`float f = floor(p * 14.0), w = smoothstep(0.05, 0.5, k);
	float id = floor(uv.x * 70.0), h = hash(floor(id / (1.0 + floor(hash(f) * 4.0))) + f * 11.0);
	vec2 at = vec2(mix(uv.x, (id + 0.5) / 70.0, step(h, 0.5 * w)), uv.y + (h - 0.5) * 0.25 * w);
	c = both(at, p);
	c = h > 1.0 - 0.45 * w ? vec3(step(0.5, hash(id + f))) : c;`),
		],
		hologram: [
			"Hologram Scan",
			1.5,
			"sci-fi blue projection lines",
			paint(`float w = smoothstep(0.0, 0.4, k), f = floor(p * 30.0);
	float slip = hash(vec2(floor(uv.y * 24.0), f)) < 0.08 ? 0.05 : 0.0;
	vec3 base = fringed(uv + vec2(slip * w, 0.0), vec2(0.01 * w, 0.0), p);
	float line = 0.65 + 0.35 * sin(uv.y * 320.0 - p * 60.0);
	float sweep = exp(-abs(uv.y - fract(1.0 - p * 2.0)) * 16.0);
	vec3 ghost = (luma(base) * 1.2 * line + 0.06 + sweep * 0.35) * vec3(0.25, 0.85, 1.0) * (0.85 + 0.15 * hash(f));
	c = mix(base, ghost, w);`),
		],
		cyberpunk: [
			"Cyberpunk",
			0.5,
			"neon yellow pink slices",
			paint(`float f = floor(p * 14.0), w = smoothstep(0.0, 0.5, k);
	float row = floor((uv.y + uv.x * 0.15) * 12.0), h = hash(vec2(row, f));
	c = fringed(uv + vec2((h - 0.5) * 0.35 * w * step(0.5, h), 0.0), vec2(0.03 * w, 0.0), p);
	vec3 duo = mix(vec3(0.12, 0.0, 0.35), mix(vec3(1.0, 0.0, 0.6), vec3(0.98, 0.93, 0.1), smoothstep(0.35, 0.8, luma(c))), smoothstep(0.05, 0.4, luma(c)));
	c = mix(c, duo, w);
	c = hash(vec2(row, f + 5.0)) > 1.0 - 0.1 * w ? vec3(0.0, 0.95, 0.95) : c;`),
		],
		"magenta-glitch": [
			"Magenta Glitch",
			1,
			"pink duotone tear",
			strobe(
				5,
				`float row = floor(uv.y * (8.0 + hash(i) * 14.0)), h = hash(vec2(row, i));
	vec3 g = side(uv + vec2((h - 0.5) * 0.3 * step(0.6, h), 0.0), h > 0.8 ? 1.0 - p : p);
	c = on > 0.5 ? mix(vec3(0.15, 0.0, 0.15), vec3(1.0, 0.25, 0.85), luma(g)) * 1.3 : c;`,
			),
		],
		vhs: [
			"VHS Rewind",
			1.2,
			"tape retro tracking fast",
			paint(`float w = smoothstep(0.0, 0.4, k);
	float y = fract(uv.y - p * 5.0 * w);
	float track = exp(-pow((y - 0.5) * 9.0, 2.0));
	float wob = (noise(vec2(uv.y * 40.0, p * 60.0)) - 0.5) * (0.02 + track * 0.18) * w;
	c = smear(uv + vec2(wob, 0.0), vec2(0.03 * w, 0.0), p);
	vec3 tone = vec3(both(uv + vec2(wob + 0.012 * w, 0.0), p).r, c.g, both(uv + vec2(wob - 0.012 * w, 0.0), p).b);
	float snow = step(1.0 - 0.3 * track * w, hash(floor(uv * u_resolution / vec2(6.0, 2.0)) + floor(p * 40.0)));
	c = mix(c, tone * vec3(1.05, 0.97, 1.08) + snow * 0.7, w);`),
		],
		"data-crush": [
			"Corrupted File",
			1,
			"compression macroblock datamosh",
			paint(`float w = smoothstep(0.0, 0.6, k), f = floor(p * 10.0);
	vec2 cell = floor(q * 14.0);
	vec2 drift = vec2(noise(cell * 0.4 + f), noise(cell * 0.4 + f + 30.0)) - 0.5;
	float broken = w > 0.0 ? step(hash(cell + floor(p * 5.0)), w * 0.85) : 0.0;
	float m = step(hash(cell + 9.0), ramp(0.25, 0.75, p));
	vec2 at = uv + drift * 0.35 * broken;
	c = mix(from(at), to(at), k <= 0.0 ? step(0.5, p) : m);
	c = mix(c, floor(c * 6.0 + 0.5) / 6.0 + (hash(cell + f) - 0.5) * 0.12, broken);`),
		],
	},
});
