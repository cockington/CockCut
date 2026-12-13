import { color, fx } from "../builders";
import { defineEffects } from "../define";

export const BASIC_EFFECTS = defineEffects({
	category: "basic",
	entries: {
		"soft-focus": ["Soft Focus", "blur dreamy beauty", fx(`c = mix(c, screen(c, haze(uv, 0.04 * SIZE) * 0.55), 0.8);`)],
		"blur-h": ["Horizontal Blur", "motion side", fx(`c = streak(uv, vec2(0.09 * AMT, 0.0));`)],
		"blur-v": ["Vertical Blur", "motion up down", fx(`c = streak(uv, vec2(0.0, 0.12 * AMT));`)],
		"blur-diagonal": ["Diagonal Blur", "motion slant", fx(`c = streak(uv, vec2(0.07 * AMT, 0.1 * AMT));`)],
		"blur-radial": ["Zoom Blur", "radial speed rush", fx(`c = zoomed(uv, vec2(0.5), 0.22 * AMT);`)],
		"blur-spin": ["Spin Blur", "rotate radial", fx(`c = spun(uv, 0.3 * AMT);`)],
		"blur-cross": ["Cross Blur", "plus motion", fx(`c = max(streak(uv, vec2(0.12 * AMT, 0.0)), streak(uv, vec2(0.0, 0.16 * AMT)));`)],
		"blur-square": ["Box Blur", "square soft", fx(`vec3 sum = vec3(0.0);
	float w = 0.03 * AMT;
	for (int i = 0; i < 25; i++) sum += srcLod(uv + vec2(i % 5 - 2, i / 5 - 2) * w * vec2(0.5 / aspect(), 0.5), lodOf(w * 0.4));
	c = sum / 25.0;`)],
		"blur-edges": ["Edge Blur", "vignette focus middle", fx(`c = haze(uv, 0.05 * AMT * smoothstep(0.16 * SIZE, 0.55 * SIZE, length(q)));`)],
		"blur-pulse": ["Blur Pulse", "in out breathing focus", fx(`c = haze(uv, 0.05 * AMT * (0.5 - 0.5 * cos(TIME * 4.0)));`)],
		"sharpen": ["Sharpen", "crisp detail", fx(`c += (c - haze(uv, 0.004)) * 1.3 * AMT;`)],
		"sharpen-strong": ["Super Sharpen", "crisp hard hdr", fx(`c += (c - haze(uv, 0.008)) * 2.6 * AMT + (c - haze(uv, 0.05)) * 0.4;`)],
		"clarity": ["Fine Clarity", "detail hdr local contrast", fx(`c += (c - haze(uv, 0.06)) * 0.7 * AMT;`)],
		"hdr-4k": ["4K HDR", "crisp vivid detail sharp", fx(`vec3 d = c - haze(uv, 0.004), w = c - haze(uv, 0.09);
	c = grade(c + (d * 1.1 + w * 0.55) * AMT, 1.25, 1.04, 0.0);`)],
		"vignette": ["Vignette", "dark corners", fx(`c *= 1.0 - vignette(uv) * 0.85 * min(1.15, AMT);`)],
		"vignette-white": ["White Vignette", "bright corners fade", fx(`c = mix(c, vec3(1.0), vignette(uv) * 0.85 * min(1.15, AMT));`)],
		"vignette-color": ["Color Vignette", "tint corners", fx(`c = mix(c, ${color("#ff4d8d")}, vignette(uv) * 0.75 * min(1.3, AMT));`)],
		"mosaic": ["Mosaic", "pixelate censor blocks", fx(`vec2 n = floor(vec2(aspect(), 1.0) * 34.0 / SIZE);
	c = srcLod((floor(uv * n) + 0.5) / n, lodOf(0.5 / n.y));`)],
		"mosaic-hex": ["Hexagon Mosaic", "honeycomb pixelate", fx(`float s = 0.045 * SIZE;
	vec2 r = vec2(1.0, 1.732) * s, a = mod(q, r) - r * 0.5, b = mod(q - r * 0.5, r) - r * 0.5;
	vec2 g = dot(a, a) < dot(b, b) ? a : b;
	c = srcLod(unsq(q - g), lodOf(s * 0.5));`)],
		"mosaic-triangle": ["Triangle Mosaic", "low poly pixelate", fx(`float s = 0.07 * SIZE;
	vec2 v = q / s, id = floor(v), g = fract(v);
	vec2 at = id + (g.x + g.y < 1.0 ? vec2(0.3) : vec2(0.7));
	c = srcLod(unsq(at * s), lodOf(s * 0.4));`)],
		"frosted-glass": ["Frosted Glass", "matte texture window", fx(`vec2 n = vec2(noise(q * 170.0), noise(q * 170.0 + 40.0)) - 0.5;
	c = haze(uv + n * 0.035 * AMT, 0.006) + 0.04;`)],
		"reeded-glass": ["Reeded Glass", "fluted ribbed window", fx(`float n = 26.0 / SIZE, x = fract(uv.x * n) - 0.5;
	c = haze(uv + vec2(-x * 2.4 / n, 0.0) * (1.0 + abs(x)), 0.008) * (1.02 - 0.28 * x * x * 4.0) + 0.05 * smoothstep(0.3, 0.5, x);`)],
		"dim": ["Exposure Drop", "dark lower under", fx(`c = pow(c, vec3(1.0 + 0.6 * AMT)) * (1.0 - 0.2 * AMT);`)],
		"fade-pulse": ["Fade Pulse", "black breathing dip", fx(`c *= mix(1.0, 0.5 + 0.5 * cos(TIME * 4.0), min(1.0, 0.8 * AMT));`), 0.4],
		"focus-in": ["Back to Focus", "clear sharpen blur", fx(`c = haze(uv, 0.09 * (1.0 - easeOut(ramp(0.0, 1.5, TIME))));`), 0.5],
		"focus-hunt": ["Autofocus", "camera hunt refocus lens", fx(`float t = cycle(TIME, 2.4), b = abs(sin(t * 18.0)) * exp(-t * 4.0);
	c = haze(scaled(uv, 1.0 + b * 0.04), 0.07 * b * AMT);`), 0.2],
	},
});
