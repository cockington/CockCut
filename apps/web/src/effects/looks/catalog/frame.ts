import { color, f, fx, id, solid, stamp, text } from "../builders";
import { defineEffects } from "../define";
import type { SpriteName } from "../sprites";

/** Black bars that leave a picture of this shape. */
// On vertical videos they leave at least a square, or little would be seen.
const bars = (ratio: string, shade = "vec3(0.0)") =>
	fx(`float r = ${ratio};
	c = (aspect() < r ? abs(q.y) > max(aspect() * 0.5 / r, 0.281) : abs(q.x) > r * 0.5) ? ${shade} : c;`);

/** The whole picture shrunk into a window `b` around `at`, as `f`. */
const inset = (at: string, b: string) =>
	`vec2 b = ${b}, v = q - ${at}, f = v / b * 0.5 + 0.5;
	float big = max(b.x / aspect(), b.y) * 2.0;
	vec3 shot = srcLod(unsq(v / big), 0.5);
	float d = box(v, b);`;

/** Sprites all along the border, rocking a little. */
const border = ({
	sprite,
	kinds = 1,
	tints,
	count = 28,
	size = 0.13,
}: {
	sprite: SpriteName;
	/** Mixes it with the next ones in the atlas. */
	kinds?: number;
	tints: [string, string];
	count?: number;
	size?: number;
}) =>
	fx(`vec2 h = vec2(aspect(), 1.0) * 0.5 - 0.035 * SIZE;
	float side = 4.0 * (h.x + h.y);
	for (float i = 0.0; i < ${count}.0; i++) {
		float s = (i + 0.5) / ${count}.0 * side, kind = mod(i, ${f(kinds)});
		vec2 at = s < 2.0 * h.x ? vec2(s - h.x, h.y) : s < 2.0 * h.x + 2.0 * h.y ? vec2(h.x, h.y - (s - 2.0 * h.x)) : s < 4.0 * h.x + 2.0 * h.y ? vec2(h.x - (s - 2.0 * h.x - 2.0 * h.y), -h.y) : vec2(-h.x, -h.y + (s - 4.0 * h.x - 2.0 * h.y));
		c = lay(c, stamp(q, at, ${size} * SIZE * (0.75 + 0.5 * hash(i)), (hash(i + 4.0) - 0.5) * 1.4 + 0.12 * sin(TIME * 2.0 + i), ${id(sprite)} + kind, mix(${color(tints[0])}, ${color(tints[1])}, hash(i + 9.0))));
	}`);

/** A closed wobbly line around the picture. */
const doodle = (tint: string, sprite: SpriteName) =>
	fx(`float n = floor(TIME * 6.0);
	for (float i = 0.0; i < 2.0; i++) {
		vec2 w = q + (vec2(noise(q * 9.0 + n + i * 30.0), noise(q * 9.0 + 60.0 + n + i * 30.0)) - 0.5) * 0.03;
		c = mix(c, ${color(tint)}, stroke(roundBox(w, vec2(aspect(), 1.0) * 0.5 - 0.05 - i * 0.012, 0.06), 0.006));
	}
	for (float i = 0.0; i < 4.0; i++) {
		vec2 side = vec2(mod(i, 2.0) * 2.0 - 1.0, floor(i / 2.0) * 2.0 - 1.0);
		${stamp({ sprite, at: "side * (vec2(aspect(), 1.0) * 0.5 - 0.09)", size: "0.16 * SIZE", angle: "0.3 * sin(n + i)", tint })}
	}`);

