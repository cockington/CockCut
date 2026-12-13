import { color, fx, id, solid, stamp, swarm, text } from "../builders";
import { defineEffects } from "../define";

/** Cold, drained and dark at the edges. */
const DREAD = `c = grade(c, 0.45, 1.15, -0.05) * vec3(0.82, 0.95, 1.0) * (1.0 - 0.8 * vignette(uv));`;

const BLOOD = `
// How far blood has run at a place along an edge.
float blood(float x, float t) {
	float i = floor(x * 22.0), u = fract(x * 22.0) - 0.5, h = hash(i);
	float run = (0.04 + 0.3 * h * h) * smoothstep(0.0, 1.0, t * (0.35 + h * 0.5));
	return 0.03 + 0.025 * fbm(vec2(x * 6.0, 2.0)) + run * pow(max(0.0, 1.0 - 4.0 * u * u), 0.6) * step(0.3, h);
}`;

export const SPOOKY_EFFECTS = defineEffects({
	category: "spooky",
	entries: {
		"bats": ["Bats", "halloween flying black night", fx(`c = grade(c, 0.7, 1.05, -0.05);
	${swarm({ sprite: "bat", colors: ["#08080c", "#1b1424"], speed: [0.2, 0.06], flap: 1, size: 0.55, cells: 3.4, density: 0.5, sway: 0.2 })}`)],
		"bats-swarm": ["Bat Swarm", "halloween many flying burst vampire", fx(`c = grade(c, 0.5, 1.1, -0.08);
	for (float i = 0.0; i < 26.0; i++) {
		float k = fract(TIME * 0.42 + hash(i) * 0.35), a = hash(i + 2.0) * 2.0 * PI, s = (0.05 + 0.32 * k) * SIZE;
		vec2 v = (q - vec2(cos(a), sin(a) * 0.7) * k * k * 1.25) / s;
		v.x /= 0.45 + 0.55 * abs(cos(TIME * 11.0 + i));
		vec4 bat = sprite(${id("bat")}, turn(0.5 * cos(a)) * v, s * u_resolution.y) * smoothstep(0.0, 0.15, k);
		c = lay(c, vec4(bat.rgb * 0.04, bat.a));
	}`)],
		"ghosts": ["Ghosts", "halloween floating white spirit boo", fx(`c = grade(c, 0.6, 1.05, -0.06);
	${swarm({ sprite: "ghost", colors: ["#fff", "#dfe9ff"], speed: [0.05, 0.05], size: 0.6, cells: 2.8, density: 0.45, sway: 0.35, blink: 0.7, strength: 0.85 })}`)],
		"pumpkins": ["Pumpkins", "halloween jack lantern bottom orange", fx(`c = grade(c, 0.85, 1.05, -0.03);
	for (float i = 0.0; i < 9.0; i++) {
		float x = ((i + 0.5) / 9.0 - 0.5) * aspect(), s = 0.22 * SIZE * (0.75 + 0.5 * hash(i + 2.0)), glow = 0.7 + 0.3 * noise(vec2(TIME * 6.0, i));
		c = screen(c, ${color("#ff8a1f")} * 0.004 * glow / (dot(q - vec2(x, -0.42), q - vec2(x, -0.42)) + 0.012));
		c = lay(c, stamp(q, vec2(x, -0.5 + s * 0.42), s, 0.1 * (hash(i) - 0.5), ${id("pumpkin")}, vec3(0.85 + 0.2 * glow)));
	}`)],
		"pumpkins-fall": ["Pumpkin Rain", "halloween falling orange trick treat", fx(swarm({ sprite: "pumpkin", speed: [0, -0.22], spin: 1.2, size: 0.5, cells: 3.8, density: 0.5 }))],
		"skulls": ["Skulls", "halloween death bones floating", fx(`c = grade(c, 0.5, 1.15, -0.05);
	${swarm({ sprite: "skull", colors: ["#f4f0e0", "#cfd8d0"], speed: [0, 0.12], size: 0.45, cells: 3.8, density: 0.5, spin: 0.4, sway: 0.2 })}`)],
		"skull-flash": ["Skull Flash", "jump scare horror subliminal", fx(`${DREAD}
	float n = floor(TIME * 12.0), on = step(0.72, hash(n * 1.7)) * step(0.4, fract(TIME * 0.6));
	${stamp({ sprite: "skull", at: "jolt(TIME, 24.0) * 0.06", size: "0.9 * SIZE", strength: "on * 0.75", tint: "#e8f2e8" })}
	c = mix(c, rgb(uv + jolt(TIME, 24.0) * 0.05, vec2(0.02, 0.0)) * 0.6, on * 0.4);`), 1.1],
		"cobwebs": ["Cobwebs", "halloween spider web corners", fx(`c = grade(c, 0.6, 1.05, -0.05) * (1.0 - 0.5 * vignette(uv));
	for (float i = 0.0; i < 4.0; i++) {
		vec2 s = vec2(mod(i, 2.0) * 2.0 - 1.0, floor(i / 2.0) * 2.0 - 1.0);
		c = lay(c, stamp(q, s * vec2(aspect(), 1.0) * 0.5 * 0.96, (0.7 + 0.25 * hash(i)) * SIZE, i * 1.1 + 0.02 * sin(TIME + i), ${id("web")}, vec3(0.95)) * 0.75);
	}`)],
		"spider": ["Dangling Spider", "halloween web drop scary bug", fx(`float y = 0.12 + 0.2 * sin(TIME * 1.3), sway = 0.02 * sin(TIME * 2.1);
	vec2 at = vec2(aspect() * 0.22 + sway, y), v = (q - at) / (0.11 * SIZE);
	c = mix(c, vec3(0.9), smoothstep(0.0016, 0.0006, abs(q.x - aspect() * 0.22 - sway * (0.5 - q.y) / (0.5 - y))) * step(y, q.y) * 0.7);
	float d = min(length(v * vec2(1.0, 0.85)) - 0.42, length(v + vec2(0.0, 0.5)) - 0.24);
	for (float i = 0.0; i < 4.0; i++) {
		vec2 w = vec2(abs(v.x), v.y + 0.25);
		float a = 0.9 - i * 0.55 + 0.08 * sin(TIME * 7.0 + i * 2.0);
		vec2 knee = vec2(cos(a), sin(a)) * 0.72, foot = knee + vec2(cos(a - 0.9), sin(a - 0.9)) * 0.6;
		d = min(d, min(segment(w, vec2(0.15, 0.0), knee), segment(w, knee, foot)) - 0.035);
	}
	c = mix(c, vec3(0.03), fill(d * 0.11 * SIZE));
	c = mix(c, vec3(1.0, 0.1, 0.1), fill((length(vec2(abs(v.x) - 0.09, v.y + 0.57)) - 0.045) * 0.11 * SIZE));`)],
		"blood-drip": ["Blood Drip", "horror red running top halloween", fx(`${DREAD}
	float b = blood(q.x * 0.6 / SIZE + 3.0, TIME) * SIZE, d = b - (1.0 - uv.y);
	vec3 red = mix(vec3(0.32, 0.0, 0.01), vec3(0.62, 0.02, 0.03), smoothstep(0.0, 0.02, d)) + vec3(0.5, 0.2, 0.2) * smoothstep(0.008, 0.0, abs(d - 0.012)) * 0.5;
	c = mix(c, red, smoothstep(-0.002, 0.002, d));`, BLOOD), 2],
		"blood-splash": ["Blood Splatter", "horror red hit screen murder", fx(`float k = cycle(TIME, 2.6), on = 1.0 - ramp(0.8, 1.0, k), sum = 0.0;
	vec2 at = vec2(aspect() * 0.12, 0.05), w = q - at + (vec2(noise(q * 11.0), noise(q * 11.0 + 7.0)) - 0.5) * 0.03;
	for (float i = 0.0; i < 48.0; i++) {
		float a = hash(i) * 2.0 * PI, far = pow(hash(i + 4.0), 1.4), r = 0.5 * far * easeOut(ramp(0.0, 0.09, k));
		vec2 v = turn(a) * (w - vec2(cos(a), sin(a)) * r) * vec2(0.55 + 0.45 * (1.0 - far), 1.0);
		float s = mix(0.04, 0.009, sqrt(far)) * (0.6 + 0.8 * hash(i + 9.0)) * SIZE;
		sum += s * s / (dot(v, v) + 1e-5);
	}
	vec3 red = mix(vec3(0.3, 0.0, 0.01), vec3(0.55, 0.01, 0.02), smoothstep(1.0, 2.2, sum));
	c = mix(c, red + smoothstep(0.35, 0.0, abs(sum - 1.8)) * vec3(0.16, 0.05, 0.05), smoothstep(0.92, 1.08, sum) * on * step(0.005, k));
	c *= 1.0 - 0.3 * exp(-k * 14.0);`), 1.1],
		"blood-moon": ["Blood Moon", "red night vampire sky horror", fx(`c = duotone(c, vec3(0.03, 0.0, 0.01), vec3(0.75, 0.16, 0.12)) * 0.75;
	vec2 at = vec2(aspect() * 0.25, 0.23);
	float r = length(q - at), k = 0.13 * SIZE;
	c = screen(c, ${color("#ff2a12")} * 0.02 / (r * r + 0.02) * 0.5);
	c = mix(c, ${color("#ff5a35")} * (0.72 + 0.4 * fbm((q - at) * 16.0 / SIZE)), smoothstep(k, k - 0.004, r));`)],
		"blood-vision": ["Last Breath", "red pulse dying hurt game", fx(`float k = 0.5 + 0.5 * pow(0.5 + 0.5 * sin(TIME * 5.0), 3.0);
	c = mix(haze(uv, 0.012 * k), c, 0.4);
	c = mix(c, vec3(luma(c)) * vec3(0.9, 0.5, 0.5), 0.6);
	c = mix(c, vec3(0.45, 0.0, 0.0), smoothstep(0.25, 0.85, vignette(uv) + fbm(q * 7.0) * 0.35) * k);`)],
		"horror-flicker": ["Horror Flicker", "lights broken dark scary jitter", fx(`float n = noise(vec2(TIME * 9.0, 1.0)) * noise(vec2(TIME * 23.0, 5.0));
	${DREAD}
	c *= 0.15 + 2.6 * n;`), 1.5],
		"horror-film": ["Cursed Tape", "ring vhs horror static ghost", fx(`float n = floor(TIME * 15.0), w = (noise(vec2(uv.y * 8.0, TIME * 8.0)) - 0.5) * 0.06;
	c = vec3(luma(rgb(uv + vec2(w, 0.0), vec2(0.008, 0.0)))) * vec3(0.85, 0.97, 1.0);
	c = grade(c, 1.0, 1.35, -0.05) + grain(uv, TIME) * 0.3;
	c = mix(c, vec3(hash(floor(uv * vec2(90.0, 260.0)) + n)), step(0.86, noise(vec2(uv.y * 14.0, n))) * 0.6);
	c *= (1.0 - 0.85 * vignette(uv)) * (0.8 + 0.3 * hash(n));`)],
		"haunted": ["Haunted", "ghost double face shake paranormal", fx(`vec2 d = jolt(TIME, 16.0) * 0.12 * hit(TIME, 0.8) + vec2(0.02 * sin(TIME * 3.0), 0.0);
	c = mix(c, src(scaled(uv, 1.06) + d), 0.45) * 0.85;
	c = screen(c, vec3(0.5, 0.65, 0.75) * cloudy(q * 2.0 + vec2(TIME * 0.2, 0.0)) * smoothstep(0.7, 0.0, uv.y) * 0.5);
	${DREAD}`)],
		"possessed": ["Possessed", "demon shake blur face horror", fx(`float n = step(0.45, noise(vec2(TIME * 3.0, 2.0)));
	vec2 d = jolt(TIME, 26.0) * 0.14 * n * AMT;
	c = streak(uv + d * 0.4, d + vec2(0.0, 0.02));
	c = mix(c, 1.0 - c, step(0.92, hash(floor(TIME * 14.0))) * 0.8);
	${DREAD}`)],
		"eyes-dark": ["Eyes in the Dark", "watching blink monsters black", fx(`c = grade(c, 0.5, 1.0, -0.05) * (1.0 - 0.9 * smoothstep(0.25, 0.75, length(q / vec2(aspect(), 1.0)) * 1.5));
	for (float i = 0.0; i < 10.0; i++) {
		float a = i * 0.628 + 0.3, blink = smoothstep(0.0, 0.08, abs(fract(TIME * 0.45 + hash(i)) - 0.5) - 0.03) * step(0.2, fract(TIME * 0.12 + hash(i + 3.0)));
		vec2 at = vec2(cos(a) * 0.43 * aspect(), sin(a) * 0.41), v = (q - at) / (0.045 * SIZE * (0.6 + 0.7 * hash(i + 5.0)));
		v.x = abs(v.x) - 0.75;
		float lid = length(vec2(v.x, v.y / max(blink, 0.02) + v.x * 0.35)) - 0.5;
		c = mix(c, ${color("#ffd21f")}, smoothstep(0.08, -0.08, lid) * step(0.05, blink));
		c = mix(c, vec3(0.0), smoothstep(0.02, -0.04, length(v * vec2(2.6, 0.9)) - 0.36) * step(lid, 0.0) * step(0.05, blink));
	}`)],
		"shadow-hands": ["Creeping Shadows", "dark tendrils hands border black", fx(`float a = atan(q.y, q.x / aspect()), r = length(q / vec2(aspect(), 1.0)) * 2.0;
	float n = fbm(vec2(a * 5.0, r * 2.0 - TIME * 0.35)) * 0.7 + 0.3 * noise(vec2(a * 19.0, r * 3.0 - TIME * 0.6));
	c = grade(c, 0.6, 1.1, -0.03) * smoothstep(1.0, 0.72, r + (n - 0.35) * 0.75 + 0.08 * sin(TIME * 1.5));`)],
		"witch-brew": ["Witch's Brew", "green potion bubbles magic smoke", fx(`c = mix(c, c * ${color("#9dff6a")}, 0.45);
	float s = cloudy(q * 2.2 + vec2(TIME * 0.12, -TIME * 0.3)) * smoothstep(0.75, 0.0, uv.y);
	c = screen(c, ${color("#57ff2e")} * s * 0.65);
	${swarm({ sprite: "bubble", colors: ["#8dff4f", "#d2ff9a"], speed: [0, 0.2], size: 0.55, cells: 5, density: 0.5, sway: 0.15, isLight: true })}`)],
		"spell-circle": ["Summoning Circle", "pentagram ritual magic demon red", fx(`c = grade(c, 0.6, 1.1, -0.08);
	vec2 v = turn(TIME * 0.5) * q / (0.4 * SIZE);
	float r = length(v), g = 0.01 / (abs(r - 1.0) + 0.008) + 0.008 / (abs(r - 0.87) + 0.008), a = atan(v.y, v.x);
	for (float i = 0.0; i < 5.0; i++) {
		float p = i * 2.0 * PI / 5.0 + PI * 0.5, n = p + 4.0 * PI / 5.0;
		g += 0.007 / (segment(v, vec2(cos(p), sin(p)) * 0.87, vec2(cos(n), sin(n)) * 0.87) + 0.007);
	}
	g += step(0.9, r) * step(r, 0.97) * step(0.5, hash(floor(a * 18.0) + floor(r * 60.0))) * 0.5;
	c = screen(c, ${color("#ff2a1a")} * g * (0.75 + 0.25 * sin(TIME * 6.0)) * 0.75);`)],
		"zombie": ["Zombie", "undead green rot skin decay", fx(`float n = cloudy(q * 5.0), m = cloudy(q * 13.0 + 8.0);
	c = mix(vec3(luma(c)), c, 0.35) * mix(vec3(0.62, 0.85, 0.5), vec3(0.45, 0.6, 0.4), n);
	c *= 1.0 - 0.5 * smoothstep(0.55, 0.85, m);
	c = mix(c, vec3(0.3, 0.02, 0.02), smoothstep(0.75, 0.9, n * 0.6 + m * 0.5) * 0.7) * (1.0 - 0.5 * vignette(uv));`)],
		"alien": ["Abduction", "ufo alien green beam light", fx(`c = grade(c, 0.5, 1.05, -0.08) * vec3(0.8, 1.0, 0.85);
	vec2 s = (q - vec2(0.03 * sin(TIME), 0.42 + 0.01 * sin(TIME * 2.0))) / SIZE;
	float w = 0.05 - (q.y - 0.42) * 0.38, beam = smoothstep(w, w * 0.7, abs(q.x - 0.03 * sin(TIME))) * step(q.y, 0.42);
	c = screen(c, ${color("#8dffb0")} * beam * (0.4 + 0.12 * sin(q.y * 60.0 + TIME * 12.0)) * AMT);
	c = mix(c, vec3(0.55, 0.85, 0.95) * 0.9, fill(length((s - vec2(0.0, 0.022)) * vec2(1.0, 1.25)) - 0.055) * step(0.0, s.y));
	float hull = length(s * vec2(1.0, 4.2)) - 0.16;
	c = mix(c, mix(vec3(0.2, 0.23, 0.26), vec3(0.75, 0.8, 0.85), smoothstep(-0.04, 0.04, s.y)), fill(hull * 0.4));
	float i = floor(s.x * 22.0);
	c = mix(c, hsv(i * 0.3 + floor(TIME * 4.0) * 0.2, 0.8, 1.0), fill(length(vec2((fract(s.x * 22.0) - 0.5) / 22.0, s.y + 0.012)) - 0.009) * step(hull, -0.02));`)],
		"black-smoke": ["Black Smoke", "dark evil fog mist shadow", fx(`float s = cloudy(q * 2.0 + vec2(TIME * 0.15, -TIME * 0.2) + fbm(q * 3.0 - TIME * 0.1) * 0.8);
	c = grade(c, 0.65, 1.05, 0.0) * (1.0 - smoothstep(0.3, 0.85, s * 0.7 + vignette(uv) * 0.5 + 0.25 * (1.0 - uv.y)) * 0.97 * min(1.0, AMT));`)],
		"purple-curse": ["Cursed Aura", "purple evil magic flames", fx(`float f = fire(vec2(uv.x, uv.y * 0.9), TIME * 0.8), r = rim(uv, 0.35);
	c = grade(c, 0.6, 1.1, -0.05) * vec3(0.9, 0.8, 1.05);
	c = screen(c, mix(${color("#4b00a8")}, ${color("#d58bff")}, f) * f * 0.9 * AMT + ${color("#6a12c8")} * r * r * 0.4);`)],
		"nightmare-zoom": ["Nightmare", "vertigo warp zoom dread dark", fx(`float r = length(q), k = 0.5 + 0.5 * sin(TIME * 1.7);
	vec2 v = unsq(q * (1.0 - 0.28 * k * AMT * (0.6 - r)) + vec2(sin(q.y * 9.0 + TIME * 3.0), cos(q.x * 9.0 + TIME * 2.4)) * 0.008 * AMT);
	c = mix(src(v), zoomed(v, vec2(0.5), 0.25 * k), smoothstep(0.15, 0.6, r));
	${DREAD}`)],
		"crows": ["Feathers & Dread", "black crow raven falling dark", fx(`${DREAD}
	${swarm({ sprite: "feather", colors: ["#0a0a0c", "#1c1c22"], speed: [0.03, -0.13], spin: 1.2, flap: 0.6, size: 0.6, cells: 3.4, density: 0.55, sway: 0.25 })}`)],
		"run-text": ["Written in Blood", "run text horror warning red", fx(`${DREAD}
	float b = 0.04 * noise(vec2(q.x * 60.0, 1.0)) * smoothstep(0.0, 2.0, TIME);
	q.y += b * step(0.0, 0.06 - q.y) + (noise(q * 24.0) - 0.5) * 0.012;
	${text("RUN", { x: 0.5, y: 0.5, size: 0.5, align: "center", tint: "#a3050c", strength: "0.92 * smoothstep(0.0, 0.3, TIME - uv.x * 0.6)" })}`), 2],
		"do-not-sleep": ["Deep Night", "3 am horror clock dark dream", fx(`${DREAD}
	c *= 0.8;
	${text("3:33 AM", { x: 0.5, y: 0.5, size: 0.2, align: "center", tint: "#ff2d2d", strength: "0.25 + 0.75 * step(0.15, noise(vec2(TIME * 8.0, 3.0)))" })}`)],
		"coffin": ["Coffin Frame", "vampire wood dark halloween border", fx(`vec2 h = vec2(min(0.36, aspect() * 0.45), 0.48) * min(1.04, SIZE);
	float w = q.y > h.y * 0.35 ? mix(h.x, h.x * 0.62, (q.y - h.y * 0.35) / (h.y * 0.65)) : mix(h.x * 0.6, h.x, (q.y + h.y) / (h.y * 1.35));
	float d = max(abs(q.x) - w, abs(q.y) - h.y);
	vec3 wood = mix(vec3(0.13, 0.06, 0.03), vec3(0.33, 0.17, 0.09), fbm(q * vec2(40.0, 3.0)));
	c = mix(vec3(0.03, 0.02, 0.04), c, fill(d + 0.04));
	c = mix(c, wood, fill(abs(d + 0.02) - 0.02));
	${solid({ distance: "abs(d + 0.041) - 0.0015", tint: "#c79a3a" })}`)],
		"toxic": ["Toxic", "radioactive green hazard glow acid", fx(`vec3 g = bloom(uv, 0.07, 0.35);
	c = mix(vec3(luma(c)), c, 0.4) * ${color("#b8ff4a")} + luma(g) * ${color("#6dff1f")} * 0.7;
	c += ${color("#5aff00")} * edge(uv, 0.004) * (0.4 + 0.3 * sin(TIME * 4.0));
	c *= 1.0 - 0.6 * vignette(uv);`)],
	},
});
