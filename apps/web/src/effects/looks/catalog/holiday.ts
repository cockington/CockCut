import { color, fx, id, stamp, swarm, text } from "../builders";
import { defineEffects } from "../define";

/** A string of bulbs hanging from the top. */
const garland = (tints: string, drop = "0.07") =>
	`{
		float n = 14.0 * aspect() / 1.78, x = uv.x * n, i = floor(x), sag = ${drop} * (1.0 - pow(abs(fract(uv.x * 3.0) * 2.0 - 1.0), 2.0));
		float y = 0.5 - 0.03 - sag;
		c = mix(c, vec3(0.05, 0.16, 0.08), smoothstep(0.004, 0.002, abs(q.y - y)));
		for (float k = -1.0; k < 2.0; k++) {
			float at = (i + k + 0.5) / n, hang = 0.5 - 0.055 - ${drop} * (1.0 - pow(abs(fract(at * 3.0) * 2.0 - 1.0), 2.0));
			vec2 d = q - vec2((at - 0.5) * aspect(), hang);
			float on = 0.35 + 0.65 * step(0.5, fract((i + k) * 0.5 + floor(TIME * 2.0) * 0.5));
			vec3 t = ${tints.replaceAll("@", "(i + k)")};
			c = mix(c, t * (0.6 + on), fill(length(d * vec2(1.3, 1.0)) - 0.018));
			c = screen(c, t * on * 0.0016 / (dot(d, d) + 0.0016) * 0.8);
		}
	}`;

const COLORFUL = "hsv(@ * 0.22, 0.85, 1.0)";
const WARM = "vec3(1.0, 0.8, 0.42)";

/** Sprites piled along the bottom. */
const pile = ({
	sprites,
	tint = "vec3(1.0)",
	count,
	size,
}: {
	/** GLSL for the atlas cell, which may use i. */
	sprites: string;
	tint?: string;
	count: number;
	size: number;
}) => `for (float i = 0.0; i < ${count}.0; i++) {
		float x = ((i + 0.5) / ${count}.0 - 0.5) * aspect(), s = ${size} * SIZE * (0.75 + 0.5 * hash(i + 2.0));
		c = lay(c, stamp(q, vec2(x, -0.5 + s * 0.42 + 0.008 * abs(sin(TIME * 3.0 + i))), s, 0.1 * (hash(i) - 0.5), ${sprites}, ${tint}));
	}`;

/** Paper from a cannon that fires again and again. */
const cannon = (tint: string) => `for (float i = 0.0; i < 70.0; i++) {
		float t = mod(TIME, 2.6) - 0.05 * hash(i + 3.0), side = mod(i, 2.0) * 2.0 - 1.0;
		if (t < 0.0) continue;
		vec2 v = vec2(-side * (0.35 + 1.1 * hash(i + 1.0)) * min(1.0, aspect()), 1.3 + 1.1 * hash(i + 2.0)), at = vec2(side * aspect() * 0.52, -0.52) + v * (1.0 - exp(-t * 1.7)) / 1.7 - vec2(0.0, t * t * 0.1 + t * 0.05);
		at.x += sin(t * 4.0 + i) * 0.02;
		vec2 d = turn(i + t * (4.0 + 5.0 * hash(i + 6.0))) * (q - at);
		d.y /= 0.2 + 0.8 * abs(cos(t * 6.0 + i));
		c = mix(c, ${tint}, fill(box(d, vec2(0.0115, 0.007) * SIZE * (0.8 + 0.6 * hash(i + 8.0)))) * smoothstep(2.6, 2.2, t));
	}`;

const balloons = (a: string, b: string) =>
	`for (float i = 0.0; i < 11.0; i++) {
		float k = fract(TIME * (0.1 + 0.07 * hash(i)) + hash(i + 3.0)), s = 0.2 * SIZE * (0.7 + 0.5 * hash(i + 7.0));
		c = lay(c, stamp(q, vec2((fract((i + 0.5) * 0.618) - 0.5) * aspect() + 0.025 * sin(TIME * 1.5 + i), k * (1.1 + s * 2.0) - 0.55 - s), s, 0.1 * sin(TIME * 1.5 + i), ${id("balloon")}, mix(${color(a)}, ${color(b)}, hash(i + 5.0))));
	}`;

