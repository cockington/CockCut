import { color, fx, swarm } from "../builders";
import { defineEffects } from "../define";

const rain = ({ layers, slant }: { layers: number; slant: number }) =>
	`float sum = 0.0;
	for (float l = 0.0; l < ${layers}.0; l++) {
		vec2 p = q;
		p.x += p.y * ${slant.toFixed(2)};
		p *= vec2(42.0, 3.2) * (1.0 + l * 0.45) / SIZE;
		p.y += TIME * (9.0 - l) + hash(floor(p.x) + l * 7.0) * 20.0;
		float h = hash(floor(p) + l * 3.0);
		sum += step(0.72, h) * smoothstep(0.5, 0.15, abs(fract(p.x) - 0.5)) * smoothstep(0.0, 0.2, fract(p.y)) * smoothstep(1.0, 0.35, fract(p.y)) * (0.5 - l * 0.08);
	}`;

const fireworks = (hues: string) => `c *= 0.82;
	for (float i = 0.0; i < 4.0; i++) {
		float t = TIME * 0.62 + i * 0.27, n = floor(t), k = fract(t);
		vec2 at = vec2((hash(n * 3.0 + i) - 0.5) * aspect() * 0.75, 0.05 + 0.32 * hash(n * 5.0 + i));
		c = screen(c, firework((q - at) / SIZE, k, ${hues}, n * 7.0 + i));
	}`;

