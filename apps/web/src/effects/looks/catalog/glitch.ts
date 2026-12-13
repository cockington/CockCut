import { color, fx, text } from "../builders";
import { defineEffects } from "../define";

export const GLITCH_EFFECTS = defineEffects({
	category: "glitch",
	entries: {
		"rgb-split-fx": ["RGB Split", "chromatic shift color", fx(`c = rgb(uv, vec2(0.014, 0.004) * AMT);`)],
		"rgb-shake": ["RGB Shake", "chromatic jitter color", fx(`vec2 d = jolt(TIME, 12.0) * 0.07 * AMT;
	c = rgb(uv + d * 0.4, d);`)],
		"rgb-orbit": ["RGB Orbit", "chromatic circle drift", fx(`float a = TIME * 4.0;
	vec2 r = vec2(0.018 / aspect(), 0.018) * AMT;
	c = vec3(src(uv + vec2(cos(a), sin(a)) * r).r, src(uv + vec2(cos(a + 2.09), sin(a + 2.09)) * r).g, src(uv + vec2(cos(a + 4.19), sin(a + 4.19)) * r).b);`)],
		"rgb-ghost": ["RGB Ghost", "anaglyph outlines color fringe", fx(`float a = luma(src(uv + vec2(0.022 * AMT, 0.0))), b = luma(src(uv - vec2(0.022 * AMT, 0.0)));
	c = mix(c, vec3(a, b, b), 0.85);`)],
		"anaglyph": ["3D Glasses", "red cyan stereo retro", fx(`float d = 0.012 * AMT * (1.0 + 0.4 * sin(TIME * 2.0));
	c = vec3(luma(src(uv + vec2(d, 0.0))) * 1.05, src(uv - vec2(d, 0.0)).gb);`)],
		"glitch-blocks": ["Block Glitch", "digital corrupt squares", fx(`float n = floor(TIME * 10.0);
	vec2 cell = floor(uv * vec2(7.0, 18.0) / SIZE);
	float h = hash(cell + n * 3.1);
	vec2 d = h < 0.22 * AMT ? vec2(hash(cell + n) - 0.5, 0.0) * 0.35 : vec2(0.0);
	c = rgb(uv + d, vec2(0.012 * AMT, 0.0));
	c = h > 1.0 - 0.05 * AMT ? mix(c, rainbow(h * 70.0), 0.7) : c;`)],
		"glitch-lines": ["Line Glitch", "scan tear shift rows", fx(`float n = floor(TIME * 14.0), row = floor(uv.y * 60.0), on = step(0.86 - 0.1 * AMT, hash(vec2(row, n)));
	c = rgb(uv + vec2((hash(vec2(row, n + 5.0)) - 0.5) * 0.26 * on * AMT, 0.0), vec2(0.01 + 0.02 * on, 0.0) * AMT);`)],
		"glitch-bursts": ["Glitch Bursts", "digital error sudden signal", fx(`float n = floor(TIME * 16.0), on = step(0.45, fract(TIME * 0.9)) * step(0.3, hash(n)), row = floor(uv.y * (6.0 + hash(n) * 22.0));
	c = rgb(uv + vec2((hash(vec2(row, n)) - 0.5) * 0.4 * on * AMT, 0.0), vec2(0.04 * on * AMT, 0.0));
	c = on > 0.5 && hash(n + 9.0) > 0.75 ? negative(c) : c;`), 0.8],
		"glitch-shake": ["Glitch Shake", "impact signal jitter error", fx(`float n = floor(TIME * 12.0), k = hit(TIME, 1.8) * AMT;
	vec2 v = uv + jolt(TIME, 12.0) * 0.12 * k;
	v.x += (hash(vec2(floor(v.y * 14.0), n)) - 0.5) * 0.3 * k;
	c = rgb(v, vec2(0.04 * k, 0.0));`), 0.1],
		"glitch-wave": ["Wavy Signal", "analog bend interference", fx(`float b = fract(uv.y * 1.2 - TIME * 0.5), k = exp(-pow((b - 0.5) * 9.0, 2.0));
	c = prism(uv + vec2(sin(uv.y * 90.0 + TIME * 30.0) * 0.025 * k * AMT, 0.0), vec2(0.004 + 0.025 * k, 0.0) * AMT);`)],
		"no-signal": ["Bad Signal", "tv lost antenna interference", fx(`float n = floor(TIME * 15.0), k = 0.35 + 0.65 * step(0.6, noise(vec2(TIME * 3.0, 1.0)));
	float bend = (noise(vec2(uv.y * 5.0, TIME * 6.0)) - 0.5) * 0.18 * k;
	c = rgb(uv + vec2(bend, 0.0) * AMT, vec2(0.015, 0.0));
	c = mix(c, vec3(hash(floor(uv * u_resolution / 2.5) + n)), 0.22 + 0.4 * k * step(0.7, noise(vec2(uv.y * 8.0, n))));
	c *= 0.88 + 0.12 * sin(uv.y * 900.0);`)],
		"digital-noise": ["Digital Snow", "static noise pixels", fx(`float n = floor(TIME * 20.0), h = hash(floor(q * 260.0 / SIZE) + n);
	c = mix(c, vec3(hash(h * 9.0), hash(h * 5.0), hash(h * 3.0)), step(1.0 - 0.16 * AMT, h) * 0.85);`)],
		"datamosh": ["Datamosh", "melt compression smear corrupt", fx(`vec2 cell = floor(uv * vec2(20.0, 12.0)) / vec2(20.0, 12.0);
	float l = luma(srcLod(cell, lodOf(0.03))), k = smoothstep(0.35, 0.7, noise(cell * 5.0 + floor(TIME * 3.0) * 0.6));
	vec2 d = (vec2(l, noise(cell * 9.0)) - 0.5) * 0.3 * k * AMT;
	c = mix(src(uv + d), srcLod(cell + d, lodOf(0.02)), 0.35 * k);`)],
		"pixel-sort": ["Pixel Sort", "stretch smear melt lines", fx(`float col = floor(uv.x * 220.0), l = 0.0, at = uv.y;
	float len = (0.12 + 0.35 * hash(col)) * AMT * (0.7 + 0.3 * sin(TIME * 2.0 + col));
	for (int i = 0; i < 18; i++) {
		float y = uv.y + float(i) / 18.0 * len, v = luma(srcLod(vec2(uv.x, y), 1.0));
		if (v > l && v > 0.45) { l = v; at = y; }
	}
	c = l > 0.45 ? mix(c, src(vec2((col + 0.5) / 220.0, at)), 0.9) : c;`)],
		"pixel-sort-side": ["Pixel Drag", "stretch smear horizontal lines", fx(`float row = floor(uv.y * 160.0), l = 0.0, at = uv.x;
	float len = (0.08 + 0.3 * hash(row)) * AMT * (0.7 + 0.3 * sin(TIME * 2.0 + row));
	for (int i = 0; i < 18; i++) {
		float x = uv.x - float(i) / 18.0 * len, v = luma(srcLod(vec2(x, uv.y), 1.0));
		if (v > l && v > 0.45) { l = v; at = x; }
	}
	c = l > 0.45 ? mix(c, src(vec2(at, (row + 0.5) / 160.0)), 0.9) : c;`)],
		"pixel-stretch": ["Edge Stretch", "pixels pull line streaks", fx(`float at = 0.5 + 0.28 * sin(TIME * 1.4);
	c = uv.x > at ? mix(src(vec2(at, uv.y)), c, 0.12) : c;`), 2.4],
		"pixel-glitch": ["Pixel Glitch", "mosaic corrupt blocks random", fx(`float n = floor(TIME * 8.0);
	vec2 big = floor(uv * vec2(8.0, 5.0)), g = vec2(aspect(), 1.0) * 24.0;
	c = hash(big + n) < 0.35 * AMT ? srcLod((floor(uv * g) + 0.5) / g, lodOf(0.02)) : c;`)],
		"scan-tear": ["Scan Tear", "vertical roll hold sync", fx(`float y = uv.y + easeInOut(fract(TIME * 0.6));
	c = rgb(vec2(uv.x + sin(uv.y * 8.0 + TIME * 20.0) * 0.01, fract(y)), vec2(0.01, 0.0) * AMT);
	c *= smoothstep(0.0, 0.03, min(fract(y), 1.0 - fract(y)));`), 0.8],
		"cyber-scan": ["Cyber Scan", "hologram line sweep tech", fx(`float y = 1.1 - fract(TIME * 0.5) * 1.2, d = uv.y - y;
	vec3 g = ${color("#20f0ff")};
	c = mix(c, g * edge(uv, 0.003) * 2.0 + c * 0.35, smoothstep(0.35, 0.0, d) * step(0.0, d));
	c += g * (0.005 / (abs(d) + 0.004));`), 1.0],
		"hologram": ["Hologram", "blue projection scifi lines", fx(`float f = 0.85 + 0.15 * hash(floor(TIME * 18.0)), jump = step(0.94, hash(floor(TIME * 7.0))) * 0.03;
	float l = luma(src(uv + vec2(jump * sin(uv.y * 40.0), 0.0)));
	c = keep(${color("#3fd8ff")} * (l * 1.25 + edge(uv, 0.003) * 0.8) * f * (0.75 + 0.25 * sin(uv.y * 500.0 - TIME * 20.0)));
	c += ${color("#3fd8ff")} * smoothstep(0.03, 0.0, abs(fract(uv.y - TIME * 0.3) - 0.5)) * 0.15;`)],
		"matrix": ["Code Rain", "matrix green hacker letters", fx(`vec2 g = floor(vec2(aspect() * 34.0, 20.0) / SIZE), cell = floor(uv * g), v = fract(uv * g);
	float s = 0.4 + hash(cell.x) * 1.1, y = fract(cell.y / g.y * 0.8 + TIME * s * 0.6 + hash(cell.x + 7.0)), k = pow(1.0 - y, 4.0);
	int code = 33 + int(hash(cell + floor(TIME * 6.0 * s)) * 90.0);
	float ink = letter(vec2(v.x * LETTER, v.y), 1, code);
	c = c * 0.45 + ${color("#2bff5e")} * ink * (k * 1.5 + 0.06) + ink * step(y, 0.04) * 0.7;`)],
		"hacker": ["Hacked", "terminal warning green", fx(`float n = floor(TIME * 12.0), row = floor(uv.y * 24.0);
	c = rgb(uv + vec2((hash(vec2(row, n)) - 0.5) * 0.06 * step(0.85, hash(vec2(row, n + 1.0))), 0.0), vec2(0.006, 0.0));
	c = keep(vec3(0.1, 1.0, 0.35) * luma(c) * 1.2 * (0.85 + 0.15 * sin(uv.y * 700.0)));
	${text("ACCESS GRANTED", { x: 0.5, y: 0.12, size: 0.09, align: "center", tint: "#59ff85", strength: "step(0.35, fract(TIME * 1.5))" })}`)],
		"error-windows": ["Error Windows", "popup crash computer retro", fx(`float n = min(floor(TIME * 5.0), 9.0);
	for (float i = 0.0; i < 10.0; i++) {
		if (i > n) break;
		vec2 at = vec2((hash(i + 2.0) - 0.5) * aspect() * 0.75, (hash(i + 5.0) - 0.5) * 0.75), v = q - at, b = vec2(0.19, 0.1) * ui() * SIZE;
		if (box(v, b) > 0.0) continue;
		c = vec3(0.78);
		if (v.y > b.y * 0.62) c = mix(vec3(0.0, 0.05, 0.55), vec3(0.1, 0.5, 0.85), v.x / b.x * 0.5 + 0.5);
		c = mix(c, vec3(0.9, 0.1, 0.1), fill(length(v - vec2(-b.x * 0.65, -b.y * 0.1)) - b.y * 0.35));
		vec2 w = (v - vec2(-b.x * 0.35, -b.y * 0.1)) / (b.y * 0.55) + vec2(0.0, 0.5);
		c = mix(c, vec3(0.05), letter(w, 6, int[6](69, 82, 82, 79, 82, 33)[clamp(int(floor(w.x / LETTER)), 0, 5)]));
		c *= 1.0 - stroke(box(v, b), 0.004) * 0.6;
	}`), 1.6],
		"color-dropout": ["Channel Loss", "missing color flicker signal", fx(`float n = mod(floor(TIME * 7.0), 4.0);
	c = n < 1.0 ? c : n < 2.0 ? c * vec3(1.2, 0.1, 0.3) : n < 3.0 ? c * vec3(0.1, 1.2, 0.5) : c * vec3(0.2, 0.3, 1.4);`)],
		"mirror-glitch": ["Mirror Glitch", "flip jump slices error", fx(`float n = floor(TIME * 9.0), row = floor(uv.y * 6.0);
	vec2 v = hash(vec2(row, n)) > 0.7 ? vec2(1.0 - uv.x, uv.y) + vec2(0.06, 0.0) : uv;
	c = rgb(v, vec2(0.01 * AMT, 0.0));`)],
		"slice-shift": ["Slice Shift", "bands offset diagonal cut", fx(`float i = floor((q.y + q.x * 0.35) * 7.0);
	float k = sin(TIME * 3.0 + i * 2.4);
	c = rgb(uv + vec2(k * k * k * 0.12 * AMT, 0.0), vec2(0.006, 0.0));`)],
		"broken-lcd": ["Broken Screen", "lcd crack lines display", fx(`vec3 s = shards(q * 2.4 + 3.0);
	c = src(uv + (vec2(hash(s.xy), hash(s.xy + 3.0)) - 0.5) * 0.05 * AMT);
	float line = step(0.975, hash(floor(uv.x * 240.0)));
	c = mix(c, rainbow(hash(floor(uv.x * 240.0) + 5.0)), line * 0.85);
	c = mix(c, vec3(0.02), smoothstep(0.02, 0.004, s.z) * 0.9);
	c = mix(c, vec3(0.0), smoothstep(0.17, 0.12, length(q - vec2(aspect() * 0.36, 0.3)) + fbm(q * 9.0) * 0.12));`)],
		"electric-static": ["Electric Shock", "bolts static shake zap", fx(`float n = floor(TIME * 14.0), on = step(0.4, hash(n));
	c = rgb(uv + jolt(TIME, 14.0) * 0.03 * on * AMT, vec2(0.012 * on, 0.0));
	float b = bolt(turn(1.2) * q + vec2((hash(n) - 0.5) * 0.8, 0.0), n) + bolt(turn(-1.0) * q + vec2((hash(n + 2.0) - 0.5) * 0.8, 0.0), n + 5.0);
	c = screen(c, ${color("#6fb4ff")} * min(b, 2.0) * on);`)],
		"smear-frame": ["Data Smear", "corrupt drag trails hold", fx(`float n = floor(TIME * 2.5), k = fract(TIME * 2.5);
	vec2 d = (vec2(hash(n), hash(n + 4.0)) - 0.5) * 0.35 * k * AMT;
	float m = smoothstep(0.45, 0.55, noise(q * 5.0 + n * 9.0));
	c = mix(c, streak(uv - d * 0.5, d), m);`), 1.1],
		"crosshatch-noise": ["Signal Grid", "interference moire pattern", fx(`float a = sin(length(q - vec2(0.2, 0.1)) * 260.0 - TIME * 6.0), b = sin(length(q + vec2(0.15, 0.2)) * 250.0 + TIME * 5.0);
	c = c * (0.85 + 0.3 * a * b * AMT) + rainbow(a * b * 0.3) * 0.06 * AMT;`)],
		"vertical-hold": ["Jitter Frames", "jump hold film slip", fx(`float n = floor(TIME * 9.0), y = step(0.5, hash(n)) * (hash(n + 2.0) - 0.5) * 0.35 * AMT;
	c = rgb(vec2(uv.x, fract(uv.y + y)), vec2(0.006, 0.0));
	c *= step(0.012, fract(uv.y + y));`), 0.5],
	},
});
