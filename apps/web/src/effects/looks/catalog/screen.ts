import { clock, color, fx, id, solid, stamp, text } from "../builders";
import { defineEffects } from "../define";

/** The corner marks of a viewfinder. */
const corners = (inset = 0.07, length = 0.09) => `{
		vec2 h = vec2(aspect(), 1.0) * 0.5 - ${inset}, a = abs(q);
		c = mix(c, vec3(1.0), stroke(box(q, h), 0.006) * step(h.x - ${length}, a.x) * step(h.y - ${length}, a.y));
	}`;

const battery = (x: number, y: number) => `{
		vec2 v = (q - spot(${x}, ${y})) / ui();
		float d = min(stroke(roundBox(v, vec2(0.036, 0.018), 0.004), 0.005 / ui()), 1.0);
		c = mix(c, vec3(1.0), max(d, max(fill(box(v - vec2(0.041, 0.0), vec2(0.003, 0.008))), fill(box(v + vec2(0.009, 0.0), vec2(0.021, 0.011))))));
	}`;

const REC = `${text("REC", { x: 0.135, y: 0.885, size: 0.075 })}
	${solid({ distance: "length(q - spot(0.105, 0.885)) - 0.018 * ui()", tint: "#ff2222", strength: "step(fract(TIME), 0.5)" })}`;

/** A browser or system window `b` around the middle, with the picture in it. */
const pane = (bar: string, buttons: string) =>
	fx(`vec2 b = vec2(aspect() * 0.42, 0.38) * min(1.2, SIZE), v = q + vec2(0.0, 0.03);
	float top = 0.042 * ui(), outer = box(v - vec2(0.0, top), b + vec2(0.006, top + 0.006));
	c = haze(uv, 0.05) * 0.75 * (1.0 - 0.4 * smoothstep(0.05, 0.0, box(v + vec2(-0.01, 0.015), b + vec2(0.006, top))));
	c = mix(c, ${bar}, fill(outer));
	c = inside(v / b * 0.5 + 0.5) ? srcLod(v / b * 0.5 + 0.5, 0.4) : c;
	vec2 w = v - vec2(0.0, b.y + top);
	${buttons}`);

