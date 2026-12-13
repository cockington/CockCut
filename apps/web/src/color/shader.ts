/**
 * Colours go through a 3D table; the rest needs the pixels around each one.
 * Wide blurs read smaller copies of the picture, so they cost a few samples.
 * Colours are multiplied by their opacity until they reach the table.
 */
export const GRADE_SHADER = `#version 300 es
precision highp float;
precision highp sampler3D;
in vec2 v_uv;
out vec4 outColor;
uniform sampler2D u_image;
uniform sampler3D u_lut;
uniform float u_lutSize;
uniform vec2 u_size;
uniform float u_seed;
uniform float u_sharpen, u_clarity, u_soften, u_glow, u_grain, u_vignette;
uniform float u_shift, u_lines, u_edgeBlur;
uniform vec3 u_lightColor;
uniform vec3 u_light;

float luma(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
float hash(vec3 p) {
	p = fract(p * vec3(0.1031, 0.1030, 0.0973));
	p += dot(p, p.yxz + 33.33);
	return fract((p.x + p.y) * p.z);
}
// One pixel of a picture 1080 pixels high, whatever the size of this one.
float unit() { return min(u_size.x, u_size.y) / 1080.0; }

vec4 blurred(vec2 uv, float radius) {
	float lod = max(0.0, log2(max(radius, 0.01)) - 0.5);
	vec2 reach = radius / u_size;
	vec4 sum = textureLod(u_image, uv, lod) * 0.16;
	for (int i = 0; i < 6; i++) {
		float a = float(i) * 1.0471976;
		vec2 d = vec2(cos(a), sin(a));
		sum += textureLod(u_image, uv + d * reach * 0.6, lod) * 0.09;
		sum += textureLod(u_image, uv + vec2(-d.y, d.x) * reach * 1.3, lod) * 0.05;
	}
	return sum;
}
vec3 straight(vec4 c) { return c.a > 0.0 ? c.rgb / c.a : vec3(0.0); }
vec3 graded(vec3 c) {
	return texture(u_lut, clamp(c, 0.0, 1.0) * (1.0 - 1.0 / u_lutSize) + 0.5 / u_lutSize).rgb;
}

void main() {
	vec2 uv = v_uv;
	vec2 around = (uv - 0.5) * 2.0;
	float px = unit();
	vec4 color = texture(u_image, uv);
	if (u_shift > 0.0) {
		vec2 slide = vec2(u_shift * 14.0 * px / u_size.x, 0.0);
		color.r = texture(u_image, uv + slide).r;
		color.b = texture(u_image, uv - slide).b;
	}
	if (u_edgeBlur > 0.0) {
		float away = smoothstep(0.3, 0.95, length(around * vec2(0.85, 0.75)));
		float radius = away * u_edgeBlur * 26.0 * px;
		if (radius > 0.5) color = mix(color, blurred(uv, radius), min(1.0, away * 3.0));
	}
	float alpha = color.a;
	if (u_soften > 0.0) {
		// Only smooths what is nearly even, like skin, and leaves the edges.
		vec4 smoother = blurred(uv, 7.0 * px);
		float even = 1.0 - smoothstep(0.03, 0.16, length(smoother.rgb - color.rgb));
		color.rgb = mix(color.rgb, smoother.rgb, even * u_soften * 0.85);
	}
	if (u_sharpen > 0.0) {
		color.rgb += (color.rgb - blurred(uv, 1.4 * max(1.0, px)).rgb) * u_sharpen * 2.2;
	}
	if (u_clarity != 0.0) {
		vec3 local = blurred(uv, 48.0 * px).rgb;
		float middle = 1.0 - pow(abs(luma(color.rgb) * 2.0 - 1.0), 2.0);
		color.rgb += (color.rgb - local) * u_clarity * 0.55 * (0.35 + 0.65 * middle);
	}
	vec3 c = graded(alpha > 0.0 ? color.rgb / alpha : vec3(0.0));

	if (u_glow > 0.0) {
		vec3 halo = 0.5 * graded(straight(blurred(uv, 14.0 * px)))
			+ 0.5 * graded(straight(blurred(uv, 60.0 * px)));
		halo *= smoothstep(0.25, 0.95, luma(halo));
		c = 1.0 - (1.0 - c) * (1.0 - halo * u_glow * 0.75);
	}
	if (u_lightColor != vec3(0.0)) {
		vec2 gap = (uv - vec2(u_light.x, 1.0 - u_light.y)) * vec2(u_size.x / u_size.y, 1.0);
		c = 1.0 - (1.0 - c) * (1.0 - u_lightColor * exp(-dot(gap, gap) / (u_light.z * u_light.z)));
	}
	if (u_vignette != 0.0) {
		float edge = smoothstep(0.35, 1.35, length(around));
		c = u_vignette > 0.0 ? c * (1.0 - edge * u_vignette * 0.95) : mix(c, vec3(1.0), edge * -u_vignette * 0.9);
	}
	if (u_lines > 0.0) {
		float row = sin(uv.y * u_size.y / max(1.0, px * 1.5) * 1.5707963);
		c *= 1.0 - u_lines * 0.3 * (0.5 + 0.5 * row);
	}
	if (u_grain > 0.0) {
		vec2 cell = floor(uv * u_size / max(1.0, px * 1.4));
		float n = hash(vec3(cell, u_seed)) + hash(vec3(cell + 71.0, u_seed)) - 1.0;
		c += n * u_grain * 0.2 * (1.0 - 0.6 * abs(luma(c) * 2.0 - 1.0));
	}
	outColor = vec4(clamp(c, 0.0, 1.0) * alpha, alpha);
}`;
