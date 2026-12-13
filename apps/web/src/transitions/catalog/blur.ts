import { moving, paint, swap } from "../shaders/builders";
import { defineTransitions } from "./define";

export const BLUR_TRANSITIONS = defineTransitions({
	category: "blur",
	entries: {
		"horizontal-blur": [
			"Horizontal Blur",
			0.5,
			"motion side smear",
			paint(`c = smear(uv, vec2(pow(k, 1.5) * 0.5, 0.0), p);`),
		],
		"vertical-blur": [
			"Vertical Blur",
			0.5,
			"motion up smear",
			paint(`c = smear(uv, vec2(0.0, pow(k, 1.5) * 0.5), p);`),
		],
		"vertical-blur-2": [
			"Vertical Blur II",
			0.66,
			"motion drop travel smear",
			moving(
				`vec2 a = uv + vec2(0.0, easeInOut(p));
	return a.y < 1.0 ? from(a) : to(a - vec2(0.0, 1.0));`,
				{ shutter: 0.35, samples: 24 },
			),
		],
		"diagonal-blur": [
			"Diagonal Blur",
			0.8,
			"motion slant smear",
			paint(`c = smear(uv, vec2(0.35, 0.35 * aspect()) * pow(k, 1.5), p);`),
		],
		"radial-blur": [
			"Radial Blur",
			0.5,
			"burst rays zoom",
			paint(`c = smear(uv, (uv - 0.5) * pow(k, 1.3) * 1.1, p);`),
		],
		"spin-focus": [
			"Spin Focus",
			0.5,
			"rotational swirl lens",
			paint(`float w = pow(k, 1.3), j = jitter(uv);
	c = vec3(0.0);
	for (int n = 0; n < 24; n++) c += both(unsq(turn(((float(n) + j) / 24.0 - 0.5) * w * 0.9) * q), p);
	c /= 24.0;`),
		],
		"highlight-blur": [
			"Highlight Blur",
			0.5,
			"bokeh bright spots",
			paint(`float start = jitter(uv) * 0.4, radius = k * 0.07;
	vec3 sum = vec3(0.0), total = vec3(0.0001);
	for (int n = 0; n < 48; n++) {
		float a = float(n) * 2.39996 + start, r = sqrt((float(n) + 0.5) / 48.0) * radius;
		vec3 tap = both(uv + vec2(cos(a) / aspect(), sin(a)) * r, p);
		vec3 w = 0.05 + pow(tap, vec3(6.0)) * 8.0 * k;
		sum += tap * w; total += w;
	}
	c = sum / total * (1.0 + k * 0.4);`),
		],
		"bubble-blur": [
			"Bubble Blur",
			1,
			"bokeh circles dreamy round",
			paint(`c = soft(uv, k * 0.05, p);
	vec3 glow = vec3(0.0);
	for (int n = 0; n < 22; n++) {
		float h = float(n);
		vec2 at = (vec2(hash(h), fract(hash(h + 30.0) + p * 0.35)) - 0.5) * vec2(aspect() * 1.2, 1.3);
		float r = 0.04 + 0.14 * hash(h + 50.0), d = length(q - at);
		float disc = smoothstep(r, r - 0.012, d) * (0.45 + 0.55 * smoothstep(r * 0.5, r, d));
		glow += disc * mix(both(unsq(at), p), rainbow(hash(h + 70.0)), 0.35) * 0.55;
	}
	c = screen(c, glow * smoothstep(0.05, 0.6, k));`),
		],
		"shimmer-blur": [
			"Shimmer Blur",
			1.17,
			"sparkle glitter soft",
			paint(`c = soft(uv, k * 0.06, p);
	vec2 grid = q * 9.0, cell = floor(grid);
	vec2 at = abs(fract(grid) - 0.3 - 0.4 * vec2(hash(cell), hash(cell + 8.0)));
	float twinkle = pow(max(0.0, sin(p * 22.0 + hash(cell + 3.0) * 40.0)), 4.0) * step(0.6, hash(cell + 5.0));
	float shine = exp(-dot(at, at) * 60.0) + exp(-at.x * 40.0 - at.y * 8.0) + exp(-at.y * 40.0 - at.x * 8.0);
	c = screen(c, vec3(1.0, 0.95, 0.85) * shine * twinkle * smoothstep(0.1, 0.6, k) * 1.4);`),
		],
		"square-blur": [
			"Square Blur",
			0.5,
			"box tiles soft",
			paint(`vec2 window = vec2(0.5 * aspect(), 0.5) * (1.0 - smoothstep(0.0, 1.0, k) * 0.75);
	float d = box(q, window), on = smoothstep(0.0, 0.1, k);
	c = mix(soft(uv, 0.06, p) * 0.75, both(uv, p), smoothstep(0.003, -0.003, d - 0.004));
	c = mix(both(uv, p), c, on);
	c = mix(c, vec3(1.0), smoothstep(0.004, 0.0, abs(d)) * on * 0.8);`),
		],
		"prism-blur": [
			"Prism Blur",
			0.6,
			"chromatic dispersion rainbow",
			paint(`vec2 d = (uv - 0.5) * pow(k, 1.3) * 0.7;
	float j = jitter(uv);
	vec3 total = vec3(0.0);
	c = vec3(0.0);
	for (int n = 0; n < 24; n++) {
		float t = (float(n) + j) / 24.0;
		vec3 w = clamp(1.6 - abs(t * 2.0 - vec3(0.2, 1.0, 1.8)) * 2.0, 0.0, 1.0);
		c += both(uv + d * (t - 0.5), p) * w; total += w;
	}
	c /= total;`),
		],
		"blur-slide": [
			"Blur Slide",
			1,
			"motion push smooth",
			moving(
				`vec2 a = uv + vec2(easeInOut(p), 0.0);
	return a.x < 1.0 ? from(a) : to(a - vec2(1.0, 0.0));`,
				{ shutter: 0.28, samples: 24 },
			),
		],
		"blur-shockwave": [
			"Blur Shockwave",
			1.17,
			"ripple ring pulse",
			paint(`float r = length(q), front = p * 1.5 - 0.2;
	float ring = exp(-pow((r - front) * 6.0, 2.0)) * smoothstep(0.0, 0.2, k);
	float m = p >= 1.0 ? 1.0 : smoothstep(0.05, -0.05, r - front + 0.05) * smoothstep(0.0, 0.15, p);
	vec2 d = q / max(r, 0.001) * ring * 0.22;
	float j = jitter(uv);
	c = vec3(0.0);
	for (int n = 0; n < 16; n++) {
		vec2 at = unsq(q - d * (float(n) + j) / 16.0);
		c += mix(from(at), to(at), m);
	}
	c = c / 16.0 + ring * 0.15;`),
		],
		"bar-blur": [
			"Bar Blur",
			1,
			"reeded glass strips stripes",
			paint(`float w = smoothstep(0.0, 0.5, k);
	float g = fract(uv.x * 18.0) - 0.5;
	vec2 at = uv + vec2(g * 0.16 * w, 0.0);
	c = smear(at, vec2(0.05 * w, 0.0), p) * (1.0 - 1.4 * w * g * g);`),
		],
		"grain-blur": [
			"Grain Blur",
			1.2,
			"noise dither frosted texture",
			paint(`float f = floor(p * 24.0);
	vec2 px = floor(uv * u_resolution / 2.0);
	vec2 scatter = vec2(hash(px + f), hash(px + f + 50.0)) - 0.5;
	c = both(uv + scatter * k * k * 0.22, p) + (hash(px + f + 9.0) - 0.5) * 0.18 * k;`),
		],
		autofocus: [
			"Autofocus",
			1,
			"camera focus hunt rack",
			paint(`float hunt = 0.7 + 0.3 * cos(p * 24.0);
	c = soft(unsq(q / (1.0 + k * 0.1)), k * hunt * 0.07, p);
	vec2 b = vec2(0.2, 0.14) * (0.75 + 0.5 * hunt), a = abs(q);
	float frame = fill(abs(box(q, b)) - 0.003) * step(b.x - 0.05, a.x) * step(b.y - 0.05, a.y);
	c = mix(c, p > 0.75 ? vec3(0.4, 1.0, 0.4) : vec3(1.0), frame * smoothstep(0.02, 0.15, k));`),
		],
		"blur-vortex": [
			"Blur Vortex",
			1,
			"rotate zoom whirl",
			swap(`q = turn(s * e * 1.5 * (1.2 - length(q))) * q / (1.0 + e);`, {
				shutter: 0.2,
				samples: 24,
			}),
		],
	},
});
