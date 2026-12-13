import { color, fx, id, swarm } from "../builders";
import { defineEffects } from "../define";

/** Twinkles that sit on the bright spots of the picture. */
function kira({
	tint,
	cells = 7,
	size = 0.95,
	seed = 1,
}: {
	tint: string;
	cells?: number;
	size?: number;
	seed?: number;
}): string {
	return fx(`for (float l = 0.0; l < 3.0; l++) {
		float n = ${cells}.0 + l * 4.0;
		vec2 p = q * n / SIZE, base = floor(p);
		for (int i = 0; i < 9; i++) {
			vec2 cell = base + vec2(i % 3 - 1, i / 3 - 1), key = mod(cell, 89.0) + l * 31.0 + ${seed}.0;
			vec2 at = cell + 0.2 + 0.6 * vec2(hash(key), hash(key + 7.0));
			float lit = smoothstep(0.5, 0.8, luma(srcLod(unsq(at * SIZE / n), lodOf(0.008)))), tw = pow(0.5 + 0.5 * sin(TIME * (3.0 + 4.0 * hash(key + 3.0)) + hash(key + 5.0) * 40.0), 4.0);
			vec2 d = abs(p - at) / (${size} * (0.4 + 0.6 * hash(key + 9.0)) * (0.4 + 0.6 * tw));
			c = screen(c, ${color(tint)} * lit * tw * (0.035 / (d.x * d.y * 9.0 + 0.035) * smoothstep(1.0, 0.0, max(d.x, d.y)) + 0.35 * smoothstep(0.45, 0.0, length(d))));
		}
	}`);
}

