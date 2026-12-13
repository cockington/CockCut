import { color, fx } from "../builders";
import { defineEffects } from "../define";

const grid = (columns: number, rows: number) =>
	fx(`vec2 n = vec2(${columns}.0, ${rows}.0), g = fract(uv * n);
	float a = n.y / n.x;
	vec2 v = a > 1.0 ? vec2(g.x - 0.5, (g.y - 0.5) / a) + 0.5 : vec2((g.x - 0.5) * a, g.y - 0.5) + 0.5;
	c = srcLod(v, 0.5);`);

/** Keeps the angle of each copy from a circle of `count` mirrors. */
const kaleidoscope = (count: number, extra = "") =>
	fx(`vec2 v = turn(TIME * 0.25) * q / SIZE;
	float r = length(v), w = PI / ${count}.0, a = abs(mod(atan(v.y, v.x), 2.0 * w) - w);
	v = vec2(cos(a), sin(a)) * r;
	c = src(unsq(turn(TIME * 0.12) * v + vec2(0.05, 0.02)));
	${extra}`);

export const SPLIT_EFFECTS = defineEffects({
	category: "split",
	entries: {
		"split-2": ["Two Screens", "duplicate half side", grid(2, 1)],
		"split-2-stack": ["Two Stacked", "duplicate half top bottom", grid(1, 2)],
		"split-3": ["Three Screens", "triple panels columns", grid(3, 1)],
		"split-3-stack": ["Three Stacked", "triple panels rows tiktok", grid(1, 3)],
		"split-4": ["Four Screens", "quad grid multi", grid(2, 2)],
		"split-6": ["Six Screens", "grid multi wall", grid(3, 2)],
		"split-9": ["Nine Screens", "grid multi wall", grid(3, 3)],
		"split-36": ["36 Copies", "grid multi wall tiny", grid(6, 6)],
		"split-grow": ["Multiplying Screens", "grid increase beat wall", fx(`float n = exp2(mod(floor(TIME * 2.0), 4.0));
	c = srcLod(fract((uv - 0.5) * n + 0.5 * mod(n + 1.0, 2.0)), 0.5);`), 1.2],
		"split-four-color": ["Pop Art Four", "warhol color grid poster", fx(`vec2 id = floor(uv * 2.0);
	float i = id.x + id.y * 2.0, l = luma(srcLod(fract(uv * 2.0), 0.5));
	float h = i * 0.27 + 0.02;
	c = keep(hued(l < 0.3 ? hsv(h + 0.55, 0.85, 0.35) : l < 0.6 ? hsv(h + 0.25, 0.85, 0.95) : hsv(h, 0.65, 1.0)));`)],
		"split-nine-delay": ["Marquee Grid", "nine screens light chase", fx(`vec2 id = floor(uv * 3.0);
	float i = id.x + id.y * 3.0, on = step(0.5, 1.0 - abs(mod(floor(TIME * 6.0), 9.0) - i));
	c = srcLod(fract(uv * 3.0), 0.5);
	c = mix(vec3(luma(c)) * 0.45, c * 1.2, on);`)],
		"split-black": ["Three-Part B&W", "strips mono color middle", fx(`float i = floor(uv.y * 3.0);
	c = i == 1.0 ? c : vec3(luma(src(scaled(uv, 1.12)))) * 0.8;
	c = mix(c, vec3(1.0), fill(abs(abs(uv.y - 0.5) - 0.1667) - 0.003));`)],
		"split-blur": ["Blurred Sides", "vertical background middle fill", fx(`float w = 0.34, x = (uv.x - 0.5) / w * 0.5 + 0.5;
	c = abs(uv.x - 0.5) < w * 0.5 ? src(vec2((uv.x - 0.5) + 0.5, uv.y)) : haze(scaled(uv, 1.3), 0.04) * 0.75;`)],
		"mirror-h": ["Mirror", "flip symmetry left right", fx(`c = src(vec2(0.5 - abs(uv.x - 0.5), uv.y));`)],
		"mirror-right": ["Mirror Right", "flip symmetry half", fx(`c = src(vec2(0.5 + abs(uv.x - 0.5), uv.y));`)],
		"mirror-v": ["Ceiling Mirror", "flip symmetry top bottom", fx(`c = src(vec2(uv.x, 0.5 + abs(uv.y - 0.5)));`)],
		"mirror-quad": ["Four-Way Mirror", "symmetry quad corners", fx(`c = src(0.5 - abs(uv - 0.5));`)],
		"mirror-slide": ["Moving Mirror", "symmetry shift slide", fx(`float x = 0.5 + 0.22 * sin(TIME * 1.6);
	c = src(vec2(x - abs(uv.x - x), uv.y));`)],
		"mirror-diagonal": ["Diagonal Mirror", "slant symmetry fold", fx(`vec2 d = vec2(0.7071), v = q;
	v -= 2.0 * max(0.0, dot(q, d)) * d;
	c = src(unsq(v));`)],
		"mirror-three": ["Triptych Mirror", "three panels flip", fx(`float x = uv.x * 3.0, i = floor(x), g = fract(x);
	c = src(vec2(0.333 + (mod(i, 2.0) < 1.0 ? 1.0 - g : g) / 3.0, uv.y));`)],
		"inception": ["World Fold", "city bend mirror dream", fx(`float y = 0.5 + 0.1 * sin(TIME);
	vec2 v = uv.y > y ? vec2(1.0 - uv.x, 2.0 * y - uv.y) : uv;
	c = src(v) * (1.0 - 0.5 * smoothstep(0.06, 0.0, abs(uv.y - y)));`)],
		"kaleidoscope-6": ["Kaleidoscope", "mirror pattern spinning symmetry", kaleidoscope(6)],
		"kaleidoscope-4": ["Cross Kaleidoscope", "mirror pattern spinning four", kaleidoscope(4)],
		"kaleidoscope-12": ["Flower Kaleidoscope", "mirror pattern spinning many", kaleidoscope(12, "c = grade(c, 1.25, 1.1, 0.0);")],
		"kaleidoscope-rainbow": ["Rainbow Kaleidoscope", "mirror pattern psychedelic color", kaleidoscope(8, "c = mix(c, overlay(c, hsv(r * 1.5 - TIME * 0.3, 0.8, 1.0)), 0.8);")],
		"kaleidoscope-triangle": ["Triangle Mirrors", "prism pattern tiles symmetry", fx(`vec2 v = turn(TIME * 0.2) * q * 1.6 / SIZE;
	for (int i = 0; i < 5; i++) {
		v.x = abs(v.x) - 0.4;
		float k = dot(v, vec2(-0.866, 0.5));
		v -= 2.0 * max(0.0, k) * vec2(-0.866, 0.5);
		v.y = abs(v.y) - 0.18;
	}
	c = src(unsq(v * 0.9));`)],
		"droste": ["Infinite Frames", "picture in picture loop endless", fx(`float s = 0.62, k = fract(TIME * 0.5);
	vec2 v = (uv - 0.5) * pow(s, k);
	float d = max(abs(v.x), abs(v.y)) * 2.0, n = floor(log(d) / log(s));
	v /= pow(s, max(0.0, n));
	c = srcLod(v + 0.5, max(0.0, n) * 0.7);
	c *= smoothstep(0.985, 0.97, max(abs(v.x), abs(v.y)) * 2.0);`)],
		"droste-spin": ["Spiral Frames", "picture in picture loop rotate", fx(`vec2 v = turn(TIME * 0.6) * q;
	float s = 0.7;
	vec3 sum = src(uv);
	for (float i = 0.0; i < 9.0; i++) {
		float k = pow(s, i + 1.0 - fract(TIME * 0.7));
		vec2 w = turn((i + 1.0 - fract(TIME * 0.7)) * 0.22) * q / k;
		if (abs(w.x) < aspect() * 0.5 && abs(w.y) < 0.5) sum = srcLod(unsq(w), min(i, 4.0)) * smoothstep(0.0, 0.015, min(aspect() * 0.5 - abs(w.x), 0.5 - abs(w.y)));
	}
	c = sum;`)],
		"stack-photos": ["Photo Stack", "pile layers prints rotated", fx(`c = haze(uv, 0.05) * 0.5;
	for (float i = 0.0; i < 5.0; i++) {
		float k = overshoot(clamp(TIME * 3.5 - i, 0.0, 1.0));
		if (TIME * 3.5 < i) break;
		vec2 v = turn((hash(i + 2.0) - 0.5) * 0.45) * (q - (vec2(hash(i), hash(i + 5.0)) - 0.5) * vec2(0.3, 0.14)) / (0.58 * (2.0 - k));
		vec2 b = vec2(aspect(), 1.0) * 0.5;
		float d = box(v, b);
		c *= 1.0 - 0.45 * smoothstep(0.07, 0.0, d);
		c = mix(c, vec3(0.97), fill((d - 0.03) * 0.58));
		c = d < 0.0 ? srcLod(unsq(v), 0.7) : c;
	}`), 1.8],
		"photo-fan": ["Photo Fan", "cards spread hand copies", fx(`c = haze(uv, 0.05) * 0.55;
	float o = 0.5 + 0.5 * sin(TIME * 1.6);
	for (float i = -2.0; i < 3.0; i++) {
		vec2 v = turn(i * 0.26 * o) * (q + vec2(0.0, 0.75)) - vec2(0.0, 0.75);
		v /= 0.56;
		vec2 b = vec2(aspect(), 1.0) * 0.5 * min(1.0, 0.9 / aspect());
		float d = box(v, b);
		c *= 1.0 - 0.4 * smoothstep(0.05, 0.0, d);
		c = mix(c, vec3(0.98), fill((d - 0.025) * 0.56));
		c = d < 0.0 ? srcLod(v / b * 0.5 + 0.5, 0.8) : c;
	}`)],
		"cube-3d": ["3D Cube", "rotate box faces space", fx(`vec3 col = haze(uv, 0.05) * 0.35;
	float a = TIME * 0.9, best = 1e9;
	float s = 0.42 * SIZE * min(1.0, aspect());
	for (int i = 0; i < 6; i++) {
		mat3 n = rotX(0.42) * rotY(a) * (i < 4 ? rotY(float(i) * PI * 0.5) : rotX(i == 4 ? PI * 0.5 : -PI * 0.5));
		vec3 center = -n[2] * s * 0.5 + vec3(0.0, 0.0, 0.35);
		vec3 eye = vec3(0.0, 0.0, -EYE), d = vec3(q, EYE);
		float h = dot(center - eye, n[2]) / dot(d, n[2]);
		vec3 p = eye + h * d - center;
		vec2 f = vec2(dot(p, n[0]), dot(p, n[1])) / s + 0.5;
		if (h > 0.0 && h < best && inside(f)) { best = h; col = srcLod(vec2((f.x - 0.5) / aspect() + 0.5, f.y), 0.7) * (0.65 + 0.4 * abs(n[2].z)); }
	}
	c = col;`)],
		"carousel-3d": ["3D Carousel", "rotate ring panels space", fx(`vec3 back = haze(uv, 0.06) * 0.35;
	vec4 best = vec4(back, 1e9);
	for (float i = 0.0; i < 6.0; i++) {
		float a = TIME * 0.7 + i * PI / 3.0;
		vec3 center = vec3(sin(a) * 1.05, 0.0, 1.5 - cos(a) * 1.05);
		mat3 m = rotY(-a);
		vec3 eye = vec3(0.0, 0.0, -EYE), d = vec3(q, EYE);
		float h = dot(center - eye, m[2]) / dot(d, m[2]);
		vec3 p = eye + h * d - center;
		vec2 f = vec2(dot(p, m[0]) / 0.95, dot(p, m[1]) / 0.95 * aspect()) + 0.5;
		if (h > 0.0 && h < best.w && inside(f)) best = vec4(srcLod(f, 1.0) * (0.45 + 0.6 * smoothstep(2.6, 0.4, center.z)), h);
	}
	c = best.rgb;`)],
		"wall-3d": ["Video Wall", "perspective screens room 3d", fx(`vec3 k = card(uv, vec3(0.0, 0.0, 0.1), rotY(0.5 + 0.12 * sin(TIME)));
	vec2 v = (k.xy - 0.5) * 2.2 + vec2(TIME * 0.12, 0.5), g = fract(v);
	c = srcLod(g, 1.0) * smoothstep(0.0, 0.03, min(min(g.x, 1.0 - g.x) * aspect(), min(g.y, 1.0 - g.y))) * clamp(1.7 - k.z * 0.55, 0.2, 1.2);`)],
		"strips-delay": ["Strip Zoom", "vertical bars offset scale", fx(`float i = floor(uv.x * 5.0);
	c = src(scaled(uv, 1.15 + 0.15 * sin(TIME * 2.5 + i * 1.1)));
	c *= smoothstep(0.0, 0.02, min(fract(uv.x * 5.0), 1.0 - fract(uv.x * 5.0)));`)],
		"split-diagonal": ["Diagonal Split", "slant two halves shift", fx(`float s = sign(q.x + q.y * 0.5);
	c = src(scaled(uv, 1.15) + vec2(0.05, -0.09) * s * sin(TIME * 2.0) * AMT);
	c = mix(c, vec3(1.0), fill(abs(q.x + q.y * 0.5) - 0.004));`)],
		"split-shift": ["Offset Halves", "cut slide top bottom", fx(`float s = sign(uv.y - 0.5);
	c = src(uv + vec2(s * 0.12 * AMT * sin(TIME * 2.2), 0.0));
	c *= smoothstep(0.0, 0.005, abs(uv.y - 0.5));`)],
		"center-window": ["Center Window", "zoom box picture inside", fx(`vec2 b = vec2(0.28 * min(aspect(), 1.2), 0.36) * SIZE;
	float d = box(q, b);
	vec3 big = haze(scaled(uv, 1.35), 0.02) * 0.65;
	c = d < 0.0 ? c : big * (1.0 - 0.4 * smoothstep(0.06, 0.0, d));
	c = mix(c, vec3(1.0), stroke(d, 0.008));`)],
		"comic-panels": ["Manga Panels", "comic three frames layout", fx(`vec2 v;
	float w = 0.0;
	if (uv.x < 0.42 + (uv.y - 0.5) * 0.16) { v = scaled(uv, 1.2) + vec2(0.14, 0.0); }
	else if (uv.y > 0.52 - (uv.x - 0.7) * 0.2) { v = scaled(uv, 1.9) + vec2(-0.12, 0.02); }
	else { v = scaled(uv, 1.5) + vec2(-0.12, 0.12); }
	w = min(abs(uv.x - 0.42 - (uv.y - 0.5) * 0.16) * aspect(), uv.x > 0.42 + (uv.y - 0.5) * 0.16 ? abs(uv.y - 0.52 + (uv.x - 0.7) * 0.2) : 1.0);
	c = src(v);
	c = mix(c, vec3(1.0), max(fill(w - 0.012), step(0.97, rim(uv, 0.6))));`)],
		"slit-scan": ["Slinky Twist", "rows rotate twist time", fx(`c = src(unsq(turn((uv.y - 0.5) * 1.6 * sin(TIME * 1.5) * AMT) * q));`)],
		"neon-panels": ["Neon Panels", "three screens glow frames", fx(`float x = uv.x * 3.0, i = floor(x);
	vec2 g = vec2(fract(x), uv.y);
	c = srcLod(vec2((g.x - 0.5) / 3.0 * 1.4 + 0.5, (g.y - 0.5) * 1.4 + 0.5), 0.0) * 0.95;
	vec2 b = vec2(aspect() / 6.0, 0.5) - 0.035;
	float d = roundBox((g - 0.5) * vec2(aspect() / 3.0, 1.0), b, 0.03);
	c *= fill(d);
	c = screen(c, mix(${color("#ff2fd0")}, ${color("#22e0ff")}, i * 0.5) * 0.005 / (abs(d) + 0.004) * (0.75 + 0.35 * sin(TIME * 4.0 + i * 2.0)));`)],
	},
});
