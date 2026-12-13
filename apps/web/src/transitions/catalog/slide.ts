import { cover, moving, push, swap } from "../shaders/builders";
import { defineTransitions } from "./define";

const LEFT = "vec2(-1.0, 0.0)";
const RIGHT = "vec2(1.0, 0.0)";
const UP = "vec2(0.0, 1.0)";
const DOWN = "vec2(0.0, -1.0)";

/** Both clips pull out like rubber away from one side of the frame. */
function stretch({ anchor }: { anchor: "0.0" | "1.0" }): string {
	return moving(
		`float e = punch(p), far = ${anchor}, near = 1.0 - far;
	float x = p < 0.5 ? far + (uv.x - far) / (1.0 + e * 9.0) : near + (uv.x - near) / (1.0 + e * 9.0);
	return side(vec2(x, uv.y), p);`,
	);
}

export const SLIDE_TRANSITIONS = defineTransitions({
	category: "slide",
	entries: {
		"slide-left": ["Slide Left", 0.5, "push move swipe", push(LEFT)],
		"slide-right": ["Slide Right", 0.5, "push move swipe", push(RIGHT)],
		"slide-up": ["Slide Up", 0.5, "push move swipe", push(UP)],
		"slide-down": ["Slide Down", 0.5, "push move swipe", push(DOWN)],
		"slide-up-left": [
			"Slide Up Left",
			0.5,
			"diagonal corner push",
			push("vec2(-1.0, 1.0)", { shutter: 0.12 }),
		],
		"slide-up-right": [
			"Slide Up Right",
			0.5,
			"diagonal corner push",
			push("vec2(1.0, 1.0)", { shutter: 0.12 }),
		],
		"slide-down-left": [
			"Slide Down Left",
			0.5,
			"diagonal corner push",
			push("vec2(-1.0, -1.0)", { shutter: 0.12 }),
		],
		"slide-down-right": [
			"Slide Down Right",
			0.5,
			"diagonal corner push",
			push("vec2(1.0, -1.0)", { shutter: 0.12 }),
		],
		"slide-down-left-2": [
			"Slide Down Left II",
			0.7,
			"diagonal corner zoom whip",
			swap(
				`q += vec2(1.0, 0.8) * s * e * 1.3;
	q /= 1.0 + e * 0.6;`,
				{ shutter: 0.09, samples: 20 },
			),
		],
		"move-left": ["Move Left", 0.5, "cover over slide in", cover(LEFT)],
		"move-right": ["Move Right", 1, "cover over slide in", cover(RIGHT)],
		"move-up": ["Move Up", 0.5, "cover over slide in", cover(UP)],
		"move-down": ["Move Down", 0.5, "cover over slide in", cover(DOWN)],
		uncover: [
			"Slide",
			0.5,
			"uncover reveal under away",
			moving(
				`float e = easeInOut(p);
	vec2 a = uv + vec2(e, 0.0);
	if (inside(a) && e < 1.0) return from(a);
	float shadow = exp(-(a.x - 1.0) * 14.0) * 0.5 * (1.0 - e);
	return to(uv + vec2((1.0 - e) * -0.15, 0.0)) * (1.0 - shadow) * (0.7 + 0.3 * e);`,
			),
		],
		bounce: [
			"Bounce",
			0.5,
			"drop fall ball jump",
			cover(DOWN, { ease: "bounce(p)" }),
		],
		"sideway-bounce": [
			"Sideway Bounce",
			1,
			"side ball wall jump",
			cover(LEFT, { ease: "bounce(p)" }),
		],
		"slide-drop": [
			"Slide Drop",
			1.27,
			"fall bounce push down",
			push(DOWN, { ease: "bounce(p)" }),
		],
		"snap-left": [
			"Snap Left",
			0.8,
			"elastic overshoot spring move",
			push(LEFT, { ease: "overshoot(smoothstep(0.0, 1.0, p))" }),
		],
		bump: [
			"Bump",
			0.6,
			"knock hit push collide",
			moving(
				`float t = ramp(0.12, 1.0, p), edge = 1.0 - easeOut(t);
	// The outgoing clip is squashed for a moment by the one that hits it.
	float squash = 1.0 - 0.4 * sin(t * PI);
	return uv.x < edge ? from(vec2(1.0 + (uv.x - edge) / squash, uv.y)) : to(vec2(uv.x - edge, uv.y));`,
			),
		],
		"push-away": [
			"Push Away",
			1,
			"shrink shove depth back",
			moving(
				`float e = easeInOut(p);
	vec2 b = uv + vec2(0.0, 1.0 - e);
	if (inside(b)) return to(b);
	vec2 a = unsq((q - vec2(0.0, e * 0.6)) * (1.0 + e * 0.9));
	return inside(a) ? from(a) * (1.0 - 0.6 * e) : VOID;`,
			),
		],
		shrink: [
			"Shrink",
			1.1,
			"small swap slide gallery",
			moving(
				`float z = 1.0 + 0.5 * smoothstep(0.0, 0.3, p) * smoothstep(1.0, 0.7, p);
	float e = easeInOut(ramp(0.2, 0.8, p));
	vec2 v = (uv - 0.5) * z + 0.5;
	vec2 a = v + vec2(e * 1.15, 0.0), b = a - vec2(1.15, 0.0);
	vec3 back = soft(uv, 0.04, p) * 0.35;
	return inside(a) ? from(a) : inside(b) ? to(b) : back;`,
				{ samples: 8 },
			),
		],
		"stretch-right": [
			"Stretch Right",
			0.5,
			"elastic rubber smear",
			stretch({ anchor: "0.0" }),
		],
		"stretch-left": [
			"Stretch Left",
			0.5,
			"elastic rubber smear",
			stretch({ anchor: "1.0" }),
		],
		stretch: [
			"Stretch",
			1.2,
			"elastic wide rubber horizontal",
			swap(
				`float spring = p < 0.5 ? e : e * cos((p - 0.5) * 22.0);
	q.x /= 1.0 + spring * (p < 0.5 ? 7.0 : 0.8);
	q.y *= 1.0 + spring * 0.35;`,
			),
		],
		"stretch-2": [
			"Stretch II",
			0.6,
			"elastic tall rubber vertical",
			swap(
				`q.y /= 1.0 + e * 8.0;
	q.x *= 1.0 + e * 0.35;`,
			),
		],
		compress: [
			"Compress",
			0.5,
			"squash squeeze accordion",
			moving(
				`float e = easeInOut(p), x = 1.0 - e;
	return uv.x < x ? from(vec2(uv.x / x, uv.y)) : to(vec2((uv.x - x) / max(e, 0.0001), uv.y));`,
			),
		],
		"bar-squeeze": [
			"Bar Squeeze",
			1.2,
			"squash strips horizontal accordion",
			moving(
				`float row = floor(uv.y * 5.0), flip = mod(row, 2.0);
	float e = easeInOut(ramp(row * 0.08, row * 0.08 + 0.68, p));
	float u = mix(uv.x, 1.0 - uv.x, flip), x = 1.0 - e;
	vec2 at = u < x ? vec2(u / x, uv.y) : vec2((u - x) / max(e, 0.0001), uv.y);
	bool gone = u >= x;
	at.x = mix(at.x, 1.0 - at.x, flip);
	return gone ? to(at) : from(at);`,
			),
		],
		reflection: [
			"Reflection",
			0.5,
			"mirror floor gallery gloss",
			moving(
				`float z = 1.0 + 0.7 * smoothstep(0.0, 0.35, p) * smoothstep(1.0, 0.65, p);
	float e = easeInOut(ramp(0.15, 0.85, p));
	vec2 v = (uv - 0.5) * z + 0.5;
	v.y -= (z - 1.0) * 0.12;
	float fade = 1.0;
	if (v.y < 0.0) { v.y = -v.y - 0.01; fade = 0.45 * smoothstep(0.5, 0.0, v.y); }
	vec2 a = v + vec2(e * 1.2, 0.0), b = a - vec2(1.2, 0.0);
	return inside(a) ? mix(VOID, from(a), fade) : inside(b) ? mix(VOID, to(b), fade) : VOID;`,
			),
		],
		"picture-in-picture": [
			"Picture in Picture",
			1,
			"pip small window grow",
			moving(
				`float s = mix(0.36 * overshoot(ramp(0.0, 0.35, p)), 1.0, easeInOut(ramp(0.45, 1.0, p)));
	vec2 b = (uv - 0.5) / max(s, 0.0001) + 0.5;
	float beyond = box(q, vec2(0.5 * aspect(), 0.5) * s);
	if (p > 0.0 && inside(b)) return to(b);
	float shown = smoothstep(0.0, 0.1, p) * smoothstep(1.0, 0.8, p);
	if (beyond < 0.012 * shown) return vec3(1.0);
	return from(uv) * (1.0 - 0.5 * exp(-max(beyond, 0.0) * 14.0) * shown);`,
			),
		],
		"corner-slide": [
			"Corner Slide",
			1,
			"diagonal window grow",
			moving(
				`float e = easeInOut(p);
	vec2 b = (uv - vec2(1.0 - e, 0.0)) / max(e, 0.0001);
	if (p > 0.0 && inside(b)) return to(mix(uv, b, 0.5));
	return from(uv + vec2(e, -e) * 0.35) * (1.0 - 0.4 * e);`,
			),
		],
		"drop-expand": [
			"Drop & Expand",
			1,
			"fall strip grow open",
			moving(
				`float fall = bounce(ramp(0.0, 0.5, p)), wide = easeInOut(ramp(0.5, 1.0, p));
	float reach = mix(0.14, 0.5, wide);
	vec2 b = uv - vec2(0.0, 1.0 - fall);
	bool held = abs(uv.x - 0.5) <= reach && b.y >= 0.0 && b.y <= 1.0;
	return p >= 1.0 || (held && p > 0.0) ? to(b) : from(uv) * (1.0 - 0.35 * fall);`,
			),
		],
		"two-screen-swipe": [
			"2-Screen Swipe",
			0.9,
			"double phone pages scroll",
			moving(
				`float e = easeInOut(p) * 2.0;
	float x = uv.x + e;
	float page = floor(x), u = fract(x);
	if (p >= 1.0) return to(uv);
	return page < 1.0 ? from(vec2(u, uv.y)) : page < 2.0 ? (u < 0.5 ? to(vec2(u + 0.25, uv.y)) : from(vec2(u - 0.25, uv.y))) : to(vec2(u, uv.y));`,
				{ shutter: 0.06, samples: 16 },
			),
		],
		"film-roll": [
			"Film Roll",
			0.6,
			"reel scroll frames strip cinema",
			moving(
				`float w = smoothstep(0.0, 0.25, p) * smoothstep(1.0, 0.75, p);
	float z = 1.0 + 0.45 * w;
	vec2 v = (uv - 0.5) * z + 0.5;
	float y = v.y + easeInOut(p) * 3.45;
	float n = floor(y / 1.15), u = y - n * 1.15;
	float hole = box(vec2(abs(v.x - 0.5) - 0.56, fract(y * 7.0) / 7.0 - 0.0714) * vec2(aspect(), 1.0), vec2(0.035, 0.032)) - 0.008;
	vec3 film = hole < 0.0 ? vec3(0.9) : vec3(0.05);
	if (v.x < 0.0 || v.x > 1.0 || u > 1.0) return film;
	return mod(n, 2.0) < 1.0 ? from(vec2(v.x, u)) : to(vec2(v.x, u));`,
				{ shutter: 0.05, samples: 16 },
			),
		],
		"card-shuffle": [
			"Card Shuffle",
			1.2,
			"deck swap stack photos",
			moving(
				`float w = smoothstep(0.0, 0.25, p) * smoothstep(1.0, 0.75, p), e = w * sin(p * PI);
	float z = 1.0 + 0.8 * w;
	vec2 shift = vec2(0.75 * e, 0.0);
	vec2 a = unsq(turn(-0.25 * w) * (q + shift) * z), b = unsq(turn(0.25 * w) * (q - shift) * z);
	vec3 back = soft(uv, 0.04, p) * 0.35;
	bool first = p < 0.5;
	if (first ? inside(a) : inside(b)) return first ? from(a) : to(b);
	if (first ? inside(b) : inside(a)) return (first ? to(b) : from(a)) * 0.75;
	return back;`,
				{ samples: 8 },
			),
		],
	},
});
