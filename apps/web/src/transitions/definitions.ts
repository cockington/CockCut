import type {
	ElementTransition,
	TransitionCategory,
	TransitionDefinition,
} from "./types";
import { mediaTimeFromSeconds } from "@/wasm";

export const TRANSITION_CATEGORIES: { id: TransitionCategory; name: string }[] =
	[
		{ id: "basic", name: "Basic" },
		{ id: "camera", name: "Camera" },
		{ id: "light", name: "Light" },
		{ id: "glitch", name: "Glitch" },
		{ id: "mask", name: "Mask" },
	];

/** Both clips sit side by side on one strip that travels by a full frame. */
function whip({ direction }: { direction: string }): string {
	return `
vec3 strip(vec2 uv) {
	vec2 d = ${direction};
	float along = dot(uv, abs(d)) * (d.x + d.y);
	float start = d.x + d.y < 0.0 ? -1.0 : 0.0;
	float pos = along - start;
	return pos < 1.0 ? from(uv) : to(uv - d);
}
vec4 transition(vec2 uv, float p) {
	vec2 d = ${direction};
	float e = easeInOut(p);
	float speed = pow(peak(p), 2.0) * 0.35;
	float j = jitter(uv);
	vec3 sum = vec3(0.0);
	for (int i = 0; i < SAMPLES; i++) {
		float t = (float(i) + j) / float(SAMPLES) - 0.5;
		float offset = clamp(e + t * speed, 0.0, 1.0);
		sum += strip(uv + d * offset);
	}
	return vec4(sum / float(SAMPLES), 1.0);
}`;
}

