import { color, fx } from "../builders";
import { defineEffects } from "../define";

/** Two inks: one for the shadows, one for the lights. */
const inks = (dark: string, light: string) =>
	fx(`c = duotone(c, ${color(dark)}, ${color(light)});`);

/** Black and white, except for what is close to one hue (0 is red). */
const only = (hue: string, width = 0.09) =>
	fx(`float top = max(c.r, max(c.g, c.b)), low = min(c.r, min(c.g, c.b)), d = top - low + 1e-4;
	float h = top == c.r ? (c.g - c.b) / d : top == c.g ? 2.0 + (c.b - c.r) / d : 4.0 + (c.r - c.g) / d;
	float k = smoothstep(${width}, ${(width * 0.6).toFixed(3)}, abs(wrap(h / 6.0 - ${hue}))) * smoothstep(0.12, 0.3, d / (top + 0.05));
	c = mix(vec3(luma(c)) * 0.95, grade(c, 1.35, 1.0, 0.0), k);`);

export const COLOR_EFFECTS = defineEffects({
	category: "color",
	keepsShape: true,
	entries: {
		"negative-fx": ["Negative", "invert film colors xray", fx(`c = 1.0 - c;`)],
		"negative-mono": ["X-Ray", "invert black white bones blue", fx(`float l = 1.0 - luma(c);
	c = vec3(0.55, 0.82, 1.0) * pow(l, 1.5) * 1.15 + edge(uv, 0.003) * 0.2;`)],
		"negative-sweep": ["Negative Sweep", "invert wipe line pass", fx(`float x = cycle(TIME, 2.4) * 1.6 - 0.3, d = uv.x + (uv.y - 0.5) * 0.25 - x;
	c = abs(d) < 0.16 ? 1.0 - c : c;`)],
		"negative-circle": ["Negative Ripple", "invert rings beat", fx(`float k = fract(length(q) * 2.2 / SIZE - TIME * 0.8);
	c = k < 0.5 ? 1.0 - c : c;`)],
		"mono": ["Black & White", "gray desaturate classic", fx(`c = vec3(luma(c));`)],
		"noir": ["Noir", "black white contrast dark detective", fx(`c = grade(vec3(luma(c)), 1.0, 1.55, -0.04) * (1.0 - 0.7 * vignette(uv)) + grain(uv, TIME) * 0.1;`)],
		"threshold": ["Ink Stamp", "pure black white threshold", fx(`float l = luma(haze(uv, 0.003));
	c = vec3(smoothstep(0.43, 0.47, l));`)],
		"thermal": ["Thermal Camera", "heat infrared predator", fx(`c = heatmap(clamp(luma(haze(uv, 0.006)) * 1.1, 0.0, 1.0));`)],
		"thermal-flow": ["Heat Flow", "thermal rainbow moving map", fx(`c = hsv(0.7 - luma(haze(uv, 0.008)) * 0.9 + 0.08 * sin(TIME * 2.0 + q.y * 5.0), 0.9, 1.0);`)],
		"night-vision": ["Night Vision", "green military goggles", fx(`float l = pow(luma(c), 0.75) * 1.25 + grain(uv, TIME) * 0.3;
	c = ${color("#3dff5a")} * l * (0.9 + 0.1 * sin(uv.y * 600.0)) * (1.0 - 0.9 * vignette(uv));`)],
		"infrared": ["Infrared Film", "pink trees aerochrome surreal", fx(`c = vec3(c.g * 1.15 + 0.05, c.r * 0.45 + c.b * 0.2, c.b * 0.7 + c.r * 0.3);
	c = grade(c, 1.25, 1.1, 0.02);`)],
		"channel-swap": ["Alien Colors", "swap channels strange", fx(`c = c.gbr;`)],
		"channel-cycle": ["Color Cycle", "swap channels changing loop", fx(`float k = mod(TIME * 0.9, 3.0);
	c = k < 1.0 ? mix(c, c.gbr, k) : k < 2.0 ? mix(c.gbr, c.brg, k - 1.0) : mix(c.brg, c, k - 2.0);`), 1.7],
		"hue-spin": ["Hue Spin", "rainbow rotate colors loop", fx(`float a = TIME * 2.0;
	const vec3 k = vec3(0.57735);
	c = c * cos(a) + cross(k, c) * sin(a) + k * dot(k, c) * (1.0 - cos(a));`)],
		"solarize": ["Solarize", "darkroom invert bright psychedelic", fx(`c = mix(c, 1.0 - c, smoothstep(0.45, 0.6, c)) * 1.7;`)],
		"posterize-fx": ["Posterize", "flat colors steps poster", fx(`c = posterize(grade(haze(uv, 0.003), 1.3, 1.1, 0.0), 4.0);`)],
		"acid": ["Acid", "psychedelic neon rainbow bands", fx(`c = hsv(luma(haze(uv, 0.006)) * 2.5 - TIME * 0.35, 0.85, 1.0) * (0.35 + 0.75 * luma(c));`)],
		"gradient-flow": ["Flowing Gradient", "color wash moving map neon", fx(`float l = luma(c);
	vec3 a = hsv(TIME * 0.1 + uv.x * 0.25, 0.85, 0.28), b = hsv(TIME * 0.1 + 0.4 + uv.y * 0.2, 0.45, 1.0);
	c = mix(a, b, smoothstep(0.05, 0.95, l));`)],
		"duo-sunset": ["Sunset Duotone", "purple orange two colors", inks("#2b0b57", "#ffb35a")],
		"duo-neon": ["Neon Duotone", "pink cyan two colors", inks("#c8007b", "#4df5ff")],
		"duo-lime": ["Green Duotone", "blue lime two colors music", inks("#17124f", "#4dff88")],
		"duo-fire": ["Fire Duotone", "red yellow two colors", inks("#3b0000", "#ffcf3d")],
		"duo-ocean": ["Ocean Duotone", "blue teal two colors", inks("#03143d", "#9af3ff")],
		"duo-banana": ["Banana Duotone", "yellow brown two colors", inks("#3a2204", "#ffe135")],
		"duo-candy": ["Candy Duotone", "pink violet two colors", inks("#4c1d95", "#ffc6e5")],
		"duo-red": ["Red Room", "black red darkroom two colors", inks("#0a0000", "#ff2a2a")],
		"duo-cyan": ["Cyanotype", "blue print photo classic", inks("#062a4f", "#f2f7f4")],
		"tritone": ["Tritone", "three colors poster split", fx(`float l = luma(c);
	c = l < 0.5 ? mix(${color("#1b1464")}, ${color("#ef4b81")}, smoothstep(0.05, 0.5, l)) : mix(${color("#ef4b81")}, ${color("#ffe98a")}, smoothstep(0.5, 0.92, l));`)],
		"only-red": ["Only Red", "selective color sin city", only("0.0")],
		"only-yellow": ["Only Yellow", "selective color gold", only("0.14", 0.07)],
		"only-green": ["Only Green", "selective color nature", only("0.33", 0.13)],
		"only-blue": ["Only Blue", "selective color sky", only("0.6", 0.13)],
		"only-center": ["Color Circle", "selective center black white around", fx(`c = mix(c, vec3(luma(c)), smoothstep(0.3 * SIZE, 0.33 * SIZE, length(q)));`)],
		"color-split-view": ["Before & After", "half black white compare line", fx(`float x = 0.5 + 0.3 * sin(TIME * 1.4);
	c = uv.x < x ? vec3(luma(c)) : grade(c, 1.2, 1.05, 0.0);
	c = mix(c, vec3(1.0), smoothstep(0.004, 0.002, abs(uv.x - x)));`)],
		"color-pulse": ["Color Pulse", "black white beat saturation", fx(`c = grade(c, 2.0 * hit(TIME, 1.5), 1.0 + 0.15 * hit(TIME, 1.5), 0.0);`), 0.05],
		"deep-fried": ["Deep Fried", "meme burnt saturated crunchy", fx(`vec3 b = haze(uv, 0.005);
	c = grade(c + (c - b) * 4.0, 2.6, 1.7, 0.05) * vec3(1.2, 0.95, 0.65);
	c = posterize(c + grain(uv, 0.0) * 0.2, 9.0);`)],
		"dark-vision": ["Predator", "uv blacklight glow dark", fx(`float l = luma(c), e = glowEdge(uv, 0.004);
	c = mix(${color("#12003b")}, ${color("#7a2bff")}, l) * (0.35 + l) + ${color("#33ffcc")} * (smoothstep(0.6, 0.95, l) * 0.8 + e * 0.7);`)],
		"vaporwave": ["Vaporwave", "aesthetic pink teal retro grid", fx(`c = duotone(grade(c, 1.0, 1.1, 0.0), ${color("#2a0f6b")}, ${color("#ffb8ec")}) * 0.75 + c * vec3(0.3, 0.15, 0.4);
	c += vec3(0.0, 0.12, 0.18) * (1.0 - uv.y) + 0.03 * sin(uv.y * 500.0);`)],
	},
});
