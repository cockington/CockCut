import { moving, paint, reveal, strobe, swap } from "../shaders/builders";
import { defineTransitions } from "./define";

export const BASIC_TRANSITIONS = defineTransitions({
	category: "basic",
	entries: {
		superimpose: [
			"Superimpose",
			0.5,
			"overlay double exposure dissolve blend",
			paint(`vec3 a = from(uv), b = to(uv);
	c = mix(mix(a, screen(a, b), ramp(0.0, 0.5, p)), b, ramp(0.5, 1.0, p));`),
		],
		"white-fade": [
			"White Fade",
			0.5,
			"dip bright whiten",
			paint(`c = mix(c, vec3(1.0), smoothstep(0.0, 0.95, k));`),
		],
		"color-dissolve": [
			"Color Dissolve",
			0.5,
			"burn colour blend",
			paint(`vec3 a = from(uv), b = to(uv);
	vec3 order = 0.15 + 0.7 * a;
	c = mix(a, b, smoothstep(order - 0.15, order + 0.15, vec3(p)));`),
		],
		"color-dissolve-2": [
			"Color Dissolve II",
			0.5,
			"luma highlights blend",
			paint(`vec3 a = from(uv), b = to(uv);
	float order = 0.85 - 0.7 * luma(a);
	float m = smoothstep(order - 0.15, order + 0.15, p);
	c = mix(a, b, m) + rainbow(luma(a) + p) * m * (1.0 - m) * 1.2;`),
		],
		"color-dissolve-3": [
			"Color Dissolve III",
			0.5,
			"channels rgb red green blue",
			paint(`vec3 m = smoothstep(vec3(0.0, 0.2, 0.4), vec3(0.6, 0.8, 1.0), vec3(p));
	c = mix(from(uv), to(uv), m);`),
		],
		"invert-dissolve": [
			"Invert Dissolve",
			0.8,
			"negative difference blend",
			paint(`vec3 a = from(uv), b = to(uv);
	c = mix(mix(a, b, smoothstep(0.3, 0.7, p)), abs(a - b), smoothstep(0.0, 0.6, k));`),
		],
		"linear-burn": [
			"Linear Burn",
			1,
			"dark contrast blend",
			paint(`vec3 a = from(uv), b = to(uv);
	vec3 burn = max(a + b - 1.0, 0.0);
	c = p < 0.5 ? mix(a, burn, ramp(0.0, 0.5, p)) : mix(burn, b, ramp(0.5, 1.0, p));`),
		],
		"gradient-wipe": [
			"Gradient Wipe",
			0.5,
			"soft luma wipe",
			reveal("luma(from(uv)) * 0.6 + uv.x * 0.4", { width: 0.18 }),
		],
		"wipe-left": ["Wipe Left", 0.5, "linear swipe", reveal("1.0 - uv.x")],
		"wipe-up": ["Wipe Up", 0.5, "linear swipe", reveal("uv.y")],
		"wipe-down": ["Wipe Down", 0.5, "linear swipe", reveal("1.0 - uv.y")],
		memories: [
			"Memories",
			0.5,
			"dream soft white glow",
			paint(`c = soft(uv, k * 0.05, p);
	c = screen(c, vec3(1.0, 0.97, 0.92) * k * (0.45 + luma(c) * 0.5));`),
		],
		"memories-2": [
			"Memories II",
			0.5,
			"dream warm nostalgia sepia",
			paint(`c = soft(uv, k * 0.035, p);
	vec3 sepia = luma(c) * vec3(1.15, 0.95, 0.7) + vec3(0.12, 0.07, 0.0);
	c = mix(c, sepia, smoothstep(0.0, 0.6, k));
	c = screen(c, vec3(1.0, 0.7, 0.35) * k * exp(-4.0 * abs(uv.y - 0.5)));`),
		],
		"memory-drop": [
			"Memory Drop",
			1,
			"slide down dream glow recall",
			moving(
				`float e = easeInOut(p), k = peak(p);
	vec2 a = uv + vec2(0.0, e), b = a - vec2(0.0, 1.0);
	vec3 c = inside(a) ? from(a) : to(b);
	return screen(c, vec3(1.0, 0.9, 0.75) * k * 0.45);`,
				{ shutter: 0.25, samples: 20 },
			),
		],
		blink: [
			"Blink",
			0.5,
			"eye lids close open",
			paint(`float open = 1.0 - smoothstep(0.0, 0.85, k);
	c = soft(uv, k * 0.03, p);
	float lid = 0.75 * open * (1.0 - pow(abs(uv.x - 0.5) * 1.5, 2.0) * (1.0 - open));
	c *= k <= 0.0 ? 1.0 : smoothstep(0.0, 0.12, lid - abs(q.y) + 0.1 * open);`),
		],
		"silky-fade": [
			"Silky Fade",
			1.5,
			"smooth gentle dissolve drift",
			paint(`float drift = fbm(q * 1.5 + p) - 0.45;
	vec2 shift = vec2(drift, -drift) * k * 0.12;
	c = mix(from(uv + shift), to(uv - shift), smoothstep(0.0, 1.0, p));`),
		],
		"breathing-light": [
			"Breathing Light",
			1.5,
			"soft pulse glow",
			paint(`c = soft(uv, k * 0.02, p);
	float pulse = 0.5 + 0.5 * cos(p * PI * 6.0 + PI);
	c = mix(c, c * c * 1.6 + 0.25 * pulse, smoothstep(0.0, 0.5, k) * 0.8);`),
		],
		flashback: [
			"Flashback",
			0.6,
			"jump cut back forth memory",
			strobe(
				3,
				`c = on > 0.5 ? (p < 0.5 ? to(uv) : from(uv)) : c;
	c = mix(c, vec3(luma(c)) * vec3(1.1, 1.0, 0.85), on * 0.7);`,
			),
		],
		"long-exposure": [
			"Long Exposure",
			1,
			"trails ghost light",
			swap("", {
				light: `for (int n = 1; n < 6; n++) {
		float g = float(n) / 6.0;
		c = max(c, both(unsq(q / (1.0 + g * k * 0.5)), p) * (1.0 - g * 0.6) * smoothstep(0.0, 0.4, k));
	}`,
				samples: 6,
			}),
		],
	},
});
