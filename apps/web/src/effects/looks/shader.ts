import { FRAGMENT_BASICS, FRAGMENT_MATH } from "@/transitions/shaders/prelude";
import { FRAGMENT_TOOLKIT } from "@/transitions/shaders/toolkit";

/**
 * Shared by every effect. `uv` is 0..1 with the origin at the bottom left.
 *
 * Randomness must come only from `uv`, the time and constants: the same frame
 * has to look identical in the preview and in the export.
 *
 * An effect that mentions TIME, AMT, SIZE or hued() gets the slider for it (see
 * `define.ts`), so helpers here take the time as an argument.
 */
const PRELUDE = `#version 300 es
precision highp float;
precision highp int;
in vec2 v_uv;
out vec4 outColor;
uniform sampler2D u_image;
uniform sampler2D u_sprites;
uniform sampler2D u_letters;
uniform vec2 u_resolution;
uniform vec2 u_time;
uniform float u_strength;
uniform float u_size;
uniform float u_hue;

// Seconds since the effect started, and until it ends.
#define TIME u_time.x
#define LEFT u_time.y
// 1 unless changed: up to twice as strong, and half to twice the size.
#define AMT u_strength
#define SIZE u_size

// What shows behind a see-through picture; see MAIN_WITH_ALPHA.
float SHADE = 0.0;
// How solid the picture is here.
float COVER = 1.0;
${FRAGMENT_BASICS}
vec3 srcLod(vec2 uv, float lod) {
	vec4 c = textureLod(u_image, mirrored(uv), lod);
	return c.rgb + (1.0 - c.a) * SHADE;
}
vec3 src(vec2 uv) { return srcLod(uv, 0.0); }
vec3 from(vec2 uv) { return src(uv); }
vec3 to(vec2 uv) { return src(uv); }
vec3 side(vec2 uv, float p) { return src(uv); }
${FRAGMENT_MATH}`;