export const HOLIDAY_EFFECTS = defineEffects({
	category: "holiday",
	entries: {
		"confetti": ["Confetti", "party celebration paper colorful falling", fx(`for (float l = 0.0; l < 2.0; l++) {
		vec4 s = drift(q, TIME, vec2(0.02, -0.28 + 0.08 * l), (5.0 + l * 2.0) / SIZE, 0.36, 0.75, 5.0, 0.2, 0.0, 1.0, vec2(${id("confetti")}, 3.0), vec3(1.0), vec3(1.0), 3.0 + l);
		vec2 cell = floor((q - vec2(0.02, -0.28 + 0.08 * l) * TIME) * (5.0 + l * 2.0) / SIZE * 1.3);
		c = lay(c, vec4(s.rgb * hsv(hash(mod(cell, 61.0) + l), 0.8, 1.0), s.a));
	}`)],
		"confetti-gold": ["Golden Confetti", "party celebration luxury falling", fx(swarm({ sprite: "confetti", count: 3, colors: ["#d99a1c", "#fff0a6"], speed: [0.02, -0.28], spin: 4, flap: 1, size: 0.38, cells: 5, density: 0.75, sway: 0.2 }))],
		"confetti-cannon": ["Confetti Cannon", "party popper burst sides", fx(cannon("hsv(hash(i + 4.0), 0.8, 1.0)")), 0.75],
		"confetti-cannon-gold": ["Golden Cannon", "party popper burst wedding", fx(cannon(`mix(${color("#e0a020")}, ${color("#fff2b0")}, hash(i + 4.0))`)), 0.75],
		"streamers": ["Streamers", "party ribbons curl falling", fx(swarm({ sprite: "streamer", colors: ["#ff4f8b", "#4fc3ff"], speed: [0, -0.22], spin: 1.2, size: 0.8, cells: 3.4, density: 0.6, sway: 0.2 }))],
		"balloons": ["Balloons", "birthday party rising colorful", fx(balloons("#ff3d6e", "#3da5ff"))],
		"balloons-gold": ["Golden Balloons", "birthday party rising luxury", fx(balloons("#d9a02b", "#fff0b8"))],
		"birthday": ["Happy Birthday", "party cake bday balloons text", fx(`${balloons("#ff5fa2", "#ffd23d")}
	${garland(COLORFUL, "0.05")}
	${text("HAPPY BIRTHDAY", { x: 0.5, y: 0.14, size: 0.13, align: "center", tint: "#ffe135" })}`)],
		"new-year": ["Happy New Year", "2027 fireworks countdown party", fx(`c *= 0.75;
	for (float i = 0.0; i < 5.0; i++) {
		float t = TIME * 0.75 + i * 0.37, n = floor(t);
		c = screen(c, firework(q - vec2((hash(n + i * 7.0) - 0.5) * aspect() * 0.8, 0.08 + 0.3 * hash(n + i * 3.0)), fract(t), hsv(hash(n * 1.7 + i), 0.75, 1.0), n + i * 11.0));
	}
	${text("HAPPY NEW YEAR", { x: 0.5, y: 0.16, size: 0.13, align: "center", tint: "#ffd76a" })}`)],
		"new-year-gold": ["Golden Countdown", "fireworks gala midnight luxury", fx(`c = grade(c, 0.85, 1.05, -0.03) * vec3(1.05, 0.97, 0.82);
	for (float i = 0.0; i < 4.0; i++) {
		float t = TIME * 0.7 + i * 0.41, n = floor(t);
		c = screen(c, firework(q - vec2((hash(n + i * 7.0) - 0.5) * aspect() * 0.8, 0.02 + 0.32 * hash(n + i * 3.0)), fract(t), ${color("#ffc04a")}, n + i * 11.0));
	}
	${swarm({ sprite: "glow", colors: ["#ffc84a", "#fff0b8"], speed: [0, -0.06], blink: 1, isLight: true, size: 0.4, cells: 9, density: 0.6 })}`)],
		"xmas-snow": ["Merry Christmas", "xmas snow lights text greeting", fx(`${swarm({ sprite: "snow", colors: ["#fff", "#e6f2ff"], speed: [0.02, -0.14], spin: 0.8, size: 0.3, cells: 5, density: 0.6 })}
	${garland(COLORFUL)}
	${text("MERRY CHRISTMAS", { x: 0.5, y: 0.13, size: 0.12, align: "center", tint: "#ffe9a8" })}`)],
		"xmas-lights": ["Christmas Lights", "xmas string bulbs garland colorful", fx(garland(COLORFUL, "0.11"))],
		"fairy-lights": ["Fairy Lights", "string bulbs warm cozy garland", fx(`c = c * vec3(0.92, 0.86, 0.8);
	${garland(WARM, "0.12")}`)],
		"xmas-trees": ["Christmas Trees", "xmas forest bottom snow pine", fx(`${swarm({ sprite: "snow", speed: [0.02, -0.12], size: 0.22, cells: 6, density: 0.6, spin: 0.6 })}
	${pile({ sprites: id("tree"), count: 13, size: 0.28 })}
	c = mix(c, vec3(0.95, 0.98, 1.0), smoothstep(0.004, -0.004, uv.y - 0.045 - 0.012 * sin(q.x * 9.0)));`)],
		"xmas-gifts": ["Falling Gifts", "xmas presents boxes birthday", fx(swarm({ sprite: "gift", speed: [0, -0.2], spin: 0.9, size: 0.5, cells: 3.6, density: 0.5 }))],
		"xmas-mix": ["Christmas Rain", "xmas candy cane bells tree falling", fx(swarm({ sprite: "tree", count: 3, speed: [0, -0.18], spin: 0.8, size: 0.5, cells: 3.8, density: 0.5 }))],
		"xmas-bells": ["Jingle Bells", "xmas swinging gold top", fx(`for (float i = 0.0; i < 5.0; i++) {
		float a = 0.35 * sin(TIME * 4.0 + i * 1.3), x = (i - 2.0) * 0.21 * aspect();
		vec2 top = vec2(x, 0.52);
		c = mix(c, ${color("#c8202f")}, fill(segment(q, top, top - vec2(sin(a), cos(a)) * 0.09) - 0.003));
		c = lay(c, stamp(q, top - vec2(sin(a), cos(a)) * 0.16, 0.19 * SIZE, -a, ${id("bell")}, vec3(1.0)));
	}`)],
		"xmas-warm": ["Fireplace Night", "xmas cozy warm bokeh glow", fx(`c = grade(c, 1.05, 1.02, 0.0) * vec3(1.1, 0.95, 0.75) * (0.95 + 0.07 * noise(vec2(TIME * 6.0, 1.0)));
	c = screen(c, ${color("#ff7a24")} * smoothstep(0.7, 0.0, uv.y) * 0.35 * (0.8 + 0.3 * noise(vec2(TIME * 5.0, 8.0))));
	${swarm({ sprite: "disc", colors: ["#ff5340", "#ffd27a"], speed: [0.01, 0.01], blink: 0.6, isLight: true, size: 0.7, cells: 3.2, density: 0.55, strength: 0.5 })}`)],
		"candy-cane-frame": ["Candy Cane Frame", "xmas red white stripes border", fx(`float r = 0.04 * SIZE, d = rim(uv, r);
	if (d > 0.0) c = mix(vec3(0.97), ${color("#d9182b")}, smoothstep(0.45, 0.55, abs(fract((q.x + q.y) * 9.0 + TIME * 0.3) - 0.5) * 2.0)) * (0.75 + 0.35 * sin(d * PI));
	c = lay(c, stamp(q, vec2(0.0, 0.47), 0.2 * SIZE, 0.0, ${id("bell")}, vec3(1.0)));`)],
		"gingerbread": ["Frosting Drip", "icing cake sweet pink border", fx(`float x = q.x * 5.0, n = 0.07 + 0.09 * pow(0.5 + 0.5 * sin(x * 3.1 + 1.0), 2.0) + 0.04 * sin(x * 1.3), d = 1.0 - uv.y - n * SIZE;
	float on = smoothstep(0.004, -0.004, d);
	vec3 ice = mix(${color("#ff9fc9")}, vec3(1.0), smoothstep(-0.03, -0.008, d) * 0.35);
	vec2 p = q * 26.0, k = floor(p);
	vec2 v = turn(hash(k) * 6.28) * (fract(p) - 0.5 - (vec2(hash(k + 2.0), hash(k + 5.0)) - 0.5) * 0.3);
	ice = mix(ice, hsv(hash(k + 9.0), 0.7, 1.0), smoothstep(0.06, 0.02, box(v, vec2(0.2, 0.05))) * step(0.4, hash(k + 3.0)));
	c = mix(c * (1.0 - 0.3 * smoothstep(0.03, 0.0, d)), ice, on);`)],
		"valentine": ["Valentine's Day", "love hearts february card text", fx(`${swarm({ sprite: "heart", colors: ["#ff2d55", "#ff9ec2"], speed: [0, 0.12], size: 0.4, cells: 4, density: 0.5, sway: 0.2 })}
	c = mix(c, ${color("#ff5c8f")}, vignette(uv) * 0.4);
	${text("BE MY VALENTINE", { x: 0.5, y: 0.13, size: 0.11, align: "center" })}`)],
		"easter": ["Easter", "flowers butterflies spring pastel", fx(`${swarm({ sprite: "butterfly", count: 2, colors: ["#ffb3de", "#a7e3ff"], speed: [0.05, 0.04], flap: 1, size: 0.45, cells: 4, density: 0.4, sway: 0.2 })}
	${pile({ sprites: `${id("flower")} + mod(i, 2.0)`, tint: "hsv(hash(i + 7.0), 0.45, 1.0)", count: 17, size: 0.2 })}`)],
		"carnival": ["Carnival", "brazil samba colorful feathers confetti", fx(`c = grade(c, 1.3, 1.08, 0.02);
	${swarm({ sprite: "feather", colors: ["#ff2d95", "#2be36b"], speed: [0.03, -0.14], spin: 1, flap: 0.5, size: 0.6, cells: 3.6, density: 0.5, sway: 0.2 })}
	${swarm({ sprite: "confetti", count: 3, colors: ["#ffd400", "#00b3ff"], speed: [0, -0.3], spin: 4, flap: 1, size: 0.24, cells: 6, density: 0.7, sway: 0.2, seed: 5 })}`)],
		"june-party": ["Bunting Flags", "festa junina party triangles june", fx(`for (float r = 0.0; r < 2.0; r++) {
		float n = (9.0 + r * 3.0) * aspect() / 1.78, i = floor(uv.x * n), u = fract(uv.x * n) - 0.5;
		float top = 0.5 - 0.01 - r * 0.075 - 0.05 * (1.0 - pow(uv.x * 2.0 - 1.0, 2.0)), y = top - q.y + 0.006 * sin(TIME * 3.0 + i * 1.7) * u * 4.0;
		float h = 0.1 * SIZE, on = step(0.0, y) * step(y, h - (0.5 - abs(u)) * 0.07 * SIZE) * step(abs(u), 0.4);
		c = mix(c, hsv(i * 0.27 + r * 0.4, 0.8, 1.0) * (0.85 + 0.2 * step(0.0, u)), on);
		c = mix(c, vec3(0.95), smoothstep(0.004, 0.002, abs(q.y - top)));
	}`)],
		"lanterns": ["Sky Lanterns", "asian festival night wish floating", fx(`c *= vec3(0.7, 0.68, 0.85);
	for (float i = 0.0; i < 14.0; i++) {
		float z = 0.35 + 0.65 * hash(i), k = fract(TIME * 0.05 * (1.0 + z) + hash(i + 4.0));
		vec2 v = (q - vec2((fract(i * 0.618) - 0.5) * aspect() + 0.02 * sin(TIME + i), k * 1.3 - 0.65)) / (0.09 * z * SIZE);
		float w = 0.55 + 0.14 * v.y, d = max(abs(v.x) - w, abs(v.y) - 0.75);
		c = screen(c, ${color("#ff8a2a")} * 0.25 * z / (dot(v, v) + 0.5));
		c = mix(c, mix(${color("#ffe08a")}, ${color("#f0521c")}, smoothstep(-0.8, 0.8, v.y)), smoothstep(0.05, -0.05, d));
	}`)],
		"red-envelopes": ["Lucky Gold", "lunar new year chinese coins red", fx(`c = mix(c, c * ${color("#ff5a4a")} * 1.3, vignette(uv) * 0.7);
	${swarm({ sprite: "dollar", colors: ["#ffc83a", "#fff0a0"], speed: [0, -0.26], flap: 1, spin: 1, size: 0.4, cells: 4.5, density: 0.5 })}
	${garland("vec3(1.0, 0.16, 0.12)", "0.09")}`)],
		"money-rain": ["Money Rain", "cash dollars rich falling bills", fx(swarm({ sprite: "dollar", colors: ["#3fae5a", "#b9f2b0"], speed: [0.02, -0.28], flap: 1, spin: 1.5, size: 0.55, cells: 3.8, density: 0.6, sway: 0.2 }))],
		"crowns": ["Royal", "crown king queen gold sparkle", fx(`${swarm({ sprite: "crown", colors: ["#ffd24a", "#ffefb0"], speed: [0, -0.15], spin: 0.5, size: 0.5, cells: 3.8, density: 0.45 })}
	${swarm({ sprite: "sparkle", colors: ["#fff6d0", "#fff"], blink: 1, isLight: true, size: 0.6, cells: 5, density: 0.5 })}`)],
		"music-notes": ["Music Notes", "melody song floating colorful", fx(swarm({ sprite: "note", count: 2, colors: ["#ff5fb0", "#57d4ff"], speed: [0.03, 0.14], size: 0.45, cells: 4, density: 0.5, sway: 0.3, spin: 0.3 }))],
		"banana-rain": ["Banana Rain", "fruit yellow falling cockcut funny", fx(swarm({ sprite: "banana", speed: [0, -0.3], spin: 2.5, size: 0.6, cells: 3.6, density: 0.6 }))],
		"banana-party": ["Banana Party", "fruit yellow disco confetti funny", fx(`c = grade(c, 1.1, 1.0, 0.0) * vec3(1.08, 1.02, 0.78);
	${swarm({ sprite: "confetti", count: 3, colors: ["#ffe135", "#fff6b0"], speed: [0, -0.28], spin: 4, flap: 1, size: 0.24, cells: 6, density: 0.7, sway: 0.2, seed: 4 })}
	${pile({ sprites: id("banana"), count: 11, size: 0.26 })}`)],
		"smileys": ["Smileys", "emoji happy yellow faces bounce", fx(`for (float i = 0.0; i < 9.0; i++) {
		float b = fract(TIME * 1.1 + hash(i)), x = (fract((i + 0.5) * 0.618) - 0.5) * aspect();
		c = lay(c, stamp(q, vec2(x, -0.42 + (0.4 + 0.35 * hash(i + 2.0)) * 4.0 * b * (1.0 - b) * 0.9), 0.16 * SIZE * (0.75 + 0.5 * hash(i + 6.0)), sin(TIME * 3.0 + i) * 0.5, ${id("smile")}, vec3(1.0)));
	}`)],
		"graduation": ["Celebration", "stars streamers graduation success party", fx(`${swarm({ sprite: "streamer", colors: ["#ffd23d", "#ffffff"], speed: [0, -0.2], spin: 1, size: 0.7, cells: 3.6, density: 0.5 })}
	${swarm({ sprite: "star", colors: ["#ffd23d", "#fff3b0"], speed: [0, -0.24], spin: 2, size: 0.35, cells: 5, density: 0.5, seed: 6 })}
	${text("CONGRATS!", { x: 0.5, y: 0.14, size: 0.14, align: "center", tint: "#ffe135" })}`)],
		"champagne": ["Champagne", "bubbles gold toast wedding rising", fx(`c = mix(c, c * ${color("#ffe2a0")} * 1.08, 0.5);
	${swarm({ sprite: "bubble", colors: ["#ffe6a3", "#fff8e0"], speed: [0, 0.4], size: 0.4, cells: 8, density: 0.65, sway: 0.08, isLight: true, layers: 4 })}`)],
		"sparklers": ["Sparklers", "birthday candle sparks night handheld", fx(`c *= 0.8;
	for (float s = -1.0; s < 2.0; s += 2.0) {
		vec2 at = vec2(s * aspect() * 0.4, -0.2 + 0.02 * sin(TIME * 2.0 + s));
		float n = floor(TIME * 24.0), sum = 0.0;
		for (float i = 0.0; i < 22.0; i++) {
			float a = hash(i + n * 1.3 + s) * 2.0 * PI, l = (0.05 + 0.15 * hash(i + n * 2.1)) * SIZE;
			vec2 dir = vec2(cos(a), sin(a));
			sum += 0.0011 / (segment(q, at + dir * l * 0.35, at + dir * l) + 0.0009);
		}
		c = mix(c, vec3(0.35), fill(segment(q, at, at - vec2(0.0, 0.5)) - 0.003));
		c = screen(c, ${color("#ffcf70")} * sum * 0.5 + vec3(1.0, 0.95, 0.8) * 0.0025 / (dot(q - at, q - at) + 0.002));
	}`)],
		"gift-open": ["Gift Surprise", "present pop box open sparkle", fx(`float k = cycle(TIME, 2.6), pop = overshoot(ramp(0.35, 0.5, k)), away = ramp(0.8, 0.95, k);
	${stamp({ sprite: "gift", at: "vec2(0.0, -0.05) + jolt(TIME, 18.0) * 0.03 * step(k, 0.35)", size: "0.42 * SIZE * (1.0 + pop * 0.8)", strength: "1.0 - ramp(0.35, 0.5, k)" })}
	for (float i = 0.0; i < 24.0; i++) {
		float a = i / 24.0 * 2.0 * PI + hash(i), r = easeOut(ramp(0.38, 0.85, k)) * (0.25 + 0.4 * hash(i + 2.0));
		c = screen(c, stamp(q, vec2(cos(a), sin(a)) * r, 0.11 * SIZE, 0.0, ${id("sparkle")}, hsv(hash(i + 5.0), 0.5, 1.0)).rgb * step(0.38, k) * (1.0 - away));
	}`), 0.7],
	},
});
