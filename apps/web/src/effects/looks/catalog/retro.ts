import { clock, color, fx, solid, text } from "../builders";
import { defineEffects } from "../define";

/** A tape picture: soft colour, sharp noise and a wobble. */
const tape = (amount: string) => `float wob = (noise(vec2(uv.y * 40.0, TIME * 9.0)) - 0.5) * 0.006 * ${amount};
	float y = luma(rgb(uv + vec2(wob, 0.0), vec2(0.0015, 0.0)));
	vec3 chroma = haze(uv + vec2(wob + 0.006 * ${amount}, 0.0), 0.012);
	c = y + (chroma - luma(chroma)) * 1.25;
	c += grain(uv, TIME) * 0.16 * ${amount};`;

/** The noisy band that rolls over a badly tracked tape. */
const TRACKING = `float b = fract(TIME * 0.22), d = abs(uv.y - b), w = smoothstep(0.06, 0.0, d);
	c = mix(c, src(uv + vec2((hash(vec2(floor(uv.y * 260.0), floor(TIME * 24.0))) - 0.5) * 0.12, 0.0)), w);
	c += step(0.93, hash(vec2(floor(uv.x * 90.0), floor(uv.y * 260.0) + floor(TIME * 24.0)))) * w * 0.7;`;

/** Dust, hairs and scratches of a worn print. */
const SCRATCHES = `float n = floor(TIME * 12.0);
	for (float i = 0.0; i < 3.0; i++) c += step(abs(uv.x - hash(n + i * 7.0) - 0.004 * sin(uv.y * 9.0 + i)), 0.0007) * step(0.55, hash(n + i)) * 0.45;
	for (float i = 0.0; i < 5.0; i++) {
		vec2 at = sq(vec2(hash(n * 1.3 + i), hash(n * 1.7 + i + 9.0)));
		c = mix(c, vec3(step(0.5, hash(i + n)) * 0.95), smoothstep(0.006, 0.003, length((q - at) * vec2(1.0, 0.4 + hash(i) * 1.5)) - 0.004 * hash(i + n)) * 0.8);
	}`;

/** The flicker and jump of a film running through a projector. */
const PROJECTOR = `float flick = 0.92 + 0.1 * noise(vec2(TIME * 14.0, 2.0));
	vec2 v = uv + jolt(TIME, 12.0) * vec2(0.002, 0.006);
	c = src(v) * flick;`;

