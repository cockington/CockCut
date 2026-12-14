/**
 * Motion is kept as a share of the picture's size: in `xy` from the first
 * picture to the second, in `zw` the way back.
 */
const HEADER = `#version 300 es
precision highp float;
in vec2 v_uv;
out vec4 fragColor;
`;

/** The brightness of both pictures, small, in `r` and `g`. */
export const BRIGHTNESS_SHADER = `${HEADER}
uniform sampler2D u_from, u_to;
uniform float u_lod;
const vec3 LUMA = vec3(0.299, 0.587, 0.114);
void main() {
	fragColor = vec4(
		dot(textureLod(u_from, v_uv, u_lod).rgb, LUMA),
		dot(textureLod(u_to, v_uv, u_lod).rgb, LUMA),
		0.0, 1.0
	);
}`;

/**
 * One step towards the motion: start from what the pixels around found, then
 * correct it by how much the two pictures still differ there. Pixels of
 * another brightness count less, so things keep their own motion up to the edge.
 */
export const MOTION_SHADER = `${HEADER}
uniform sampler2D u_brightness, u_motion;
uniform vec2 u_size;
uniform float u_lod;
const float STIFFNESS = 0.0006;

vec2 look(vec2 at) { return textureLod(u_brightness, at, u_lod).rg; }

vec2 correct(vec2 motion, float here, int other) {
	vec2 at = v_uv + motion;
	if (any(lessThan(at, vec2(0.0))) || any(greaterThan(at, vec2(1.0)))) return motion;
	vec2 px = 1.0 / u_size;
	vec2 x = vec2(px.x, 0.0);
	vec2 y = vec2(0.0, px.y);
	vec2 there = 0.5 * vec2(
		look(at + x)[other] - look(at - x)[other],
		look(at + y)[other] - look(at - y)[other]
	);
	vec2 slope = 0.5 * vec2(
		look(v_uv + x)[1 - other] - look(v_uv - x)[1 - other],
		look(v_uv + y)[1 - other] - look(v_uv - y)[1 - other]
	);
	vec2 gradient = 0.5 * (there + slope);
	float left = look(at)[other] - here;
	vec2 step = gradient * left / (STIFFNESS + dot(gradient, gradient));
	return motion - clamp(step, -1.0, 1.0) * px;
}

void main() {
	vec2 px = 1.0 / u_size;
	vec2 here = look(v_uv);
	vec4 sum = vec4(0.0);
	vec2 total = vec2(0.0);
	for (int y = -1; y <= 1; y++) {
		for (int x = -1; x <= 1; x++) {
			if (x == 0 && y == 0) continue;
			vec2 at = v_uv + vec2(x, y) * px;
			vec2 away = (look(at) - here) * 12.0;
			vec2 weight = (x == 0 || y == 0 ? 2.0 : 1.0) * (exp(-away * away) + 0.02);
			sum += texture(u_motion, at) * weight.xxyy;
			total += weight;
		}
	}
	vec4 motion = sum / total.xxyy;
	fragColor = vec4(correct(motion.xy, here.x, 1), correct(motion.zw, here.y, 0));
}`;

/** How far apart the pictures stay after all that, to notice a cut. */
export const REMAINDER_SHADER = `${HEADER}
uniform sampler2D u_brightness, u_motion;
void main() {
	vec4 motion = texture(u_motion, v_uv);
	float from = textureLod(u_brightness, v_uv, 0.0).r;
	float to = textureLod(u_brightness, v_uv + motion.xy, 0.0).g;
	fragColor = vec4(abs(from - to), 0.0, 0.0, 1.0);
}`;

export const COPY_SHADER = `${HEADER}
uniform sampler2D u_motion;
void main() { fragColor = texture(u_motion, v_uv); }`;

/** The picture at `u_share` of the way from the first to the second. */
export const PICTURE_SHADER = `${HEADER}
uniform sampler2D u_from, u_to, u_motion, u_remainder;
uniform float u_share, u_moves;
const float CUT = 0.16;

vec4 get(sampler2D picture, vec2 at) {
	return textureLod(picture, clamp(at, 0.0, 1.0), 0.0);
}

/** How well the way there and the way back agree: not behind something. */
float trust(vec2 there, vec2 back) {
	vec2 gap = (there + back) * 100.0;
	return exp(-dot(gap, gap)) + 0.01;
}

void main() {
	if (u_moves < 0.5) {
		fragColor = mix(get(u_from, v_uv), get(u_to, v_uv), u_share);
		return;
	}
	if (textureLod(u_remainder, vec2(0.5), 20.0).r > CUT) {
		fragColor = u_share < 0.51 ? get(u_from, v_uv) : get(u_to, v_uv);
		return;
	}
	float rest = 1.0 - u_share;
	vec2 there = texture(u_motion, v_uv).xy;
	vec2 back = texture(u_motion, v_uv).zw;
	for (int i = 0; i < 3; i++) {
		there = texture(u_motion, v_uv - there * u_share).xy;
		back = texture(u_motion, v_uv - back * rest).zw;
	}
	vec2 fromAt = v_uv - there * u_share;
	vec2 toAt = v_uv - back * rest;
	float fromWeight = rest * trust(there, texture(u_motion, fromAt + there).zw);
	float toWeight = u_share * trust(back, texture(u_motion, toAt + back).xy);
	fragColor = mix(
		get(u_from, fromAt),
		get(u_to, toAt),
		toWeight / max(1e-6, fromWeight + toWeight)
	);
}`;
