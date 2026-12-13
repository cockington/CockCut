/** More GLSL helpers, appended to the prelude for every transition. */
export const FRAGMENT_TOOLKIT = `
// Centred coordinates, one unit tall and undistorted, and back.
vec2 sq(vec2 uv) { return (uv - 0.5) * vec2(aspect(), 1.0); }
vec2 unsq(vec2 q) { return q / vec2(aspect(), 1.0) + 0.5; }
bool inside(vec2 uv) { return uv.x >= 0.0 && uv.x <= 1.0 && uv.y >= 0.0 && uv.y <= 1.0; }
mat2 turn(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }

float ramp(float a, float b, float x) { return clamp((x - a) / (b - a), 0.0, 1.0); }
float easeIn(float t) { return t * t * t; }
float easeOut(float t) { return 1.0 - pow(1.0 - t, 3.0); }
float overshoot(float t) { float u = t - 1.0; return 1.0 + 2.7 * u * u * u + 1.7 * u * u; }
float bounce(float t) {
	if (t < 0.3636) return 7.5625 * t * t;
	if (t < 0.7273) { t -= 0.5455; return 7.5625 * t * t + 0.75; }
	if (t < 0.9091) { t -= 0.8182; return 7.5625 * t * t + 0.9375; }
	t -= 0.9545; return min(1.0, 7.5625 * t * t + 0.984375);
}
// Rushes up to 1 on the cut and settles back down after it.
float punch(float p) { return pow(peak(p), 3.0); }
vec2 tremor(float t) { return vec2(noise(vec2(t, 1.0)), noise(vec2(t * 1.2, 9.0))) - 0.5; }

vec3 screen(vec3 a, vec3 b) { return 1.0 - (1.0 - a) * (1.0 - clamp(b, 0.0, 1.0)); }
vec3 rainbow(float h) { return 0.5 + 0.5 * cos(2.0 * PI * (h + vec3(0.0, 0.33, 0.67))); }
vec3 heatmap(float t) {
	return clamp(vec3(t * 3.0 - 1.0, sin(t * PI) * 1.1 - 0.15 + pow(t, 6.0), sin(t * 2.2 + 0.5) * 0.9 - t * 0.6 + pow(t, 8.0)), 0.0, 1.0);
}
float cloudy(vec2 v) { return clamp((fbm(v) - 0.22) / 0.52, 0.0, 1.0); }

// A crossfade hidden inside whatever happens around the cut.
vec3 both(vec2 uv, float p) { return mix(from(uv), to(uv), smoothstep(0.35, 0.65, p)); }
vec3 smear(vec2 uv, vec2 d, float p) {
	vec3 sum = vec3(0.0);
	float j = jitter(uv);
	for (int i = 0; i < 24; i++) sum += both(uv + d * ((float(i) + j) / 24.0 - 0.5), p);
	return sum / 24.0;
}
vec3 soft(vec2 uv, float radius, float p) {
	float start = jitter(uv) * 2.0 * PI;
	vec3 sum = vec3(0.0);
	for (int i = 0; i < 32; i++) {
		float r = sqrt((float(i) + 0.5) / 32.0) * radius;
		float a = float(i) * 2.39996 + start;
		sum += both(uv + vec2(cos(a) / aspect(), sin(a)) * r, p);
	}
	return sum / 32.0;
}
vec3 fringed(vec2 uv, vec2 d, float p) {
	return vec3(side(uv + d, p).r, side(uv, p).g, side(uv - d, p).b);
}

// Signed distances: negative inside.
float fill(float d) { float w = 1.5 / u_resolution.y; return smoothstep(w, -w, d); }
float box(vec2 q, vec2 b) { vec2 d = abs(q) - b; return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0); }
float segment(vec2 q, vec2 a, vec2 b) {
	vec2 pa = q - a, ba = b - a;
	return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0));
}
float hexagon(vec2 q, float r) { q = abs(q); return max(dot(q, vec2(0.866, 0.5)), q.y) - r; }
float heart(vec2 q) {
	q = vec2(abs(q.x), q.y + 0.55);
	if (q.y + q.x > 1.0) return length(q - vec2(0.25, 0.75)) - 0.35355;
	vec2 a = q - vec2(0.0, 1.0), b = q - 0.5 * max(q.x + q.y, 0.0);
	return sqrt(min(dot(a, a), dot(b, b))) * sign(q.x - q.y);
}
float star(vec2 q, float r, float inner) {
	const vec2 k1 = vec2(0.809017, -0.587785);
	const vec2 k2 = vec2(-0.809017, -0.587785);
	q.x = abs(q.x);
	q -= 2.0 * max(dot(k1, q), 0.0) * k1;
	q -= 2.0 * max(dot(k2, q), 0.0) * k2;
	q.x = abs(q.x);
	q.y -= r;
	vec2 ba = inner * vec2(-k1.y, k1.x) - vec2(0.0, 1.0);
	float h = clamp(dot(q, ba) / dot(ba, ba), 0.0, r);
	return length(q - ba * h) * sign(q.y * ba.x - q.x * ba.y);
}

// Frames as cards in space. The eye sits EYE in front of the screen plane, so a
// card at the origin with no rotation fills the frame exactly; +z is away.
const float EYE = 1.6;
const vec3 VOID = vec3(0.03);
mat3 rotY(float a) { float c = cos(a), s = sin(a); return mat3(c, 0.0, s, 0.0, 1.0, 0.0, -s, 0.0, c); }
mat3 rotX(float a) { float c = cos(a), s = sin(a); return mat3(1.0, 0.0, 0.0, 0.0, c, s, 0.0, -s, c); }
mat3 rotZ(float a) { float c = cos(a), s = sin(a); return mat3(c, s, 0.0, -s, c, 0.0, 0.0, 0.0, 1.0); }
// Card coordinates in xy, distance in z.
vec3 card(vec2 uv, vec3 center, mat3 m) {
	vec3 eye = vec3(0.0, 0.0, -EYE), d = vec3(sq(uv), EYE);
	float t = dot(center - eye, m[2]) / dot(d, m[2]);
	vec3 h = eye + t * d - center;
	return vec3(dot(h, m[0]) / aspect() + 0.5, dot(h, m[1]) + 0.5, t);
}
// Draws a card into best (colour + distance) if it is the nearest so far.
void put(inout vec4 best, vec3 k, bool incoming, float light) {
	if (k.z <= 0.0 || k.z >= best.w || !inside(k.xy)) return;
	best = vec4((incoming ? to(k.xy) : from(k.xy)) * light, k.z);
}
`;
