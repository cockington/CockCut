import { color, fx } from "../builders";
import { defineEffects } from "../define";

export const PARTY_EFFECTS = defineEffects({
	category: "party",
	entries: {
		"flash-white": ["White Flash", "strobe blink beat", fx(`c = mix(c, vec3(1.0), hit(TIME, 2.0) * 0.9 * min(1.1, AMT));`), 0.06],
		"flash-black": ["Black Flash", "strobe blink beat", fx(`c *= 1.0 - hit(TIME, 2.0) * min(1.0, AMT);`), 0.08],
		"strobe": ["Strobe", "club fast flicker light", fx(`c = mod(floor(TIME * 12.0), 2.0) < 1.0 ? c * 1.5 + 0.12 : c * 0.18;`)],
		"strobe-color": ["Color Strobe", "club flicker rainbow disco", fx(`float n = floor(TIME * 8.0);
	c = mix(c, luma(c) * hsv(hash(n), 0.85, 1.7) + hsv(hash(n), 0.8, 0.12), 0.85);`)],
		"strobe-negative": ["Negative Strobe", "invert flicker", fx(`c = mod(floor(TIME * 8.0), 2.0) < 1.0 ? negative(c) : c;`), 1.3],
		"strobe-mono": ["Mono Flicker", "black white strobe", fx(`float n = mod(floor(TIME * 10.0), 3.0);
	c = n < 1.0 ? c : n < 2.0 ? vec3(luma(c)) * 1.35 : negative(vec3(luma(c)));`), 1.15],
		"disco-lights": ["Disco Lights", "club beams party moving", fx(`vec3 sum = vec3(0.0);
	for (float i = 0.0; i < 5.0; i++) {
		vec2 at = vec2((i - 2.0) * 0.22 * aspect(), 0.62);
		float a = sin(TIME * (1.1 + i * 0.23) + i * 1.9) * 0.65;
		vec2 d = turn(a) * (q - at);
		float w = 0.02 - d.y * 0.2;
		sum += hsv(i * 0.21 + TIME * 0.12, 0.85, 1.0) * smoothstep(w, w * 0.25, abs(d.x)) * step(d.y, 0.0) * exp(d.y * 0.9);
	}
	c = screen(c * 0.72, sum * 0.6 * AMT);`)],
		"disco-ball": ["Disco Ball", "mirror dots spinning party", fx(`vec3 sum = vec3(0.0);
	for (float i = 0.0; i < 3.0; i++) {
		vec2 v = turn(TIME * (0.12 + i * 0.05)) * (q + vec2(0.0, 0.3)) * (5.0 + i * 2.5), id = floor(v), g = fract(v) - 0.5;
		float h = hash(id + i * 17.0);
		sum += step(0.45, h) * hsv(h * 7.0, 0.55, 1.0) * smoothstep(0.22, 0.08, length(g * vec2(1.0, 1.4))) * (0.4 + 0.6 * sin(TIME * 4.0 + h * 40.0));
	}
	c = screen(c * 0.75, clamp(sum, 0.0, 1.0) * 0.8 * AMT);`)],
		"ktv": ["Karaoke Lights", "ktv club neon wash", fx(`vec3 a = hsv(TIME * 0.18, 0.9, 1.0), b = hsv(TIME * 0.18 + 0.4, 0.9, 1.0);
	vec3 w = mix(a, b, smoothstep(0.1, 0.9, uv.x + 0.25 * sin(TIME * 1.6 + uv.y * 3.0)));
	c = mix(c, screen(c * 0.7, w * 0.55) * mix(vec3(1.0), w, 0.35), min(1.0, 0.9 * AMT));`)],
		"club-wash": ["Club Wash", "red blue light sides", fx(`float s = sin(TIME * 3.0);
	vec3 w = ${color("#ff1a55")} * smoothstep(1.0, 0.0, uv.x + s * 0.2) + ${color("#1a5cff")} * smoothstep(0.0, 1.0, uv.x + s * 0.2);
	c = mix(c, (c * 1.2 + 0.1) * w * 1.35, 0.8);`)],
		"police": ["Siren", "police red blue alarm", fx(`float s = step(0.5, fract(TIME * 1.8)), b = step(0.4, fract(TIME * 14.0));
	vec3 red = vec3(1.0, 0.08, 0.1) * smoothstep(0.75, 0.0, uv.x) * s, blue = vec3(0.1, 0.25, 1.0) * smoothstep(0.25, 1.0, uv.x) * (1.0 - s);
	c = screen(c * 0.75, (red + blue) * b * 0.85 * AMT);`), 1.05],
		"neon-swing": ["Neon Swing", "afterimage rgb sway", fx(`float a = sin(TIME * 4.0) * 0.035 * AMT;
	c = vec3(src(uv + vec2(a, 0.0)).r, src(uv + vec2(-a * 0.5, a * 0.6)).g, src(uv + vec2(-a, -a * 0.5)).b) * 1.12;`)],
		"soul-out": ["Soul Out", "ghost leave zoom beat", fx(`float k = fract(TIME * 1.1);
	c = mix(c, src(scaled(uv, 1.0 + k * 0.7 * AMT)), 0.55 * (1.0 - k));`), 0.35],
		"soul-color": ["Rainbow Soul", "ghost zoom beat color", fx(`float k = fract(TIME * 1.1);
	for (float i = 0.0; i < 4.0; i++) {
		vec3 g = src(scaled(uv, 1.0 + k * (0.2 + i * 0.16) * AMT));
		c = screen(c, luma(g) * hsv(i * 0.24 + TIME * 0.2, 0.85, 1.0) * 0.4 * (1.0 - k));
	}`), 0.4],
		"echo-zoom": ["Echo Zoom", "repeat tunnel layers", fx(`float k = 0.5 + 0.5 * sin(TIME * 4.0);
	for (float i = 1.0; i < 6.0; i++) c = max(c, src(scaled(uv, 1.0 + i * 0.07 * k * AMT)) * (1.0 - i * 0.15));`), 0.4],
		"shock-rings": ["Shockwave", "ring ripple beat blast", fx(`float k = fract(TIME * 1.2), r = length(q), d = r - k * 1.1;
	vec2 push = normalize(q + 1e-4) * exp(-d * d * 160.0) * 0.09 * AMT * (1.0 - k);
	c = prism(unsq(q - push), push * 0.35) + exp(-d * d * 300.0) * 0.25 * (1.0 - k);`), 0.25],
		"beat-rgb": ["RGB Beat", "chromatic pulse music", fx(`float k = hit(TIME, 2.0) * AMT;
	c = prism(scaled(uv, 1.0 + 0.1 * k), vec2(0.045 * k, 0.0));`), 0.07],
		"beat-negative": ["Negative Beat", "invert pulse zoom music", fx(`float k = hit(TIME, 2.0);
	c = src(scaled(uv, 1.0 + 0.15 * k));
	c = k > 0.45 ? negative(c) : c;`), 0.07],
		"beat-cut": ["Beat Shots", "jump crop cut music", fx(`float n = floor(TIME * 3.0);
	float s = 1.0 + hash(n) * 0.9 * AMT;
	vec2 at = (vec2(hash(n + 3.0), hash(n + 8.0)) - 0.5) * (1.0 - 1.0 / s);
	c = src(scaled(uv, s * (1.0 + 0.06 * hit(TIME, 3.0))) + at);`)],
		"beat-tint": ["Color Beat", "jump hue cut music", fx(`float n = floor(TIME * 3.0);
	c = keep(duotone(c, hsv(hash(n), 0.9, 0.22), hsv(hash(n) + 0.35, 0.55, 1.0)) + hit(TIME, 3.0) * 0.25);`)],
		"split-flash": ["Half Flash", "side strobe beat", fx(`float n = floor(TIME * 5.0), s = mod(n, 2.0) < 1.0 ? step(uv.x, 0.5) : step(0.5, uv.x);
	c = mix(c, c * 1.5 + 0.3, s * hit(TIME, 5.0));`), 0.02],
		"cross-flash": ["Cross Flash", "x strobe burst light", fx(`float k = hit(TIME, 1.8), d = min(abs(q.x - q.y), abs(q.x + q.y));
	c = screen(c * (1.0 - 0.4 * k), vec3(1.0, 0.95, 0.85) * k * 0.05 / (d + 0.03));`), 0.1],
		"stage-smoke": ["Stage Smoke", "concert fog colour light", fx(`float s = cloudy(q * 1.8 + vec2(TIME * 0.25, -TIME * 0.12)) * smoothstep(1.0, 0.0, uv.y);
	c = screen(c * 0.85, mix(${color("#a02bff")}, ${color("#ff2b86")}, uv.x) * s * 0.9 * AMT);`)],
		"laser-show": ["Laser Show", "beams club green lines", fx(`float sum = 0.0;
	for (float i = 0.0; i < 8.0; i++) {
		float side = mod(i, 2.0) * 2.0 - 1.0, a = -0.7 + sin(TIME * 1.3 + i) * 0.5;
		vec2 dir = vec2(-side * cos(a), sin(a)), d = q - vec2(side * aspect() * 0.5, 0.5);
		sum += 0.0022 / (abs(d.x * dir.y - d.y * dir.x) + 0.0018) * step(0.0, dot(d, dir));
	}
	c = screen(c * 0.75, ${color("#2bff62")} * min(sum, 1.4) * AMT);`)],
		"equalizer": ["Equalizer", "music bars sound spectrum", fx(`float n = 28.0, i = floor(uv.x * n), h = 0.05 + 0.38 * SIZE * pow(noise(vec2(i * 1.7, TIME * 5.0)), 1.6);
	float on = step(uv.y, h) * step(0.12, fract(uv.x * n)) * step(0.25, fract(uv.y * 44.0));
	c = mix(c, mix(${color("#19e3ff")}, ${color("#ff2fa8")}, uv.y / 0.35), on * 0.9);`)],
		"sound-wave": ["Sound Wave", "music line audio pulse", fx(`float e = exp(-pow((uv.x - 0.5) * 3.2, 2.0)), g = 0.0;
	for (float i = 0.0; i < 3.0; i++) {
		float y = sin(uv.x * (30.0 + i * 17.0) + TIME * (9.0 - i * 4.0)) * e * 0.13 * SIZE * (0.5 + noise(vec2(TIME * 4.0, i)));
		g += 0.003 / (abs(q.y - y) + 0.002);
	}
	c = screen(c * 0.85, ${color("#38d8ff")} * g);`)],
		"party-flicker": ["Party Flicker", "random crop color beat cut", fx(`float n = floor(TIME * 7.0), h = hash(n);
	vec2 v = scaled(uv, 1.0 + 0.3 * h);
	c = h < 0.25 ? negative(src(v)) : h < 0.5 ? vec3(luma(src(v))) * 1.3 : h < 0.75 ? rgb(v, vec2(0.03, 0.0)) : posterize(src(v), 3.0);`)],
		"speed-lines": ["Speed Rush", "fast lines tunnel race", fx(`float a = atan(q.y, q.x), n = floor(a * 34.0), m = floor(TIME * 14.0), r = length(q);
	float w = step(0.62, hash(vec2(n, m))) * smoothstep(0.28, 0.75, r + hash(vec2(n, m + 2.0)) * 0.2);
	c = mix(zoomed(uv, vec2(0.5), 0.12 * AMT), vec3(1.0), w * 0.65);`)],
		"glow-swirl": ["Light Ring", "neon circle spinning beat", fx(`float a = atan(q.y, q.x), r = length(q), sum = 0.0;
	for (float i = 0.0; i < 3.0; i++) sum += 0.006 / (abs(r - (0.3 + i * 0.035) * SIZE - 0.012 * sin(a * (4.0 + i) + TIME * (3.0 - i * 2.0))) + 0.004) * (0.35 + 0.65 * pow(0.5 + 0.5 * cos(a - TIME * (4.0 + i)), 2.0));
	c = screen(c * 0.9, mix(${color("#22e0ff")}, ${color("#ff37c7")}, 0.5 + 0.5 * sin(a + TIME)) * sum);`)],
		"bass-drop": ["Bass Drop", "shake zoom blur impact", fx(`float b = cycle(TIME, 1.5), k = exp(-b * 4.0) * AMT;
	vec2 v = scaled(uv, 1.0 + 0.18 * k) + jolt(TIME, 30.0) * 0.05 * k;
	c = prism(v, vec2(0.03 * k)) + zoomed(v, vec2(0.5), 0.5 * k) * 0.35 * k;`), 0.12],
		"rainbow-cycle": ["Rainbow Cycle", "hue disco wash", fx(`vec3 w = hsv(uv.x * 0.5 + uv.y * 0.3 - TIME * 0.35, 0.75, 1.0);
	c = mix(c, overlay(c, w), 0.85);`)],
		"blackout": ["Blackout Cuts", "dark jump flicker", fx(`float n = floor(TIME * 6.0);
	c *= step(0.35, hash(n)) * (0.8 + 0.5 * hit(TIME, 6.0));`), 0.9],
		"heat-beat": ["Thermal Beat", "heat pulse music color", fx(`float k = smoothstep(0.1, 0.6, hit(TIME, 1.5));
	c = mix(c, keep(heatmap(luma(c))), k);`), 0.05],
		"jackpot": ["Jackpot Spin", "slot roll reel win", fx(`float i = floor(uv.x * 3.0), k = easeOut(ramp(0.0, 0.9 + i * 0.45, mod(TIME, 3.0)));
	float v = (1.0 - k) * (5.0 + i * 2.0);
	c = streak(vec2(uv.x, fract(uv.y + v)), vec2(0.0, 0.25 * (1.0 - k)));
	c *= smoothstep(0.0, 0.03, min(fract(uv.x * 3.0), 1.0 - fract(uv.x * 3.0)));`), 0.5],
	},
});
