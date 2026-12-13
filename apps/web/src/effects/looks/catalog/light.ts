import { color, fx } from "../builders";
import { defineEffects } from "../define";

/** Coloured light from the border of the picture, coming and going. */
function leak({
	spots,
}: {
	/** Where each one sits and how far it reaches, as GLSL in uv. */
	spots: { tint: string; at: string; size: string }[];
}): string {
	const lights = spots.map(
		({ tint, at, size }, index) =>
			`sum += ${color(tint)} * exp(-pow(length((uv - ${at}) * vec2(1.0, 0.75)) / (${size}), 2.0)) * (0.55 + 0.45 * sin(TIME * ${(1.1 + index * 0.43).toFixed(2)} + ${index}.7));`,
	);
	return fx(`vec3 sum = vec3(0.0);
	${lights.join("\n\t")}
	c = screen(c, sum * (0.75 + 0.5 * cloudy(q * 1.5 + TIME * 0.2)) * AMT);`);
}

export const LIGHT_EFFECTS = defineEffects({
	category: "light",
	entries: {
		"glow": ["Glow", "bloom soft bright dreamy", fx(`c = screen(c, bloom(uv, 0.07 * SIZE, 0.4) * 0.8 * AMT);`)],
		"glow-neon": ["Neon Glow", "bloom vivid color saturated", fx(`vec3 b = bloom(uv, 0.09 * SIZE, 0.3);
	c = screen(grade(c, 1.35, 1.15, -0.03), hued(grade(b, 2.2, 1.0, 0.0)) * 0.95);`)],
		"glow-beat": ["Bouncing Glow", "bloom pulse beat flash", fx(`c = screen(c, bloom(uv, 0.1, 0.3) * (0.3 + 1.3 * hit(TIME, 1.6)) * AMT);`), 0.08],
		"angel-light": ["Angel Light", "halo heaven soft white", fx(`vec3 g = haze(uv, 0.06);
	c = screen(c, g * 0.45 * AMT) + vec3(1.0, 0.97, 0.9) * exp(-pow(length(uv - vec2(0.5, 1.15)) * 1.6, 2.0)) * 0.5 * AMT;`)],
		"soft-light": ["Soft Light", "skin beauty gentle warm", fx(`vec3 g = haze(uv, 0.03);
	c = screen(c, g * 0.35 * AMT) * vec3(1.03, 1.0, 0.97);`)],
		"tyndall": ["God Rays", "tyndall sun beams volumetric", fx(`c = screen(c * 0.88, ${color("#ffe2ab")} * rays(q, vec2(-0.45 * aspect(), 0.62), TIME, 9.0) * 1.1 * AMT);`)],
		"tyndall-picture": ["Light Shafts", "rays highlights radial shine", fx(`vec2 at = vec2(0.5 + 0.3 * sin(TIME * 0.7), 0.9);
	vec3 sum = vec3(0.0);
	float j = jitter(uv);
	for (int i = 0; i < 28; i++) {
		float t = (float(i) + j) / 28.0;
		vec3 s = srcLod(mix(uv, at, t * 0.75), 2.0);
		sum += s * smoothstep(0.45, 0.9, luma(s)) * (1.0 - t);
	}
	c = screen(c, sum / 14.0 * AMT);`)],
		"window-light": ["Window Light", "sun shadow blinds wall", fx(`vec2 v = turn(0.28) * (q - vec2(0.12, 0.05) + 0.01 * sin(TIME));
	v.x += v.y * 0.25;
	float w = smoothstep(0.02, -0.02, box(v, vec2(0.34, 0.4))) * smoothstep(0.0, 0.03, abs(v.x) - 0.012) * smoothstep(0.0, 0.03, abs(v.y) - 0.012);
	c = c * mix(vec3(0.55, 0.52, 0.6), vec3(1.25, 1.12, 0.9), w);`)],
		"blinds-light": ["Blinds Shadow", "noir window stripes", fx(`float s = fract((q.y + q.x * 0.22) * 9.0 / SIZE);
	c *= mix(vec3(0.42, 0.4, 0.5), vec3(1.22, 1.1, 0.92), smoothstep(0.22, 0.34, s) * smoothstep(0.92, 0.8, s));`)],
		"tree-shadow": ["Tree Shadow", "leaves sun dappled summer", fx(`float n = cloudy(q * 2.6 + vec2(sin(TIME * 0.8) * 0.08, TIME * 0.03)) * 0.6 + cloudy(q * 6.5 + sin(TIME * 1.1) * 0.06) * 0.4;
	c *= mix(vec3(0.46, 0.48, 0.52), vec3(1.3, 1.17, 0.92), smoothstep(0.35, 0.62, n));`)],
		"sunlight": ["Sunlight", "warm flare sunny day", fx(`c = screen(c * vec3(1.06, 1.0, 0.92), flare(q, vec2(0.36 * aspect() + 0.02 * sin(TIME), 0.36), 0.75 * SIZE) * vec3(1.0, 0.85, 0.6) * 0.8);`)],
		"lens-flare": ["Lens Flare", "sun anamorphic ghosts moving", fx(`c = screen(c, flare(q, vec2(cos(TIME * 0.7) * 0.36 * aspect(), 0.2 + 0.12 * sin(TIME * 0.9)), 0.6 * SIZE));`)],
		"anamorphic": ["Anamorphic", "blue streak cinema flare", fx(`c = screen(c, lightStreak(uv, vec2(0.4, 0.0), 0.6) * ${color("#4d8dff")} * 2.2 * AMT);`)],
		"star-filter": ["Star Filter", "cross sparkle highlights twinkle", fx(`vec2 a = vec2(0.12 / aspect(), 0.12) * SIZE, b = vec2(a.x, -a.y);
	c = screen(c, (lightStreak(uv, a, 0.78) + lightStreak(uv, b, 0.78)) * 1.1);`)],
		"light-leak": ["Light Leak", "film orange warm burn", leak({ spots: [
			{ tint: "#ff6a1a", at: "vec2(0.0, 0.35 + 0.2 * sin(TIME * 0.6))", size: "0.42" },
			{ tint: "#ffb030", at: "vec2(0.12, 0.9)", size: "0.3" },
			{ tint: "#ff2d55", at: "vec2(1.02, 0.7)", size: "0.25" },
		] })],
		"light-leak-pink": ["Pink Light Leak", "film purple soft burn", leak({ spots: [
			{ tint: "#ff4fa3", at: "vec2(1.0, 0.6 + 0.2 * sin(TIME * 0.7))", size: "0.45" },
			{ tint: "#9a5bff", at: "vec2(0.0, 0.1)", size: "0.4" },
		] })],
		"light-leak-rainbow": ["Rainbow Leak", "film prism spectrum burn", fx(`float d = uv.x * 0.8 + uv.y * 0.5 + 0.25 * sin(TIME * 0.8) - 0.6;
	c = screen(c, hsv(d * 1.6 + 0.1, 0.8, 1.0) * exp(-d * d * 14.0) * 0.8 * AMT);`)],
		"light-leak-flash": ["Leak Flashes", "film burn flicker roll", fx(`float n = floor(TIME * 3.0), k = hit(TIME, 3.0), x = hash(n);
	c = screen(c, (${color("#ff7a20")} + vec3(0.2, 0.15, 0.0)) * exp(-pow((uv.x - x) * 3.2, 2.0)) * k * 1.4 * AMT);`), 0.7],
		"rainbow-light": ["Rainbow Glow", "prism spectrum window reflection", fx(`vec2 v = turn(0.5) * (q + vec2(0.1 * sin(TIME * 0.6), 0.0));
	float w = 0.1 * SIZE, k = smoothstep(w, w * 0.6, abs(v.y + 0.02 * sin(v.x * 4.0))) * smoothstep(0.75, 0.1, abs(v.x));
	c = screen(c, hsv(0.8 * (0.5 - clamp(v.y / w, -1.0, 1.0) * 0.5), 0.8, 1.0) * k * 0.75);`)],
		"aurora": ["Aurora", "northern lights sky green", fx(`vec3 sum = vec3(0.0);
	for (float i = 0.0; i < 3.0; i++) {
		float x = q.x * (1.2 + i * 0.5) + TIME * 0.12 * (i + 1.0), top = 0.2 + 0.13 * i + (fbm(vec2(x * 1.6, i * 7.0 + TIME * 0.1)) - 0.5) * 0.5, d = q.y - top + 0.25;
		sum += mix(${color("#22ff9a")}, ${color("#a14bff")}, clamp(d * 2.4, 0.0, 1.0)) * exp(-max(d, 0.0) * 5.5) * smoothstep(-0.04, 0.02, d) * (0.5 + 0.5 * noise(vec2(x * 22.0, TIME)));
	}
	c = screen(c * 0.8, sum * 0.6 * AMT);`)],
		"spotlight": ["Spotlight", "stage beam dark theatre", fx(`vec2 at = vec2(sin(TIME * 1.2) * 0.2 * aspect(), -0.05 + 0.08 * cos(TIME * 1.7));
	float d = length((q - at) * vec2(1.0, 0.85));
	c *= 0.12 + 1.15 * smoothstep(0.38 * SIZE, 0.26 * SIZE, d);`)],
		"flashlight": ["Flashlight", "torch dark search", fx(`vec2 at = handheld(TIME * 0.8) * vec2(0.45 * aspect(), 0.35);
	float d = length(q - at) / SIZE;
	c = c * 0.04 + c * vec3(1.1, 1.05, 0.9) * (smoothstep(0.34, 0.1, d) + 0.35 * smoothstep(0.14, 0.0, d));`)],
		"light-scan": ["Light Scan", "sweep shine line pass", fx(`float x = (q.x + q.y * 0.4) - (fract(TIME * 0.5) * 2.6 - 1.3) * aspect() * 0.8;
	c = screen(c, c * exp(-x * x * 60.0) * 1.8 * AMT + vec3(1.0, 0.97, 0.9) * exp(-x * x * 600.0) * 0.5 * AMT);`), 1.0],
		"light-scan-color": ["Color Scan", "sweep neon line pass edge", fx(`float y = fract(TIME * 0.45) * 1.4 - 0.2, d = abs(uv.y - y);
	vec3 t = ${color("#ff38d1")};
	c = screen(c, t * (0.004 / (d + 0.003)) + t * edge(uv, 0.004) * exp(-d * 14.0) * 1.6);`)],
		"edge-glow": ["Edge Glow", "outline light rim neon", fx(`c = screen(c, ${color("#48c8ff")} * (glowEdge(uv, 0.005 * SIZE) * 1.2 + edge(uv, 0.002)));`)],
		"edge-glow-pulse": ["Pulsing Outline", "edge light beat neon rim", fx(`float k = 0.25 + hit(TIME, 1.6);
	c = screen(c * 0.85, hsv(TIME * 0.2, 0.75, 1.0) * glowEdge(uv, 0.005) * 2.0 * k * AMT);`), 0.1],
		"edge-flow": ["Flowing Light", "outline running rainbow edge", fx(`float e = edge(uv, 0.003) + glowEdge(uv, 0.004) * 0.6;
	c = screen(c * 0.85, hsv(q.x * 0.6 + q.y * 0.8 - TIME * 0.5, 0.85, 1.0) * e * (0.3 + 1.2 * pow(0.5 + 0.5 * sin((q.x + q.y) * 6.0 - TIME * 5.0), 3.0)) * AMT);`)],
		"light-trails": ["Light Trails", "highlights long exposure streak", fx(`vec2 d = vec2(0.16, 0.05 * sin(TIME * 1.5)) * AMT;
	c = max(c, lightStreak(uv + d * 0.5, d, 0.62) * 1.25);`)],
		"light-trails-up": ["Rising Light", "highlights vertical streak glow", fx(`c = screen(c, lightStreak(uv - vec2(0.0, 0.1), vec2(0.0, 0.3), 0.5) * vec3(1.0, 0.9, 0.75) * 1.5 * AMT);`)],
		"dream-halo": ["Dreamy Halo", "soft ring pastel fairy", fx(`float r = length(q);
	c = screen(c, haze(uv, 0.04) * 0.35);
	c = screen(c, hsv(r * 1.4 - TIME * 0.12, 0.45, 1.0) * exp(-pow((r - 0.42 * SIZE) * 7.0, 2.0)) * 0.55);`)],
		"warm-sunset": ["Golden Hour", "sunset warm haze glow", fx(`vec3 g = bloom(uv, 0.09, 0.4);
	c = grade(c, 1.1, 0.95, 0.0) * vec3(1.14, 1.0, 0.8) + g * vec3(1.0, 0.65, 0.3) * 0.3;
	c = screen(c, vec3(1.0, 0.55, 0.2) * exp(-length((uv - vec2(0.95, 0.75)) * vec2(1.0, 1.4)) * 2.2) * (0.6 + 0.08 * sin(TIME * 2.0)) * AMT);`)],
		"projector-light": ["Projector Beam", "cinema dust light cone", fx(`vec2 d = q - vec2(0.0, 0.75);
	float a = atan(d.x, -d.y), n = noise(vec2(a * 26.0, TIME * 1.4));
	c = screen(c * 0.7, vec3(0.8, 0.88, 1.0) * smoothstep(0.62, 0.35, abs(a)) * (0.14 + 0.25 * n) * AMT * (0.9 + 0.1 * hash(floor(TIME * 24.0))));`)],
		"caustics": ["Water Light", "pool caustics ripples reflection", fx(`vec2 v = q * 4.0 / SIZE;
	v += vec2(sin(v.y * 1.7 + TIME * 1.3), cos(v.x * 1.6 - TIME * 1.1)) * 0.3 + vec2(sin(v.y * 3.1 - TIME * 1.7), cos(v.x * 2.7 + TIME * 1.5)) * 0.12;
	float a = smoothstep(0.2, 0.0, shards(v).z), b = smoothstep(0.2, 0.0, shards(v * 1.35 + vec2(TIME * 0.12, 4.0)).z);
	c = screen(c * 0.88, ${color("#bfefff")} * (a * a * 0.45 + b * b * 0.35 + a * b * 0.5) * AMT);`)],
		"hdr-glow": ["HDR Glow", "dramatic detail orton", fx(`vec3 b = haze(uv, 0.05);
	c = c + (c - b) * 0.6 * AMT;
	c = screen(c, b * b * 0.5 * AMT);`)],
		"overexposed": ["Overexposed", "bright wash white burn", fx(`c = c * (1.0 + 0.5 * AMT) + bloom(uv, 0.08, 0.35) * 0.5 * AMT;`)],
		"flash-photo": ["Camera Flash", "paparazzi pop photo burst", fx(`float n = floor(TIME * 2.2), k = hit(TIME, 2.2), d = length(q - sq(vec2(hash(n + 2.0), 0.6 + 0.3 * hash(n + 5.0))));
	c = c + c * k * 1.2 + vec3(0.9, 0.95, 1.0) * k * (0.25 + 0.06 / (d * d + 0.05));`), 1.42],
		"paparazzi": ["Paparazzi", "many camera flashes red carpet", fx(`for (float i = 0.0; i < 7.0; i++) {
		float n = floor(TIME * 4.0 + i * 0.37), k = exp(-fract(TIME * 4.0 + i * 0.37) * 3.5) * step(0.4, hash(n + i * 11.0));
		vec2 d = q - sq(vec2(hash(n + i * 3.0), hash(n + i * 5.0) * 0.9));
		c = screen(c, vec3(0.9, 0.95, 1.0) * k * (0.04 / (dot(d, d) + 0.02) + 0.012 / (abs(d.x) * abs(d.y) * 40.0 + 0.02) * exp(-length(d) * 9.0)));
	}`)],
	},
});
