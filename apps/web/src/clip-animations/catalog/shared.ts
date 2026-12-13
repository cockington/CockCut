import { moving, reveal, shape } from "@/transitions/shaders/builders";
import { cut, enter, over, pieces, play, print } from "../looks";
import type { AnimationCatalog } from "./define";

/** Animations available both for opening and for closing a clip. */
export const SHARED_ANIMATIONS: AnimationCatalog = {
	basic: {
		fade: ["Fade", 0.5, over(`c = mix(from(uv), c, p);`)],
		"grey-veil": [
			"Grey Veil",
			1.53,
			over(
				`c = mix(c, vec3(0.5) + (grey(c) - 0.5) * 0.35, smoothstep(0.0, 0.9, r)); c = mix(from(uv), c, ramp(0.0, 0.25, p));`,
			),
		],
	},
	blur: {
		"blur-fade-ii": [
			"Blur Fade II",
			2,
			over(
				`c = mix(from(uv), soft(uv, 0.16 * r, 1.0), smoothstep(0.0, 0.7, p));`,
			),
		],
		"blur-fade": [
			"Blur Fade",
			2,
			enter(`q /= 1.0 + 0.15 * r; shown = p;`, {
				isFull: true,
				light: `c = soft(at, 0.07 * r, 1.0);`,
			}),
		],
		"blur-flash": [
			"Blur Flash",
			1,
			over(
				`c = soft(uv, 0.12 * r, 1.0) + pow(r, 2.0) * 0.9; c = mix(from(uv), c, ramp(0.0, 0.2, p));`,
			),
		],
		"horizontal-blur": ["Horizontal Blur", 0.5, cut("horizontal-blur", 0.4)],
		"rough-edge-blur": [
			"Rough-Edge Blur",
			1,
			over(`float edge = min(0.5 * aspect() - abs(q.x), 0.5 - abs(q.y)) + (fbm(q * 9.0) - 0.5) * 0.35;
	c = mix(soft(uv, 0.06 * r, 1.0), c, p);
	c = mix(from(uv), c, p >= 1.0 ? 1.0 : smoothstep(-0.02, 0.08, edge - r * 0.75 + 0.2 * p));`),
		],
	},
	camera: {
		rotate: [
			"Rotate",
			0.5,
			enter(`q = turn(2.0 * PI * r) * q / max(e, 0.001);`),
		],
		"out-of-body": [
			"Out of Body",
			1.5,
			over(
				`vec3 ghost = to(scaled(uv, 1.0 + 1.1 * p)); c = mix(c, ghost, 0.55 * r * ramp(0.0, 0.05, p)); c = mix(from(uv), c, ramp(0.0, 0.25, p));`,
			),
		],
		"strong-shake": [
			"Strong Shake",
			2,
			enter(
				`q = turn((noise(vec2(p * 22.0, 3.0)) - 0.5) * 0.4 * r) * q / (1.0 + 0.4 * r) + tremor(p * 30.0) * 0.5 * r;`,
				{ isFull: true, ease: "p" },
			),
		],
		"spin-around": [
			"Spin Around",
			0.8,
			enter(
				`q = turn(4.0 * PI * r) * q / (1.0 - 0.35 * sin(p * PI)); shown = ramp(0.0, 0.2, p);`,
				{ ease: "easeInOut(p)" },
			),
		],
	},
	distortion: {
		"vortex-spin": ["Vortex Spin", 0.5, cut("whirl", 0.5)],
		"skew-shake": [
			"Skew Shake",
			1,
			enter(`q.x += q.y * 0.7 * r * sin(p * 26.0); q /= 1.0 + 0.3 * r;`, {
				isFull: true,
				ease: "p",
			}),
		],
		"ice-cubes": ["Ice Cubes", 1.3, cut("glass-blocks", 0.4)],
		"water-stroke": ["Water Stroke", 0.8, cut("water-left", 0.3)],
		"slow-wave-twist": [
			"Slow Wave Twist",
			2,
			enter(
				`q.x += sin(q.y * 4.0 + p * 6.0) * 0.4 * r; q /= 1.0 + 0.2 * r; shown = ramp(0.0, 0.3, p);`,
				{ isFull: true, ease: "1.0 - pow(1.0 - p, 2.0)" },
			),
		],
		"rippled-oil-painting": [
			"Rippled Oil Painting",
			0.83,
			over(`vec2 v = uv;
	for (int n = 0; n < 4; n++) v += (vec2(noise(v * 14.0 + p), noise(v * 14.0 + 40.0)) - 0.5) * 0.05 * r;
	vec3 oil = to(v);
	c = mix(c, floor(oil * 7.0 + 0.5) / 7.0 * 1.1, smoothstep(0.0, 0.3, r));
	c = mix(from(uv), c, ramp(0.0, 0.3, p));`),
		],
		"vibrating-ripple": [
			"Vibrating Ripple",
			1.5,
			enter(
				`float l = length(q); q += normalize(q + 0.0001) * sin(l * 40.0 - p * 45.0) * 0.045 * r + tremor(p * 30.0) * 0.1 * r; shown = ramp(0.0, 0.1, p);`,
				{ isFull: true, ease: "p" },
			),
		],
	},
	effects: {
		"film-projection": ["Film Projection", 1, cut("retro-projector", 0.4)],
		"golden-sand": [
			"Golden Sand",
			2,
			play(
				reveal(
					"0.65 * (1.0 - uv.y) + 0.35 * hash(floor(uv * u_resolution / 2.0))",
					{
						width: 0.12,
						edge: `float grain = hash(floor(uv * u_resolution / 2.0) + floor(p * 20.0));
	c = mix(c, vec3(1.0, 0.78, 0.3) * (0.5 + 0.7 * grain), rim * 0.85);`,
					},
				),
			),
		],
		"magic-particles-i": ["Magic Particles I", 3, cut("particles")],
		"magic-particles-ii": [
			"Magic Particles II",
			3,
			play(
				reveal("0.55 * length(q) + 0.45 * hash(floor(q * 40.0))", {
					width: 0.1,
					edge: `vec2 g = fract(q * 40.0) - 0.5;
	c = mix(c, from(uv), rim * smoothstep(0.2, 0.45, length(g)));
	c = screen(c, vec3(0.6, 0.5, 1.0) * rim * smoothstep(0.45, 0.0, length(g)) * 1.5);`,
				}),
			),
		],
	},
	fun: {
		"bouncing-frame": [
			"Bouncing Frame",
			1,
			print(`q /= 1.0 - 0.45 * r - 0.06 * sin(p * 6.0 * PI) * r;`, {
				border: 0.03,
				ease: "p * p",
			}),
		],
		"newspaper-collage": [
			"Newspaper Collage",
			1.5,
			pieces(
				4,
				3,
				"hash(cell + 2.0)",
				`v = turn((hash(cell) - 0.5) * 2.0 * r) * v * (1.0 + 1.4 * r);`,
				{
					light: `c = mix(newsprint((cell + v + 0.5) / grid), c, smoothstep(0.75, 1.0, p));`,
				},
			),
		],
		"photo-spread": [
			"Photo Spread",
			1.04,
			play(
				moving(`float r = 1.0 - easeInOut(ramp(0.45, 1.0, p));
	if (p >= 1.0) return to(uv);
	vec3 c = from(uv);
	for (int n = 0; n < 6; n++) {
		float h = float(n), t = easeOut(ramp(h * 0.07, h * 0.07 + 0.25, p));
		vec2 home = n == 5 ? vec2(0.0) : vec2((mod(h, 3.0) - 1.0) * 0.55, n < 3 ? 0.24 : -0.24);
		vec2 v = turn((hash(h + 2.0) - 0.5) * 0.7 * r) * (q - home * r + vec2(0.0, 1.4) * (1.0 - t)) / (n == 5 ? mix(1.0, 0.4, r) : 0.38);
		float d = box(v, vec2(aspect(), 1.0) * 0.5);
		if (d < 0.0) c = to(unsq(v)); else if (d < 0.06) c = vec3(0.95);
	}
	return c;`),
			),
		],
	},
	glitch: {
		"tv-screen-sweep": ["TV Screen Sweep", 2, cut("crt-scan", 0.5)],
		"color-flash-shake": [
			"Color Flash Shake",
			1,
			enter(`q = q / (1.0 + 0.15 * r) + tremor(p * 25.0) * 0.2 * r;`, {
				isFull: true,
				ease: "p",
				light: `c = mix(c, grey(c) * rainbow(floor(p * 10.0) * 0.23) * 1.6, 0.85 * step(0.02, r) * r);`,
			}),
		],
		"glitch-shake": ["Glitch Shake", 1, cut("glitch", 0.5)],
		"glitch-ending": ["Glitch Ending", 2, cut("signal-glitch", 0.5)],
		mosaic: ["Mosaic", 1, cut("mosaic", 0.4)],
	},
	light: {
		"light-streaks": ["Light Streaks", 1, cut("lightflow-scan")],
		"kira-drift": ["Kira Drift", 2.267, cut("shimmer-blur", 0.4)],
		"dazzling-fade": ["Dazzling Fade", 2, cut("glare", 0.5)],
		"slow-white-flash": [
			"Slow White Flash",
			1.17,
			over(
				`c = mix(c, vec3(1.0), pow(r, 1.4)); c = mix(from(uv), c, ramp(0.0, 0.12, p));`,
			),
		],
	},
	mask: {
		"folding-fan": [
			"Folding Fan",
			1.06,
			play(
				reveal("atan(q.y + 0.52, q.x) / PI", {
					width: 0.015,
					edge: `c = mix(c, c * (0.7 + 0.3 * cos(f * PI * 28.0)), (1.0 - smoothstep(0.7, 1.0, p)) * m);`,
				}),
			),
		],
		"maple-leaf": [
			"Maple Leaf",
			2.3,
			play(
				shape("leaf(v)", {
					reach: 5,
					turns: 0,
					functions: `float leaf(vec2 v) {
	float a = atan(v.x, v.y), lobe = abs(fract(a / (0.4 * PI) + 0.5) - 0.5) * 2.0;
	float edge = (0.36 + 0.5 * pow(1.0 - lobe, 1.3)) * (0.82 + 0.18 * cos(a)) + 0.14 * abs(fract(abs(a) * 3.2) - 0.5);
	return min((length(v) - edge) * 0.5, segment(v, vec2(0.0), vec2(0.0, -0.95)) - 0.035);
}`,
					edge: `c = mix(c, vec3(0.9, 0.35, 0.08), smoothstep(0.03, 0.0, abs(d)) * (1.0 - smoothstep(0.7, 1.0, p)) * ramp(0.0, 0.05, p));`,
				}),
			),
		],
		"picture-wipe": ["Picture Wipe", 2, cut("eraser-wipe")],
		"particle-heart": ["Particle Heart", 3, cut("heart-2")],
	},
	slide: {
		"slide-up": ["Slide Up", 0.5, cut("slide-up")],
		"slide-down": ["Slide Down", 0.5, cut("slide-down")],
		"slide-left": ["Slide Left", 0.5, cut("slide-left")],
		"slide-right": ["Slide Right", 0.5, cut("slide-right")],
	},
	space: {
		"mirror-flip": [
			"Mirror Flip",
			0.5,
			enter(
				`float turned = cos(r * PI); q.x /= turned < 0.0 ? min(turned, -0.02) : max(turned, 0.02);`,
				{ ease: "easeInOut(p)" },
			),
		],
		"cubic-flip": ["Cubic Flip", 1.1, cut("cube")],
		"multidimensional-space": [
			"Multidimensional Space",
			1.38,
			cut("space-push", 0.4),
		],
		"card-draw": [
			"Card Draw",
			1.4,
			play(
				moving(
					`float r = 1.0 - easeOut(p); vec4 best = vec4(VOID, 1e9); put(best, card(uv, vec3(0.0, -1.5 * r, 0.9 * r), rotY(2.2 * r) * rotZ(0.4 * r)), true, 1.0); return p >= 1.0 ? to(uv) : best.rgb;`,
				),
			),
		],
		"disc-card-draw": ["Disc Card Draw", 2, cut("turn-table", 0.4)],
		"card-flip": ["Card Flip", 1, cut("double-flip", 0.5)],
	},
	split: {
		"split-screen-shake": ["Split Screen Shake", 2, cut("four-panel", 0.45)],
		"3-screen-flash": ["3-Screen Flash", 1.04, cut("triptych")],
		"dynamic-stitch": ["Dynamic Stitch", 2.04, cut("staggered")],
	},
};