export const TRANSITIONS: TransitionDefinition[] = [
	{
		type: "mix",
		name: "Mix",
		category: "basic",
		keywords: ["dissolve", "crossfade", "fade"],
		defaultDurationSeconds: 0.5,
		shader: `vec4 transition(vec2 uv, float p) {
	return vec4(mix(from(uv), to(uv), smoothstep(0.0, 1.0, p)), 1.0);
}`,
	},
	{
		type: "black-fade",
		name: "Black Fade",
		category: "basic",
		keywords: ["dip", "dark"],
		defaultDurationSeconds: 0.8,
		shader: `vec4 transition(vec2 uv, float p) {
	return vec4(side(uv, p) * (1.0 - smoothstep(0.0, 0.92, peak(p))), 1.0);
}`,
	},
	{
		type: "blur",
		name: "Blur",
		category: "basic",
		keywords: ["soft", "defocus", "focus"],
		defaultDurationSeconds: 0.6,
		shader: `vec4 transition(vec2 uv, float p) {
	float radius = pow(peak(p), 1.5) * 0.05;
	float turn = jitter(uv) * 2.0 * PI;
	vec3 a = vec3(0.0), b = vec3(0.0);
	for (int i = 0; i < 40; i++) {
		float r = sqrt((float(i) + 0.5) / 40.0) * radius;
		float angle = float(i) * 2.39996 + turn;
		vec2 q = uv + vec2(cos(angle) / aspect(), sin(angle)) * r;
		a += from(q); b += to(q);
	}
	return vec4(mix(a, b, smoothstep(0.35, 0.65, p)) / 40.0, 1.0);
}`,
	},
	{
		type: "wipe",
		name: "Wipe",
		category: "basic",
		keywords: ["linear", "swipe"],
		defaultDurationSeconds: 0.6,
		shader: `vec4 transition(vec2 uv, float p) {
	float edge = easeInOut(p) * 1.04 - 0.02;
	return vec4(mix(from(uv), to(uv), 1.0 - smoothstep(edge - 0.02, edge + 0.02, uv.x)), 1.0);
}`,
	},
	{
		// Reference: hard swap on the cut while zooming, then the incoming clip
		// lands out of a strong radial blur.
		type: "pull-in",
		name: "Pull In",
		category: "camera",
		keywords: ["zoom in", "push", "dolly"],
		defaultDurationSeconds: 0.5,
		shader: `vec4 transition(vec2 uv, float p) {
	float e = p < 0.5 ? pow(p * 2.0, 3.0) : pow(2.0 - p * 2.0, 3.0);
	float blur = p < 0.5 ? e * 0.25 : e * 0.7;
	return vec4(zoomBlur(uv, p, 1.0 + e * 0.5, blur), 1.0);
}`,
	},
	{
		type: "pull-out",
		name: "Pull Out",
		category: "camera",
		keywords: ["zoom out", "dolly"],
		defaultDurationSeconds: 0.5,
		shader: `vec4 transition(vec2 uv, float p) {
	float e = p < 0.5 ? pow(p * 2.0, 3.0) : pow(2.0 - p * 2.0, 3.0);
	float blur = p < 0.5 ? e * 0.25 : e * 0.7;
	return vec4(zoomBlur(uv, p, 1.0 / (1.0 + e * 1.2), blur), 1.0);
}`,
	},
	{
		type: "whip-left",
		name: "Whip Left",
		category: "camera",
		keywords: ["pan", "slide", "swipe"],
		defaultDurationSeconds: 0.5,
		shader: whip({ direction: "vec2(1.0, 0.0)" }),
	},
	{
		type: "whip-right",
		name: "Whip Right",
		category: "camera",
		keywords: ["pan", "slide", "swipe"],
		defaultDurationSeconds: 0.5,
		shader: whip({ direction: "vec2(-1.0, 0.0)" }),
	},
	{
		type: "whip-up",
		name: "Whip Up",
		category: "camera",
		keywords: ["pan", "slide", "swipe"],
		defaultDurationSeconds: 0.5,
		shader: whip({ direction: "vec2(0.0, -1.0)" }),
	},
	{
		type: "whip-down",
		name: "Whip Down",
		category: "camera",
		keywords: ["pan", "slide", "swipe"],
		defaultDurationSeconds: 0.5,
		shader: whip({ direction: "vec2(0.0, 1.0)" }),
	},
	{
		type: "spin",
		name: "Spin",
		category: "camera",
		keywords: ["rotate", "twist", "roll"],
		defaultDurationSeconds: 0.6,
		shader: `vec4 transition(vec2 uv, float p) {
	float e = p < 0.5 ? pow(p * 2.0, 3.0) : -pow(2.0 - p * 2.0, 3.0);
	float angle = e * PI * 0.5;
	float blur = abs(e) * 0.5;
	float zoom = 1.0 + abs(e) * 0.3;
	float j = jitter(uv);
	vec3 sum = vec3(0.0);
	for (int i = 0; i < SAMPLES; i++) {
		float t = (float(i) + j) / float(SAMPLES) - 0.5;
		sum += side(rotated(scaled(uv, zoom), angle + t * blur), p);
	}
	return vec4(sum / float(SAMPLES), 1.0);
}`,
	},
	{
		type: "shake",
		name: "Shake",
		category: "camera",
		keywords: ["impact", "hit", "quake"],
		defaultDurationSeconds: 0.6,
		shader: `vec2 wobble(float t) {
	return vec2(noise(vec2(t * 22.0, 1.0)), noise(vec2(t * 26.0, 9.0))) - 0.5;
}
vec4 transition(vec2 uv, float p) {
	float k = peak(p); k *= k;
	float j = jitter(uv);
	vec3 sum = vec3(0.0);
	for (int i = 0; i < SAMPLES; i++) {
		float t = p + ((float(i) + j) / float(SAMPLES) - 0.5) * 0.03;
		vec2 q = rotated(scaled(uv, 1.0 + k * 0.2), wobble(t + 4.0).x * k * 0.25);
		sum += side(q + wobble(t) * k * 0.35, p);
	}
	return vec4(sum / float(SAMPLES), 1.0);
}`,
	},
	{
		// Reference: highlights blow out through orange and yellow to white, then
		// the next clip recovers from heavy overexposure.
		type: "floodlight",
		name: "Floodlight",
		category: "light",
		keywords: ["burn", "expose", "overexposed"],
		defaultDurationSeconds: 0.9,
		shader: `vec4 transition(vec2 uv, float p) {
	if (p < 0.5) {
		float a = smoothstep(0.0, 0.47, p);
		vec3 c = from(uv);
		float heat = luma(c) + a * 1.75 + (fbm(uv * 3.0) - 0.5) * 0.2 * a;
		vec3 burn = vec3(1.0, 0.35 + 0.65 * smoothstep(0.98, 1.25, heat),
			0.08 + 0.92 * smoothstep(1.35, 1.62, heat));
		float burning = smoothstep(0.92, 1.0, heat) * smoothstep(0.0, 0.15, a);
		return vec4(mix(c * (1.0 + a * 0.8), burn, burning), 1.0);
	}
	float a = 1.0 - smoothstep(0.52, 1.0, p);
	vec3 c = to(uv);
	return vec4((c - 0.25 * a) * (1.0 + a * a * 7.0) + a * a * a * 1.6 + 0.12 * a, 1.0);
}`,
	},
	{
		// Reference: vertical shafts of white light cover the swap and leave soft
		// rainbow flares behind.
		type: "glare",
		name: "Glare",
		category: "light",
		keywords: ["sun", "flare", "leak", "lens"],
		defaultDurationSeconds: 0.7,
		shader: `float shaft(float x, float center, float width) {
	float d = (x - center) / width;
	return exp(-d * d);
}
vec4 transition(vec2 uv, float p) {
	float x = uv.x + (uv.y - 0.5) * 0.12;
	float k = peak(p);
	float light = shaft(x, 0.75 - p * 0.5, 0.10 + k * 0.30) * pow(k, 1.6) * 2.6;
	light += shaft(x, 0.25 + p * 0.35, 0.06 + k * 0.15) * pow(k, 2.0) * 1.3;
	light += smoothstep(0.62, 1.0, k) * 1.5;
	float after = smoothstep(0.48, 0.60, p) * (1.0 - smoothstep(0.65, 0.95, p));
	float band = uv.y * 1.4 + uv.x * 0.9 + fbm(uv * 2.0) * 0.6;
	vec3 rainbow = 0.5 + 0.5 * cos(2.0 * PI * (band * 1.3 + vec3(0.0, 0.33, 0.67)));
	float ring = smoothstep(0.15, 0.5, uv.x) * smoothstep(1.1, 0.7, uv.x);
	vec3 c = side(uv, p);
	c = 1.0 - (1.0 - c) * (1.0 - rainbow * after * ring * 0.45);
	return vec4(c + light * vec3(1.0, 0.97, 0.90), 1.0);
}`,
	},
	{
		type: "white-flash",
		name: "White Flash",
		category: "light",
		keywords: ["flash", "camera", "bright"],
		defaultDurationSeconds: 0.4,
		shader: `vec4 transition(vec2 uv, float p) {
	float a = p < 0.5 ? smoothstep(0.2, 0.5, p) : 1.0 - smoothstep(0.5, 1.0, p);
	vec3 c = side(uv, p);
	return vec4(mix(c * (1.0 + a * 2.0), vec3(1.0), a * a), 1.0);
}`,
	},
	{
		type: "film-burn",
		name: "Film Burn",
		category: "light",
		keywords: ["light leak", "vintage", "retro", "orange"],
		defaultDurationSeconds: 0.9,
		shader: `vec4 transition(vec2 uv, float p) {
	float n = fbm(uv * vec2(1.6, 1.1) + vec2(p * 2.4, -p * 0.8));
	float sweep = 1.0 - abs(uv.x + (n - 0.5) * 0.9 - (1.5 - p * 2.0)) * 0.9;
	float heat = max(0.0, sweep) * smoothstep(0.0, 0.35, peak(p)) * 0.8 + pow(peak(p), 3.0) * 0.35;
	heat *= 0.55 + n * 0.8;
	vec3 glow = vec3(1.0, 0.28, 0.04) * heat * 1.5
		+ vec3(0.4, 0.55, 0.12) * pow(heat, 3.0) + pow(heat, 7.0) * 0.4;
	vec3 c = mix(from(uv), to(uv), smoothstep(0.42, 0.58, p));
	return vec4(1.0 - (1.0 - c) * (1.0 - clamp(glow, 0.0, 1.0)), 1.0);
}`,
	},
	{
		// Reference: thin torn strips of the next clip, a few overexposed
		// full-frame flickers, then the last strips clear.
		type: "tv-scrub",
		name: "TV Scrub",
		category: "glitch",
		keywords: ["tear", "vhs", "static", "tv"],
		defaultDurationSeconds: 0.7,
		shader: `vec3 blown(vec2 uv, float seed) {
	vec3 c = to(uv + vec2(0.0, (hash(seed) - 0.5) * 0.06));
	float scratch = smoothstep(0.018, 0.0, abs(fbm(uv * vec2(3.0, 7.0) + seed) - 0.5));
	c = c * 1.7 + vec3(0.30, 0.48, 0.50);
	return c - scratch * vec3(0.55, 0.30, 0.25);
}
vec4 transition(vec2 uv, float p) {
	float frame = floor(p * 18.0);
	vec3 base = side(uv, p < 0.42 ? 0.0 : 1.0);
	if (p > 0.42 && p < 0.72 && mod(frame, 4.0) != 2.0) return vec4(blown(uv, frame), 1.0);
	if (p < 0.05 || p > 0.95) return vec4(base, 1.0);
	for (int i = 0; i < 3; i++) {
		float seed = frame * 7.0 + float(i) * 3.0;
		if (hash(seed + 0.5) < 0.35) continue;
		float center = hash(seed) + (uv.x - 0.5) * 0.02;
		float height = 0.006 + 0.045 * pow(hash(seed + 1.0), 2.0);
		if (abs(uv.y - center) < height) return vec4(blown(uv, seed), 1.0);
	}
	return vec4(base, 1.0);
}`,
	},
	{
		type: "glitch",
		name: "Glitch",
		category: "glitch",
		keywords: ["digital", "datamosh", "error"],
		defaultDurationSeconds: 0.5,
		shader: `vec4 transition(vec2 uv, float p) {
	float k = smoothstep(0.0, 0.7, peak(p));
	float frame = floor(p * 14.0);
	float row = floor(uv.y * (6.0 + hash(frame) * 18.0));
	vec2 block = floor(uv * vec2(8.0, 14.0));
	float shift = hash(vec2(row, frame)) < k * 0.7 ? (hash(vec2(row, frame + 5.0)) - 0.5) * 0.35 * k : 0.0;
	float swap = hash(block + frame * 13.0);
	float q = swap < k * 0.3 ? 1.0 - p : p;
	vec2 at = uv + vec2(shift, 0.0);
	float split = 0.03 * k * (0.4 + hash(frame + 3.0));
	vec3 c = vec3(side(at + vec2(split, 0.0), q).r, side(at, q).g, side(at - vec2(split, 0.0), q).b);
	c += (hash(vec2(row, frame + 9.0)) > 1.0 - 0.07 * k ? 0.35 : 0.0);
	return vec4(c * (1.0 - 0.12 * k * step(0.5, fract(uv.y * 180.0))), 1.0);
}`,
	},
	{
		type: "rgb-split",
		name: "RGB Split",
		category: "glitch",
		keywords: ["chromatic", "aberration", "color"],
		defaultDurationSeconds: 0.5,
		shader: `vec4 transition(vec2 uv, float p) {
	float k = pow(peak(p), 1.5);
	vec2 d = (uv - 0.5) * k * 0.28 + vec2(0.05 * k, 0.0);
	vec3 a = vec3(from(uv - d).r, from(uv).g, from(uv + d).b);
	vec3 b = vec3(to(uv - d).r, to(uv).g, to(uv + d).b);
	return vec4(mix(a, b, smoothstep(0.38, 0.62, p)), 1.0);
}`,
	},
	{
		// Reference: a crumpled ball unfolds into a torn hole, animated at a
		// stop-motion frame rate.
		type: "paper-ball",
		name: "Paper Ball",
		category: "mask",
		keywords: ["crumple", "torn", "hole", "craft"],
		defaultDurationSeconds: 0.9,
		shader: `// Each cell is a flat facet tilted its own way, lit from one side.
float facets(vec2 v) {
	float near = 9.0;
	vec2 cell = floor(v);
	float light = 0.0;
	for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
		vec2 c = cell + vec2(x, y);
		vec2 offset = v - c - vec2(hash(c), hash(c + 31.0));
		float d = dot(offset, offset);
		if (d >= near) continue;
		near = d;
		float tilt = hash(c + 77.0) * 2.0 * PI;
		light = dot(offset, vec2(cos(tilt), sin(tilt))) * 0.7 + (hash(c + 5.0) - 0.5) * 0.35;
	}
	return light;
}
float crumple(vec2 v) {
	vec2 warp = vec2(noise(v * 1.7), noise(v * 1.7 + 40.0)) * 0.9;
	float light = facets(v * 0.55 + warp) * 0.20 + facets(v * 1.3 + warp) * 0.11;
	return 0.87 + light + (noise(v * 14.0) - 0.5) * 0.03;
}
vec4 transition(vec2 uv, float p) {
	float t = floor(p * 14.0) / 13.0;
	if (t <= 0.0) return vec4(from(uv), 1.0);
	if (t >= 1.0) return vec4(to(uv), 1.0);
	float seed = floor(p * 14.0);
	vec2 q = (uv - 0.5) * vec2(mix(aspect(), 1.0, 0.6), 1.0);
	float angle = atan(q.y, q.x);
	vec2 ring = vec2(cos(angle), sin(angle));
	float ragged = (fbm(ring * 2.2 + seed) - 0.5) * 0.9 + (noise(ring * 9.0 + seed) - 0.5) * 0.18;
	float outer = pow(t, 1.5) * 1.15 + 0.05;
	float hole = outer * smoothstep(0.08, 0.8, t) * 0.92;
	float d = length(q);
	float outerEdge = outer * (1.0 + ragged * 0.45);
	float holeEdge = hole * (1.0 + ragged * 0.8) - 0.015;
	if (d < holeEdge) return vec4(to(uv) * smoothstep(-0.02, 0.05, holeEdge - d + 0.02), 1.0);
	if (d < outerEdge) return vec4(vec3(crumple(uv * vec2(aspect(), 1.0) * 11.0 + seed * 3.7)), 1.0);
	float shadow = smoothstep(0.07, 0.0, d - outerEdge) * 0.45;
	return vec4(from(uv) * (1.0 - shadow), 1.0);
}`,
	},
	{
		// Reference: a ragged strip rips across the middle, holds for a beat, then
		// the rest tears away up and down.
		type: "tearing-paper",
		name: "Tearing Paper",
		category: "mask",
		keywords: ["rip", "torn", "craft"],
		defaultDurationSeconds: 0.9,
		shader: `vec4 transition(vec2 uv, float p) {
	float rip = smoothstep(0.02, 0.30, p) * 1.5 - 0.2;
	float open = smoothstep(0.55, 1.0, p);
	vec2 v = uv * vec2(aspect(), 1.0);
	float ragged = (fbm(v * 5.0) - 0.5) * 0.16 + (noise(v * 38.0) - 0.5) * 0.02;
	float shreds = (fbm(v * 4.0 + 9.0) - 0.5) * 1.6 * sin(open * PI);
	float taper = smoothstep(0.0, 0.25, rip - uv.x);
	float opening = taper * 0.07 + open * 0.75;
	float d = abs(uv.y - 0.48) + (ragged + shreds) * step(0.001, taper) - opening;
	if (taper <= 0.0 && open <= 0.0) return vec4(from(uv), 1.0);
	if (d < 0.0) return vec4(to(uv) * mix(1.0, 0.72 + 0.28 * smoothstep(0.0, 0.03, -d), 1.0 - open), 1.0);
	float fiber = 1.0 - smoothstep(0.0, 0.007 + 0.006 * noise(v * 60.0), d);
	return vec4(mix(from(uv), vec3(0.95, 0.94, 0.91), fiber * (1.0 - smoothstep(0.9, 1.0, p))), 1.0);
}`,
	},
	{
		// Reference: the next clip seeps in through soft mist from the top left.
		type: "clouds",
		name: "Clouds",
		category: "mask",
		keywords: ["fog", "mist", "smoke", "dreamy"],
		defaultDurationSeconds: 1,
		shader: `vec4 transition(vec2 uv, float p) {
	vec2 v = uv * vec2(aspect(), 1.0);
	float n = fbm(v * 2.2 + vec2(-p * 0.7, p * 0.2));
	float order = (uv.x * 0.8 + (1.0 - uv.y) * 0.35) / 1.15;
	float m = smoothstep(0.0, 0.5, p * 2.1 - order - n * 0.6);
	float mist = m * (1.0 - m) * 4.0 * n * 0.45;
	return vec4(mix(mix(from(uv), to(uv), m), vec3(0.93, 0.94, 0.96), mist), 1.0);
}`,
	},
	{
		type: "iris",
		name: "Iris",
		category: "mask",
		keywords: ["circle", "round", "reveal"],
		defaultDurationSeconds: 0.6,
		shader: `vec4 transition(vec2 uv, float p) {
	vec2 q = (uv - 0.5) * vec2(aspect(), 1.0);
	float radius = easeInOut(p) * (length(vec2(aspect(), 1.0)) * 0.5 + 0.02);
	return vec4(mix(to(uv), from(uv), smoothstep(radius - 0.012, radius, length(q) + 0.0001)), 1.0);
}`,
	},
];

const transitionsByType = new Map(
	TRANSITIONS.map((definition) => [definition.type, definition]),
);

export function getTransitionDefinition({
	type,
}: {
	type: string;
}): TransitionDefinition | undefined {
	return transitionsByType.get(type);
}

export function buildTransition({ type }: { type: string }): ElementTransition {
	const definition = getTransitionDefinition({ type });
	if (!definition) throw new Error(`Unknown transition '${type}'`);
	return {
		type,
		duration: mediaTimeFromSeconds({
			seconds: definition.defaultDurationSeconds,
		}),
	};
}