export const BLING_EFFECTS = defineEffects({
	category: "bling",
	entries: {
		"bling": ["Bling", "sparkle shine highlights kira", kira({ tint: "#ffffff" })],
		"bling-gold": ["Golden Kira", "sparkle shine highlights warm", kira({ tint: "#ffd36b", seed: 4 })],
		"bling-pink": ["Pink Kira", "sparkle shine highlights cute", kira({ tint: "#ff8fd0", seed: 8 })],
		"bling-blue": ["Blue Kira", "sparkle shine highlights cold", kira({ tint: "#7cc7ff", seed: 12 })],
		"bling-fine": ["Fine Sparkle", "tiny shimmer glitter highlights", kira({ tint: "#fff6e0", cells: 16, size: 0.8 })],
		"stars-falling": ["Falling Stars", "sparkle sprinkle drop", fx(swarm({ sprite: "sparkle", count: 2, colors: ["#fff", "#ffe9a8"], speed: [0.02, -0.14], blink: 1, isLight: true, size: 0.75, cells: 5, density: 0.6 }))],
		"stars-sprinkle": ["Star Sprinkle", "five point cute yellow", fx(swarm({ sprite: "star", colors: ["#ffd84d", "#fff3b0"], speed: [0.01, -0.12], spin: 1, size: 0.4, cells: 5, density: 0.5 }))],
		"stars-twinkle": ["Starlight", "twinkle night sky sparkle", fx(swarm({ sprite: "sparkle", count: 2, colors: ["#fff", "#bcd6ff"], blink: 1, isLight: true, size: 0.9, cells: 4, density: 0.65 }))],
		"stars-color": ["Candy Stars", "pastel twinkle colorful cute", fx(swarm({ sprite: "star", count: 2, colors: ["#ff9ad5", "#8ad8ff"], blink: 0.7, size: 0.45, cells: 5, density: 0.5, spin: 0.5 }))],
		"star-trails": ["Star Trails", "night sky rotation long exposure", fx(`vec2 v = q - vec2(0.0, 0.35);
	float r = length(v), i = floor(r * 70.0), a = atan(v.y, v.x) / (2.0 * PI) + TIME * 0.03 + hash(i) * 7.0, n = 2.0 + floor(hash(i + 4.0) * 3.0);
	float k = fract(a * n);
	c = screen(c * 0.8, hsv(0.55 + hash(i + 8.0) * 0.5, 0.25, 1.0) * smoothstep(0.35, 0.9, k) * step(k, 0.9) * step(0.4, hash(i + 2.0)) * smoothstep(0.5, 0.15, abs(fract(r * 70.0) - 0.5)) * 0.8 * AMT);`)],
		"shooting-stars": ["Shooting Stars", "meteor shower night streak", fx(`for (float i = 0.0; i < 6.0; i++) {
		float t = TIME * 0.55 + i * 0.31, n = floor(t), k = fract(t);
		vec2 dir = normalize(vec2(1.0, 0.62)), at = vec2((hash(n + i * 5.0) - 0.1) * aspect(), 0.65) - dir * k * 1.7, d = q - at;
		float along = dot(d, dir), off = abs(d.x * dir.y - d.y * dir.x);
		c = screen(c, vec3(0.85, 0.93, 1.0) * (0.0022 / (off + 0.0015) * exp(-along * 8.0) * step(0.0, along) + 0.0004 / (dot(d, d) + 0.0003)) * smoothstep(1.0, 0.7, k));
	}`)],
		"glitter": ["Glitter", "shimmer gold dust falling", fx(`vec3 g = vec3(0.0);
	for (float l = 0.0; l < 3.0; l++) {
		vec2 p = (q + vec2(0.0, TIME * (0.03 + l * 0.03))) * (46.0 - l * 10.0) / SIZE, id = floor(p);
		float h = hash(mod(id, 97.0) + l * 9.0);
		g += step(0.75, h) * pow(0.5 + 0.5 * sin(TIME * 7.0 + h * 400.0), 4.0) * smoothstep(0.5, 0.1, length(fract(p) - 0.5)) * mix(${color("#ffcf5c")}, vec3(1.0), hash(id));
	}
	c = screen(c, g);`)],
		"gold-dust": ["Gold Dust", "particles float luxury", fx(swarm({ sprite: "glow", colors: ["#ffc84a", "#fff0b8"], speed: [0.02, 0.05], blink: 0.8, isLight: true, size: 0.6, cells: 9, density: 0.75, sway: 0.25, layers: 4 }))],
		"gold-swirl": ["Gold Swirl", "dust spiral magic luxury", fx(`float r = length(q), a = atan(q.y, q.x);
	for (float l = 0.0; l < 4.0; l++) {
		vec2 p = vec2((a / (2.0 * PI) + 0.5) * 18.0 - TIME * (1.0 + l * 0.3), r * 16.0 + l * 0.37), id = floor(p);
		float h = hash(vec2(mod(id.x, 18.0), id.y + l * 20.0));
		vec2 d = (fract(p) - 0.5 - (vec2(h, hash(h * 9.0)) - 0.5) * 0.6) * vec2(r * 5.6, 1.0);
		c = screen(c, mix(${color("#ffb52e")}, vec3(1.0, 0.95, 0.8), h) * step(0.45, h) * 0.012 / (dot(d, d) + 0.012) * smoothstep(0.5, 0.2, abs(fract(p.x) - 0.5)) * smoothstep(0.5, 0.2, abs(fract(p.y) - 0.5)) * (0.5 + 0.5 * sin(TIME * 6.0 + h * 60.0)));
	}`)],
		"gold-flakes": ["Gold Flakes", "foil leaf falling luxury", fx(swarm({ sprite: "confetti", count: 2, colors: ["#ffc23a", "#fff0a8"], speed: [0.03, -0.16], spin: 2, flap: 1, size: 0.38, cells: 5, density: 0.65, sway: 0.2 }))],
		"silver-flakes": ["Silver Flakes", "foil confetti metal falling", fx(swarm({ sprite: "confetti", count: 2, colors: ["#8e98a8", "#ffffff"], speed: [0.03, -0.16], spin: 2, flap: 1, size: 0.36, cells: 5.5, density: 0.65, sway: 0.2 }))],
		"sequins": ["Sequins", "disco fabric shimmer discs", fx(`vec2 p = q * 34.0 / SIZE;
	float shift = mod(floor(p.y), 2.0) * 0.5;
	p.x += shift;
	vec2 id = floor(p), g = fract(p) - 0.5;
	float tw = pow(0.5 + 0.5 * sin(TIME * 4.0 + hash(id) * 30.0 + id.x * 0.4), 5.0);
	c = srcLod(unsq((id + 0.5 - vec2(shift, 0.0)) * SIZE / 34.0), lodOf(0.012)) * (0.85 + 0.5 * (g.y - g.x)) * smoothstep(0.52, 0.42, length(g)) * 1.2 + tw * 0.75 * smoothstep(0.5, 0.1, length(g));`)],
		"bokeh": ["Bokeh Lights", "circles warm blurry night", fx(swarm({ sprite: "disc", colors: ["#ffb35c", "#ffe3a6"], speed: [0.012, 0.018], blink: 0.6, isLight: true, size: 0.8, cells: 2.6, density: 0.65, strength: 0.6 }))],
		"bokeh-color": ["Party Bokeh", "circles colorful blurry night", fx(swarm({ sprite: "disc", colors: ["#ff4fa8", "#3fb8ff"], speed: [0.02, 0.01], blink: 0.7, isLight: true, size: 0.85, cells: 2.6, density: 0.7, strength: 0.65 }))],
		"bokeh-hexagon": ["Hexagon Bokeh", "lens shapes blurry soft", fx(swarm({ sprite: "hexagon", colors: ["#9ee7ff", "#ffc7ee"], speed: [0.015, 0.012], blink: 0.6, isLight: true, size: 0.8, cells: 2.6, density: 0.65, strength: 0.6 }))],
		"bokeh-star": ["Star Bokeh", "shapes blurry soft lights", fx(swarm({ sprite: "star", colors: ["#ffe08a", "#ffd0f0"], speed: [0.012, 0.015], blink: 0.7, isLight: true, size: 0.8, cells: 3, density: 0.6, strength: 0.55 }))],
		"bubbles": ["Bubbles", "soap float up dreamy", fx(swarm({ sprite: "bubble", colors: ["#bfe9ff", "#ffd7f5"], speed: [0.01, 0.11], size: 0.75, cells: 3, density: 0.55, sway: 0.2, isLight: true }))],
		"bubbles-rainbow": ["Rainbow Bubbles", "soap iridescent float", fx(`vec3 before = c;
	${swarm({ sprite: "bubble", speed: [0.015, 0.09], size: 0.85, cells: 2.6, density: 0.6, sway: 0.25, isLight: true, strength: 1.2 })}
	c = before + (c - before) * hsv(q.x * 1.3 + q.y * 1.7 + TIME * 0.2, 0.6, 1.5);`)],
		"fairy-dust": ["Fairy Dust", "magic pixie sparkle trail", fx(`for (float i = 0.0; i < 26.0; i++) {
		float t = TIME * 1.2 - i * 0.055;
		vec2 at = vec2(cos(t * 1.3) * 0.36 * aspect(), sin(t * 2.1) * 0.28) + (vec2(hash(i), hash(i + 5.0)) - 0.5) * 0.004 * i - vec2(0.0, i * i * 0.00022);
		vec4 s = stamp(q, at, (0.16 - i * 0.0045) * (0.5 + 0.5 * hash(i + floor(TIME * 12.0))), t, ${id("sparkle")}, mix(vec3(1.0), ${color("#ffd36b")}, i / 26.0));
		c = screen(c, s.rgb);
	}`)],
		"magic-wand": ["Magic Circle", "spell ring sparkles spinning", fx(`for (float i = 0.0; i < 14.0; i++) {
		float b = TIME * 1.6 + i * 0.4488, r = (0.3 + 0.03 * sin(TIME * 4.0 + i)) * SIZE;
		vec4 s = stamp(q, vec2(cos(b), sin(b)) * r, 0.14 * (0.6 + 0.4 * sin(TIME * 7.0 + i * 2.0)) * SIZE, 0.0, ${id("sparkle")}, ${color("#c79bff")});
		c = screen(c, s.rgb);
	}
	c = screen(c, ${color("#8f5bff")} * 0.004 / (abs(length(q) - 0.3 * SIZE) + 0.004));`)],
		"fireflies": ["Fireflies", "glow summer night bugs", fx(`c *= 0.8;
	${swarm({ sprite: "glow", colors: ["#d7ff5a", "#ffe96b"], blink: 1, isLight: true, size: 0.6, cells: 5, density: 0.5, sway: 0.4 })}`)],
		"diamonds": ["Falling Gems", "diamond crystal jewel rich", fx(swarm({ sprite: "gem", colors: ["#b8ecff", "#ffffff"], speed: [0, -0.2], spin: 1.4, size: 0.4, cells: 4, density: 0.5 }))],
		"crystal-shine": ["Crystal Shards", "prism refraction facets sparkle", fx(`vec3 s = shards(q * 5.0 / SIZE);
	vec2 d = vec2(hash(s.xy), hash(s.xy + 4.0)) - 0.5;
	float tw = pow(0.5 + 0.5 * sin(TIME * 2.0 + hash(s.xy) * 30.0), 8.0);
	c = prism(uv + d * 0.05, d * 0.03) + tw * 0.4 + smoothstep(0.03, 0.0, s.z) * 0.22;`)],
		"pearl-mist": ["Pearl Mist", "soft shimmer pastel haze", fx(`c = screen(c, haze(uv, 0.05) * 0.3);
	c = mix(c, screen(c, hsv(fbm(q * 2.0 + TIME * 0.1) * 1.5, 0.3, 0.55)), 0.6);
	${swarm({ sprite: "glow", blink: 1, isLight: true, size: 0.3, cells: 8, density: 0.6 })}`)],
		"sparkle-rain": ["Sparkle Rain", "light drops falling silver", fx(swarm({ sprite: "spark", colors: ["#fff", "#cfe6ff"], speed: [0, -0.7], size: 0.7, cells: 5, density: 0.6, sway: 0, isLight: true }))],
		"rising-lights": ["Rising Lights", "particles up glow warm", fx(swarm({ sprite: "glow", colors: ["#ffad3d", "#ff6fa0"], speed: [0, 0.22], blink: 0.4, isLight: true, size: 0.65, cells: 5, density: 0.65, sway: 0.2, layers: 4 }))],
		"butterflies": ["Butterflies", "flying wings colorful", fx(swarm({ sprite: "butterfly", count: 2, colors: ["#4fb3ff", "#c58bff"], speed: [0.07, 0.07], flap: 1, spin: 0.5, size: 0.6, cells: 3, density: 0.5, sway: 0.2 }))],
		"butterflies-gold": ["Golden Butterflies", "flying wings glow luxury", fx(`${swarm({ sprite: "butterfly", count: 2, colors: ["#ffc13d", "#ffe9a0"], speed: [0.06, 0.09], flap: 1, spin: 0.5, size: 0.55, cells: 3, density: 0.5, sway: 0.2, isLight: true })}
	${swarm({ sprite: "glow", colors: ["#ffcf60", "#fff2c4"], speed: [0.02, 0.08], blink: 1, isLight: true, size: 0.3, cells: 9, density: 0.6 })}`)],
		"butterflies-neon": ["Neon Butterflies", "flying wings glow electric", fx(`c *= 0.75;
	${swarm({ sprite: "butterflyRound", colors: ["#26e6ff", "#ff4fd8"], speed: [-0.06, 0.08], flap: 1, spin: 0.6, size: 0.6, cells: 3, density: 0.55, sway: 0.2, isLight: true })}`)],
	},
});
