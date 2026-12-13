import { camera, color, fx } from "../builders";
import { defineEffects } from "../define";

export const LENS_EFFECTS = defineEffects({
	category: "lens",
	entries: {
		"fisheye": ["Fisheye", "bulge wide gopro skate", fx(`float r = length(q) / (0.75 * SIZE);
	c = src(unsq(q * (1.0 + 0.55 * AMT * (r * r - 0.6))));`)],
		"fisheye-round": ["Round Fisheye", "circle lens skate vx1000", fx(`float r = length(q) / (0.49 * min(1.0, aspect()));
	vec2 v = q * (0.55 + 0.75 * AMT * r * r * r) * 1.05;
	c = src(unsq(v)) * smoothstep(1.0, 0.94, r);
	c += vec3(0.25, 0.3, 0.4) * smoothstep(0.03, 0.0, abs(r - 0.985)) * 0.5;`)],
		"fisheye-in": ["Pinch", "squeeze inverse concave", fx(`float r = length(q);
	c = src(unsq(q * (0.85 + 0.75 * AMT * exp(-r * r * 7.0))));`)],
		"fisheye-pulse": ["Fisheye Beat", "bulge pulse zoom music", camera(`float r = length(q), k = hit(t, 1.6) * AMT;
	q *= 1.0 - 0.6 * k * exp(-r * r * 5.0);`), 0.08],
		"wide-angle": ["Wide Angle", "stretch corners ultra", fx(`vec2 v = q * vec2(1.0 - 0.28 * AMT * exp(-q.x * q.x * 5.0), 1.0 - 0.2 * AMT * exp(-q.y * q.y * 8.0));
	c = src(unsq(v));`)],
		"magnifier": ["Magnifier", "zoom glass circle loupe", fx(`vec2 at = vec2(sin(TIME * 1.1) * 0.22, cos(TIME * 1.5) * 0.12);
	float d = length(q - at) - 0.21 * SIZE;
	c = d < 0.0 ? src(unsq(at + (q - at) * (0.5 + 0.12 * ramp(-0.08, 0.0, d)))) : c * (0.55 + 0.45 * smoothstep(0.0, 0.1, d));
	c = mix(c, vec3(0.95), stroke(d, 0.012));`)],
		"magnifier-center": ["Center Magnifier", "zoom glass middle loupe", fx(`float d = length(q) - 0.26 * SIZE;
	c = d < 0.0 ? src(unsq(q * 0.55)) : haze(uv, 0.02) * 0.7;
	c = mix(c, vec3(1.0), stroke(d, 0.01));`)],
		"tilt-shift": ["Tilt Shift", "miniature toy depth", fx(`c = haze(uv, 0.035 * AMT * smoothstep(0.1 * SIZE, 0.42, abs(q.y + 0.05)));
	c = grade(c, 1.35, 1.12, 0.0);`)],
		"swirl-bokeh": ["Swirly Bokeh", "helios spin focus vintage lens", fx(`float k = smoothstep(0.18, 0.75, length(q));
	c = mix(c, spun(uv, 0.3 * AMT * k), k);
	c = mix(c, haze(uv, 0.02 * k), 0.35 * k);`)],
		"spin-focus": ["Spinning Focus", "rotate blur rim center sharp", fx(`float k = smoothstep(0.2 * SIZE, 0.6 * SIZE, length(q));
	c = mix(c, spun(uv, (0.35 + 0.25 * sin(TIME * 3.0)) * AMT), k);`)],
		"zoom-focus": ["Zoom Focus", "radial blur rim center sharp", fx(`float k = smoothstep(0.15 * SIZE, 0.6 * SIZE, length(q));
	c = mix(c, zoomed(uv, vec2(0.5), (0.3 + 0.16 * sin(TIME * 3.0)) * AMT), k);`)],
		"prism": ["Prism Glass", "rainbow split crystal edge", fx(`vec2 d = q * 0.1 * AMT * smoothstep(0.12, 0.6, length(q));
	c = mix(prism(uv, d), prism(uv + vec2(0.16, 0.05), d * 1.5), 0.3 * smoothstep(0.1, 0.5, abs(q.x)));`)],
		"prism-triple": ["Triple Prism", "ghost copies crystal filter", fx(`vec3 sum = c * 0.4;
	for (float i = 0.0; i < 3.0; i++) {
		float a = i * 2.094 + TIME * 0.6;
		sum += prism(uv + vec2(cos(a) / aspect(), sin(a)) * 0.13 * SIZE, vec2(0.02)) * 0.22;
	}
	c = sum;`)],
		"prism-facet": ["Faceted Prism", "kaleido crystal rim copies", fx(`float s = PI / 3.0, a = atan(q.y, q.x) + TIME * 0.15, n = floor(a / s);
	float k = smoothstep(0.22, 0.225, length(q) * cos(a - (n + 0.5) * s)), b = (n + 0.5) * s - TIME * 0.15;
	vec2 d = vec2(cos(b) / aspect(), sin(b)) * 0.26;
	c = mix(c, prism(uv - d, vec2(0.012)) * 0.95, k * 0.85);`)],
		"chromatic": ["Chromatic Lens", "aberration rgb fringe edge", fx(`c = prism(uv, (uv - 0.5) * 0.07 * AMT);`)],
		"chromatic-strong": ["Chromatic Burst", "aberration radial rgb rainbow", fx(`c = prism(uv, (uv - 0.5) * (0.16 + 0.08 * sin(TIME * 5.0)) * AMT);`)],
		"water-drop-lens": ["Wet Lens", "drops rain glass refraction", fx(`vec2 p = q * 7.0 / SIZE, id = floor(p), g = fract(p) - 0.5;
	float h = hash(id), s = 0.14 + 0.2 * hash(id + 5.0);
	vec2 d = g - (vec2(hash(id + 9.0), hash(id + 3.0)) - 0.5) * (0.96 - 2.0 * s);
	float r = length(d * vec2(1.0, 0.9)) / s, on = step(h, 0.62) * smoothstep(1.0, 0.93, r);
	c = mix(haze(uv, 0.012), src(uv - d * 0.5) * (1.1 - 0.4 * r * r) + smoothstep(0.3, 0.0, length(d / s + vec2(0.35, -0.4))) * 0.6, on);`)],
		"binoculars": ["Binoculars", "spy two circles view", fx(`float s = 0.36 * min(1.0, aspect()), d = min(length(q - vec2(s * 0.62, 0.0)), length(q + vec2(s * 0.62, 0.0))) - s;
	c = src(scaled(uv, 1.25) + handheld(TIME) * 0.01) * smoothstep(0.008, -0.03, d);`)],
		"telescope": ["Telescope", "circle scope pirate view", fx(`float d = length(q + handheld(TIME * 0.8) * 0.03) - 0.4 * min(1.0, aspect());
	c = prism(scaled(uv, 1.4), (uv - 0.5) * 0.03) * smoothstep(0.004, -0.05, d);`)],
		"sniper": ["Crosshair", "scope target aim", fx(`vec2 v = q + handheld(TIME) * 0.05;
	float d = length(v) - 0.4 * min(1.0, aspect()), line = min(abs(v.x), abs(v.y)) - 0.0012;
	c = src(scaled(uv, 1.5)) * smoothstep(0.003, -0.02, d);
	float tick = step(abs(fract(v.x * 20.0) - 0.5), 0.04) * step(abs(v.y), 0.012) + step(abs(fract(v.y * 20.0) - 0.5), 0.04) * step(abs(v.x), 0.012);
	c = mix(c, vec3(0.03), max(fill(line), tick) * step(d, 0.0));
	c = mix(c, vec3(1.0, 0.1, 0.1), fill(length(v) - 0.005));`)],
		"goggles": ["Goggles", "mask ski diving view", fx(`float d = roundBox(q, vec2(0.47 * aspect(), 0.42), 0.28) + 0.16 * exp(-q.x * q.x * 60.0) * step(q.y, 0.0) * -q.y * 2.0;
	c = mix(c, c * ${color("#7fe9ff")} * 1.1, 0.5) * smoothstep(0.012, -0.015, d);
	c += smoothstep(0.02, 0.0, abs(q.x + q.y * 0.5 + 0.45)) * 0.1 * step(d, 0.0);`)],
		"peephole": ["Peephole", "door spy circle wide", fx(`float r = length(q) / (0.46 * min(1.0, aspect()));
	c = haze(unsq(q * (0.5 + 1.1 * pow(r, 4.0))), 0.004) * smoothstep(1.0, 0.75, r);`)],
		"crystal-ball": ["Crystal Ball", "glass sphere upside down", fx(`float r = length(q) / (0.33 * SIZE), z = sqrt(max(0.0, 1.0 - r * r));
	vec3 back = haze(uv, 0.03) * 0.75;
	vec3 ball = src(unsq(-q * (1.6 - z * 0.5) * 1.4)) * (0.55 + 0.5 * z) + pow(max(0.0, dot(vec3(q / (0.33 * SIZE), z), normalize(vec3(-0.5, 0.6, 0.7)))), 30.0);
	c = mix(back, ball, smoothstep(1.0, 0.985, r));`)],
		"convex-stripes": ["Lens Strips", "shift vertical glass bars", fx(`float n = 7.0, i = floor(uv.x * n), x = fract(uv.x * n) - 0.5;
	c = src(uv + vec2(x * 0.06, sin(i * 1.7 + TIME * 2.0) * 0.06 * AMT)) * (1.05 - x * x * 0.9);`)],
		"double-vision": ["Double Exposure", "ghost overlap dream", fx(`vec3 b = src(vec2(1.0 - uv.x, uv.y) * 0.72 + 0.14);
	c = screen(c * 0.75, b * 0.6 * AMT);`)],
		"rack-focus": ["Rack Focus", "depth shift near far", fx(`float k = 0.5 + 0.5 * sin(TIME * 2.2), m = smoothstep(0.2, 0.42, length(q * vec2(1.0, 0.7)));
	c = haze(uv, 0.045 * AMT * mix(1.0 - m, m, k));`), 0.7],
		"bokeh-blur": ["Bokeh Blur", "lights circles defocus bright", fx(`float lod = lodOf(0.006);
	vec4 sum = vec4(0.0);
	for (int i = 0; i < 48; i++) {
		float r = sqrt((float(i) + 0.5) / 48.0) * 0.05 * AMT, a = float(i) * 2.39996;
		vec3 s = srcLod(uv + vec2(cos(a) / aspect(), sin(a)) * r, lod);
		float w = 0.04 + pow(luma(s), 5.0) * 4.0;
		sum += vec4(s * w, w);
	}
	c = sum.rgb / sum.w;`)],
	},
});
