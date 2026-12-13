import { color, fx, id, solid, stamp, swarm } from "../builders";
import { defineEffects } from "../define";

export const LOVE_EFFECTS = defineEffects({
	category: "love",
	entries: {
		"hearts-up": ["Floating Hearts", "love rise pink", fx(swarm({ sprite: "heart", colors: ["#ff3f74", "#ff9fc0"], speed: [0, 0.16], size: 0.42, cells: 4, density: 0.55, sway: 0.2 }))],
		"hearts-rain": ["Heart Rain", "love falling red", fx(swarm({ sprite: "heart", colors: ["#e6133c", "#ff5f86"], speed: [0, -0.24], size: 0.38, cells: 4, density: 0.6, spin: 0.6 }))],
		"hearts-bokeh": ["Heart Bokeh", "love lights blurry soft", fx(swarm({ sprite: "heart", colors: ["#ff6f9c", "#ffb9d2"], speed: [0.012, 0.02], blink: 0.7, size: 0.85, cells: 3, density: 0.6, isLight: true, strength: 0.6 }))],
		"hearts-neon": ["Neon Hearts", "love glow outline", fx(`c *= 0.8;
	${swarm({ sprite: "heartDoodle", colors: ["#ff2f9e", "#ff86e0"], speed: [0, 0.12], size: 0.5, cells: 3.4, density: 0.55, sway: 0.15, isLight: true, strength: 1.2 })}`)],
		"hearts-pixel": ["Pixel Hearts", "love game 8bit", fx(swarm({ sprite: "heartPixel", colors: ["#ff2f55", "#ff6f9c"], speed: [0, 0.14], size: 0.4, cells: 4, density: 0.55, sway: 0 }))],
		"hearts-white": ["White Hearts", "love soft wedding", fx(swarm({ sprite: "heart", colors: ["#fff", "#fff"], speed: [0.01, 0.1], size: 0.35, cells: 4, density: 0.5, sway: 0.2, strength: 0.85 }))],
		"hearts-rainbow": ["Candy Hearts", "love colorful cute pastel", fx(`for (float i = 2.0; i >= 0.0; i--) {
		vec4 s = drift(q, TIME, vec2(0.0, 0.13), 4.0 * (1.0 + i * 0.5) / SIZE, 0.4, 0.55, 0.4, 0.2, 0.0, 0.0, vec2(8.0, 1.0), vec3(1.0), vec3(1.0), i + 2.0);
		c = lay(c, vec4(s.rgb * hsv(floor(q.x * 2.0 + i) * 0.23 + 0.9, 0.45, 1.0), s.a));
	}`)],
		"heart-beat-big": ["Crush", "love big heart pulse pop", fx(`float b = cycle(TIME, 1.0), k = 1.0 + 0.18 * (exp(-b * 8.0) + 0.6 * exp(-abs(b - 0.28) * 14.0));
	${stamp({ sprite: "heart", at: "vec2(0.0)", size: "0.55 * SIZE * k", tint: "#ff2d5f", strength: "0.85" })}`), 0.1],
		"heart-waves": ["Heart Waves", "love ripple outline pulse", fx(`for (float i = 0.0; i < 4.0; i++) {
		float k = fract(TIME * 0.5 + i * 0.25), d = heart(q / (k * 1.1 + 0.01)) * (k * 1.1 + 0.01);
		c = screen(c, ${color("#ff4f8c")} * 0.006 / (abs(d) + 0.005) * (1.0 - k));
	}`)],
		"heart-vignette": ["Heart Frame", "love shape border pink", fx(`c = mix(${color("#ff9cbf")}, c, smoothstep(0.02, -0.02, heart(q / (0.85 * SIZE * min(1.0, aspect())))));`)],
		"heart-spotlight": ["Heart Spotlight", "love dark shape light", fx(`float d = heart((q - vec2(sin(TIME) * 0.1, 0.0)) / (0.55 * SIZE));
	c *= 0.15 + 1.0 * smoothstep(0.1, -0.08, d);`)],
		"heart-burst": ["Heart Burst", "love explode pop center", fx(`float t = cycle(TIME, 1.4);
	for (float i = 0.0; i < 22.0; i++) {
		float a = i * 2.39996, r = (0.25 + 0.6 * hash(i)) * easeOut(t) * 0.85;
		vec4 s = stamp(q, vec2(cos(a), sin(a)) * r - vec2(0.0, t * t * 0.2), (0.07 + 0.08 * hash(i + 4.0)) * SIZE, a + t * 3.0 * (hash(i + 8.0) - 0.5), ${id("heart")}, mix(${color("#ff2d5f")}, ${color("#ff9dc2")}, hash(i + 2.0)));
		c = lay(c, s * smoothstep(1.0, 0.65, t));
	}`), 0.35],
		"heart-light": ["Heart Light", "love glow trace draw outline", fx(`float d = heart(q / (0.6 * SIZE)) * 0.6 * SIZE, a = fract(atan(q.x, q.y) / (2.0 * PI) - TIME * 0.5);
	c = screen(c * 0.85, ${color("#ff3f8f")} * 0.006 / (abs(d) + 0.004) * (0.15 + 1.4 * pow(a, 3.0)));`)],
		"heart-mosaic": ["Heart Mosaic", "love tiles pattern picture", fx(`vec2 n = vec2(aspect(), 1.0) * 26.0 / SIZE, g = fract(uv * n) - 0.5;
	vec3 s = srcLod((floor(uv * n) + 0.5) / n, lodOf(0.015));
	c = mix(s * 0.25, s * 1.15, fill(heart(g * 1.25 + vec2(0.0, 0.05))));`)],
		"pink-mood": ["Lovestruck", "pink tint haze dreamy", fx(`c = mix(c, overlay(c, ${color("#ff7fb0")}), 0.7);
	c = screen(c, haze(uv, 0.05) * ${color("#ffb0cf")} * 0.4);
	${swarm({ sprite: "heart", colors: ["#ffd3e3", "#fff"], speed: [0, 0.07], blink: 0.6, isLight: true, size: 0.3, cells: 5, density: 0.4, strength: 0.7 })}`)],
		"kisses": ["Kisses", "lips lipstick love stamp", fx(`for (float i = 0.0; i < 9.0; i++) {
		float t = TIME * 2.2 - i, k = overshoot(clamp(t * 3.0, 0.0, 1.0));
		if (t < 0.0) continue;
		vec2 at = vec2((hash(i + 1.0) - 0.5) * aspect() * 0.82, (hash(i + 6.0) - 0.5) * 0.78);
		c = lay(c, stamp(q, at, 0.2 * SIZE * (0.3 + 0.7 * k), (hash(i) - 0.5) * 1.6, ${id("lips")}, ${color("#d81342")}) * 0.9);
	}`), 2.6],
		"kisses-fly": ["Flying Kisses", "lips love floating", fx(swarm({ sprite: "lips", colors: ["#e0123f", "#ff5f8c"], speed: [0, 0.14], size: 0.5, cells: 3.4, density: 0.5, spin: 0.4, sway: 0.2 }))],
		"rose-petals": ["Rose Petals", "romantic falling red wedding", fx(swarm({ sprite: "petal", count: 2, colors: ["#a80f2a", "#f0385a"], speed: [0.05, -0.17], flap: 1, spin: 1.5, size: 0.4, cells: 4, density: 0.6, sway: 0.25 }))],
		"rose-corners": ["Rose Corners", "flowers border romantic frame", fx(`for (float i = 0.0; i < 18.0; i++) {
		vec2 s = vec2(mod(i, 2.0) * 2.0 - 1.0, mod(floor(i / 2.0), 2.0) * 2.0 - 1.0);
		float k = floor(i / 4.0);
		vec2 at = s * (vec2(aspect(), 1.0) * 0.5 - vec2(k * 0.075, (4.0 - k) * 0.07) * SIZE * ui());
		c = lay(c, stamp(q, at, (0.2 - 0.02 * hash(i)) * SIZE * ui(), sin(TIME + i) * 0.1 + i, mod(i, 3.0) < 1.0 ? ${id("leaf")} : ${id("rose")}, mod(i, 3.0) < 1.0 ? vec3(0.35, 0.55, 0.3) : mix(${color("#d8163f")}, ${color("#ff7a9c")}, hash(i + 3.0))));
	}`)],
		"cupid-arrow": ["Cupid", "arrow heart hit love", fx(`float t = cycle(TIME, 2.2), k = easeOut(ramp(0.0, 0.18, t)), pop = overshoot(ramp(0.18, 0.3, t)), away = smoothstep(1.0, 0.85, t);
	${stamp({ sprite: "heart", at: "vec2(0.0, 0.02)", size: "0.5 * SIZE * (0.85 + 0.15 * pop)", tint: "#ff2d5f", strength: "away * 0.95" })}
	vec2 v = turn(-0.35) * q + vec2((1.0 - k) * 1.6, 0.0);
	${solid({ distance: "min(segment(v, vec2(-0.36, 0.0), vec2(0.34, 0.0)) - 0.007, max(abs(v.y) - (0.4 - v.x) * 0.55, 0.33 - v.x))", tint: "#f7d774", strength: "away * step(0.09, abs(v.x) + step(0.0, v.x))" })}`), 1.1],
		"love-letters": ["Love Notes", "hearts doodle handwritten", fx(swarm({ sprite: "heartDoodle", colors: ["#ff5f8c", "#fff"], blink: 0.5, spin: 0.4, size: 0.5, cells: 3.6, density: 0.5 }))],
		"love-ecg": ["Love Pulse", "heartbeat line ecg monitor", fx(`float x = uv.x, b = fract(x * 2.0), y = exp(-pow((b - 0.45) * 40.0, 2.0)) * 0.2 - exp(-pow((b - 0.5) * 34.0, 2.0)) * 0.13 + exp(-pow((b - 0.7) * 16.0, 2.0)) * 0.035;
	float k = fract(TIME * 0.45), tail = fract(k - x);
	c = screen(c * 0.85, ${color("#ff3560")} * 0.004 / (abs(q.y + 0.1 - y) + 0.003) * pow(1.0 - tail, 2.5));
	${stamp({ sprite: "heart", at: "vec2((k - 0.5) * aspect(), -0.1)", size: "0.09", tint: "#ff3560" })}`)],
		"confession": ["Confession", "glow pink hearts shy", fx(`c = screen(c, haze(uv, 0.05) * 0.4) * vec3(1.06, 0.97, 1.0);
	float r = rim(uv, 0.22);
	c = mix(c, ${color("#ff8db5")}, r * r * 0.7);
	${swarm({ sprite: "heart", colors: ["#ff4f86", "#ffc2d8"], speed: [0, 0.1], size: 0.35, cells: 4.5, density: 0.65, sway: 0.2, where: "smoothstep(0.15, 0.6, rim(uv, 0.3))" })}`)],
	},
});
