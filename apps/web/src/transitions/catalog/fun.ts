import { badge, moving, paint } from "../shaders/builders";
import { defineTransitions } from "./define";

/** A round sticker face. `features` draws on `art` from `v` (radius 1). */
function face({ skin, features }: { skin: string; features: string }): string {
	return badge(`float r = length(v);
	art = vec4(mix(${skin}, vec3(0.12, 0.05, 0.05), smoothstep(0.9, 0.94, r) * (1.0 - ramp(0.35, 0.45, p))), smoothstep(1.02, 1.0, r));
	vec2 m = vec2(abs(v.x), v.y);
	vec3 ink = vec3(0.14, 0.06, 0.04);
	${features}`);
}

const INK = (d: string) =>
	`art.rgb = mix(art.rgb, ink, smoothstep(0.02, -0.02, ${d}));`;

/** Lens shutter blades. `n` is how many. */
const APERTURE = `float blades(vec2 q, float open, float n) {
	float d = -9.0;
	for (float i = 0.0; i < n; i++) {
		float a = i / n * 6.2832 + (1.0 - open) * 0.9;
		d = max(d, dot(q, vec2(cos(a), sin(a))));
	}
	return d - open;
}`;

/** Seven-segment digit, about 0.5 wide and 1 tall. */
const DIGIT = `float digit(vec2 v, float n) {
	int on = n < 1.5 ? 6 : n < 2.5 ? 91 : 79;
	vec2 a[7] = vec2[7](vec2(-0.2, 0.45), vec2(0.25, 0.4), vec2(0.25, -0.05), vec2(-0.2, -0.45), vec2(-0.25, -0.05), vec2(-0.25, 0.05), vec2(-0.2, 0.0));
	vec2 b[7] = vec2[7](vec2(0.2, 0.45), vec2(0.25, 0.05), vec2(0.25, -0.4), vec2(0.2, -0.45), vec2(-0.25, -0.4), vec2(-0.25, 0.4), vec2(0.2, 0.0));
	float d = 9.0;
	for (int i = 0; i < 7; i++) if (((on >> i) & 1) == 1) d = min(d, segment(v, a[i], b[i]));
	return d - 0.045;
}`;