export const FRAME_EFFECTS = defineEffects({
	category: "frame",
	entries: {
		"bars-cinema": ["Cinema Bars", "letterbox black film 2.39", bars("2.39")],
		"bars-wide": ["Wide Bars", "letterbox black 2:1", bars("2.0")],
		"bars-square": ["Square Frame", "1:1 black crop", bars("1.0")],
		"bars-tall": ["Portrait Frame", "9:16 vertical crop black", bars("0.5625")],
		"bars-white": ["White Bars", "letterbox clean border", bars("2.39", "vec3(1.0)")],
		"bars-blur": ["Blurred Bars", "letterbox soft square", fx(`float w = min(aspect(), 1.0) * 0.5;
	c = max(abs(q.x), abs(q.y)) < w ? c : haze(uv, 0.05) * 0.7;
	c = mix(c, vec3(1.0), stroke(max(abs(q.x), abs(q.y)) - w, 0.004));`)],
		"bars-closing": ["Moving Bars", "letterbox slide in cinema", fx(`c *= step(abs(uv.y - 0.5), 0.5 - 0.13 * easeInOut(ramp(0.0, 1.2, TIME)) * AMT);`), 2],
		"border-white": ["White Border", "clean frame photo", fx(`c = mix(vec3(1.0), c, fill(box(q, vec2(aspect(), 1.0) * 0.5 - 0.045 * SIZE)));`)],
		"border-rounded": ["Rounded Frame", "corners soft card black", fx(`c *= fill(roundBox(q, vec2(aspect(), 1.0) * 0.5 - 0.04 * SIZE, 0.08));`)],
		"border-thin": ["Thin Line", "inner elegant minimal", fx(`c = mix(c, vec3(1.0), stroke(box(q, vec2(aspect(), 1.0) * 0.5 - 0.06 * SIZE), 0.004));`)],
		"border-corners": ["Corner Marks", "focus brackets minimal", fx(`vec2 h = vec2(aspect(), 1.0) * 0.5 - 0.07 * SIZE, a = abs(q);
	c = mix(c, vec3(1.0), stroke(box(q, h), 0.007) * step(h.x - 0.1, a.x) * step(h.y - 0.1, a.y));`)],
		"border-gold": ["Gold Frame", "luxury museum painting classic", fx(`float r = 0.075 * SIZE, d = rim(uv, r);
	if (d > 0.0) {
		float w = 0.5 + 0.5 * sin(d * 13.0) + 0.25 * (noise(q * 60.0) - 0.5);
		c = mix(${color("#5a3306")}, ${color("#ffdf8a")}, w * (0.75 + 0.25 * sin((q.x + q.y) * 7.0 + TIME)));
	}
	c *= 1.0 - 0.45 * smoothstep(0.03, 0.0, abs(min(min(uv.x, 1.0 - uv.x) * aspect(), min(uv.y, 1.0 - uv.y)) - r));`)],
		"border-wood": ["Wood Frame", "brown photo wall", fx(`vec2 m = min(uv, 1.0 - uv) * vec2(aspect(), 1.0);
	float r = 0.07 * SIZE;
	if (min(m.x, m.y) < r) {
		vec2 v = m.x < m.y ? q.yx : q;
		c = mix(${color("#4b2a12")}, ${color("#a8703c")}, fbm(v * vec2(3.0, 60.0))) * (0.8 + 0.3 * smoothstep(0.0, 0.4, min(m.x, m.y) / r)) * smoothstep(0.0, 0.002, abs(m.x - m.y));
	}`)],
		"border-neon": ["Neon Frame", "glow tube light pink", fx(`float d = abs(roundBox(q, vec2(aspect(), 1.0) * 0.5 - 0.07, 0.07)), f = 0.92 + 0.08 * hash(floor(TIME * 16.0));
	c = screen(c, ${color("#ff2fa8")} * (0.011 / (d + 0.008)) * f * AMT + smoothstep(0.005, 0.0, d) * f);`)],
		"border-neon-run": ["Running Neon", "glow light chase rainbow border", fx(`float d = abs(roundBox(q, vec2(aspect(), 1.0) * 0.5 - 0.06, 0.06)), a = atan(q.y, q.x / aspect()) / (2.0 * PI);
	float k = pow(fract(a * 2.0 - TIME * 0.6), 2.5);
	c = screen(c, hsv(a + TIME * 0.15, 0.85, 1.0) * k * (0.013 / (d + 0.007)) * AMT);`)],
		"border-rgb": ["RGB Border", "gamer rainbow light strip", fx(`float a = atan(q.y, q.x / aspect()) / (2.0 * PI), r = rim(uv, 0.1 * SIZE);
	c = screen(c, hsv(a - TIME * 0.3, 0.9, 1.0) * (pow(r, 3.0) + step(0.9, r) * 0.5));`)],
		"border-blur": ["Blurred Border", "soft frame depth", fx(`float d = roundBox(q, vec2(aspect(), 1.0) * 0.5 - 0.09 * SIZE, 0.05);
	c = mix(haze(uv, 0.045) * 0.85, c, fill(d));
	c *= 1.0 - 0.25 * smoothstep(0.05, 0.0, d) * step(0.0, d);`)],
		"polaroid": ["Polaroid", "instant photo white frame", fx(`vec2 p = turn(-0.05) * q;
	vec3 bg = haze(uv, 0.06) * 0.55;
	float w = 0.39 * min(1.0, aspect() * 1.1), card = box(p, vec2(w, w * 1.18));
	vec2 v = p - vec2(0.0, w * 0.13);
	float pic = box(v, vec2(w * 0.89));
	c = bg * (1.0 - 0.5 * smoothstep(0.06, -0.02, box(p + vec2(-0.012, 0.018), vec2(w, w * 1.18))));
	c = mix(c, vec3(0.97, 0.96, 0.93), fill(card));
	c = mix(c, grade(srcLod(unsq(v / (w * 1.78)), 0.4), 0.95, 0.95, 0.03) * vec3(1.04, 1.0, 0.94), fill(pic));`)],
		"polaroid-pair": ["Two Polaroids", "instant photos collage", fx(`c = haze(uv, 0.06) * 0.55;
	for (float i = 0.0; i < 2.0; i++) {
		float s = i * 2.0 - 1.0, w = 0.27 * min(1.0, aspect() * 0.72);
		vec2 p = turn(s * 0.12) * (q - vec2(s * w * 1.02, -s * 0.07));
		c *= 1.0 - 0.45 * smoothstep(0.04, -0.02, box(p + vec2(-0.01, 0.014), vec2(w, w * 1.2)));
		c = mix(c, vec3(0.97, 0.96, 0.93), fill(box(p, vec2(w, w * 1.2))));
		vec2 v = p - vec2(0.0, w * 0.15);
		vec3 pic = srcLod(unsq(v / (w * 1.78) / (1.0 + i * 0.5)), 0.6);
		c = mix(c, i == 0.0 ? pic : vec3(luma(pic)), fill(box(v, vec2(w * 0.89))));
	}`)],
		"film-strip": ["Film Strip", "perforations reel cinema black", fx(`float y = abs(q.y), x = q.x * 14.0 / SIZE + TIME * 1.2;
	c = y > 0.385 ? vec3(0.03) : c;
	c = mix(c, vec3(0.92, 0.9, 0.84), fill(roundBox(vec2((fract(x) - 0.5) / 14.0 * SIZE, y - 0.443), vec2(0.018 * SIZE, 0.026), 0.007)));`)],
		"film-frame": ["35mm Negative", "film border kodak orange numbers", fx(`vec2 h = vec2(aspect(), 1.0) * 0.5;
	float y = abs(q.y);
	c = roundBox(q, h - vec2(0.04, 0.115), 0.015) < 0.0 ? c : vec3(0.055, 0.04, 0.03);
	c = mix(c, vec3(0.95, 0.94, 0.9), fill(roundBox(vec2((fract(q.x * 13.0) - 0.5) / 13.0, y - 0.45), vec2(0.018, 0.022), 0.006)));
	${text("400TX  24  24A", { x: 0.1, y: 0.092, size: 0.035, tint: "#ff9d2e" })}
	${text("SAFETY FILM 5063", { x: 0.9, y: 0.908, size: 0.035, align: "right", tint: "#ff9d2e" })}`)],
		"film-roll": ["Rolling Film", "strip scroll frames cinema vertical", fx(`float k = fract(TIME * 0.5), y = uv.y * 1.0 - easeInOut(k), f = fract(y);
	float w = 0.44 * aspect();
	c = abs(q.x) < w ? src(vec2(q.x / (w * 2.0) + 0.5, (f - 0.5) * 1.1 + 0.5)) * step(abs(f - 0.5), 0.46) : vec3(0.03);
	c = mix(c, vec3(0.92), fill(roundBox(vec2(abs(q.x) - 0.47 * aspect(), (fract(y * 9.0) - 0.5) / 9.0), vec2(0.012 * aspect(), 0.028), 0.008)));`), 1.2],
		"torn-paper": ["Torn Paper", "ripped edge white scrapbook", fx(`float n = (fbm(q * 9.0 + 3.0) - 0.5) * 0.07 + (noise(q * 70.0) - 0.5) * 0.008;
	float d = box(q, vec2(aspect(), 1.0) * 0.5 - 0.075 * SIZE) + n;
	c = d < 0.0 ? c : d < 0.022 ? vec3(0.96, 0.95, 0.92) - 0.1 * noise(q * 120.0) : mix(${color("#c9a77c")}, ${color("#b08a5c")}, fbm(q * 20.0)) * (1.0 - 0.4 * smoothstep(0.06, 0.022, d));`)],
		"torn-half": ["Ripped Strip", "paper tear color band", fx(`float e = (fbm(vec2(q.x * 7.0, 3.0)) - 0.5) * 0.12, f = (fbm(vec2(q.x * 7.0, 9.0)) - 0.5) * 0.12;
	float d = min(0.27 * SIZE - (q.y + e), q.y + f + 0.27 * SIZE);
	c = d > 0.0 ? c : d > -0.016 ? vec3(0.96) - 0.08 * noise(q * 120.0) : vec3(luma(c)) * 0.75;`)],
		"brush-frame": ["Brush Edges", "paint strokes white rough", fx(`float n = fbm(q * vec2(2.5, 34.0)) * 0.2 - 0.07;
	float d = max(abs(q.x) - aspect() * 0.5 + 0.1 * SIZE + n, abs(q.y) - 0.43 + 0.05 * fbm(vec2(q.x * 5.0, sign(q.y) * 4.0)));
	c = mix(vec3(0.98), c, smoothstep(0.006, -0.006, d));`)],
		"ink-frame": ["Ink Edges", "black splash grunge dirty", fx(`float n = cloudy(q * 5.0) * 0.16 + noise(q * 50.0) * 0.02, r = rim(uv, 0.2 * SIZE);
	c *= smoothstep(0.46, 0.4, r * 0.75 + n - 0.1);`)],
		"burnt-frame": ["Burnt Edges", "fire paper old brown", fx(`float d = rim(uv, 0.17 * SIZE) - cloudy(q * 6.0) * 0.6;
	c = mix(c, c * vec3(0.42, 0.22, 0.1), smoothstep(-0.12, 0.12, d));
	c = mix(c, vec3(0.02), smoothstep(0.12, 0.2, d)) + ${color("#ff7a1f")} * smoothstep(0.035, 0.0, abs(d - 0.15)) * (0.5 + 0.5 * noise(q * 20.0 + TIME * 2.0));`)],
		"tape": ["Taped Photo", "scotch washi scrapbook corners", fx(`${inset("vec2(0.0)", "vec2(aspect(), 1.0) * 0.415")}
	c = vec3(0.93, 0.9, 0.84) - 0.05 * fbm(q * 30.0);
	c *= 1.0 - 0.3 * smoothstep(0.04, -0.01, box(v + vec2(-0.008, 0.012), b));
	c = mix(c, vec3(1.0), fill(d - 0.016));
	c = d < 0.0 ? shot : c;
	for (float i = 0.0; i < 4.0; i++) {
		vec2 s = vec2(mod(i, 2.0) * 2.0 - 1.0, floor(i / 2.0) * 2.0 - 1.0);
		vec2 t = turn(s.x * s.y * 0.785) * (q - s * b);
		c = mix(c, ${color("#f3d77a")}, fill(box(t, vec2(0.085, 0.026) * SIZE)) * (0.72 + 0.1 * step(0.5, fract(t.x * 60.0))));
	}`)],
		"stamp-frame": ["Postage Stamp", "perforated mail letter", fx(`vec2 h = vec2(aspect(), 1.0) * 0.5 - 0.03;
	float n = 0.045, d = box(q, h);
	vec2 a = abs(q) - h, w = (fract(q / n) - 0.5) * n;
	float hole = abs(a.y) < abs(a.x) ? length(vec2(w.x, a.y)) : length(vec2(a.x, w.y));
	float on = fill(d) * (1.0 - fill(hole - n * 0.3));
	c = mix(vec3(0.97, 0.96, 0.92), c, fill(box(q, h - 0.045)));
	c = mix(${color("#8c2f39")}, c, on);`)],
		"notebook": ["Notebook Page", "school paper lines spiral", fx(`${inset("vec2(0.03, 0.0)", "vec2(aspect() * 0.42, 0.4)")}
	c = vec3(0.98, 0.97, 0.94);
	c = mix(c, vec3(0.6, 0.75, 0.92), smoothstep(0.04, 0.02, abs(fract(uv.y * 22.0) - 0.5)));
	c = mix(c, vec3(0.94, 0.45, 0.45), smoothstep(0.002, 0.001, abs(q.x + aspect() * 0.455)));
	c = d < 0.0 ? shot : mix(c, c * 0.75, smoothstep(0.025, 0.0, d));
	c = mix(c, vec3(0.2), fill(length(vec2(q.x + aspect() * 0.485, (fract(uv.y * 14.0) - 0.5) / 14.0)) - 0.011));`)],
		"magazine": ["Magazine Cover", "fashion title issue model", fx(`c *= 1.0 - 0.35 * smoothstep(0.62, 1.0, uv.y);
	${text("BANANA", { x: 0.5, y: 0.87, size: 0.24, align: "center" })}
	${text("THE PEEL ISSUE", { x: 0.06, y: 0.22, size: 0.065, tint: "#ffe135" })}
	${text("100% RIPE STYLE", { x: 0.06, y: 0.145, size: 0.05 })}
	${text("NO.69", { x: 0.94, y: 0.145, size: 0.05, align: "right" })}
	float x = (uv.x - 0.79) * 260.0;
	c = uv.y < 0.1 && uv.y > 0.04 && uv.x > 0.79 && uv.x < 0.94 ? vec3(step(0.45, hash(floor(x)))) : c;`)],
		"newspaper": ["Newspaper", "front page headline black white", fx(`${inset("vec2(0.0, -0.06)", "vec2(aspect() * 0.43, 0.3)")}
	c = vec3(0.9, 0.87, 0.79) - 0.08 * fbm(q * 25.0);
	c = d < 0.0 ? vec3(luma(shot)) * vec3(0.95, 0.92, 0.85) * (1.0 - 0.3 * dots(q, 150.0, 0.785, 0.8 - luma(shot))) : c;
	float ink = step(0.35, fract(uv.y * 46.0)) * step(0.18, hash(floor(vec2(uv.x * 62.0, uv.y * 46.0)))) * step(0.04, fract(uv.x * 4.0 - 0.02) ) * step(0.06, uv.x) * step(uv.x, 0.94);
	c = uv.y < 0.115 && uv.y > 0.03 ? mix(c, vec3(0.25), ink * 0.7) : c;
	${text("THE DAILY PEEL", { x: 0.5, y: 0.865, size: 0.13, align: "center", tint: "#161412" })}
	c = mix(c, vec3(0.1), step(abs(uv.y - 0.775), 0.002) * step(abs(uv.x - 0.5), 0.44));`)],
		"tv-frame": ["Retro TV Set", "old television wood antenna", fx(`vec2 h = vec2(aspect(), 1.0) * 0.5, v = q + vec2(aspect() * 0.05, 0.0);
	float d = roundBox(v, vec2(h.x * 0.8, h.y * 0.82), 0.11);
	c = mix(mix(${color("#4b2a14")}, ${color("#86522a")}, fbm(q * vec2(3.0, 45.0))), vec3(0.06), smoothstep(0.035, 0.03, d));
	vec2 w = v / vec2(h.x * 1.6, h.y * 1.64) + 0.5;
	c = mix(c, src(w) * (0.9 + 0.1 * sin(uv.y * 800.0)) + 0.08 * smoothstep(0.3, 0.0, length(w - vec2(0.2, 0.85))), fill(d));
	vec2 k = q - vec2(h.x * 0.865, 0.24);
	c = mix(c, vec3(0.85, 0.8, 0.65), max(fill(length(k) - 0.035), fill(length(k + vec2(0.0, 0.13)) - 0.035)));
	c = mix(c, vec3(0.15), max(fill(box(k, vec2(0.004, 0.028))), fill(box(turn(0.9) * (k + vec2(0.0, 0.13)), vec2(0.004, 0.028)))));
	c = abs(k.x) < 0.035 && k.y < -0.25 && k.y > -0.55 ? c * (0.55 + 0.45 * step(0.5, fract(q.y * 40.0))) : c;`)],
		"window-frame": ["Window", "house glass view rain", fx(`vec2 h = vec2(aspect(), 1.0) * 0.5, a = abs(q);
	float d = max(-box(a - h * 0.5, h * 0.5 - vec2(0.035)), 0.0), on = step(box(a - h * 0.5, h * 0.5 - vec2(0.035)), 0.0);
	c = mix(vec3(0.93, 0.92, 0.89) - 0.14 * step(0.016, abs(box(a - h * 0.5, h * 0.5 - vec2(0.018)))) * 0.5, c * (0.75 + 0.25 * smoothstep(0.0, 0.05, d)), on);`)],
		"keyhole": ["Keyhole", "spy door secret black", fx(`vec2 v = q / SIZE;
	float d = min(length(v - vec2(0.0, 0.12)) - 0.2, max(abs(v.x) - 0.09 - (0.12 - v.y) * 0.16, max(v.y - 0.1, -v.y - 0.4)));
	c = c * smoothstep(0.004, -0.02, d * SIZE) + vec3(0.05, 0.04, 0.03) * step(0.0, d) + ${color("#b8862b")} * smoothstep(0.012, 0.0, abs(d * SIZE - 0.012)) * 0.5;`)],
		"circle-frame": ["Circle Frame", "round window color", fx(`float d = length(q) - 0.42 * SIZE * min(1.0, aspect());
	c = mix(${color("#ffe135")}, c, fill(d));
	c = mix(c, vec3(1.0), stroke(d, 0.018));`)],
		"cloud-frame": ["Cloud Frame", "cute soft white border", border({ sprite: "cloud", tints: ["#fff", "#eef6ff"], count: 34, size: 0.28 })],
		"flower-frame": ["Flower Frame", "spring border cute garden", border({ sprite: "flower", kinds: 2, tints: ["#ffb3cf", "#ffe08a"], count: 36, size: 0.17 })],
		"leaf-frame": ["Leaf Frame", "green jungle nature border", border({ sprite: "leaf", tints: ["#2f7d32", "#8fd14f"], count: 46, size: 0.2 })],
		"banana-frame": ["Banana Frame", "yellow fruit border cockcut", border({ sprite: "banana", tints: ["#fff", "#fff"], count: 30, size: 0.17 })],
		"star-frame": ["Star Frame", "yellow cute border doodle", border({ sprite: "star", kinds: 2, tints: ["#ffd84d", "#ff9ad5"], count: 34, size: 0.13 })],
		"doodle-frame": ["Doodle Frame", "hand drawn line white sketch", doodle("#ffffff", "starDoodle")],
		"doodle-hearts": ["Doodle Hearts", "hand drawn line pink love", doodle("#ff6fa5", "heartDoodle")],
		"lace-frame": ["Lace Frame", "white dots scallop delicate", fx(`vec2 m = min(uv, 1.0 - uv) * vec2(aspect(), 1.0);
	float n = 0.05, t = m.x < m.y ? q.y : q.x, d = min(m.x, m.y), x = (fract(t / n) - 0.5) * n;
	float on = max(step(d, 0.028), fill(length(vec2(x, d - 0.028)) - n * 0.5)) * (1.0 - fill(length(vec2(x, d - 0.03)) - n * 0.22));
	c = mix(c, vec3(0.99, 0.98, 0.97), on);`)],
		"ticket": ["Ticket", "cinema pass stub retro", fx(`vec2 h = vec2(aspect(), 1.0) * 0.5 - 0.05;
	float d = box(q, h), n = length(vec2(abs(q.x) - h.x, q.y)) - 0.06;
	float x = h.x * 0.68;
	c = mix(${color("#f2d8a0")}, c, fill(box(q + vec2(h.x - x * 1.0, 0.0) * 0.32, vec2(h.x * 0.78, h.y - 0.05))));
	c = mix(c, vec3(0.35, 0.16, 0.08), step(abs(q.x - h.x * 0.66), 0.002) * step(0.5, fract(q.y * 22.0)));
	c = mix(vec3(0.1, 0.07, 0.06), c, fill(d) * (1.0 - fill(n)));`)],
		"focus-window": ["Floating Window", "small picture blurred back shadow", fx(`vec2 h = vec2(aspect(), 1.0) * 0.36 * SIZE;
	float d = roundBox(q, h, 0.03);
	vec3 back = haze(uv, 0.05) * 0.8 * (1.0 - 0.45 * smoothstep(0.07, -0.02, roundBox(q + vec2(0.0, 0.02), h, 0.03)));
	c = mix(back, srcLod(q / h * 0.5 + 0.5, 0.4), fill(d));`)],
		"layered-frames": ["Layered Frames", "nested scale depth repeat", fx(`c = haze(uv, 0.03) * 0.7;
	for (float i = 0.0; i < 4.0; i++) {
		float s = 0.92 - i * 0.2 + 0.02 * sin(TIME * 2.0 - i);
		vec2 h = vec2(aspect(), 1.0) * 0.5 * s;
		float d = box(q, h);
		c = mix(c * (1.0 - 0.35 * smoothstep(0.04, 0.0, d)), mix(vec3(1.0), srcLod(uv, 0.3) * (0.62 + i * 0.127), fill(d + 0.005)), fill(d));
	}`)],
		"cctv-corners": ["Tech Frame", "hud scifi corners blue", fx(`vec2 h = vec2(aspect(), 1.0) * 0.5 - 0.05, a = abs(q);
	vec3 t = ${color("#38e1ff")};
	float l = stroke(max(box(q, h), (a.x + a.y) - (h.x + h.y - 0.07)), 0.005) + fill(box(a - vec2(h.x - 0.16, h.y), vec2(0.07, 0.006)));
	float s = step(0.4, fract(q.x * 30.0 - TIME * 2.0)) * step(abs(a.y - h.y + 0.022), 0.004) * step(a.x, 0.18);
	c = screen(c, t * min(1.0, l + s));
	${solid({ distance: "box(a - vec2(h.x - 0.02, 0.0), vec2(0.003, 0.09 + 0.03 * sin(TIME * 3.0)))", tint: "#38e1ff" })}`)],
	},
});
