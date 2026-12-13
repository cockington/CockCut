import { clock, closing, color, fx, opening, solid, stamp, text } from "../builders";
import { defineEffects } from "../define";

/** Halfway through the move, for the thumbnails. */
const START = 0.62;
const END = 2.5;

export const OPEN_CLOSE_EFFECTS = defineEffects({
	category: "openclose",
	entries: {
		"open-curtain": ["Opening Curtain", "bars cinema start", opening(`c *= step(abs(uv.y - 0.5), k * 0.5);`), START],
		"open-horizontal": ["Horizontal Opening", "bars doors start", opening(`c *= step(abs(uv.x - 0.5), k * 0.5);`), START],
		"open-circle": ["Iris Opening", "circle cartoon start", opening(`c *= fill(length(q) - k * length(sq(vec2(1.0))) * 1.01);`), START],
		"open-heart": ["Heart Opening", "love start iris", opening(`c = mix(${color("#ff5c8f")}, c, fill(heart(q / (k * k * 3.4 + 0.001))));`), START],
		"open-star": ["Star Opening", "iris start", opening(`c *= fill(star(turn(k * 1.5) * q, k * k * 3.6 + 0.001, 0.45));`), START],
		"open-diagonal": ["Diagonal Opening", "slant doors start", opening(`c *= step(abs(q.x + q.y * 0.6), k * (aspect() * 0.5 + 0.3));`), START],
		"open-blur": ["Blur Opening", "focus start", opening(`c = haze(scaled(uv, 1.0 + 0.15 * (1.0 - k)), 0.12 * (1.0 - k)) * smoothstep(0.0, 0.4, k);`), START],
		"open-fade": ["Fade-in Opening", "black start", opening(`c *= k;`), START],
		"open-white": ["White Opening", "fade flash start", opening(`c = mix(vec3(1.0), c + (1.0 - k) * 0.6, k);`), START],
		"open-shutters": ["Shutter Opening", "blinds start", opening(`c *= step(abs(fract(uv.y * 8.0) - 0.5), k * 0.5 + 0.001);`), START],
		"open-tiles": ["Tile Opening", "squares blocks start", opening(`vec2 cell = floor(uv * vec2(12.0, 7.0));
	c *= step(hash(cell), k * 1.05 - 0.02);`), START],
		"open-noise": ["Dissolve Opening", "ink burn start", opening(`float n = cloudy(q * 4.0), m = smoothstep(n - 0.04, n + 0.04, k * 1.12 - 0.05);
	c = c * m + ${color("#ff8a3c")} * (1.0 - abs(m * 2.0 - 1.0)) * 0.9;`), START],
		"open-color": ["Color Return", "black white start turn", opening(`c = mix(vec3(luma(c)), c, smoothstep(uv.x - 0.1, uv.x + 0.1, k * 1.25 - 0.1));`), START],
		"open-torn": ["Torn Opening", "paper rip start", opening(`float e = (fbm(vec2(uv.y * 9.0, 2.0)) - 0.5) * 0.14, d = k * (aspect() * 0.5 + 0.2) - abs(q.x + e);
	c = d > 0.0 ? c : d > -0.025 * step(k, 0.99) ? vec3(0.95) : vec3(0.1);`), START],
		"open-stretch": ["Stretch Opening", "pull squeeze start", opening(`float s = max(k, 0.02);
	vec2 v = vec2((uv.x - 0.5) / s, (uv.y - 0.5) * mix(0.25, 1.0, k)) + 0.5;
	c = inside(v) ? streak(v, vec2(0.0, 0.3 * (1.0 - k))) : vec3(0.0);`), START],
		"open-zoom": ["Zoom Opening", "punch start camera", opening(`vec2 v = scaled(uv, mix(4.0, 1.0, k));
	c = zoomed(v, vec2(0.5), 0.4 * (1.0 - k)) * smoothstep(0.0, 0.3, k);`), START],
		"open-eyes": ["Opening Eyes", "wake blink lids start", opening(`float o = TIME < 0.55 ? ramp(0.0, 0.25, TIME) * 0.35 * (1.0 - ramp(0.3, 0.55, TIME)) : easeInOut(ramp(0.55, 1.5, TIME));
	float d = abs(q.y) - o * 0.85 * (1.0 - pow(abs(q.x) / (aspect() * 0.8), 2.0));
	c = haze(uv, 0.03 * (1.0 - o)) * smoothstep(0.04, -0.06, d);`), 0.98],
		"tv-on": ["TV On", "crt switch start power", opening(`float h = ramp(0.35, 1.0, k), w = ramp(0.0, 0.35, k);
	vec2 v = (uv - 0.5) / vec2(max(w, 0.001), max(h, 0.006)) + 0.5;
	c = inside(v) ? src(v) + (1.0 - k) * 1.4 : vec3(0.0);`), START],
		"glitch-intro": ["Glitch Intro", "digital start error", opening(`float row = floor(uv.y * 22.0), n = floor(TIME * 18.0), w = 1.0 - k;
	c = rgb(uv + vec2((hash(vec2(row, n)) - 0.5) * 0.7 * w, 0.0), vec2(0.05 * w, 0.0)) * step(hash(vec2(row, n + 3.0)), k * 1.6 + 0.1);`), START],
		"film-intro": ["Film Countdown", "leader old cinema number", fx(`float n = floor(3.0 - TIME) + 1.0, part = fract(TIME);
	if (TIME < 3.0) {
		float a = fract(atan(q.x, q.y) / (2.0 * PI));
		vec3 p = vec3(0.78, 0.74, 0.64) * (a < part ? 0.72 : 1.0);
		p *= 1.0 - stroke(length(q) - 0.36, 0.012);
		p *= 1.0 - stroke(length(q) - 0.31, 0.008);
		p *= 1.0 - fill(min(abs(q.x), abs(q.y)) - 0.002) * 0.8;
		c = p + grain(uv, TIME) * 0.2;
		vec2 v = q / 0.46 + vec2(0.3, 0.5);
		c = mix(c, vec3(0.08), letter(v, 1, 48 + int(n)));
		c *= 1.0 - vignette(uv) * 0.5;
	}`), 0.6],
		"countdown": ["Countdown", "numbers three two one", fx(`float n = 3.0 - floor(TIME), part = fract(TIME);
	if (TIME < 3.0) {
		c = c * (0.55 + 0.45 * part);
		vec2 v = q / (0.55 * (1.35 - 0.35 * easeOut(part)) * SIZE) + vec2(0.3, 0.5);
		c = mix(c, vec3(1.0), letter(v, 1, 48 + int(n)) * (1.0 - part * part));
	}`), 1.3],
		"countdown-neon": ["Neon Countdown", "numbers glow three two one", fx(`float n = 3.0 - floor(TIME), part = fract(TIME);
	if (TIME < 3.0) {
		vec2 v = q / 0.5 + vec2(0.3, 0.5);
		float ink = letter(v, 1, 48 + int(n)), ring = 0.006 / (abs(length(q) - 0.38) + 0.004) * step(fract(atan(q.x, q.y) / (2.0 * PI)), part);
		c = c * 0.35 + ${color("#31e6ff")} * ring + ${color("#ff3dbb")} * 1.3 * ink;
	}`), 1.4],
		"recording-start": ["Action!", "rec start camera", fx(`float k = ramp(0.8, 0.95, TIME);
	if (k < 1.0) {
		c *= k;
		${text("REC", { x: 0.5, y: 0.5, size: 0.16, align: "center" })}
		${solid({ distance: "length(q + vec2(0.24 * ui(), 0.0)) - 0.035 * ui()", tint: "#ff2020", strength: "step(0.4, fract(TIME * 2.5))" })}
	}`), 0.3],
		"time-stamp-intro": ["Date Stamp Opening", "clock start security", opening(`c *= smoothstep(0.75, 1.0, k);
	${clock({ x: 0.5, y: 0.5, size: 0.12, align: "center", time: "TIME * 3600.0 + 43200.0", to: 8, strength: "1.0 - smoothstep(0.7, 0.95, k)" })}`), 0.5],
		"magic-opening": ["Magic Opening", "sparkle swirl start", opening(`float a = atan(q.y, q.x), r = length(q) + 0.04 * sin(a * 6.0 + TIME * 8.0), d = k * (length(sq(vec2(1.0))) + 0.06) - r;
	c = c * smoothstep(0.0, 0.01, d) + ${color("#ffd76a")} * (0.012 / (abs(d) + 0.008)) * step(k, 0.99);
	${stamp({ sprite: "sparkle", at: "vec2(cos(TIME * 8.0), sin(TIME * 8.0)) * k", size: "0.25", tint: "#fff2c0", isLight: true, strength: "step(k, 0.99)" })}`), 0.55],
		"close-curtain": ["Closing Curtain", "bars cinema end", closing(`c *= step(abs(uv.y - 0.5), k * 0.5);`), END],
		"close-horizontal": ["Horizontal Closing", "bars doors end", closing(`c *= step(abs(uv.x - 0.5), k * 0.5);`), END],
		"close-circle": ["Iris Closing", "circle cartoon end", closing(`c *= fill(length(q) - k * length(sq(vec2(1.0))) * 1.01);`), END],
		"close-heart": ["Heart Closing", "love end iris", closing(`c = mix(${color("#ff5c8f")}, c, fill(heart(q / (k * k * 3.4 + 0.001))));`), END],
		"close-blur": ["Blur Closing", "defocus end", closing(`c = haze(scaled(uv, 1.0 + 0.15 * (1.0 - k)), 0.12 * (1.0 - k)) * smoothstep(0.0, 0.4, k);`), END],
		"close-fade": ["Fade-out Closing", "black end", closing(`c *= k;`), END],
		"close-white": ["White Closing", "fade flash end", closing(`c = mix(vec3(1.0), c + (1.0 - k) * 0.6, k);`), END],
		"close-shutters": ["Shutter Closing", "blinds end", closing(`c *= step(abs(fract(uv.x * 12.0) - 0.5), k * 0.5 + 0.001);`), END],
		"close-gray": ["Fade to Gray", "black white end sad", closing(`c = mix(vec3(luma(c)) * 0.75, c, k);`), END],
		"close-eyes": ["Closing Eyes", "sleep blink lids end", closing(`float d = abs(q.y) - k * 0.85 * (1.0 - pow(abs(q.x) / (aspect() * 0.8), 2.0));
	c = haze(uv, 0.03 * (1.0 - k)) * smoothstep(0.04, -0.06, d);`), END],
		"tv-off": ["TV Off", "crt switch end power", closing(`float h = ramp(0.35, 1.0, k), w = ramp(0.0, 0.35, k);
	vec2 v = (uv - 0.5) / vec2(max(w, 0.001), max(h, 0.006)) + 0.5;
	c = inside(v) ? src(v) + (1.0 - k) * 1.4 : vec3(0.0);`), END],
		"burn-out": ["Burn Away", "fire paper end", closing(`float n = cloudy(q * 3.5), d = k * 1.2 - 0.08 - n;
	c = d > 0.0 ? mix(c, ${color("#2a0d02")}, smoothstep(0.12, 0.0, d)) : vec3(0.0);
	c += ${color("#ff7a1f")} * smoothstep(0.03, 0.0, abs(d)) * 1.2 * step(k, 0.995);`), END],
		"the-end": ["The End", "finish title film", closing(`c *= mix(0.12, 1.0, k);
	${text("THE END", { x: 0.5, y: 0.5, size: 0.15, align: "center", strength: "1.0 - k" })}`), 2.75],
		"to-be-continued": ["To Be Continued", "arrow cliffhanger end freeze", closing(`vec3 sepia = duotone(c, vec3(0.16, 0.09, 0.03), vec3(1.0, 0.88, 0.64));
	c = mix(sepia, c, k);
	vec2 v = (q - vec2(-aspect() * 0.5 + 0.06 - k * 1.2, -0.37)) / ui();
	float d = min(box(v - vec2(0.4, 0.0), vec2(0.34, 0.045)), max(abs(v.y) - v.x * 0.9, v.x - 0.1));
	c = mix(c, vec3(0.05), fill(d));
	vec2 w = (v - vec2(0.12, 0.0)) / 0.06 + vec2(0.0, 0.5);
	int i = clamp(int(floor(w.x / LETTER)), 0, 15);
	c = mix(c, vec3(1.0), letter(w, 16, int[16](84, 79, 32, 66, 69, 32, 67, 79, 78, 84, 73, 78, 85, 69, 68, 32)[i]));`), 2.8],
		"battery-dies": ["Battery Dead", "phone low power end", closing(`c *= smoothstep(0.35, 0.45, k);
	float show = 1.0 - smoothstep(0.3, 0.4, k);
	${solid({ distance: "abs(roundBox(q, vec2(0.16, 0.08), 0.02)) - 0.006", strength: "show" })}
	${solid({ distance: "box(q - vec2(0.18, 0.0), vec2(0.008, 0.03))", strength: "show" })}
	${solid({ distance: "box(q + vec2(0.125, 0.0), vec2(0.018, 0.06))", tint: "#ff3030", strength: "show * step(0.4, fract(LEFT * 3.0))" })}`), 2.75],
	},
});