const EFFECT_TOOLKIT = `
// Keeps on-screen text and buttons readable on vertical videos.
float ui() { return min(1.0, aspect() * 1.25); }
// Undistorted coordinates of a place given in uv.
vec2 spot(float x, float y) { return sq(vec2(x, y)); }
float lodOf(float radius) { return max(0.0, log2(radius * u_resolution.y)); }
float wrap(float x) { return x - floor(x + 0.5); }

// For effects that turn colours around: leaves the see-through parts alone.
vec3 keep(vec3 c) { return mix(vec3(SHADE), c, COVER); }
vec3 negative(vec3 c) { return keep(1.0 - c); }

// Colours.
vec3 hued(vec3 c) {
	if (u_hue == 0.0) return c;
	const vec3 k = vec3(0.57735);
	float a = u_hue * 2.0 * PI;
	return max(vec3(0.0), c * cos(a) + cross(k, c) * sin(a) + k * dot(k, c) * (1.0 - cos(a)));
}
vec3 hsv(float h, float s, float v) {
	return v * mix(vec3(1.0), clamp(abs(fract(h + vec3(0.0, 0.667, 0.333)) * 6.0 - 3.0) - 1.0, 0.0, 1.0), s);
}
vec3 grade(vec3 c, float saturation, float contrast, float light) {
	return max(vec3(0.0), (mix(vec3(luma(c)), c, saturation) - 0.5) * contrast + 0.5 + light);
}
vec3 multiply(vec3 a, vec3 b) { return a * b; }
vec3 overlay(vec3 a, vec3 b) {
	return mix(2.0 * a * b, 1.0 - 2.0 * (1.0 - a) * (1.0 - b), step(0.5, a));
}
vec3 duotone(vec3 c, vec3 dark, vec3 light) { return mix(dark, light, smoothstep(0.05, 0.95, luma(c))); }
vec3 posterize(vec3 c, float steps) { return floor(c * steps + 0.5) / steps; }

// Blurs and glows. Radius as a share of the height.
vec3 haze(vec2 uv, float radius) {
	if (radius * u_resolution.y < 0.5) return src(uv);
	float lod = lodOf(radius * 0.32), start = jitter(uv) * 0.6;
	vec4 sum = vec4(srcLod(uv, lod), 1.0);
	for (int i = 1; i < 25; i++) {
		float r = sqrt(float(i) / 24.0), a = float(i) * 2.39996 + start, w = exp(-r * r * 2.0);
		sum += vec4(srcLod(uv + vec2(cos(a) / aspect(), sin(a)) * r * radius, lod) * w, w);
	}
	return sum.rgb / sum.w;
}
vec3 bloom(vec2 uv, float radius, float threshold) {
	float lod = lodOf(radius * 0.3), start = jitter(uv) * 0.6;
	vec4 sum = vec4(0.0);
	for (int i = 0; i < 26; i++) {
		float r = sqrt((float(i) + 0.5) / 26.0), a = float(i) * 2.39996 + start, w = exp(-r * r * 2.2);
		vec3 s = srcLod(uv + vec2(cos(a) / aspect(), sin(a)) * r * radius, lod);
		sum += vec4(s * smoothstep(threshold, threshold + 0.25, luma(s)) * w, w);
	}
	return sum.rgb / sum.w;
}
// The picture smeared along d, in uv.
vec3 streak(vec2 uv, vec2 d) {
	vec3 sum = vec3(0.0);
	float j = jitter(uv);
	for (int i = 0; i < 20; i++) sum += src(uv + d * ((float(i) + j) / 20.0 - 0.5));
	return sum / 20.0;
}
// Only its lights smeared, for anamorphic streaks and star filters.
vec3 lightStreak(vec2 uv, vec2 d, float threshold) {
	vec4 sum = vec4(0.0);
	float lod = max(0.0, log2(length(d * u_resolution) / 20.0));
	for (int i = 0; i < 24; i++) {
		float t = (float(i) + 0.5) / 12.0 - 1.0, w = pow(1.0 - abs(t), 1.5);
		vec3 s = srcLod(uv + d * t, lod);
		sum += vec4(s * smoothstep(threshold, threshold + 0.2, luma(s)) * w, w);
	}
	return sum.rgb / sum.w;
}
vec3 zoomed(vec2 uv, vec2 center, float amount) {
	vec3 sum = vec3(0.0);
	float j = jitter(uv);
	for (int i = 0; i < 20; i++) sum += src(mix(uv, center, amount * (float(i) + j) / 20.0));
	return sum / 20.0;
}
vec3 spun(vec2 uv, float angle) {
	vec3 sum = vec3(0.0);
	float j = jitter(uv);
	for (int i = 0; i < 20; i++) sum += src(rotated(uv, angle * ((float(i) + j) / 20.0 - 0.5)));
	return sum / 20.0;
}
vec3 rgb(vec2 uv, vec2 d) { return vec3(src(uv + d).r, src(uv).g, src(uv - d).b); }
// Rainbow fringes, smooth where rgb() is stepped.
vec3 prism(vec2 uv, vec2 d) {
	vec3 sum = vec3(0.0), weight = vec3(0.0);
	float j = jitter(uv);
	for (int i = 0; i < 15; i++) {
		float t = (float(i) + j) / 15.0;
		vec3 w = clamp(1.5 - abs(t * 4.0 - vec3(1.0, 2.0, 3.0)), 0.0, 1.0);
		sum += src(uv + d * (t * 2.0 - 1.0)) * w;
		weight += w;
	}
	return sum / weight;
}

// Outlines of what is in the picture, 0..1. Width in heights.
float edge(vec2 uv, float w) {
	vec2 e = vec2(w / aspect(), w);
	float lod = max(0.0, lodOf(w) - 0.5);
	float a = luma(srcLod(uv + e * vec2(-1, -1), lod)), b = luma(srcLod(uv + e * vec2(0, -1), lod)), c = luma(srcLod(uv + e * vec2(1, -1), lod));
	float d = luma(srcLod(uv + e * vec2(-1, 0), lod)), f = luma(srcLod(uv + e * vec2(1, 0), lod));
	float g = luma(srcLod(uv + e * vec2(-1, 1), lod)), h = luma(srcLod(uv + e * vec2(0, 1), lod)), i = luma(srcLod(uv + e * vec2(1, 1), lod));
	return clamp(length(vec2(c + 2.0 * f + i - a - 2.0 * d - g, g + 2.0 * h + i - a - 2.0 * b - c)), 0.0, 1.0);
}
// Edges with a halo around them.
float glowEdge(vec2 uv, float w) {
	float sum = 0.0;
	for (int i = 0; i < 8; i++) {
		float a = float(i) * 0.7854;
		sum += edge(uv + vec2(cos(a) / aspect(), sin(a)) * w * 3.0, w * 1.5);
	}
	return sum / 8.0;
}
// Flat strokes: the calmest of the four corners around each point.
vec3 oil(vec2 uv, float r) {
	vec2 e = vec2(r / aspect(), r) / 3.0;
	float lod = max(0.0, lodOf(r / 3.0) - 0.5), best = 1e9;
	vec3 result = vec3(0.0);
	for (int k = 0; k < 4; k++) {
		vec2 s = vec2(k % 2 * 2 - 1, k / 2 * 2 - 1) * e;
		vec3 mean = vec3(0.0), square = vec3(0.0);
		for (int i = 0; i < 16; i++) {
			vec3 v = srcLod(uv + s * vec2(i % 4, i / 4), lod);
			mean += v;
			square += v * v;
		}
		mean /= 16.0;
		float spread = dot(abs(square / 16.0 - mean * mean), vec3(1.0));
		if (spread < best) { best = spread; result = mean; }
	}
	return result;
}

// Textures.
// hash() is too regular for this: it shows up as a weave.
float grain(vec2 uv, float t) {
	uvec2 v = uvec2(uv * u_resolution / max(1.0, u_resolution.y / 900.0));
	uint n = v.x * 1597334677u ^ v.y * 3812015801u ^ uint(mod(t, 60.0) * 24.0) * 2798796415u;
	n = (n ^ (n >> 15u)) * 2246822519u;
	n = (n ^ (n >> 13u)) * 3266489917u;
	return float((n ^ (n >> 16u)) >> 8u) / 16777215.0 - 0.5;
}
float vignette(vec2 uv) { return smoothstep(0.35, 0.95, length(uv - 0.5) * 1.35); }
// How deep into the border a point is: 0 in the middle, 1 on the rim.
float rim(vec2 uv, float depth) {
	vec2 d = min(uv, 1.0 - uv) * vec2(aspect(), 1.0);
	return 1.0 - clamp(min(d.x, d.y) / depth, 0.0, 1.0);
}
// Cells of broken glass: which one, and how far its border is.
vec3 shards(vec2 p) {
	vec2 base = floor(p), f = fract(p), near = vec2(0.0), id = vec2(0.0);
	float best = 9.0, wall = 9.0;
	for (int i = 0; i < 9; i++) {
		vec2 g = vec2(i % 3 - 1, i / 3 - 1), o = vec2(hash(base + g), hash(base + g + 41.0));
		vec2 r = g + o - f;
		float d = dot(r, r);
		if (d < best) { best = d; near = r; id = base + g; }
	}
	for (int i = 0; i < 25; i++) {
		vec2 g = id - base + vec2(i % 5 - 2, i / 5 - 2), o = vec2(hash(base + g), hash(base + g + 41.0));
		vec2 r = g + o - f;
		if (dot(near - r, near - r) > 1e-4) wall = min(wall, dot(0.5 * (near + r), normalize(r - near)));
	}
	return vec3(id, wall);
}
// Dots that grow with the darkness of what is under them.
float dots(vec2 q, float cells, float angle, float ink) {
	vec2 v = turn(angle) * q * cells;
	float w = cells * 1.5 / u_resolution.y;
	return smoothstep(w, -w, length(fract(v) - 0.5) - pow(clamp(ink, 0.0, 1.0), 0.65) * 0.72);
}

// Moves in time.
float hit(float t, float rate) { return exp(-fract(t * rate) * 5.0); }
float cycle(float t, float seconds) { return mod(t, seconds) / seconds; }
vec2 handheld(float t) { return vec2(noise(vec2(t, 3.7)) - 0.5, noise(vec2(t * 1.13, 21.3)) - 0.5) * 2.0; }
// Jumps to another place, quickly rather than at once so that it can blur.
vec2 jolt(float t, float rate) {
	float i = floor(t * rate), k = smoothstep(0.0, 0.7, fract(t * rate));
	return mix(vec2(hash(i + 0.3), hash(i + 9.1)), vec2(hash(i + 1.3), hash(i + 10.1)), k) - 0.5;
}

// Light.
float rays(vec2 q, vec2 at, float t, float count) {
	vec2 d = q - at;
	float a = atan(d.y, d.x) / PI;
	float n = noise(vec2(a * count, t * 0.35)) * 0.6 + noise(vec2(a * count * 2.7 + 9.0, -t * 0.5)) * 0.4;
	return pow(n, 2.5) * 2.2 * exp(-length(d) * 0.9);
}
vec3 flare(vec2 q, vec2 at, float size) {
	vec2 d = q - at;
	float r = length(d) / size;
	vec3 sum = vec3(1.0, 0.92, 0.8) * (0.06 / (r * r + 0.03)) * exp(-r * 1.2);
	sum += vec3(1.0, 0.7, 0.45) * exp(-abs(d.y) / size * 26.0) * exp(-abs(d.x) / size * 1.6) * 0.5;
	for (int i = 0; i < 6; i++) {
		float k = float(i);
		vec2 g = q + at * (k * 0.42 - 0.75);
		float s = (0.05 + 0.05 * hash(k + 3.0)) * size;
		sum += rainbow(k * 0.17) * 0.13 * smoothstep(s, s * 0.8, length(g));
	}
	float halo = length(q + at * 0.5) / size;
	return sum + rainbow(halo * 4.0) * 0.08 * smoothstep(0.1, 0.0, abs(halo - 0.55));
}
float bolt(vec2 q, float seed) {
	float x = 0.0, amp = 0.26, f = 2.2;
	for (int i = 0; i < 5; i++) { x += (noise(vec2(q.y * f + seed * 17.0, seed + float(i) * 5.0)) - 0.5) * amp; amp *= 0.55; f *= 2.1; }
	return 0.005 / (abs(q.x - x) + 0.004);
}
float fire(vec2 uv, float t) {
	vec2 v = vec2(uv.x * aspect() * 3.0, uv.y * 2.2 - t * 1.4);
	float n = fbm(v + fbm(v * 1.7 + t * 0.3) * 1.2);
	return clamp((n - uv.y * 1.15 + 0.12) * 2.4, 0.0, 1.0);
}
vec3 fireColor(float f) { return clamp(vec3(f * 2.2, f * f * 1.35, pow(f, 4.0) * 0.7), 0.0, 1.0); }
// One firework, t from 0 to 1.
vec3 firework(vec2 q, float t, vec3 color, float seed) {
	float sum = 0.0;
	for (int i = 0; i < 44; i++) {
		float k = float(i), a = hash(k + seed) * 2.0 * PI, r = 0.15 + 0.85 * sqrt(hash(k + seed + 70.0));
		vec2 at = vec2(cos(a), sin(a)) * r * easeOut(t) * 0.36 - vec2(0.0, t * t * 0.13);
		float d = length(q - at);
		sum += 0.0016 * (0.5 + 0.5 * hash(k + floor(t * 30.0))) / (d * d * 26.0 + 0.0011);
	}
	float life = ramp(0.0, 0.04, t) * pow(1.0 - t, 1.6);
	return mix(color, vec3(1.0), 0.25) * sum * life * smoothstep(0.0, 0.18, t);
}

// Pictures from the atlas, in cells from -0.5 to 0.5. px is their size on screen.
vec4 sprite(float id, vec2 v, float px) {
	if (max(abs(v.x), abs(v.y)) > 0.495) return vec4(0.0);
	vec2 at = (vec2(mod(id, 8.0), floor(id / 8.0)) + vec2(v.x + 0.5, 0.5 - v.y)) / 8.0;
	return textureLod(u_sprites, at, clamp(log2(128.0 / max(px, 1.0)), 0.0, 4.0));
}
vec4 stamp(vec2 q, vec2 at, float size, float angle, float id, vec3 color) {
	vec4 s = sprite(id, turn(angle) * (q - at) / size, size * u_resolution.y);
	return vec4(s.rgb * color, s.a);
}
vec3 lay(vec3 c, vec4 s) { return c * (1.0 - s.a) + s.rgb; }
// Endless sprites on the move. Sizes are shares of a cell, speeds in heights per second.
vec4 drift(vec2 q, float t, vec2 speed, float cells, float size, float density, float spin, float sway, float blink, float flap, vec2 ids, vec3 a, vec3 b, float seed) {
	vec2 p = (q - speed * t) * cells, base = floor(p);
	vec4 sum = vec4(0.0);
	for (int i = 0; i < 9; i++) {
		vec2 cell = base + vec2(i % 3 - 1, i / 3 - 1), key = mod(cell, 89.0) + seed * 13.7;
		if (hash(key) > density) continue;
		float r = hash(key + 31.0), r2 = hash(key + 57.0), r3 = hash(key + 83.0);
		vec2 at = cell + 0.5 + (vec2(r, r2) - 0.5) * 0.7 + vec2(sin(t * (1.0 + r) + r2 * 6.28), cos(t * (0.7 + r2) + r * 6.28) * 0.4) * sway;
		float on = mix(1.0, pow(0.5 + 0.5 * sin(t * (2.0 + 4.0 * r) + r2 * 40.0), 3.0), blink);
		float s = size * (0.45 + 0.55 * r3) * mix(1.0, 0.4 + 0.6 * on, blink);
		vec2 v = turn(spin == 0.0 ? 0.0 : (r - 0.5) * 6.28 + t * spin * (r2 - 0.5) * 2.0) * (p - at) / s;
		v.x /= mix(1.0, 0.25 + 0.75 * abs(cos(t * (3.0 + 3.0 * r) + r2 * 6.28)), flap);
		vec4 k = sprite(ids.x + floor(r3 * 7.0 * ids.y - ids.y * floor(r3 * 7.0)), v, s / cells * u_resolution.y) * on;
		k.rgb *= mix(a, b, r);
		sum = k + sum * (1.0 - k.a);
	}
	return sum;
}

// Text: v is in letter heights from the start of the line.
const float LETTER = 0.6;
float letter(vec2 v, int count, int code) {
	float x = v.x / LETTER, i = floor(x);
	if (i < 0.0 || i >= float(count) || v.y < 0.0 || v.y > 1.0 || code < 33) return 0.0;
	vec2 cell = vec2(float((code - 32) % 16), float((code - 32) / 16));
	vec2 at = (cell + vec2(0.5 + (x - i - 0.5) * LETTER, 1.0 - v.y)) / vec2(16.0, 6.0);
	return textureLod(u_letters, at, 0.0).r;
}
// Character i of 00:00:00:00, the last pair being frames.
int clockDigit(int i, float t) {
	if (i % 3 == 2) return 58;
	int part = i / 3;
	float v = part == 0 ? t / 3600.0 : part == 1 ? mod(t / 60.0, 60.0) : part == 2 ? mod(t, 60.0) : fract(t) * 24.0;
	return 48 + int(i % 3 == 0 ? floor(v / 10.0) : mod(floor(v), 10.0));
}
float roundBox(vec2 q, vec2 b, float r) { return box(q, b - r) - r; }
float stroke(float d, float w) { return fill(abs(d) - w * 0.5); }
`;

const MAIN = `
void main() { outColor = vec4(clamp(effect(v_uv), 0.0, 1.0), 1.0); }`;

/**
 * Effects only know opaque pictures. Drawing one over black and over white tells
 * how see-through the result is.
 */
const MAIN_WITH_ALPHA = `
void main() {
	COVER = textureLod(u_image, v_uv, 0.0).a;
	vec3 dark = clamp(effect(v_uv), 0.0, 1.0);
	SHADE = 1.0;
	vec3 light = clamp(effect(v_uv), 0.0, 1.0);
	float alpha = 1.0 - clamp(dot(light - dark, vec3(1.0 / 3.0)), 0.0, 1.0);
	outColor = vec4(dark, max(alpha, max(dark.r, max(dark.g, dark.b))));
}`;

export function buildLookShader({
	shader,
	hasAlpha,
}: {
	shader: string;
	hasAlpha: boolean;
}): string {
	return (
		PRELUDE +
		FRAGMENT_TOOLKIT +
		EFFECT_TOOLKIT +
		shader +
		(hasAlpha ? MAIN_WITH_ALPHA : MAIN)
	);
}