export const FUN_TRANSITIONS = defineTransitions({
	category: "fun",
	entries: {
		happy: [
			"Happy",
			0.8,
			"smile emoji face laugh joy",
			face({
				skin: "vec3(1.0, 0.82, 0.15)",
				features: `${INK("length((m - vec2(0.34, 0.24)) * vec2(1.3, 0.9)) - 0.13")}
	${INK("max(length(v - vec2(0.0, -0.08)) - 0.58, v.y + 0.12)")}
	art.rgb = mix(art.rgb, vec3(1.0, 0.35, 0.4), smoothstep(0.02, -0.02, max(max(length(v - vec2(0.0, -0.62)) - 0.32, length(v - vec2(0.0, -0.08)) - 0.55), v.y + 0.14)));`,
			}),
		],
		angry: [
			"Angry",
			0.8,
			"mad emoji face red rage",
			face({
				skin: "mix(vec3(1.0, 0.55, 0.1), vec3(0.92, 0.12, 0.08), smoothstep(-0.6, 0.6, v.y))",
				features: `${INK("length(m - vec2(0.34, 0.06)) - 0.11")}
	${INK("segment(m, vec2(0.14, 0.18), vec2(0.56, 0.4)) - 0.055")}
	${INK("max(abs(length(v - vec2(0.0, -0.75)) - 0.36) - 0.05, -v.y - 0.62)")}`,
			}),
		],
		"little-devil": [
			"Little Devil",
			0.8,
			"emoji purple horns evil halloween",
			face({
				skin: "vec3(0.58, 0.25, 0.85)",
				features: `float horn = max(length(m - vec2(0.36, 0.95)) - 0.5, 0.42 - length(m - vec2(0.2, 1.12)));
	art = mix(art, vec4(0.42, 0.12, 0.65, 1.0), smoothstep(0.02, -0.02, horn) * (1.0 - art.a));
	${INK("length(m - vec2(0.34, 0.08)) - 0.1")}
	${INK("segment(m, vec2(0.12, 0.2), vec2(0.56, 0.38)) - 0.05")}
	${INK("max(abs(length(v - vec2(0.0, 0.05)) - 0.55) - 0.05, v.y + 0.2)")}`,
			}),
		],
		awesome: [
			"Awesome",
			0.8,
			"thumbs up like great emoji",
			badge(`float r = length(v);
	art = vec4(mix(vec3(0.15, 0.5, 1.0), vec3(0.1, 0.35, 0.9), smoothstep(0.8, -0.8, v.y)), smoothstep(1.02, 1.0, r));
	float hand = box(v - vec2(0.14, -0.18), vec2(0.3, 0.3)) - 0.08;
	hand = min(hand, segment(v, vec2(-0.02, 0.1), vec2(0.12, 0.52)) - 0.13);
	hand = min(hand, box(v - vec2(-0.44, -0.2), vec2(0.1, 0.3)) - 0.03);
	for (int n = 1; n < 4; n++) hand = max(hand, 0.018 - segment(v, vec2(0.28, -0.46 + 0.18 * float(n)), vec2(0.6, -0.46 + 0.18 * float(n))));
	art.rgb = mix(art.rgb, vec3(1.0), smoothstep(0.02, -0.02, hand));`),
		],
		"like-heart": [
			"Like",
			0.8,
			"heart love social tap double",
			badge(`float beat = 1.0 + 0.12 * sin(p * 40.0) * step(p, 0.45);
	float d = heart(v / beat * 0.62) / 0.62;
	art = vec4(mix(vec3(1.0, 0.2, 0.35), vec3(0.95, 0.08, 0.4), v.y * 0.5 + 0.5), smoothstep(0.02, 0.0, d));
	art.rgb = mix(art.rgb, vec3(1.0, 0.75, 0.8), smoothstep(0.2, 0.0, length((v - vec2(-0.45, 0.38)) * vec2(1.0, 1.6)) - 0.08) * 0.8);
	art.a = max(art.a, ramp(0.55, 0.62, p));`),
		],
		"heart-burst": [
			"Heart Burst",
			0.8,
			"love explosion many hearts pop",
			paint(`float front = 0.0;
	c = mix(side(unsq(q / (1.0 + punch(p) * 0.5)), p), vec3(1.0, 0.55, 0.65), pow(k, 2.0) * 0.6);
	for (int n = 0; n < 30; n++) {
		float h = float(n), a = hash(h) * 6.2832, t = easeOut(ramp(hash(h + 3.0) * 0.25, 0.75 + hash(h + 3.0) * 0.25, p));
		vec2 at = vec2(cos(a), sin(a)) * t * (0.35 + hash(h + 1.0) * 0.9);
		float s = (0.05 + 0.12 * hash(h + 2.0)) * smoothstep(0.0, 0.2, t) * (1.0 - smoothstep(0.75, 1.0, t)) + 0.0001;
		float d = heart(turn((hash(h + 5.0) - 0.5) * 1.2) * (q - at) / s) * s;
		c = mix(c, mix(vec3(1.0, 0.12, 0.3), vec3(1.0, 0.5, 0.65), hash(h + 4.0)), s > 0.001 ? fill(d) : 0.0);
	}`),
		],
		"heart-pixels": [
			"Pixel Heart",
			1.2,
			"eight bit game love blocks",
			paint(`float size = easeIn(p) * 6.0 + 0.3 * overshoot(ramp(0.0, 0.3, p)) * (1.0 - ramp(0.3, 0.5, p)) + 0.0001;
	vec2 v = (floor(q / size * 12.0) + 0.5) / 12.0;
	float d = heart(v * 1.1), px = step(d, 0.0), rim = step(d, 0.1) - px;
	c = mix(from(uv), vec3(0.08), rim * step(0.001, p));
	vec3 fillTone = mix(vec3(1.0, 0.15, 0.3) + 0.25 * step(length(v - vec2(-0.28, 0.25)), 0.1), to(uv), smoothstep(0.35, 0.6, p));
	c = mix(c, fillTone, px * step(0.001, p));
	c = p >= 1.0 ? to(uv) : c;`),
		],
		shutter: [
			"Shutter",
			0.5,
			"camera click black blades photo",
			paint(
				`float open = mix(1.25, -0.02, smoothstep(0.0, 1.0, min(k * 1.15, 1.0)));
	float d = blades(q, open, 7.0);
	float a = atan(q.y, q.x) + (1.0 - open) * 0.9;
	float blade = 0.09 + 0.07 * fract(a / 6.2832 * 7.0);
	c = mix(vec3(blade), c, fill(d));`,
				APERTURE,
			),
		],
		"shutter-2": [
			"Shutter II",
			0.6,
			"camera curtain slit white click",
			paint(`float first = easeInOut(ramp(0.05, 0.48, p)), second = easeInOut(ramp(0.52, 0.95, p));
	float y = abs(q.y) * 2.0;
	bool shut = y > 1.0 - first && y > second;
	c = shut && first > 0.0 && second < 1.0 ? vec3(0.06) + 0.05 * step(0.92, fract(y * 8.0)) : c;
	c += exp(-pow((p - 0.5) * 22.0, 2.0)) * exp(-y * 3.0);`),
		],
		recorder: [
			"Camcorder",
			0.5,
			"rec viewfinder camera recording battery",
			paint(`float w = smoothstep(0.0, 0.25, k);
	c = side(unsq(q / (1.0 + punch(p) * 0.5)), p);
	c = mix(c, vec3(luma(c)) * 0.85 + c * 0.15, w * 0.5);
	vec2 b = vec2(0.43 * aspect(), 0.41), a = abs(q);
	float mark = fill(abs(box(q, b)) - 0.004) * step(min(b.x - a.x, b.y - a.y) , 0.02) * step(b.x - 0.09, a.x) * step(b.y - 0.09, a.y);
	mark += fill(segment(a, vec2(0.0), vec2(0.04, 0.0)) - 0.002) + fill(segment(a, vec2(0.0), vec2(0.0, 0.04)) - 0.002);
	vec2 cell = q - vec2(b.x - 0.1, b.y - 0.05);
	mark += fill(abs(box(cell, vec2(0.04, 0.018))) - 0.003) + fill(box(cell + vec2(0.012, 0.0), vec2(0.022, 0.01)));
	c = mix(c, vec3(1.0), min(mark, 1.0) * w);
	float dot_ = fill(length(q - vec2(-b.x + 0.06, b.y - 0.05)) - 0.018) * step(0.5, fract(p * 5.0));
	c = mix(c, vec3(1.0, 0.1, 0.1), dot_ * w);`),
		],
		player: [
			"Player",
			1.5,
			"video pause play progress bar interface",
			paint(`float w = smoothstep(0.0, 0.2, k), z = 1.0 + 0.12 * w;
	c = side(unsq(q * z), p);
	float frame = box(q * z, vec2(0.5 * aspect(), 0.5));
	c = mix(c, vec3(0.05), step(0.0, frame) * step(0.001, w));
	c *= 1.0 - 0.35 * w * smoothstep(0.1, -0.5, q.y);
	float bar = segment(q, vec2(-0.4 * aspect(), -0.36), vec2(0.4 * aspect(), -0.36));
	float head = mix(-0.4, 0.4, easeInOut(ramp(0.2, 0.8, p))) * aspect();
	float done = segment(q, vec2(-0.4 * aspect(), -0.36), vec2(head, -0.36));
	c = mix(c, vec3(0.75), fill(bar - 0.005) * w * 0.7);
	c = mix(c, vec3(1.0, 0.82, 0.1), fill(min(done - 0.006, length(q - vec2(head, -0.36)) - 0.018)) * w);
	float icon = min(max(abs(q.y) * 0.866 + q.x * 0.5, -q.x) - 0.04, max(abs(q.y) * 0.866 + (q.x - 0.1) * 0.5, 0.1 - q.x) - 0.04);
	float pause_ = min(box(q - vec2(-0.035, 0.0), vec2(0.016, 0.06)), box(q - vec2(0.035, 0.0), vec2(0.016, 0.06)));
	c = mix(c, vec3(0.0), fill(length(q - vec2(p > 0.25 && p < 0.75 ? 0.04 : 0.0, 0.0)) - 0.14) * w * 0.45);
	c = mix(c, vec3(1.0), fill(p > 0.25 && p < 0.75 ? icon : pause_) * w);`),
		],
		countdown: [
			"Film Countdown",
			1.8,
			"leader 3 2 1 numbers cinema start",
			paint(
				`float on = step(0.08, p) * step(p, 0.92), t = ramp(0.08, 0.92, p) * 3.0, n = 3.0 - min(floor(t), 2.0);
	float r = length(q), a = fract(atan(q.x, q.y) / 6.2832 + 1.0);
	vec3 card_ = vec3(0.72, 0.69, 0.6) - 0.22 * step(a, fract(t));
	float ink = fill(abs(r - 0.4) - 0.005) + fill(abs(r - 0.34) - 0.005) + fill(min(abs(q.x), abs(q.y)) - 0.002);
	ink += fill(digit(q / 0.4, n) * 0.4);
	card_ = mix(card_, vec3(0.06), min(ink, 1.0));
	card_ += (hash(floor(uv * u_resolution / 2.0) + floor(p * 30.0)) - 0.5) * 0.12;
	c = mix(c, card_, on);`,
				DIGIT,
			),
		],
		snapshot: [
			"Snapshot",
			1,
			"photo freeze white frame flash print",
			paint(`float w = overshoot(ramp(0.05, 0.4, p)), leave = easeIn(ramp(0.6, 1.0, p));
	float flash = exp(-pow((p - 0.07) * 22.0, 2.0)) * smoothstep(0.0, 0.05, p);
	float z = 1.0 + 0.45 * w;
	vec2 v = turn(-0.12 * w - leave * 0.8) * (q - vec2(leave * 1.6, -leave * 1.1)) * z;
	float d = box(v, vec2(0.5 * aspect(), 0.5));
	vec3 back = p > 0.05 ? to(unsq(q / (1.0 + 0.1 * (1.0 - ramp(0.05, 1.0, p))))) : from(uv);
	c = mix(back * (1.0 - 0.4 * exp(-max(d, 0.0) * 9.0) * step(0.05, p) * (1.0 - leave)), vec3(0.98), smoothstep(0.004, -0.004, d - 0.035 * clamp(w, 0.0, 1.0)) * step(0.05, p));
	if (d < 0.0) c = from(unsq(v));
	if (p <= 0.05) c = from(uv);
	if (p >= 1.0) c = to(uv);
	c += flash * 0.9;`),
		],
		polaroid: [
			"Instant Photo",
			1.6,
			"polaroid print develop desk camera",
			paint(`float w = easeInOut(ramp(0.0, 0.4, p)) * (1.0 - easeInOut(ramp(0.6, 1.0, p)));
	float z = 1.0 + 0.9 * w;
	vec2 v = turn(0.1 * w) * (q - vec2(0.0, 0.04 * w)) * z;
	float photo = box(v, vec2(0.5 * aspect(), 0.5));
	float paper = box(v + vec2(0.0, 0.07 * w), vec2(0.5 * aspect() + 0.05 * w, 0.5 + 0.12 * w)) - 0.01 * w;
	vec3 desk = vec3(0.42, 0.28, 0.18) * (0.75 + 0.35 * fbm(vec2(q.x * 2.0, q.y * 26.0)));
	desk *= 1.0 - 0.5 * exp(-max(paper, 0.0) * 12.0);
	float dev = ramp(0.4, 0.6, p);
	vec3 shot = mix(from(unsq(v)), vec3(0.1, 0.09, 0.08), smoothstep(0.34, 0.42, p) * (1.0 - dev));
	if (p > 0.42) shot = mix(vec3(0.1, 0.09, 0.08), to(unsq(v)), dev);
	c = photo <= 0.0 ? shot : paper < 0.0 ? vec3(0.96, 0.95, 0.91) : desk;
	if (w <= 0.0) c = side(uv, p);`),
		],
		binoculars: [
			"Binoculars",
			1.4,
			"spy telescope lenses look zoom",
			paint(`float w = smoothstep(0.0, 0.35, k);
	vec2 look = tremor(p * 9.0) * 0.25 * w;
	float d = min(length(q - vec2(-0.27, 0.0)), length(q - vec2(0.27, 0.0))) - mix(1.6, 0.36, w);
	c = side(unsq((q + look) / (1.0 + k * 0.9)), p);
	c = mix(vec3(0.0), c, smoothstep(0.012, -0.03, d));
	c = mix(c, vec3(0.1), fill(min(segment(q, vec2(-0.1, 0.0), vec2(0.1, 0.0)), segment(q, vec2(0.0, -0.06), vec2(0.0, 0.06))) - 0.0015) * w);`),
		],
		magnifier: [
			"Magnifier",
			1,
			"glass search loupe detective lens",
			paint(`float w = smoothstep(0.0, 0.3, p), r = 0.2 + easeIn(ramp(0.35, 1.0, p)) * 1.6;
	vec2 at = mix(vec2(0.9, -0.7), vec2(sin(p * 8.0) * 0.12, cos(p * 8.0) * 0.06) * (1.0 - ramp(0.4, 0.8, p)), easeOut(w));
	vec2 v = q - at;
	float d = length(v) - r, grip = segment(v, vec2(0.72, -0.72) * r, vec2(1.6, -1.6) * r) - 0.1 * r;
	c = from(uv);
	float on = step(0.001, p) * step(p, 0.999);
	c = mix(c, vec3(0.25, 0.14, 0.08), fill(grip) * on);
	c = mix(c, vec3(0.75, 0.76, 0.8), fill(d - 0.1 * r) * on);
	vec2 lens = unsq(q + (at - q) * 0.4 * (1.0 - ramp(0.45, 0.95, p)));
	c = mix(c, to(lens) + smoothstep(0.35, 0.0, length(v / r - vec2(-0.4, 0.45))) * 0.25 * (1.0 - ramp(0.6, 0.95, p)), fill(d) * step(0.001, p));
	c = p >= 1.0 ? to(uv) : c;`),
		],
		"retro-windows": [
			"Retro Windows",
			1.5,
			"computer desktop nineties popup error",
			paint(`c = from(uv);
	float on = step(0.001, p);
	for (int n = 0; n < 8; n++) {
		float h = float(n), t = overshoot(ramp(h * 0.06, h * 0.06 + 0.12, p));
		vec2 at = vec2(-0.5 + h * 0.13, 0.22 - h * 0.06) * vec2(0.8 * aspect(), 1.0);
		vec2 half_ = vec2(0.36, 0.24) * t;
		float grow = easeInOut(ramp(0.62, 1.0, p));
		if (n == 7) { at *= 1.0 - grow; half_ = mix(half_, vec2(0.5 * aspect() + 0.02, 0.56), grow); }
		vec2 v = q - at;
		float d = box(v, half_);
		if (d > 0.0 || t < 0.01) continue;
		c = vec3(0.76);
		c = d > -0.006 ? (v.x + v.y > 0.0 ? vec3(0.35) : vec3(0.97)) : c;
		if (v.y > half_.y - 0.055 && d < -0.008) {
			c = mix(vec3(0.0, 0.0, 0.5), vec3(0.06, 0.5, 0.82), v.x / half_.x * 0.5 + 0.5);
			if (abs(v.x - half_.x + 0.035) < 0.018 && abs(v.y - half_.y + 0.03) < 0.016) c = vec3(0.8);
		}
		vec2 in_ = vec2(v.x / (half_.x - 0.014), (v.y + 0.024) / (half_.y - 0.036)) * 0.5 + 0.5;
		if (inside(in_)) c = mix(n == 7 ? to(in_) : (n % 2 == 0 ? from(in_) : to(in_)), to(uv), n == 7 ? grow : 0.0);
	}
	c = p >= 1.0 ? to(uv) : c;`),
		],
		"comic-panels": [
			"Comic Panels",
			1.4,
			"manga pages pop art frames halftone",
			moving(
				`float id = q.x + q.y * 0.18 < -0.12 * aspect() ? 0.0 : q.y - q.x * 0.12 > 0.02 ? 1.0 : 2.0;
	float t = overshoot(ramp(id * 0.14, id * 0.14 + 0.25, p)), full = easeInOut(ramp(0.65, 1.0, p));
	vec2 d = id < 0.5 ? vec2(0.0, -1.0) : id < 1.5 ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
	vec2 at = uv + d * (1.0 - t) * 1.0;
	float edge = min(abs(q.x + q.y * 0.18 + 0.12 * aspect()), id < 0.5 ? 9.0 : abs(q.y - q.x * 0.12 - 0.02));
	if (p <= 0.0 || t <= 0.0) return from(uv);
	if (p >= 1.0) return to(uv);
	if (edge < 0.014 * (1.0 - full)) return vec3(1.0);
	if (edge < 0.022 * (1.0 - full)) return vec3(0.0);
	vec3 c = to(mix(0.5 + (at - 0.5) * 0.75, uv, full));
	float dots = step(length(fract(turn(0.4) * q * 45.0) - 0.5), 0.55 * (1.0 - luma(c)));
	return mix(c, mix(floor(c * 4.0 + 0.5) / 4.0 * 1.15, vec3(0.1, 0.1, 0.2), dots * 0.35), 1.0 - full);`,
				{ samples: 8, shutter: 0.02 },
			),
		],
		"christmas-tree": [
			"Christmas Tree",
			1,
			"xmas holiday festive star green",
			badge(`float d = 9.0;
	for (int n = 0; n < 3; n++) {
		vec2 t = v - vec2(0.0, 0.42 - 0.42 * float(n));
		float w = 0.42 + 0.17 * float(n);
		d = min(d, max(abs(t.x) * 0.8 + t.y * 0.6 - w * 0.36, -t.y - 0.28));
	}
	float trunk = box(v - vec2(0.0, -0.82), vec2(0.1, 0.14));
	art = vec4(0.35, 0.2, 0.1, smoothstep(0.02, 0.0, trunk));
	art = mix(art, vec4(mix(vec3(0.05, 0.4, 0.18), vec3(0.12, 0.62, 0.28), v.y * 0.5 + 0.5), 1.0), smoothstep(0.02, 0.0, d));
	vec2 cell = floor(v * 6.0), g = fract(v * 6.0) - 0.5;
	art.rgb = mix(art.rgb, rainbow(hash(cell)), smoothstep(0.2, 0.14, length(g)) * step(d, -0.04) * step(0.45, hash(cell + 2.0)));
	art = mix(art, vec4(1.0, 0.85, 0.2, 1.0), smoothstep(0.02, 0.0, star(v - vec2(0.0, 0.82), 0.2, 0.45)));
	art.a = max(art.a, ramp(0.55, 0.62, p));
	art.rgb = mix(art.rgb, vec3(0.07, 0.45, 0.2), ramp(0.52, 0.6, p));`),
		],
		"banana-split": [
			"Banana Split",
			0.9,
			"cockcut peel fruit yellow silly",
			badge(
				`vec2 w = turn(p * 9.0) * v + vec2(0.0, 0.35);
	// A thick arc that narrows towards both tips, with a stalk on one of them.
	vec2 arc = w - vec2(0.0, 0.75);
	float along = atan(arc.x, -arc.y), tip = abs(along) / 1.15;
	float wide = 0.3 * sqrt(max(1.0 - tip * tip, 0.0)) + 0.05;
	float d = max(abs(length(arc) - 0.9) - wide, (tip - 1.0) * 0.9);
	d = min(d, segment(arc, 0.9 * vec2(sin(1.1), -cos(1.1)), 0.94 * vec2(sin(1.42), -cos(1.42))) - 0.075);
	art = vec4(0.2, 0.12, 0.02, smoothstep(0.06, 0.04, d));
	vec3 peel = mix(vec3(1.0, 0.9, 0.25), vec3(0.95, 0.68, 0.05), smoothstep(0.75, 1.2, length(arc)));
	peel = mix(peel, vec3(0.85, 0.58, 0.04), smoothstep(0.03, 0.01, abs(length(arc) - 0.9 - wide * 0.25)));
	peel = mix(peel, vec3(0.35, 0.22, 0.06), max(step(1.22, along), step(along, -1.05)));
	art = mix(art, vec4(peel, 1.0), smoothstep(0.01, -0.01, d));
	art.a = max(art.a, ramp(0.5, 0.6, p));
	art.rgb = mix(art.rgb, vec3(1.0, 0.85, 0.1), ramp(0.45, 0.6, p));`,
			),
		],
	},
});
