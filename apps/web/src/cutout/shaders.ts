const HEADER = `#version 300 es
precision highp float;
in vec2 v_uv;
out vec4 color;
uniform vec2 u_size;
`;

/** How much of every pixel stays, before the edges are changed. */
export const MATTE_SHADER = `${HEADER}
uniform sampler2D u_image;
uniform sampler2D u_matte;
uniform bool u_hasMatte;
uniform bool u_hasKey;
uniform bool u_isEmpty;
uniform vec3 u_key;
uniform vec3 u_keyAmounts;

vec2 chroma(vec3 c) {
	return vec2(dot(c, vec3(-0.1687, -0.3313, 0.5)), dot(c, vec3(0.5, -0.4187, -0.0813)));
}
float luma(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }
vec3 plain(vec4 c) { return c.a > 0.0 ? c.rgb / c.a : vec3(0.0); }

// The matte is much smaller than the picture. Its edges go where the picture
// has edges: what looks alike is taken to be the same thing.
float readMatte(vec3 here) {
	vec2 cell = 1.0 / vec2(textureSize(u_matte, 0));
	float lod = max(0.0, log2(u_size.x * cell.x));
	float middle = texture(u_matte, v_uv).r;
	float sum = 0.0, weights = 0.0, low = 1.0, high = 0.0;
	for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) {
		vec2 at = v_uv + vec2(x, y) * cell;
		float value = texture(u_matte, at).r;
		vec3 there = plain(textureLod(u_image, at, lod));
		vec3 apart = there - here;
		float weight = exp(-float(x * x + y * y) * 0.3 - dot(apart, apart) * 40.0) + 1e-5;
		sum += value * weight;
		weights += weight;
		low = min(low, value);
		high = max(high, value);
	}
	float edge = smoothstep(0.15, 0.6, high - low);
	return smoothstep(0.05, 0.95, mix(middle, sum / weights, edge));
}

void main() {
	vec4 picture = texture(u_image, v_uv);
	vec3 here = plain(picture);
	float keep = u_isEmpty ? 0.0 : 1.0;
	if (u_hasMatte) keep = readMatte(here);
	if (u_hasKey) {
		vec2 key = chroma(u_key);
		// Black, white and gray screens have no color to go by.
		float grayness = 1.0 - smoothstep(0.04, 0.16, length(key));
		float apart = length(vec2(
			length(chroma(here) - key),
			(luma(here) - luma(u_key)) * mix(0.12, 1.0, grayness)));
		float from = u_keyAmounts.x * 0.42;
		keep *= smoothstep(from, from + 0.01 + u_keyAmounts.y * 0.3, apart);
	}
	color = vec4(keep, 0.0, 0.0, 1.0);
}`;

/** One direction of a gaussian blur. */
export const BLUR_SHADER = `${HEADER}
uniform sampler2D u_matte;
uniform vec2 u_step;
void main() {
	float sum = 0.0, weights = 0.0;
	for (int i = -12; i <= 12; i++) {
		float at = float(i) / 12.0;
		float weight = exp(-at * at * 3.0);
		sum += texture(u_matte, v_uv + u_step * at).r * weight;
		weights += weight;
	}
	color = vec4(sum / weights, 0.0, 0.0, 1.0);
}`;

export const CUT_SHADER = `${HEADER}
uniform sampler2D u_image;
uniform sampler2D u_matte;
uniform sampler2D u_brush;
uniform bool u_hasKey;
uniform bool u_isInverted;
uniform bool u_isBlurred;
uniform float u_grow;
uniform float u_feather;
uniform vec3 u_key;
uniform vec3 u_keyAmounts;

vec2 chroma(vec3 c) {
	return vec2(dot(c, vec3(-0.1687, -0.3313, 0.5)), dot(c, vec3(0.5, -0.4187, -0.0813)));
}

void main() {
	vec4 picture = texture(u_image, v_uv);
	float keep = texture(u_matte, v_uv).r;
	if (u_isBlurred) {
		float middle = 0.5 - u_grow * 0.46;
		float reach = min(0.06 + u_feather * 0.44, min(middle, 1.0 - middle) - 0.005);
		keep = smoothstep(middle - reach, middle + reach, keep);
	}
	vec4 brush = texture(u_brush, v_uv);
	keep = keep * (1.0 - brush.a) + brush.r;
	if (u_isInverted) keep = 1.0 - keep;
	vec3 rgb = picture.rgb;
	if (u_hasKey && !u_isInverted) {
		vec2 key = chroma(u_key);
		float size = length(key);
		if (size > 0.04) {
			vec2 way = key / size;
			vec2 own = chroma(rgb);
			float extra = max(0.0, dot(own, way)) * u_keyAmounts.z;
			// What is far from the screen's color keeps its own.
			extra *= 1.0 - smoothstep(0.5, 0.95, length(own - key) / (size * 2.0));
			vec2 off = -way * extra;
			rgb += vec3(1.402 * off.y, -0.3441 * off.x - 0.7141 * off.y, 1.772 * off.x);
			rgb = clamp(rgb, 0.0, picture.a);
		}
	}
	color = vec4(rgb, picture.a) * keep;
}`;

