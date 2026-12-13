import { color, fx } from "../builders";
import { defineEffects } from "../define";

export const DISTORTION_EFFECTS = defineEffects({
	category: "distortion",
	entries: {
		"ripple": ["Ripple", "water wave circles pond", fx(`float r = length(q);
	vec2 d = normalize(q + 1e-4) * sin(r * 46.0 / SIZE - TIME * 7.0) * 0.012 * AMT * smoothstep(0.0, 0.1, r);
	c = src(unsq(q + d)) + sin(r * 46.0 / SIZE - TIME * 7.0 + 1.0) * 0.04;`)],
		"wave": ["Wave", "flag horizontal sway bend", fx(`c = src(uv + vec2(0.0, sin(uv.x * 9.0 / SIZE + TIME * 4.0) * 0.025 * AMT));`)],
		"wave-cross": ["Water Surface", "liquid wobble refraction", fx(`vec2 d = vec2(sin(q.y * 14.0 / SIZE + TIME * 3.0) + sin(q.y * 31.0 + TIME * 2.2) * 0.4, cos(q.x * 12.0 / SIZE + TIME * 2.6) + cos(q.x * 27.0 - TIME * 2.0) * 0.4);
	c = src(uv + d * 0.009 * AMT) + (d.x + d.y) * 0.012 * AMT;`)],
		"reflection": ["Water Reflection", "lake mirror bottom ripples", fx(`float y = 0.36 * SIZE;
	if (uv.y < y) {
		float k = (y - uv.y) / y;
		c = haze(vec2(uv.x + sin(uv.y * 150.0 / (1.0 + k * 2.0) + TIME * 5.0) * 0.006 * (1.0 + k), 2.0 * y - uv.y + sin(uv.y * 80.0 + TIME * 3.0) * 0.006), 0.003) * vec3(0.72, 0.85, 0.95) * (1.0 - 0.35 * k);
	}`)],
		"heat-haze": ["Heat Haze", "hot air mirage desert", fx(`vec2 n = vec2(fbm(vec2(q.x * 7.0, q.y * 5.0 - TIME * 1.4)), fbm(vec2(q.x * 7.0 + 9.0, q.y * 5.0 - TIME * 1.4))) - 0.5;
	c = src(uv + n * 0.05 * AMT) * vec3(1.03, 1.0, 0.96);`)],
		"swirl": ["Swirl", "twist spiral whirl", fx(`float r = length(q) / (0.6 * SIZE);
	c = src(unsq(turn(sin(TIME * 1.5) * 2.4 * AMT * exp(-r * r * 2.2)) * q));`)],
		"vortex": ["Vortex", "black hole spiral suck spin", fx(`float r = length(q);
	vec2 v = turn(0.35 * AMT / (r + 0.16) + TIME * 0.8 * exp(-r * 3.0)) * q;
	c = src(unsq(v)) * smoothstep(0.0, 0.22, r);`)],
		"black-hole": ["Black Hole", "space gravity lens bend", fx(`vec2 at = vec2(cos(TIME * 0.6) * 0.15, sin(TIME * 0.8) * 0.06), d = q - at;
	float r = length(d) / SIZE, h = 0.1;
	c = src(unsq(at + d * (1.0 - 0.035 * AMT / (r * r + 0.004)))) * smoothstep(h, h + 0.025, r);
	float a = atan(d.y, d.x);
	c = screen(c, ${color("#ff9a3c")} * exp(-pow((r - h - 0.025) * 45.0, 2.0)) * (0.7 + 0.5 * sin(a - TIME * 3.0)) * 1.4);`)],
		"bulge": ["Bulge", "big balloon swell center", fx(`float r = length(q) / (0.42 * SIZE);
	c = src(unsq(q * (1.0 - 0.55 * AMT * (0.85 + 0.15 * sin(TIME * 3.0)) * exp(-r * r * 1.6))));`)],
		"funhouse": ["Funhouse Mirror", "carnival warp silly body", fx(`vec2 v = q;
	v.x *= 1.0 + 0.42 * AMT * sin(q.y * 7.0 + TIME * 1.3);
	v.y += 0.05 * AMT * sin(q.x * 6.0 - TIME);
	c = src(unsq(v));`)],
		"melt": ["Melting", "drip liquid wax down", fx(`float k = smoothstep(0.0, 2.6, TIME) * AMT, n = fbm(vec2(uv.x * 7.0, 1.0)) * 0.75 + noise(vec2(uv.x * 34.0, 2.0)) * 0.25;
	c = src(vec2(uv.x + (n - 0.5) * 0.03 * k, min(1.0, uv.y + n * k * 0.42 * (1.15 - uv.y * 0.45))));`), 1.6],
		"liquid-metal": ["Liquid Chrome", "metal mercury reflection y2k", fx(`float h = luma(haze(uv, 0.04)), hx = luma(haze(uv + vec2(0.02 / aspect(), 0.0), 0.04)), hy = luma(haze(uv + vec2(0.0, 0.02), 0.04));
	vec2 n = vec2(hx - h, hy - h) * 3.5;
	float s = sin((n.x * 2.0 + n.y * 3.0 + h * 3.0) * 4.0 + TIME * 2.0 + fbm(q * 3.0) * 3.0);
	c = keep(hued(mix(vec3(0.1, 0.12, 0.17), vec3(0.94, 0.97, 1.0), smoothstep(-0.8, 0.9, s))) * (0.55 + 0.6 * h));`)],
		"liquid-rainbow": ["Psychedelic Flow", "trippy liquid rainbow acid", fx(`vec2 v = q * 2.0;
	for (float i = 1.0; i < 5.0; i++) v += vec2(sin(v.y * 1.6 * i + TIME * 0.9), cos(v.x * 1.5 * i - TIME * 0.7)) * 0.42 / i;
	c = src(uv + (v - q * 2.0) * 0.035 * AMT);
	c = mix(c, overlay(c, hsv(v.x * 0.3 + v.y * 0.25 + luma(c) * 0.7 + TIME * 0.1, 0.85, 1.0)), 0.85);`)],
		"trippy": ["Trippy", "psychedelic hue echo acid", fx(`vec3 sum = vec3(0.0);
	for (float i = 0.0; i < 6.0; i++) {
		float a = TIME * 1.4 + i * 0.9;
		sum += luma(src(scaled(uv, 1.0 + i * 0.035 * AMT) + vec2(cos(a), sin(a)) * 0.006 * i * AMT)) * hsv(i / 6.0 + TIME * 0.15, 0.9, 0.42);
	}
	c = mix(c, sum, 0.8);`)],
		"shatter": ["Shattered Mirror", "broken glass crack pieces", fx(`vec3 s = shards(q * 4.0 / SIZE);
	vec2 d = vec2(hash(s.xy), hash(s.xy + 4.0)) - 0.5;
	c = src(rotated(uv + d * 0.09 * AMT, d.x * 0.2)) * (0.9 + 0.25 * d.y);
	c = mix(c, vec3(0.95), smoothstep(0.018, 0.0, s.z) * 0.75);`)],
		"shatter-beat": ["Shatter Beat", "broken glass pulse explode", fx(`float k = hit(TIME, 1.2) * AMT;
	vec3 s = shards(q * 5.0);
	vec2 d = vec2(hash(s.xy), hash(s.xy + 4.0)) - 0.5;
	c = prism(scaled(uv, 1.0 + 0.1 * k) + d * 0.22 * k, d * 0.06 * k) + smoothstep(0.03, 0.0, s.z) * k * 0.6;`), 0.15],
		"glass-tiles": ["Glass Blocks", "tiles refraction bathroom grid", fx(`vec2 n = vec2(aspect(), 1.0) * 11.0 / SIZE, g = fract(uv * n) - 0.5;
	c = src(uv + g / n * -1.4 * AMT) * (1.0 + 0.25 * (g.x + g.y)) ;
	c = mix(c, vec3(0.85), smoothstep(0.455, 0.49, max(abs(g.x), abs(g.y))) * 0.45);`)],
		"glass-diamond": ["Diamond Glass", "rhombus facets tiles refraction", fx(`vec2 v = turn(0.785) * q * 9.0 / SIZE, g = fract(v) - 0.5;
	c = prism(unsq(q - turn(-0.785) * g * 0.12 * AMT), vec2(0.006)) * (1.0 + 0.3 * g.x);`)],
		"puzzle": ["Jigsaw", "puzzle pieces shuffle game", fx(`vec2 n = floor(vec2(aspect(), 1.0) * 5.0 + 0.5), id = floor(uv * n), g = fract(uv * n);
	float k = floor(TIME * 1.6), h = hash(id + k * 3.0);
	vec2 to = h < 0.28 ? floor(vec2(hash(id + k), hash(id + k + 5.0)) * n) : id;
	c = src((to + g) / n);
	vec2 e = min(g, 1.0 - g);
	c *= smoothstep(0.0, 0.035, min(e.x, e.y));`)],
		"tile-shift": ["Tile Wave", "squares bounce grid scale", fx(`vec2 n = floor(vec2(aspect(), 1.0) * 7.0 / SIZE + 0.5), id = floor(uv * n), g = fract(uv * n) - 0.5;
	float s = 1.0 + 0.45 * AMT * sin(TIME * 4.0 - id.x * 0.7 - id.y * 0.5);
	c = src((id + 0.5 + g * s) / n);`)],
		"zigzag": ["Zigzag", "saw bend jagged", fx(`float z = abs(fract(uv.y * 9.0 / SIZE + TIME * 0.5) - 0.5) * 2.0 - 0.5;
	c = src(uv + vec2(z * 0.07 * AMT, 0.0)) * (1.0 + 0.2 * sign(fract(uv.y * 9.0 / SIZE + TIME * 0.5) - 0.5) * 0.4);`)],
		"elastic-rows": ["Elastic Rows", "bands stretch slide wave", fx(`float i = floor(uv.y * 12.0);
	c = src(vec2((uv.x - 0.5) / (1.0 + 0.6 * AMT * (0.5 + 0.5 * sin(TIME * 3.0 + i * 0.6))) + 0.5, uv.y));`)],
		"pixel-drift": ["Ink Drift", "fluid smear noise flow", fx(`vec2 v = uv;
	for (int i = 0; i < 6; i++) v += (vec2(fbm(sq(v) * 3.0 + TIME * 0.2), fbm(sq(v) * 3.0 + 20.0 - TIME * 0.2)) - 0.47) * 0.035 * AMT;
	c = src(v);`)],
		"dispersion": ["Dispersion", "particles dissolve blow away", fx(`float k = ramp(0.3, 2.6, TIME) * 1.5, d = k - uv.x - 0.35 * fbm(q * 3.0);
	vec2 cell = floor(uv * vec2(aspect(), 1.0) * 130.0) / (vec2(aspect(), 1.0) * 130.0);
	float w = max(0.0, d), h = hash(cell);
	vec2 v = uv - vec2(-w * (0.4 + h), w * (h - 0.35)) * 0.7;
	float keepIt = step(w * 2.2, hash(floor(v * 400.0)));
	c = w > 0.0 ? src(v) * keepIt * smoothstep(0.65, 0.1, w) : c;`), 1.7],
		"lens-wobble": ["Magnetic Pull", "warp moving point stretch", fx(`vec2 at = vec2(sin(TIME * 1.7) * 0.36 * aspect(), cos(TIME * 1.3) * 0.28), d = q - at;
	c = src(unsq(q + d * 0.75 * AMT * exp(-dot(d, d) * 16.0 / SIZE)));`)],
		"tunnel": ["Tunnel", "infinite depth polar travel", fx(`float r = length(q), a = atan(q.y, q.x);
	vec2 v = vec2(abs(fract(a / PI + 0.5) * 2.0 - 1.0), 0.3 / r + TIME * 0.5);
	c = srcLod(v, clamp(0.12 / r, 0.0, 5.0)) * smoothstep(0.03, 0.35, r);`)],
		"tiny-planet": ["Tiny Planet", "polar circle world 360", fx(`float r = length(q), a = atan(q.x, q.y) + TIME * 0.3;
	c = src(vec2(abs(fract(a / (2.0 * PI)) * 2.0 - 1.0), pow(r * 1.25, 0.65)));`)],
		"kinetic-strips": ["Vertical Blinds Shift", "bars slide up down strips", fx(`float n = 14.0 / SIZE, i = floor(uv.x * n), s = mod(i, 2.0) * 2.0 - 1.0;
	c = src(uv + vec2(0.0, s * sin(TIME * 2.5) * 0.14 * AMT));`)],
		"double-wave": ["Dream Wave", "flashback wobble memory", fx(`vec2 v = uv + vec2(sin(uv.y * 8.0 + TIME * 3.0) * 0.022, 0.0) * AMT;
	c = mix(src(v), haze(v, 0.03), 0.45);
	c = screen(c, vec3(0.9, 0.95, 1.0) * vignette(uv) * 0.6);`)],
	},
});
