export const VERTEX_SHADER = `#version 300 es
in vec2 a_position;
out vec2 v_uv;
void main() {
	v_uv = a_position * 0.5 + 0.5;
	gl_Position = vec4(a_position, 0.0, 1.0);
}`;

/** Needs `u_resolution`. Comes before whatever reads the pictures. */
export const FRAGMENT_BASICS = `const float PI = 3.14159265;
const int SAMPLES = 20;

float aspect() { return u_resolution.x / u_resolution.y; }
vec2 mirrored(vec2 uv) { return 1.0 - abs(mod(uv, 2.0) - 1.0); }
`;

/** Helpers shared by transitions and effects. */
export const FRAGMENT_MATH = `float luma(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }

float hash(float n) { return fract(sin(n * 127.1) * 43758.5453); }
float hash(vec2 v) { return fract(sin(dot(v, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 v) {
	vec2 i = floor(v), f = fract(v);
	f = f * f * (3.0 - 2.0 * f);
	return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
		mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 v) {
	float sum = 0.0, amp = 0.5;
	for (int i = 0; i < 5; i++) { sum += amp * noise(v); v = v * 2.03 + 17.0; amp *= 0.5; }
	return sum;
}
// Per-pixel offset that turns blur sample banding into fine grain.
float jitter(vec2 uv) { return hash(floor(uv * u_resolution)); }

// 0 at both ends, 1 on the cut.
float peak(float p) { return 1.0 - abs(p * 2.0 - 1.0); }
float easeInOut(float t) { return t < 0.5 ? 4.0 * t * t * t : 1.0 - pow(-2.0 * t + 2.0, 3.0) / 2.0; }

vec2 scaled(vec2 uv, float s) { return (uv - 0.5) / s + 0.5; }
vec2 rotated(vec2 uv, float a) {
	vec2 q = (uv - 0.5) * vec2(aspect(), 1.0);
	q = mat2(cos(a), -sin(a), sin(a), cos(a)) * q;
	return q / vec2(aspect(), 1.0) + 0.5;
}
`;

/**
 * Shared by every transition. `uv` is 0..1 with the origin at the bottom left,
 * `p` runs 0 -> 1 and the cut sits at 0.5.
 *
 * Randomness must come only from `uv`, `p` and constants: the same frame has to
 * look identical in the preview and in the export.
 */
export const FRAGMENT_PRELUDE = `#version 300 es
precision highp float;
in vec2 v_uv;
out vec4 outColor;
uniform sampler2D u_from;
uniform sampler2D u_to;
uniform float u_progress;
uniform vec2 u_resolution;

${FRAGMENT_BASICS}vec3 from(vec2 uv) { return texture(u_from, mirrored(uv)).rgb; }
vec3 to(vec2 uv) { return texture(u_to, mirrored(uv)).rgb; }
vec3 side(vec2 uv, float p) { return p < 0.5 ? from(uv) : to(uv); }
${FRAGMENT_MATH}vec3 zoomBlur(vec2 uv, float p, float scale, float amount) {
	vec3 sum = vec3(0.0);
	float j = jitter(uv);
	for (int i = 0; i < SAMPLES; i++) {
		float t = (float(i) + j) / float(SAMPLES);
		sum += side(scaled(uv, scale * (1.0 + amount * t)), p);
	}
	return sum / float(SAMPLES);
}
`;

export const FRAGMENT_MAIN = `
void main() { outColor = vec4(clamp(transition(v_uv, u_progress), 0.0, 1.0).rgb, 1.0); }`;