export const SCREEN_EFFECTS = defineEffects({
	category: "screen",
	entries: {
		"rec": ["Viewfinder", "rec camera recording battery frame", fx(`${corners()}
	${REC}
	${battery(0.88, 0.885)}
	${clock({ x: 0.5, y: 0.115, size: 0.07, align: "center" })}
	c = mix(c, vec3(1.0), fill(min(box(q, vec2(0.025, 0.0015)), box(q, vec2(0.0015, 0.025)))) * 0.8);`)],
		"rec-simple": ["REC", "recording red dot camera", fx(REC)],
		"rec-grid": ["Camera Grid", "thirds lines viewfinder photo", fx(`vec2 g = min(abs(uv - 1.0 / 3.0), abs(uv - 2.0 / 3.0)) * vec2(aspect(), 1.0);
	c = mix(c, vec3(1.0), smoothstep(0.0022, 0.001, min(g.x, g.y)) * 0.6);
	${corners(0.05, 0.07)}`)],
		"rec-focus": ["Focus Square", "camera tap yellow autofocus", fx(`float k = cycle(TIME, 2.2), s = mix(0.2, 0.11, easeOut(ramp(0.0, 0.15, k))) * SIZE;
	vec2 at = vec2(hash(floor(TIME / 2.2)) - 0.5, hash(floor(TIME / 2.2) + 4.0) - 0.5) * vec2(aspect(), 1.0) * 0.35, v = abs(q - at);
	float on = smoothstep(0.0, 0.05, k) * (1.0 - smoothstep(0.75, 0.85, k)) * (k < 0.3 ? 0.6 + 0.4 * step(0.5, fract(k * 22.0)) : 1.0);
	c = haze(uv, 0.03 * (1.0 - ramp(0.02, 0.2, k)));
	c = mix(c, ${color("#ffd60a")}, max(stroke(box(v, vec2(s)), 0.005), max(fill(box(v - vec2(0.0, s), vec2(0.002, 0.01))), fill(box(v - vec2(s, 0.0), vec2(0.01, 0.002))))) * on);`)],
		"rec-dslr": ["DSLR Screen", "camera exposure iso shutter settings", fx(`c = uv.y < 0.1 ? c * 0.25 : c;
	${text("1/125  F2.8  ISO 400", { x: 0.5, y: 0.05, size: 0.06, align: "center", tint: "#b9ffcf" })}
	for (float i = 0.0; i < 9.0; i++) {
		vec2 v = vec2(mod(i, 3.0) - 1.0, floor(i / 3.0) - 1.0) * vec2(aspect() * 0.18, 0.15);
		float on = step(0.75, hash(i + floor(TIME * 1.3)));
		c = mix(c, mix(vec3(0.9), vec3(1.0, 0.15, 0.15), on), stroke(box(q - v, vec2(0.022, 0.016)), 0.003 + 0.002 * on) * (0.5 + 0.5 * on));
	}`)],
		"shutter": ["Photo Snap", "camera shutter click flash freeze", fx(`float k = cycle(TIME, 1.5);
	c *= 1.0 - smoothstep(0.0, 0.02, 0.06 - abs(k - 0.06));
	c = c + smoothstep(0.35, 0.12, k) * step(0.12, k) * 0.9;
	${corners(0.12, 0.12)}`), 0.35],
		"camcorder": ["Camcorder", "home video 2000s date tape", fx(`c = grade(c, 1.1, 0.95, 0.03) + grain(uv, TIME) * 0.08;
	${text("STBY", { x: 0.07, y: 0.9, size: 0.07 })}
	${clock({ x: 0.93, y: 0.9, size: 0.07, align: "right", to: 8 })}
	${text("JUL 24 2003", { x: 0.07, y: 0.1, size: 0.07 })}
	${text("SP", { x: 0.93, y: 0.1, size: 0.07, align: "right" })}
	vec2 v = q - spot(0.95, 0.5);
	${solid({ distance: "abs(box(v, vec2(0.012, 0.14))) - 0.002" })}
	${solid({ distance: "box(v - vec2(0.0, 0.1 * sin(TIME)), vec2(0.01, 0.012))" })}`)],
		"security-cam": ["Security Camera", "cctv surveillance green night", fx(`vec2 v = unsq(q * (0.92 + 0.16 * dot(q, q)));
	float l = luma(src(v));
	c = vec3(l) * vec3(0.85, 1.0, 0.88) * 1.05 + grain(uv, TIME) * 0.17;
	c *= (0.92 + 0.08 * sin(uv.y * 520.0)) * (1.0 - 0.6 * vignette(uv));
	${text("CAM 04", { x: 0.05, y: 0.92, size: 0.065 })}
	${clock({ x: 0.95, y: 0.92, size: 0.065, align: "right", time: "TIME + 10800.0", to: 8 })}
	${text("2026-03-14", { x: 0.05, y: 0.08, size: 0.055 })}`)],
		"security-grid": ["Control Room", "cctv four cameras surveillance", fx(`vec2 g = uv * 2.0, id = floor(g), v = fract(g);
	float n = id.x + id.y * 2.0;
	vec3 s = srcLod(scaled(v, 1.0 + 0.5 * hash(n + 2.0)), 0.7);
	c = vec3(luma(s)) * vec3(0.85, 1.0, 0.9) + grain(uv, TIME) * 0.18;
	c = n == mod(floor(TIME * 0.9), 4.0) ? mix(c, vec3(hash(floor(q * 300.0) + floor(TIME * 20.0))), step(fract(TIME * 0.9), 0.25) * 0.8) : c;
	c *= (0.92 + 0.08 * sin(uv.y * 600.0)) * step(0.008, min(min(v.x, 1.0 - v.x) * aspect(), min(v.y, 1.0 - v.y)));
	vec2 w = (v - vec2(0.05, 0.86)) * vec2(aspect(), 1.0) / 0.12 + vec2(0.0, 0.5);
	c = mix(c, vec3(1.0), letter(w, 4, int[4](67, 72, 32, 49 + int(n))[clamp(int(floor(w.x / LETTER)), 0, 3)]));
	${clock({ x: 0.96, y: 0.05, size: 0.05, align: "right", time: "TIME + 10800.0", to: 8 })}`)],
		"drone": ["Drone View", "aerial hud altitude gps", fx(`${corners(0.09, 0.06)}
	c = mix(c, vec3(1.0), stroke(length(q) - 0.06, 0.003) + fill(box(abs(q) - vec2(0.1, 0.0), vec2(0.03, 0.0015))));
	${text("H 120.4M", { x: 0.08, y: 0.13, size: 0.055 })}
	${text("D 384M", { x: 0.08, y: 0.075, size: 0.055 })}
	${text("GPS 18", { x: 0.08, y: 0.92, size: 0.055, tint: "#7dff9a" })}
	${battery(0.9, 0.92)}
	float y = q.y * 14.0 + sin(TIME * 0.7) * 2.0;
	c = mix(c, vec3(1.0), step(abs(fract(y) - 0.5), 0.07) * step(abs(q.y), 0.22) * step(abs(q.x - aspect() * 0.4), 0.014 + 0.012 * step(0.8, fract(floor(y) / 5.0 + 0.01))));`)],
		"target-hud": ["Target Lock", "military missile aim green", fx(`c = vec3(luma(c)) * ${color("#5dff7e")} * 0.95 + grain(uv, TIME) * 0.1;
	vec2 at = handheld(TIME * 0.7) * 0.16, v = q - at;
	float s = 0.1 * SIZE * (1.0 + 0.4 * exp(-mod(TIME, 2.0) * 4.0)), b = box(v, vec2(s));
	c = mix(c, vec3(0.8, 1.0, 0.8), stroke(b, 0.004) * step(s * 0.5, min(abs(v.x), abs(v.y))) + fill(min(abs(v.x), abs(v.y)) - 0.0007) * step(0.0, b) * 0.6);
	${text("LOCK", { x: 0.5, y: 0.14, size: 0.08, align: "center", tint: "#d5ffd8", strength: "step(0.4, fract(TIME * 2.0))" })}
	${text("RNG 2480", { x: 0.06, y: 0.9, size: 0.055, tint: "#d5ffd8" })}`)],
		"scifi-hud": ["Sci-fi HUD", "futuristic interface robot blue circle", fx(`float r = length(q), a = atan(q.y, q.x) / (2.0 * PI);
	float g = stroke(r - 0.33 * SIZE, 0.004) * step(0.25, fract(a * 3.0 + TIME * 0.15));
	g += stroke(r - 0.36 * SIZE, 0.012) * step(0.55, fract(a * 36.0 - TIME * 0.8)) * 0.7 + stroke(r - 0.28 * SIZE, 0.003) * step(0.5, fract(a * 2.0 - TIME * 0.3));
	g += stroke(r - 0.4 * SIZE, 0.006) * step(0.7, fract(a * 4.0 + TIME * 0.1));
	c = c * 0.85 + ${color("#3fe0ff")} * (g + 0.12 * smoothstep(0.02, 0.0, abs(fract(uv.y + TIME * 0.2) - 0.5)));
	${text("SCANNING", { x: 0.06, y: 0.1, size: 0.06, tint: "#8df0ff", strength: "step(0.3, fract(TIME * 1.5))" })}
	${clock({ x: 0.94, y: 0.1, size: 0.06, align: "right", tint: "#8df0ff" })}`)],
		"face-scan": ["Scan Grid", "biometric identify analysis blue mesh", fx(`float y = 0.5 + 0.42 * sin(TIME * 2.2), d = abs(uv.y - y);
	vec2 g = abs(fract(q * 18.0 / SIZE) - 0.5);
	vec3 t = ${color("#4af0ff")};
	c = c * 0.85 + t * (0.0035 / (d + 0.003) + smoothstep(0.47, 0.49, max(g.x, g.y)) * exp(-d * 9.0) * 0.6 + edge(uv, 0.002) * exp(-d * 9.0));
	${corners(0.14, 0.08)}`)],
		"player": ["Video Player", "play bar progress youtube controls", fx(`c *= 1.0 - 0.6 * smoothstep(0.28, 0.0, uv.y);
	float y = 0.1, p = fract(TIME / 30.0 + 0.32), l = box(q - spot(0.5, y), vec2(aspect() * 0.45, 0.004));
	c = mix(c, uv.x < 0.05 + p * 0.9 ? vec3(1.0, 0.08, 0.08) : vec3(0.75), fill(l) * 0.95);
	c = mix(c, vec3(1.0, 0.08, 0.08), fill(length(q - spot(0.05 + p * 0.9, y)) - 0.014));
	vec2 v = q - spot(0.06, 0.05);
	${solid({ distance: "box(abs(v) - vec2(0.008, 0.0), vec2(0.004, 0.016))" })}
	${text("1:24 / 4:20", { x: 0.11, y: 0.05, size: 0.045 })}
	vec2 w = q - spot(0.94, 0.05);
	c = mix(c, vec3(1.0), stroke(box(w, vec2(0.02, 0.014)), 0.004) * step(0.008, abs(w.x)));`)],
		"player-paused": ["Paused", "pause icon freeze vcr", fx(`c = grade(c, 0.6, 0.95, 0.0) * 0.8;
	c = mix(c, vec3(1.0), fill(box(abs(q) - vec2(0.035, 0.0) * SIZE, vec2(0.015, 0.065) * SIZE)) * (0.35 + 0.65 * step(0.35, fract(TIME * 0.9))));
	${text("PAUSE", { x: 0.07, y: 0.89, size: 0.08 })}`)],
		"player-play": ["Play Button", "video icon click start", fx(`float k = 1.0 + 0.06 * sin(TIME * 4.0), r = 0.1 * SIZE * k;
	c *= 0.75;
	c = mix(c, vec3(1.0), fill(length(q) - r) * 0.92);
	vec2 v = q + vec2(r * 0.22, 0.0);
	c = mix(c, vec3(0.08), fill(max(abs(v.y) - (r * 0.82 - v.x) * 0.58, -v.x - r * 0.12)));`)],
		"loading": ["Loading", "buffering spinner wait circle", fx(`float r = length(q), a = fract(atan(q.x, q.y) / (2.0 * PI) - TIME * 0.9);
	c = haze(uv, 0.008) * 0.65;
	float n = floor(a * 12.0), b = (n + 0.5) / 12.0 + TIME * 0.9;
	vec2 at = vec2(sin(b * 2.0 * PI), cos(b * 2.0 * PI)) * 0.085 * SIZE;
	c = mix(c, vec3(1.0), fill(length(q - at) - 0.012 * SIZE) * n / 11.0);
	${text("LOADING", { x: 0.5, y: 0.3, size: 0.055, align: "center" })}`)],
		"progress": ["Progress Bar", "loading percent pixel game", fx(`float k = cycle(TIME, 3.0), w = 0.3 * aspect();
	vec2 v = q - spot(0.5, 0.16);
	c = mix(c * 0.8, vec3(1.0), stroke(box(v, vec2(w + 0.012, 0.037)), 0.006));
	float i = floor((v.x + w) / (2.0 * w) * 14.0);
	c = mix(c, ${color("#ffe135")}, fill(box(v, vec2(w, 0.025))) * step(i, floor(k * 15.0) - 1.0) * step(0.14, fract((v.x + w) / (2.0 * w) * 14.0)));
	${text("LOADING...", { x: 0.5, y: 0.25, size: 0.065, align: "center" })}`)],
		"phone-frame": ["Phone Frame", "smartphone mockup notch device", fx(`float s = 0.45, w = s * 0.49;
	c = haze(uv, 0.05) * 0.7;
	float d = roundBox(q, vec2(w, s), 0.05);
	c *= 1.0 - 0.45 * smoothstep(0.05, -0.02, roundBox(q + vec2(0.0, 0.012), vec2(w, s), 0.05));
	c = mix(c, vec3(0.04), fill(d));
	c = mix(c, vec3(0.45), stroke(d, 0.004));
	float big = max(w * 2.0 / aspect(), s * 2.0);
	c = mix(c, srcLod(unsq(q / big), 0.3), fill(roundBox(q, vec2(w, s) - 0.013, 0.04)));
	c = mix(c, vec3(0.02), fill(roundBox(q - vec2(0.0, s - 0.034), vec2(0.045, 0.011), 0.011)));`)],
		"phone-call": ["Incoming Call", "phone ring answer buttons", fx(`c = mix(haze(uv, 0.04) * 0.55, c, smoothstep(0.35, 0.6, uv.y) * 0.85);
	float k = fract(TIME * 1.1);
	vec2 a = q - vec2(-0.16 * ui(), -0.3), b = q - vec2(0.16 * ui(), -0.3);
	float r = 0.055 * ui();
	c = mix(c, vec3(1.0, 0.23, 0.19), fill(length(a) - r));
	c = mix(c, vec3(0.2, 0.85, 0.35), max(fill(length(b) - r), stroke(length(b) - r * (1.0 + k * 0.9), 0.004) * (1.0 - k)));
	c = mix(c, vec3(1.0), fill(segment(turn(0.785) * a, vec2(-r * 0.45, 0.0), vec2(r * 0.45, 0.0)) - r * 0.12) + fill(segment(turn(-0.785) * a, vec2(-r * 0.45, 0.0), vec2(r * 0.45, 0.0)) - r * 0.12));
	c = mix(c, vec3(1.0), fill(min(segment(b, vec2(-r * 0.4, 0.0), vec2(-r * 0.1, -r * 0.32)), segment(b, vec2(-r * 0.1, -r * 0.32), vec2(r * 0.45, r * 0.35))) - r * 0.1));
	${text("BANANA", { x: 0.5, y: 0.45, size: 0.12, align: "center" })}
	${text("IS CALLING...", { x: 0.5, y: 0.36, size: 0.055, align: "center", strength: "step(0.3, fract(TIME * 1.2))" })}`)],
		"low-battery": ["Low Battery", "phone red warning 1 percent", fx(`float on = 0.5 + 0.5 * sin(TIME * 5.0);
	c *= 0.7;
	c = mix(c, vec3(1.0), stroke(roundBox(q, vec2(0.15, 0.07) * SIZE, 0.02), 0.01) + fill(box(q - vec2(0.163, 0.0) * SIZE, vec2(0.006, 0.025) * SIZE)));
	c = mix(c, vec3(1.0, 0.15, 0.12), fill(box(q + vec2(0.117, 0.0) * SIZE, vec2(0.02, 0.055) * SIZE)) * on);
	c = mix(c, vec3(1.0, 0.0, 0.0), vignette(uv) * 0.4 * on);`)],
		"selfie-ring": ["Live Stream", "live hearts viewers social broadcast", fx(`c = mix(c, vec3(1.0, 0.12, 0.3), fill(roundBox(q - spot(0.12, 0.92), vec2(0.065, 0.026) * ui(), 0.008)));
	${text("LIVE", { x: 0.12, y: 0.92, size: 0.05, align: "center" })}
	for (float i = 0.0; i < 9.0; i++) {
		float k = fract(TIME * 0.4 + i / 9.0);
		${stamp({ sprite: "heart", at: "spot(0.9, 0.08) + vec2(0.05 * sin(k * 7.0 + i * 2.0), k * 0.6)", size: "0.075 * SIZE * smoothstep(0.0, 0.1, k)", angle: "0.4 * sin(i * 3.0)", strength: "1.0 - k * k", tint: "#ff3f74" })}
	}`)],
		"like-burst": ["Double Tap", "like heart pop social white", fx(`float k = cycle(TIME, 1.7), s = overshoot(ramp(0.0, 0.16, k)) * (1.0 - ramp(0.6, 0.75, k));
	${stamp({ sprite: "heart", at: "vec2(0.0, 0.12 * ramp(0.55, 0.8, k))", size: "max(0.001, 0.4 * SIZE * s)", angle: "-0.2", strength: "step(0.02, s) * 0.95" })}`), 0.5],
		"browser-window": ["Browser Window", "web page mac buttons", pane("vec3(0.92)", `for (float i = 0.0; i < 3.0; i++) c = mix(c, i == 0.0 ? vec3(1.0, 0.37, 0.34) : i == 1.0 ? vec3(1.0, 0.74, 0.18) : vec3(0.16, 0.79, 0.25), fill(length(w + vec2(b.x - 0.03 - i * 0.032, 0.0)) - 0.0095));
	c = mix(c, vec3(1.0), fill(roundBox(w - vec2(0.02, 0.0), vec2(b.x * 0.62, top * 0.6), top * 0.5)));`)],
		"retro-window": ["Retro Computer", "windows 95 98 desktop pixel", pane("vec3(0.76)", `c = mix(c, mix(vec3(0.0, 0.0, 0.5), vec3(0.06, 0.52, 0.82), w.x / b.x * 0.5 + 0.5), fill(box(w, vec2(b.x, top * 0.78))));
	vec2 x = w - vec2(b.x - top * 0.8, 0.0);
	c = mix(c, vec3(0.78), fill(box(x, vec2(top * 0.55))));
	c = mix(c, vec3(0.05), max(fill(segment(x, vec2(-0.3) * top, vec2(0.3) * top) - 0.0025), fill(segment(x, vec2(-0.3, 0.3) * top, vec2(0.3, -0.3) * top) - 0.0025)));`)],
		"popup-windows": ["Window Trail", "computer copies drag retro lag", fx(`float n = 9.0;
	for (float i = 0.0; i < n; i++) {
		float t = TIME - (n - i) * 0.09;
		vec2 at = vec2(cos(t * 1.3) * 0.22 * aspect(), sin(t * 2.1) * 0.2), b = vec2(aspect(), 1.0) * 0.23 * SIZE, v = q - at;
		float d = box(v - vec2(0.0, 0.016), b + vec2(0.005, 0.021));
		c = mix(c, vec3(0.78), fill(d));
		c = mix(c, vec3(0.04, 0.1, 0.6), fill(box(v - vec2(0.0, b.y + 0.016), vec2(b.x, 0.013))));
		c = inside(v / b * 0.5 + 0.5) ? srcLod(v / b * 0.5 + 0.5, 1.5) : c;
		c *= 1.0 - stroke(d, 0.003) * 0.5;
	}`)],
		"game-health": ["Game Hearts", "pixel lives hud arcade", fx(`float hp = 5.0 - mod(floor(TIME * 1.2), 5.0);
	for (float i = 0.0; i < 5.0; i++) {
		float low = step(hp, i);
		c = lay(c, stamp(q, spot(0.0, 0.9) + vec2(0.09 + i * 0.085, 0.0) * ui(), 0.09 * ui() * SIZE, 0.0, ${id("heartPixel")}, mix(vec3(1.0, 0.15, 0.2), vec3(0.22), low)));
	}
	${text("SCORE 004200", { x: 0.95, y: 0.8, size: 0.06, align: "right" })}
	c = mix(c, vec3(1.0, 0.0, 0.0), exp(-fract(TIME * 1.2) * 8.0) * 0.35);`)],
		"game-over": ["Game Over", "pixel arcade died lost", fx(`vec2 n = vec2(aspect(), 1.0) * 90.0;
	c = posterize(srcLod((floor(uv * n) + 0.5) / n, lodOf(0.005)), 6.0) * 0.45;
	${text("GAME OVER", { x: 0.5, y: 0.54, size: 0.18, align: "center", tint: "#ff3b3b" })}
	${text("INSERT COIN", { x: 0.5, y: 0.38, size: 0.07, align: "center", strength: "step(0.5, fract(TIME * 1.3))" })}`)],
		"game-start": ["Press Start", "pixel arcade player one retro", fx(`c = grade(c, 1.2, 1.1, 0.0) * (0.9 + 0.1 * sin(uv.y * 700.0));
	${text("PRESS START", { x: 0.5, y: 0.2, size: 0.11, align: "center", strength: "step(0.45, fract(TIME * 1.2))" })}
	${text("1UP 000690", { x: 0.06, y: 0.92, size: 0.06, tint: "#ffe135" })}`)],
		"wasted": ["Failed", "slow motion gray red game mission", fx(`float k = ramp(0.3, 0.8, TIME);
	c = mix(c, vec3(luma(haze(uv, 0.004))) * 0.7, k);
	float band = smoothstep(0.15, 0.1, abs(uv.y - 0.5));
	c = mix(c, vec3(0.03), band * 0.65 * k);
	${text("PEELED", { x: 0.5, y: 0.5, size: 0.2, align: "center", tint: "#d8232a", strength: "ramp(0.6, 1.1, TIME)" })}`), 2],
		"level-up": ["Level Up", "game glow rising arrows green", fx(`for (float i = 0.0; i < 12.0; i++) {
		float k = fract(TIME * 0.7 + hash(i));
		vec2 v = (q - vec2((hash(i + 3.0) - 0.5) * aspect() * 0.9, k * 1.2 - 0.6)) / (0.05 * SIZE * (0.5 + 0.5 * hash(i + 5.0)));
		float d = min(abs(abs(v.x) + v.y - 0.4) - 0.3, abs(abs(v.x) + v.y + 0.6) - 0.3);
		c = mix(c, ${color("#6dff5a")}, smoothstep(0.1, -0.1, max(d, abs(v.x) - 1.0)) * sin(k * PI) * 0.9);
	}
	c = screen(c, ${color("#49ff6a")} * smoothstep(0.5, 0.0, uv.y) * 0.3);
	${text("LEVEL UP", { x: 0.5, y: 0.78, size: 0.13, align: "center", tint: "#eaff6b" })}`)],
		"pip": ["Reaction Cam", "picture in picture corner small", fx(`vec2 b = vec2(0.2, 0.2) * SIZE, at = vec2(aspect() * 0.5 - b.x - 0.04, -0.46 + b.y);
	float d = roundBox(q - at, b, 0.03);
	c = mix(c, vec3(1.0), fill(d - 0.007));
	c = mix(c, srcLod(unsq((q - at) / (b.y * 2.0) / 1.15), 0.7), fill(d));`)],
		"cursor-click": ["Cursor Click", "mouse pointer arrow tap", fx(`float t = cycle(TIME, 2.4), k = easeInOut(ramp(0.0, 0.5, t));
	vec2 at = mix(vec2(aspect() * 0.35, -0.35), vec2(0.0), k) * (1.0 - ramp(0.85, 1.0, t)), v = (q - at) / (0.09 * SIZE * (1.0 - 0.15 * smoothstep(0.06, 0.0, abs(t - 0.56))));
	float r = ramp(0.56, 0.8, t);
	c = mix(c, ${color("#ffe135")}, stroke(length(q - at) - 0.13 * r * SIZE, 0.008) * (1.0 - r) * step(0.56, t));
	float body = max(max(-v.x, v.y + v.x * 1.0), -v.y - 1.0 + v.x * 0.36);
	body = min(body, box(turn(-0.42) * (v - vec2(0.32, -0.92)), vec2(0.075, 0.2)));
	c = mix(c, vec3(0.03), fill((body - 0.07) * 0.09 * SIZE));
	c = mix(c, vec3(1.0), fill(body * 0.09 * SIZE));`), 1.4],
		"subtitles-bar": ["News Banner", "breaking live tv lower third ticker", fx(`float k = easeOut(ramp(0.0, 0.6, TIME));
	c = uv.y < 0.2 && uv.y > 0.075 && uv.x < k * 1.01 ? mix(vec3(0.75, 0.02, 0.05), vec3(0.45, 0.0, 0.03), (0.2 - uv.y) * 7.0) : c;
	c = uv.y < 0.075 ? vec3(0.98, 0.85, 0.15) : c;
	${text("BREAKING NEWS", { x: 0.05, y: 0.138, size: 0.085, strength: "k" })}
	{
		vec2 v = vec2(q.x + aspect() * 0.5 + TIME * 0.22, q.y + 0.4625) / (0.05 * ui()) + vec2(0.0, 0.5);
		float span = 24.0 * LETTER;
		v.x = mod(v.x, span);
		c = mix(c, vec3(0.08), letter(v, 24, int[24](66, 65, 78, 65, 78, 65, 83, 32, 65, 82, 69, 32, 89, 69, 76, 76, 79, 87, 32, 32, 42, 42, 32, 32)[clamp(int(floor(v.x / LETTER)), 0, 23)]));
	}`)],
		"stadium-screen": ["LED Wall", "stadium screen dots concert display", fx(`vec2 n = vec2(aspect(), 1.0) * 72.0 / SIZE, g = fract(uv * n) - 0.5;
	c = grade(srcLod((floor(uv * n) + 0.5) / n, lodOf(0.004)), 1.35, 1.1, 0.03) * smoothstep(0.48, 0.28, length(g)) * 1.5;
	c += bloom(uv, 0.04, 0.4) * 0.3;`)],
		"polygraph": ["Heart Monitor", "ecg hospital pulse line green", fx(`float x = uv.x * 2.4, sweep = fract(TIME * 0.5), t = fract(x), y = 0.0;
	y = 0.03 * exp(-pow((t - 0.2) * 22.0, 2.0)) + 0.17 * exp(-pow((t - 0.4) * 60.0, 2.0)) - 0.06 * exp(-pow((t - 0.45) * 50.0, 2.0)) + 0.04 * exp(-pow((t - 0.68) * 16.0, 2.0));
	float slope = abs(dFdx(y) / max(dFdx(uv.x), 1e-5)) / aspect(), d = abs(q.y + 0.3 - y * SIZE) / sqrt(1.0 + slope * slope), age = fract(sweep - uv.x);
	vec2 g = abs(fract(q * 16.0) - 0.5);
	c = c * 0.75 + ${color("#1cff6a")} * (smoothstep(0.48, 0.495, max(g.x, g.y)) * 0.07 + 0.0035 / (d + 0.002) * pow(1.0 - age, 1.5));
	${text("BPM 69", { x: 0.94, y: 0.9, size: 0.08, align: "right", tint: "#59ff8f" })}`)],
	},
});
