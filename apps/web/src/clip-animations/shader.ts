import { FRAGMENT_PRELUDE } from "@/transitions/shaders/prelude";
import { FRAGMENT_TOOLKIT } from "@/transitions/shaders/toolkit";
import type { ClipAnimationDefinition } from "./types";

function replaceOnce({
	source,
	target,
	replacement,
}: {
	source: string;
	target: string;
	replacement: string;
}): string {
	if (!source.includes(target)) {
		throw new Error(`Shader prelude no longer contains: ${target}`);
	}
	return source.replace(target, replacement);
}

/**
 * Lets a transition shader run between a clip and nothing at all.
 *
 * The clip arrives drawn over black (`u_from`) and over white (`u_to`), which is
 * enough to know its transparency. The shader then runs on each backdrop, and
 * comparing the two results gives the transparency of the output.
 */
const HELPERS = `
float g_backdrop = 0.0;
vec3 clip(vec2 uv) {
	uv = mirrored(uv);
	return mix(texture(u_from, uv).rgb, texture(u_to, uv).rgb, g_backdrop);
}
vec3 from(vec2 uv) { return CLIP_IS_TO ? vec3(g_backdrop) : clip(uv); }
vec3 to(vec2 uv) { return CLIP_IS_TO ? clip(uv) : vec3(g_backdrop); }`;

/** Share of an animation that a faded one spends fading. */
const FADE_SHARE = 0.12;

const EXTRAS = `
vec3 grey(vec3 c) { return vec3(luma(c)); }
// A seven-segment digit, one unit tall. Bits are segments a to g.
float digit(vec2 q, int bits) {
	vec2 a = vec2(-0.25, 0.5), b = vec2(0.25, 0.5), c = vec2(0.25, 0.0);
	float d = 9.0;
	if ((bits & 1) != 0) d = min(d, segment(q, a, b));
	if ((bits & 2) != 0) d = min(d, segment(q, b, c));
	if ((bits & 4) != 0) d = min(d, segment(q, c, -a));
	if ((bits & 8) != 0) d = min(d, segment(q, -a, -b));
	if ((bits & 16) != 0) d = min(d, segment(q, -b, -c));
	if ((bits & 32) != 0) d = min(d, segment(q, -c, a));
	if ((bits & 64) != 0) d = min(d, segment(q, -c, c));
	return d - 0.09;
}
vec3 newsprint(vec2 uv) {
	vec2 g = turn(0.6) * sq(uv) * 70.0;
	float dots = 0.5 + 0.25 * (sin(g.x * PI) + sin(g.y * PI));
	return mix(vec3(0.12), vec3(0.9, 0.87, 0.79), smoothstep(-0.15, 0.15, luma(to(uv)) - dots * 0.8));
}
vec3 banknote(vec2 uv) {
	vec2 q = sq(uv);
	float lines = 0.5 + 0.5 * sin((q.y + 0.03 * sin(q.x * 18.0)) * 220.0);
	return mix(vec3(0.08, 0.3, 0.17), vec3(0.8, 0.88, 0.72), smoothstep(-0.2, 0.2, luma(to(uv)) - lines * 0.75));
}
`;

const MAIN = `
void main() {
	g_backdrop = 0.0;
	vec3 dark = clamp(transition(v_uv, u_progress).rgb, 0.0, 1.0);
	g_backdrop = 1.0;
	vec3 light = clamp(transition(v_uv, u_progress).rgb, 0.0, 1.0);
	float alpha = 1.0 - clamp(dot(light - dark, vec3(1.0 / 3.0)), 0.0, 1.0);
	outColor = vec4(dark, max(alpha, max(dark.r, max(dark.g, dark.b)))) * FADE;
}`;

const PRELUDE = replaceOnce({
	source: replaceOnce({
		source: FRAGMENT_PRELUDE,
		target: "vec3 from(vec2 uv) { return texture(u_from, mirrored(uv)).rgb; }",
		replacement: HELPERS,
	}),
	target: "vec3 to(vec2 uv) { return texture(u_to, mirrored(uv)).rgb; }",
	replacement: "",
});

// The space around 3D cards is empty here instead of near-black.
const TOOLKIT = replaceOnce({
	source: FRAGMENT_TOOLKIT,
	target: "const vec3 VOID = vec3(0.03);",
	replacement: "#define VOID vec3(g_backdrop)",
});

export function buildClipAnimationShader({
	side,
	shader,
	clipIs,
	range,
	isFaded,
}: Pick<
	ClipAnimationDefinition,
	"side" | "shader" | "clipIs" | "range" | "isFaded"
>): string {
	const [empty, full] = side === "in" ? range : [range[1], range[0]];
	const faded = empty + (full - empty) * FADE_SHARE;
	const fade = isFaded
		? `clamp((u_progress - ${empty.toFixed(4)}) / ${(faded - empty).toFixed(4)}, 0.0, 1.0)`
		: "1.0";
	const prelude = replaceOnce({
		source: PRELUDE,
		target: HELPERS,
		replacement: `\n#define CLIP_IS_TO ${clipIs === "to"}\n#define FADE ${fade}${HELPERS}`,
	});
	return prelude + TOOLKIT + EXTRAS + shader + MAIN;
}