/** Coordinates of the nearest solid pixel, two bytes each. */
const SEED_CODE = `
vec4 pack(vec2 at) {
	vec2 value = floor(clamp(at, 0.0, 1.0) * 65534.0 + 0.5);
	vec2 high = floor(value / 256.0);
	return vec4(high.x, value.x - high.x * 256.0, high.y, value.y - high.y * 256.0) / 255.0;
}
vec2 unpack(vec4 seed) {
	vec4 bytes = floor(seed * 255.0 + 0.5);
	return vec2(bytes.x * 256.0 + bytes.y, bytes.z * 256.0 + bytes.w) / 65534.0;
}
bool isSeed(vec4 seed) { return seed.x + seed.y + seed.z + seed.w < 3.999; }
`;

export const SEED_SHADER = `${HEADER}${SEED_CODE}
uniform sampler2D u_image;
void main() {
	color = texture(u_image, v_uv).a > 0.5 ? pack(v_uv) : vec4(1.0);
}`;

export const SPREAD_SHADER = `${HEADER}${SEED_CODE}
uniform sampler2D u_seeds;
uniform float u_jump;
void main() {
	vec4 best = vec4(1.0);
	float nearest = 1e9;
	for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
		vec2 at = v_uv + vec2(x, y) * u_jump / u_size;
		if (at != clamp(at, 0.0, 1.0)) continue;
		vec4 seed = texture(u_seeds, at);
		if (!isSeed(seed)) continue;
		float apart = length((unpack(seed) - v_uv) * u_size);
		if (apart < nearest) { nearest = apart; best = seed; }
	}
	color = best;
}`;