export const NATURE_EFFECTS = defineEffects({
	category: "nature",
	entries: {
		"snow-light": ["Light Snow", "winter falling soft", fx(swarm({ sprite: "glow", speed: [0.03, -0.12], size: 0.3, cells: 7, density: 0.7, sway: 0.25, layers: 4 }))],
		"snow-heavy": ["Heavy Snow", "winter blizzard storm", fx(`c = mix(c, vec3(0.85, 0.9, 1.0), 0.12);
	${swarm({ sprite: "glow", speed: [0.22, -0.42], size: 0.36, cells: 6, density: 0.95, sway: 0.2, layers: 6 })}`)],
		"snowflakes": ["Snowflakes", "winter crystal falling", fx(swarm({ sprite: "snow", count: 3, colors: ["#fff", "#cfe8ff"], speed: [0.02, -0.11], spin: 0.7, size: 0.4, cells: 4, density: 0.6, sway: 0.25 }))],
		"snow-blue": ["Night Snow", "winter blue dark falling", fx(`c = grade(c, 0.6, 1.05, -0.04) * vec3(0.72, 0.88, 1.2);
	${swarm({ sprite: "glow", colors: ["#cfe4ff", "#ffffff"], speed: [0.05, -0.15], size: 0.32, cells: 6, density: 0.8, sway: 0.25, layers: 5 })}`)],
		"frost": ["Frost", "ice frozen window edge winter", fx(`float n = fbm(q * 9.0) * 0.6 + fbm(q * 26.0) * 0.4, k = smoothstep(0.55, 1.15, rim(uv, 0.42 * SIZE) + n * 0.75);
	c = mix(c, haze(uv + (n - 0.5) * 0.05, 0.015) * 0.55 + vec3(0.5, 0.58, 0.66) * (0.6 + n * 0.7), k);`)],
		"defrost": ["Defrost", "ice melt clear window", fx(`float n = fbm(q * 9.0) * 0.6 + fbm(q * 26.0) * 0.4, g = smoothstep(0.0, 2.6, TIME) * 1.5;
	float k = smoothstep(0.0, 0.2, rim(uv, 0.55) * 0.6 + n + 0.45 - g);
	c = mix(c, haze(uv + (n - 0.5) * 0.06, 0.03) * 0.5 + vec3(0.46, 0.53, 0.6) * (0.6 + n * 0.7), k);`), 1.0],
		"rain": ["Rain", "weather storm drops wet", fx(`${rain({ layers: 4, slant: 0.08 })}
	c = c * 0.86 + vec3(0.75, 0.83, 0.92) * sum * 0.75 * AMT;`)],
		"rain-storm": ["Thunderstorm", "rain lightning heavy dark", fx(`${rain({ layers: 5, slant: 0.22 })}
	float n = floor(TIME * 1.4), f = hit(TIME, 1.4) * step(0.45, hash(n)) * (0.6 + 0.4 * sin(TIME * 70.0));
	c = grade(c, 0.6, 1.05, -0.1) * vec3(0.8, 0.92, 1.1) + vec3(0.7, 0.8, 0.95) * sum * 0.8;
	c += vec3(0.7, 0.8, 1.0) * f * 0.5 + vec3(0.85, 0.92, 1.0) * min(1.5, bolt(q - vec2((hash(n + 2.0) - 0.5) * aspect() * 0.7, 0.0), n)) * f * step(-0.1, q.y);`), 0.75],
		"rain-window": ["Rainy Window", "drops glass running wet", fx(`vec2 off = vec2(0.0);
	float shine = 0.0;
	for (float l = 0.0; l < 2.0; l++) {
		vec2 g = vec2(9.0, 3.0) * (1.0 + l * 0.7) / SIZE, p = q * g;
		p.y += TIME * 0.35 * (1.0 + hash(floor(p.x) + l));
		vec2 id = floor(p), f = fract(p) - 0.5;
		float h = hash(id + l * 11.0);
		vec2 d = (f - vec2((h - 0.5) * 0.6, -0.2 + 0.2 * sin(TIME + h * 20.0))) / g;
		float r = length(d) / (0.02 + 0.012 * h), on = step(0.4, h) * smoothstep(1.0, 0.8, r);
		off += -d * 9.0 * on;
		float trail = step(0.4, h) * smoothstep(0.011, 0.004, abs(d.x)) * step(0.0, d.y) * smoothstep(0.24, 0.0, d.y);
		shine = max(shine, max(on, trail * 0.7));
	}
	c = mix(haze(uv, 0.018) * 0.95 + 0.02, src(uv + off), shine);`)],
		"rain-ripples": ["Rain Ripples", "puddle water drops rings", fx(`vec2 off = vec2(0.0);
	for (float i = 0.0; i < 9.0; i++) {
		float t = TIME * 0.8 + i * 0.117, n = floor(t), k = fract(t);
		vec2 d = q - vec2((hash(n + i * 3.0) - 0.5) * aspect(), hash(n + i * 5.0) - 0.5);
		float r = length(d), w = r - k * 0.28;
		off += normalize(d + 1e-4) * sin(w * 130.0) * exp(-w * w * 900.0) * (1.0 - k) * 0.02 * AMT;
	}
	c = src(uv + off) + length(off) * 4.0;`)],
		"fog": ["Fog", "mist smoke drifting", fx(`float n = cloudy(q * 1.6 + vec2(TIME * 0.14, TIME * 0.03)) * 0.65 + cloudy(q * 3.4 - vec2(TIME * 0.1, 0.0)) * 0.35;
	c = mix(c, vec3(0.86, 0.89, 0.92), n * 0.75 * min(1.2, AMT));`)],
		"fog-thick": ["Dense Fog", "mist horror smoke heavy", fx(`float n = cloudy(q * 1.2 + vec2(TIME * 0.12, 0.0));
	c = mix(haze(uv, 0.008), vec3(0.8, 0.83, 0.85), clamp(0.4 + n * 0.6 - uv.y * 0.15, 0.0, 1.0) * 0.9);`)],
		"fog-clear": ["Fog Lifts", "mist reveal clear", fx(`float n = cloudy(q * 1.8 + TIME * 0.15), k = smoothstep(0.0, 2.6, TIME);
	c = mix(c, vec3(0.9, 0.92, 0.94), clamp(1.15 - k * 1.5 + (n - 0.5) * 0.8 * (1.0 - k), 0.0, 1.0));`), 1.2],
		"smoke-low": ["Ground Smoke", "dry ice stage low", fx(`float n = cloudy(q * vec2(1.5, 2.8) + vec2(TIME * 0.3, 0.0)), k = smoothstep(0.55 * SIZE, 0.0, uv.y + (n - 0.5) * 0.2);
	c = mix(c, vec3(0.9), k * n * 0.95);`)],
		"smoke-color": ["Color Smoke", "holi powder pink blue", fx(`float a = cloudy(q * 1.7 + vec2(TIME * 0.2, -TIME * 0.12)), b = cloudy(q * 1.9 - vec2(TIME * 0.17, TIME * 0.1) + 8.0);
	c = mix(c, ${color("#ff3f9e")}, a * smoothstep(0.75, 0.0, uv.x) * 0.8);
	c = mix(c, ${color("#2f8bff")}, b * smoothstep(0.25, 1.0, uv.x) * 0.8);`)],
		"steam": ["Steam", "heat rising hot vapor", fx(`float n = cloudy(vec2(q.x * 3.0 + sin(q.y * 5.0 - TIME) * 0.2, q.y * 1.7 - TIME * 0.5));
	c = mix(c, vec3(1.0), n * n * smoothstep(1.0, 0.1, uv.y) * 0.65 * min(1.3, AMT));`)],
		"fire-border": ["Fire Border", "flames frame burning", fx(`float f = max(fire(uv, TIME), max(fire(uv.yx * vec2(1.0, 1.35), TIME * 0.8) * 0.8, fire(vec2(uv.y, 1.0 - uv.x) * vec2(1.0, 1.35), TIME * 0.8 + 4.0) * 0.8));
	c = screen(c, fireColor(f * (0.6 + 0.4 * SIZE)));`)],
		"fire-bottom": ["Flames", "fire burning hot bottom", fx(`float f = fire(vec2(uv.x, uv.y / SIZE), TIME);
	c = screen(c * vec3(1.05, 0.95, 0.85), fireColor(f));`)],
		"fire-full": ["Inferno", "fire burning hell everywhere", fx(`float n = fbm(vec2(q.x * 3.0, q.y * 2.0 - TIME * 1.3) + fbm(q * 4.0 - TIME * 0.4));
	c = screen(grade(c, 0.8, 1.2, -0.05) * vec3(1.15, 0.75, 0.55), fireColor(clamp((n - 0.42) * 2.6 - uv.y * 0.35, 0.0, 1.0)) * AMT);`)],
		"embers": ["Embers", "sparks fire floating ash", fx(`c = c * vec3(1.06, 0.97, 0.9);
	${swarm({ sprite: "glow", colors: ["#ff5a12", "#ffc24d"], speed: [0.06, 0.28], blink: 0.6, isLight: true, size: 0.28, cells: 7, density: 0.8, sway: 0.35, layers: 4 })}`)],
		"sparks": ["Sparks", "welding shower metal fire", fx(`for (float i = 0.0; i < 46.0; i++) {
		float t = fract(TIME * (0.7 + 0.5 * hash(i)) + hash(i + 3.0)), a = (hash(i + 5.0) - 0.5) * 2.4 + PI * 0.5, v = 0.5 + 0.8 * hash(i + 9.0);
		vec2 vel = vec2(cos(a), sin(a)) * v, at = vec2(0.0, -0.45) + vel * t - vec2(0.0, 1.1 * t * t), dir = normalize(vel - vec2(0.0, 2.2 * t));
		float d = segment(q, at, at - dir * 0.035);
		c = screen(c, mix(${color("#ffb03a")}, vec3(1.0), 0.4) * 0.0012 / (d + 0.0008) * (1.0 - t));
	}`)],
		"fireworks-color": ["Fireworks", "celebration night burst colorful", fx(fireworks("hsv(hash(n + i * 2.0), 0.75, 1.0)"))],
		"fireworks-gold": ["Golden Fireworks", "celebration night burst new year", fx(fireworks(color("#ffbe4a")))],
		"explosion": ["Explosion", "blast fire boom smoke", fx(`float t = cycle(TIME, 1.8), r = length(q) / SIZE, n = fbm(q * 5.0 - normalize(q + 1e-4) * t * 2.0);
	float f = clamp((easeOut(t) * 0.75 - r + (n - 0.5) * 0.5) * 3.0, 0.0, 1.0) * (1.0 - t);
	c = src(uv + jolt(TIME, 30.0) * 0.06 * (1.0 - t));
	c = mix(c, vec3(0.16), clamp((easeOut(t) * 0.85 - r + (n - 0.5) * 0.6) * 2.0, 0.0, 1.0) * (1.0 - t) * 0.8);
	c = screen(c, fireColor(f) * 1.3) + exp(-t * 14.0) * 0.7;`), 0.3],
		"lightning-fx": ["Lightning", "bolt storm electric strike", fx(`float n = floor(TIME * 3.0), k = hit(TIME, 3.0);
	float b = bolt(q - vec2((hash(n) - 0.5) * aspect() * 0.6, 0.0), n) + 0.5 * bolt(turn(0.4) * q - vec2((hash(n + 3.0) - 0.5) * aspect() * 0.6, 0.0), n + 8.0);
	c = screen(c * (0.75 + 0.5 * k), ${color("#9fc4ff")} * min(b, 2.5) * k * 1.3);`), 1.03],
		"lightning-border": ["Electric Border", "bolts frame energy", fx(`vec2 b = vec2(aspect(), 1.0) * 0.5 - 0.045;
	float n = floor(TIME * 15.0), w = (fbm(q * 7.0 + n * 3.0) - 0.5) * 0.12, d = abs(box(q, b) + w), d2 = abs(box(q, b) + (fbm(q * 11.0 - n * 5.0) - 0.5) * 0.1);
	c = screen(c, ${color("#48a4ff")} * (0.0055 / (d + 0.003) + 0.003 / (d2 + 0.003)));`)],
		"electric-arcs": ["Electric Arcs", "energy plasma power", fx(`float n = floor(TIME * 12.0), sum = 0.0;
	for (float i = 0.0; i < 4.0; i++) sum += bolt(turn(i * 0.8 + hash(n + i)) * q, n + i * 3.0) * step(0.35, hash(n + i * 7.0));
	c = screen(c * 0.85, ${color("#a06bff")} * min(sum, 2.2) * 0.8);`)],
		"petals": ["Cherry Blossoms", "sakura petals falling spring", fx(swarm({ sprite: "petal", count: 2, colors: ["#ffb7d0", "#ffe3ec"], speed: [0.09, -0.13], flap: 1, spin: 1.4, size: 0.3, cells: 5, density: 0.65, sway: 0.3 }))],
		"petals-storm": ["Petal Storm", "flowers wind swirl spring", fx(swarm({ sprite: "petal", count: 2, colors: ["#ff8fb4", "#ffe0ea"], speed: [0.45, -0.2], flap: 1, spin: 2, size: 0.34, cells: 5, density: 0.85, sway: 0.35, layers: 5 }))],
		"flowers": ["Falling Flowers", "spring blossom colorful", fx(swarm({ sprite: "flower", colors: ["#ff8fc0", "#ffe07a"], speed: [0.03, -0.13], spin: 1, size: 0.36, cells: 4, density: 0.55, sway: 0.2 }))],
		"leaves-autumn": ["Autumn Leaves", "fall maple orange wind", fx(`c = c * vec3(1.06, 1.0, 0.9);
	${swarm({ sprite: "leaf", count: 2, colors: ["#d9480f", "#ffb72b"], speed: [0.1, -0.16], flap: 1, spin: 1.4, size: 0.4, cells: 4, density: 0.6, sway: 0.3 })}`)],
		"leaves-green": ["Green Leaves", "nature wind fresh spring", fx(swarm({ sprite: "leaf", colors: ["#3f9b3a", "#a6d65a"], speed: [0.14, -0.1], flap: 1, spin: 1.2, size: 0.32, cells: 4.5, density: 0.5, sway: 0.3 }))],
		"feathers": ["Feathers", "white falling angel soft", fx(swarm({ sprite: "feather", colors: ["#fff", "#e8eefc"], speed: [0.03, -0.09], spin: 0.8, flap: 0.5, size: 0.5, cells: 3.4, density: 0.5, sway: 0.4 }))],
		"feathers-black": ["Black Feathers", "crow dark falling gothic", fx(swarm({ sprite: "feather", colors: ["#16161c", "#34343f"], speed: [0.03, -0.11], spin: 0.8, flap: 0.5, size: 0.5, cells: 3.4, density: 0.55, sway: 0.4 }))],
		"dandelion": ["Dandelion", "seeds wind float summer", fx(swarm({ sprite: "burst", colors: ["#fff", "#fffbe8"], speed: [0.12, 0.05], spin: 0.6, size: 0.26, cells: 5, density: 0.5, sway: 0.35, strength: 0.85 }))],
		"dust-sun": ["Floating Dust", "particles sun motes air", fx(swarm({ sprite: "glow", colors: ["#fff3d6", "#fff"], speed: [0.015, 0.01], blink: 0.5, isLight: true, size: 0.16, cells: 7, density: 0.8, sway: 0.4, layers: 5 }))],
		"starry-sky": ["Starry Sky", "night galaxy twinkle space", fx(`c = grade(c, 0.85, 1.05, -0.08) * vec3(0.8, 0.88, 1.2);
	for (float l = 0.0; l < 3.0; l++) {
		vec2 p = q * (22.0 + l * 16.0) / SIZE, id = floor(p);
		float h = hash(id + l * 9.0);
		c += step(0.86, h) * smoothstep(0.22, 0.0, length(fract(p) - 0.5 - (vec2(hash(h), hash(h + 1.0)) - 0.5) * 0.5)) * (0.5 + 0.5 * sin(TIME * 3.0 + h * 90.0)) * smoothstep(0.0, 0.6, uv.y + 0.25);
	}`)],
		"galaxy": ["Galaxy", "space nebula purple stars", fx(`float n = cloudy(q * 1.6 + TIME * 0.05), m = cloudy(q * 2.3 - TIME * 0.04 + 9.0);
	vec3 g = ${color("#5b2bd9")} * n + ${color("#ff4fa3")} * m * m * 0.7 + ${color("#1fa6ff")} * n * m * 0.6;
	g += step(0.985, hash(floor(q * 130.0))) * (0.5 + 0.5 * sin(TIME * 3.0 + hash(floor(q * 130.0) + 3.0) * 60.0));
	c = screen(c * 0.7, g * 0.75 * AMT);`)],
		"moonlight": ["Moonlight", "night moon blue sky", fx(`vec2 d = q - vec2(0.3 * aspect(), 0.3);
	float r = length(d) / (0.1 * SIZE);
	c = grade(c, 0.5, 1.0, -0.1) * vec3(0.72, 0.85, 1.2);
	c = screen(c, vec3(0.75, 0.85, 1.0) * 0.22 / (r * r * 0.35 + 0.35));
	c = mix(c, vec3(0.96, 0.96, 0.9) * (0.82 + 0.25 * fbm(d * 24.0)), smoothstep(1.0, 0.95, r));
	c = mix(c, vec3(0.35, 0.4, 0.52), cloudy(q * vec2(1.5, 3.5) + vec2(TIME * 0.08, 0.0)) * smoothstep(0.35, 1.0, uv.y) * 0.5);`)],
		"underwater": ["Underwater", "sea deep blue bubbles rays", fx(`vec2 v = uv + vec2(sin(uv.y * 12.0 + TIME * 2.0), cos(uv.x * 10.0 + TIME * 1.7)) * 0.006;
	c = mix(haze(v, 0.006), ${color("#0a6f9c")}, 0.35) * vec3(0.7, 1.0, 1.1) + ${color("#8fe6ff")} * rays(q, vec2(0.1, 0.75), TIME, 8.0) * 0.4;
	${swarm({ sprite: "bubble", speed: [0, 0.2], size: 0.35, cells: 6, density: 0.4, sway: 0.2, isLight: true, strength: 0.7 })}`)],
		"clouds-pass": ["In the Clouds", "sky heaven white drifting", fx(`float n = cloudy(q * vec2(1.3, 2.2) + vec2(TIME * 0.22, 0.0)), k = smoothstep(0.3, 1.0, abs(uv.y - 0.5) * 1.7);
	c = mix(c, vec3(1.0, 0.99, 0.97) * (0.85 + 0.2 * n), clamp(n * 1.5 - 0.35 + k * 0.6, 0.0, 1.0) * k);`)],
		"sandstorm": ["Sandstorm", "desert dust wind orange", fx(`float n = cloudy(q * vec2(1.2, 2.6) + vec2(TIME * 1.1, 0.0)) * 0.6 + cloudy(q * vec2(4.0, 8.0) + vec2(TIME * 2.6, 0.0)) * 0.4;
	c = mix(c * vec3(1.1, 0.95, 0.75), vec3(0.82, 0.6, 0.36), n * 0.8 * min(1.2, AMT)) + grain(uv, TIME) * 0.16;`)],
	},
});