export const RETRO_EFFECTS = defineEffects({
	category: "retro",
	entries: {
		"vhs-fx": ["VHS", "tape retro 90s video", fx(`${tape("AMT")}
	${TRACKING}
	c = grade(c, 0.95, 0.92, 0.03);`)],
		"vhs-play": ["VHS Play", "tape retro vcr 80s camcorder", fx(`${tape("AMT")}
	${TRACKING}
	${text("PLAY", { x: 0.07, y: 0.89, size: 0.09 })}
	vec2 p = (q - spot(0.07, 0.89)) / ui() - vec2(0.245, 0.0);
	${solid({ distance: "max(abs(p.y) - (0.055 - p.x) * 0.58, -p.x)" })}
	${clock({ x: 0.07, y: 0.1, size: 0.08, to: 8 })}
	${text("SP", { x: 0.93, y: 0.1, size: 0.08, align: "right" })}`)],
		"vhs-rewind": ["Rewind", "tape back fast vcr", fx(`float b = fract(uv.y * 1.6 + TIME * 1.8), w = smoothstep(0.35, 0.5, b) * smoothstep(0.65, 0.5, b);
	c = rgb(uv + vec2((hash(vec2(floor(uv.y * 200.0), floor(TIME * 24.0))) - 0.5) * 0.2 * w + sin(uv.y * 30.0 + TIME * 40.0) * 0.004, 0.0), vec2(0.008, 0.0));
	c = mix(c, vec3(hash(floor(uv * vec2(160.0, 300.0)) + floor(TIME * 24.0))), w * 0.6);
	c = grade(c, 0.7, 0.95, 0.04);
	${text("<< REW", { x: 0.07, y: 0.89, size: 0.09 })}`)],
		"vhs-mono": ["B&W VHS", "tape black white retro", fx(`${tape("AMT")}
	${TRACKING}
	c = vec3(luma(c)) * 1.08;`)],
		"vhs-damaged": ["Damaged Tape", "broken vhs corrupt retro", fx(`float n = floor(TIME * 10.0), k = 0.3 + 0.7 * step(0.4, noise(vec2(TIME * 2.0, 4.0)));
	uv.x += (noise(vec2(uv.y * 12.0, n)) - 0.5) * 0.12 * k * AMT;
	${tape("2.2")}
	${TRACKING}
	c = mix(c, vec3(0.1, 0.1, 0.9), step(0.93, noise(vec2(uv.y * 18.0, n))) * 0.6);
	c = grade(c, 1.2, 1.1, 0.0);`)],
		"betamax": ["Betamax", "tape soft 80s video warm", fx(`${tape("0.7 * AMT")}
	c = grade(mix(c, haze(uv, 0.008), 0.4), 1.15, 0.9, 0.05) * vec3(1.05, 1.0, 0.92);
	c *= 0.96 + 0.04 * sin(uv.y * 800.0);`)],
		"dv-cam": ["DV Camera", "digital 2000s camcorder home", fx(`vec2 n = vec2(720.0, 480.0);
	c = src((floor(uv * n) + 0.5) / n);
	c += (c - haze(uv, 0.005)) * 0.9 * AMT;
	c = grade(c, 1.1, 1.06, 0.015) * vec3(0.98, 1.0, 1.04) + grain(uv, TIME) * 0.07;
	${clock({ x: 0.93, y: 0.9, size: 0.07, align: "right" })}
	${text("DV", { x: 0.07, y: 0.9, size: 0.07 })}`)],
		"ccd": ["CCD", "y2k digital camera flash 2000s", fx(`vec3 g = bloom(uv, 0.06, 0.65);
	c = c + (c - haze(uv, 0.004)) * 0.8;
	c = grade(c, 0.95, 1.1, 0.02) * vec3(0.95, 1.02, 1.06) + g * 0.35 * AMT;
	c = c + grain(uv, TIME) * 0.08 * (1.2 - luma(c));
	${text("2004 08 16", { x: 0.94, y: 0.1, size: 0.08, align: "right", tint: "#ffa13d" })}`)],
		"old-phone": ["Flip Phone", "low quality 2000s pixel camera", fx(`vec2 n = floor(vec2(aspect(), 1.0) * 150.0 / SIZE);
	c = srcLod((floor(uv * n) + 0.5) / n, lodOf(0.003));
	c = keep(grade(posterize(c + (hash(floor(uv * n)) - 0.5) * 0.06, 14.0), 0.85, 1.12, 0.02) * vec3(0.96, 1.03, 0.97));`)],
		"low-bitrate": ["Low Quality", "compressed blocks jpeg meme", fx(`vec2 n = floor(vec2(aspect(), 1.0) * 60.0);
	vec3 block = srcLod((floor(uv * n) + 0.5) / n, lodOf(0.012)), d = c - block;
	c = posterize(block + floor(d * 5.0 / AMT + 0.5) / 5.0 * AMT, 18.0);`)],
		"crt": ["CRT Screen", "tube tv curved scanlines", fx(`vec2 v = unsq(q * (1.0 + 0.13 * dot(q, q)) * 1.02);
	c = inside(v) ? prism(v, vec2(0.002, 0.0)) : vec3(0.0);
	float x = fract(v.x * aspect() * 240.0);
	c *= 0.8 + 0.5 * vec3(step(x, 0.34), step(abs(x - 0.5), 0.17), step(0.66, x));
	c *= 0.88 + 0.16 * sin(v.y * 240.0 * 2.0 * PI);
	c = (c + bloom(v, 0.03, 0.5) * 0.35) * (1.0 - 0.8 * pow(length(v - 0.5) * 1.35, 4.0)) * (0.97 + 0.03 * sin(TIME * 60.0));`)],
		"tv-texture": ["TV Lines", "scanlines interlaced screen", fx(`c *= 1.0 + (sin(uv.y * 300.0 / SIZE * PI) * 0.22 + sin((uv.y + TIME * 0.12) * 9.0) * 0.05) * AMT;`)],
		"old-tv": ["Old TV", "black white static antenna rounded", fx(`vec2 v = unsq(q * (1.0 + 0.2 * dot(q, q)) * 1.04);
	float roll = smoothstep(0.1, 0.0, abs(fract(v.y + TIME * 0.2) - 0.5));
	c = vec3(luma(src(v + vec2(roll * 0.02 * sin(v.y * 90.0), 0.0)))) * 1.1;
	c = mix(c, vec3(hash(floor(q * 420.0) + floor(TIME * 24.0))), 0.14 + roll * 0.25);
	c *= (0.88 + 0.12 * sin(v.y * 900.0)) * fill(roundBox(q, vec2(aspect(), 1.0) * 0.485, 0.1));`)],
		"tv-static": ["TV Static", "snow noise white channel", fx(`c = mix(c, vec3(hash(floor(q * 420.0) + floor(TIME * 24.0) * 3.7)), min(1.0, 0.45 * AMT));
	c *= 0.92 + 0.08 * sin(uv.y * 900.0);`)],
		"color-bars": ["Color Bars", "test card tv off air smpte", fx(`float t = fract(TIME * 0.45), on = smoothstep(0.35, 0.4, t) * smoothstep(0.8, 0.75, t), i = floor(uv.x * 7.0);
	vec3 b = vec3(step(mod(i, 4.0), 1.5), step(i, 3.5), step(mod(i, 2.0), 0.5)) * 0.76;
	b = uv.y < 0.25 ? vec3(uv.x) : b;
	c = mix(c, b + grain(uv, TIME) * 0.12, on);`)],
		"film-old": ["Old Movie", "film scratches sepia 1920", fx(`${PROJECTOR}
	c = keep(duotone(c, vec3(0.07, 0.04, 0.02), vec3(0.98, 0.9, 0.74)));
	${SCRATCHES}
	c += grain(uv, TIME) * 0.2;
	c *= 1.0 - vignette(uv) * 0.75;`)],
		"film-silent": ["Silent Film", "black white chaplin scratches", fx(`${PROJECTOR}
	c = grade(vec3(luma(c)), 1.0, 1.35, 0.03);
	${SCRATCHES}
	c += grain(uv, TIME) * 0.22;
	c *= 1.0 - vignette(uv) * 0.85;`)],
		"film-grain": ["Film Grain", "analog texture noise", fx(`c += grain(uv, TIME) * 0.22 * AMT * (1.15 - luma(c));`)],
		"film-grain-color": ["Color Grain", "noise chroma iso high", fx(`vec3 n = vec3(grain(uv, TIME), grain(uv + 0.31, TIME), grain(uv + 0.67, TIME));
	c += n * 0.28 * AMT * (1.15 - luma(c));`)],
		"film-8mm": ["Super 8", "film home movie 70s warm", fx(`${PROJECTOR}
	c = mix(c, haze(v, 0.005), 0.6);
	c = grade(c, 1.15, 1.1, 0.03) * vec3(1.1, 1.0, 0.82) + vec3(0.04, 0.015, 0.0);
	${SCRATCHES}
	c += grain(uv, TIME) * 0.18 + ${color("#ff6a1f")} * pow(max(0.0, 1.0 - uv.x * 1.9), 2.0) * 0.5 * noise(vec2(TIME * 1.6, uv.y));
	c *= fill(roundBox(q, vec2(aspect(), 1.0) * 0.47, 0.05));`)],
		"film-16mm": ["16mm Film", "cinema grain soft indie", fx(`${PROJECTOR}
	c = grade(mix(c, haze(v, 0.004), 0.5), 0.92, 1.12, 0.02) * vec3(1.04, 1.0, 0.92);
	c += bloom(v, 0.05, 0.7) * vec3(1.0, 0.35, 0.15) * 0.4 + grain(uv, TIME) * 0.15;`)],
		"film-slide": ["Film Slip", "projector stuck frame roll", fx(`float k = cycle(TIME, 1.3), y = uv.y + easeInOut(ramp(0.7, 1.0, k));
	float bar = min(fract(y), 1.0 - fract(y));
	c = streak(vec2(uv.x, fract(y)), vec2(0.0, 0.15 * step(0.7, k))) * smoothstep(0.015, 0.025, bar) * (0.9 + 0.1 * hash(floor(TIME * 12.0)));
	c = grade(c, 0.85, 1.1, 0.02) * vec3(1.06, 1.0, 0.88);`), 1.12],
		"film-burning": ["Film Burn", "projector melt fire reel", fx(`float g = smoothstep(0.4, 2.4, mod(TIME, 3.2)), n = cloudy(q * 2.6 + 4.0) + length(q) * 0.25, d = n - g * 1.2;
	c = mix(c, vec3(0.25, 0.08, 0.02), smoothstep(0.22, 0.05, d) * step(0.01, g));
	c += ${color("#ff8a20")} * smoothstep(0.1, 0.02, abs(d - 0.04)) * step(0.01, g);
	c = d < 0.0 && g > 0.01 ? vec3(1.0, 0.96, 0.85) : c;`), 1.3],
		"film-develop": ["Film Develop", "polaroid appear chemical fade", fx(`float k = smoothstep(0.0, 2.6, TIME + (cloudy(q * 2.0) - 0.5) * 0.8);
	c = mix(vec3(0.82, 0.8, 0.72), mix(vec3(luma(c)) * vec3(1.0, 0.95, 0.85) + 0.18 * (1.0 - k), c, k), smoothstep(0.0, 0.55, k));`), 1.0],
		"halation": ["Halation", "film red glow highlights cinestill", fx(`c = screen(c, bloom(uv, 0.06 * SIZE, 0.55) * ${color("#ff3a1a")} * 0.95);`)],
		"seventies": ["70s", "retro warm faded vintage", fx(`c = grade(c, 0.85, 0.9, 0.06) * vec3(1.14, 1.0, 0.74) + vec3(0.05, 0.02, 0.0);
	c = mix(c, haze(uv, 0.02), 0.2) + grain(uv, TIME) * 0.13;
	c *= 1.0 - vignette(uv) * 0.45;`)],
		"nineties": ["90s Picture", "retro soft video blue tape", fx(`c = mix(c, haze(uv, 0.006), 0.5);
	c = grade(c, 1.2, 1.05, 0.03) * vec3(0.96, 1.0, 1.08) + grain(uv, TIME) * 0.1;
	c = (c * 0.92 + 0.05) * (0.96 + 0.04 * sin(uv.y * 700.0));`)],
		"camcorder-1998": ["1998", "camcorder date home video", fx(`${tape("0.6")}
	c = grade(c, 1.1, 0.95, 0.04) * vec3(1.04, 1.0, 0.94);
	${text("PM 5:26", { x: 0.07, y: 0.2, size: 0.09 })}
	${text("OCT. 12 1998", { x: 0.07, y: 0.09, size: 0.09 })}`)],
		"game-boy": ["Handheld Game", "8bit green pixel dots", fx(`vec2 n = floor(vec2(aspect(), 1.0) * 110.0 / SIZE), g = floor(uv * n);
	float l = luma(srcLod((g + 0.5) / n, lodOf(0.004))) + (mod(g.x + g.y * 2.0, 4.0) / 4.0 - 0.375) * 0.16;
	float s = clamp(floor(l * 4.0), 0.0, 3.0);
	c = keep(s < 1.0 ? vec3(0.06, 0.22, 0.06) : s < 2.0 ? vec3(0.19, 0.38, 0.19) : s < 3.0 ? vec3(0.55, 0.67, 0.06) : vec3(0.61, 0.74, 0.06));
	c *= 0.93 + 0.07 * step(0.12, min(fract(uv.x * n.x), fract(uv.y * n.y)));`)],
		"8bit": ["8-Bit", "pixel art arcade game color", fx(`vec2 n = floor(vec2(aspect(), 1.0) * 80.0 / SIZE), g = floor(uv * n);
	vec3 s = srcLod((g + 0.5) / n, lodOf(0.006));
	c = keep(posterize(grade(s, 1.4, 1.1, 0.0) + (mod(g.x + g.y, 2.0) - 0.5) * 0.08, 4.0));`)],
		"ps-one": ["32-Bit Console", "ps1 ps2 wobble dither game", fx(`vec2 n = vec2(aspect(), 1.0) * 240.0, g = floor(uv * n);
	vec2 v = (g + 0.5) / n + vec2(sin(g.y * 0.06 + TIME * 2.0), cos(g.x * 0.05 + TIME * 2.0)) * 0.0022 * AMT;
	c = posterize(src(v) + (mod(g.x * 2.0 + g.y * 3.0, 4.0) / 4.0 - 0.4) * 0.08, 15.0);
	c = grade(c, 0.9, 1.1, -0.01);`)],
		"photocopy": ["Photocopy", "xerox black white print grunge", fx(`float l = luma(c), e = l - luma(haze(uv, 0.03));
	float v = smoothstep(0.36, 0.5, l * 0.75 + e * 2.2 + 0.12 + grain(uv, floor(TIME * 4.0)) * 0.35);
	c = keep(vec3(v * 0.93 + 0.04) - step(0.985, hash(floor(uv.x * 300.0))) * 0.12);`)],
		"risograph": ["Risograph", "print two color grain poster", fx(`float a = luma(src(uv + vec2(0.004, 0.0))), b = luma(src(uv - vec2(0.003, 0.004)));
	float g = hash(floor(uv * u_resolution / 2.0));
	c = keep(mix(${color("#ff4f5e")}, vec3(1.0, 0.97, 0.9), smoothstep(0.1, 0.75, a + (g - 0.5) * 0.5)) * mix(${color("#1d4ed8")}, vec3(1.0), smoothstep(0.05, 0.45, b + (g - 0.5) * 0.4)));`)],
		"cinema-scope": ["Classic Cinema", "letterbox teal film bars", fx(`c = grade(mix(c, haze(uv, 0.004), 0.3), 0.95, 1.12, 0.0);
	c = mix(c * vec3(0.88, 1.0, 1.08), c * vec3(1.1, 1.0, 0.88), smoothstep(0.25, 0.7, luma(c)));
	c = c + grain(uv, TIME) * 0.08;
	c *= step(abs(uv.y - 0.5), 0.5 * min(1.0, aspect() / 2.39));`)],
	},
});