export const OUTLINE_SHADER = `${HEADER}${SEED_CODE}
uniform sampler2D u_image;
uniform sampler2D u_seeds;
uniform int u_style;
uniform vec3 u_color;
uniform float u_width;
uniform float u_distance;
uniform float u_opacity;

float hash(vec2 v) { return fract(sin(dot(v, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 v) {
	vec2 i = floor(v), f = fract(v);
	f = f * f * (3.0 - 2.0 * f);
	return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
		mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
vec3 hue(float h) { return clamp(abs(mod(h * 6.0 + vec3(0, 4, 2), 6.0) - 3.0) - 1.0, 0.0, 1.0); }

// How far the cutout is, in pixels, and which point of it is the closest.
vec3 reach(vec2 uv) {
	vec3 best = vec3(1e5, uv);
	vec2 cell = 1.0 / vec2(textureSize(u_seeds, 0));
	for (int y = 0; y <= 1; y++) for (int x = 0; x <= 1; x++) {
		vec4 seed = texture(u_seeds, uv + (vec2(x, y) - 0.5) * cell);
		if (!isSeed(seed)) continue;
		vec2 at = unpack(seed);
		float apart = length((at - uv) * u_size);
		if (apart < best.x) best = vec3(apart, at);
	}
	return best;
}
float band(float d, float from, float to) {
	return smoothstep(from - 0.8, from + 0.8, d) * (1.0 - smoothstep(to - 0.8, to + 0.8, d));
}
vec4 over(vec4 top, vec4 bottom) { return top + bottom * (1.0 - top.a); }

void main() {
	vec4 picture = texture(u_image, v_uv);
	vec3 near = reach(v_uv);
	float d = near.x, w = u_width, gap = u_distance, unit = min(u_size.x, u_size.y);
	// By its own place, as that of the edge jumps from hair to hair.
	vec2 spot = (v_uv - 0.5) * u_size;
	float around = atan(spot.y, spot.x) / 6.2831853;
	float steps = max(8.0, floor(unit * 2.4 / max(w * 3.0, 6.0)));
	// Without a gap it goes under the picture's own soft edge.
	float from = gap > 0.5 ? gap : -2.0;
	vec3 rgb = u_color;
	float a = 0.0;
	vec4 extra = vec4(0.0);
	if (u_style == 0) a = band(d, from, gap + w);
	else if (u_style == 1) a = band(d, from, gap + w * 0.4) + band(d, gap + w * 0.8, gap + w * 1.2);
	else if (u_style == 2) a = band(d, from, gap + w * 0.3) + 0.6 * band(d, gap + w * 0.7, gap + w)
		+ 0.3 * band(d, gap + w * 1.4, gap + w * 1.7);
	else if (u_style == 3) a = band(d, max(gap, w * 0.4), max(gap, w * 0.4) + w * 0.6)
		* smoothstep(0.0, 0.08, abs(fract(around * steps) - 0.5) - 0.18);
	else if (u_style == 4) {
		float middle = gap + w * 0.6;
		float along = (fract(around * steps) - 0.5) / steps * 6.2831853 * length(spot);
		a = 1.0 - smoothstep(w * 0.35 - 0.8, w * 0.35 + 0.8, length(vec2(along, d - middle)));
	}
	else if (u_style == 5) {
		vec2 at = v_uv * u_size / unit;
		float one = (noise(at * 26.0) - 0.5) * w * 1.1, two = (noise(at * 31.0 + 9.0) - 0.5) * w * 1.4;
		float line = max(1.2, w * 0.16);
		a = max(band(d + one, gap + w * 0.5 - line, gap + w * 0.5 + line),
			0.8 * band(d + two, gap + w * 0.75 - line, gap + w * 0.75 + line));
	}
	else if (u_style == 6) a = exp(-pow(max(0.0, d - gap) / (w * 1.4 + 1.0), 1.4) * 1.8);
	else if (u_style == 7) {
		float line = max(1.0, w * 0.22), middle = gap + line;
		float core = band(d, middle - line, middle + line);
		float glow = exp(-abs(d - middle) / (w * 0.9 + 1.0) * 1.7);
		rgb = mix(u_color, vec3(1.0), core * 0.85);
		a = max(core, glow * 0.85);
	}
	else if (u_style == 8) {
		a = band(d, -2.0, gap + w);
		float under = reach(v_uv + vec2(-0.25, 0.5) * (w + 4.0) / u_size).x;
		extra = vec4(0.0, 0.0, 0.0, 0.42 * (1.0 - smoothstep(gap + w * 0.6, gap + w * 1.5 + 3.0, under)));
	}
	else if (u_style == 9) {
		vec2 off = vec2(-1.0, 1.0) * (gap + w) / u_size;
		a = texture(u_image, v_uv + off).a;
	}
	else if (u_style == 10) {
		float under = reach(v_uv + vec2(-0.7, 1.0) * (gap + w * 0.6) / u_size).x;
		a = 0.75 * (1.0 - smoothstep(0.0, w * 1.3 + 2.0, under));
	}
	else if (u_style == 11) { a = band(d, from, gap + w); rgb = mix(vec3(1.0), hue(fract(around + 0.5)), 0.85); }
	else if (u_style == 12) {
		vec2 at = v_uv * u_size / unit;
		float rough = (noise(at * 18.0) - 0.5) * w * 1.1 + (noise(at * 70.0) - 0.5) * w * 0.4;
		a = band(d + rough, -2.0 - w, gap + w);
		rgb *= 0.9 + 0.1 * noise(at * 160.0);
	}
	else {
		float spike = abs(fract(around * steps) - 0.5) * 2.0;
		a = band(d, from, gap + w * (0.25 + 1.25 * spike));
	}
	a = clamp(a, 0.0, 1.0) * u_opacity;
	color = over(picture, over(vec4(rgb * a, a), vec4(extra.rgb, 1.0) * extra.a * u_opacity));
}`;
