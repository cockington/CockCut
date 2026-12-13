import { camera, fx } from "../builders";
import { defineEffects } from "../define";

export const MOTION_EFFECTS = defineEffects({
	category: "motion",
	entries: {
		"shake-fx": ["Camera Shake", "quake jitter", camera(`vec2 d = jolt(t, 14.0);
	q = turn(jolt(t, 9.0).x * 0.04 * AMT) * (q / (1.0 + 0.08 * AMT)) + d * 0.06 * AMT;`)],
		"shake-light": ["Gentle Shake", "soft jitter camera", camera(`q = q / (1.0 + 0.04 * AMT) + handheld(t * 5.0) * 0.022 * AMT;`)],
		"shake-hard": ["Violent Shake", "quake impact strong", camera(`vec2 d = jolt(t, 22.0);
	q = turn(d.x * 0.14 * AMT) * (q / (1.0 + 0.2 * AMT)) + d * 0.16 * AMT;`, { shutter: 0.05 })],
		"handheld": ["Handheld", "natural camera sway documentary", camera(`q = turn(handheld(t * 0.9 + 5.0).x * 0.02 * AMT) * (q / (1.0 + 0.06 * AMT)) + handheld(t * 1.4) * 0.03 * AMT;`)],
		"drunk": ["Dizzy", "drunk sway double vision", fx(`vec2 d = vec2(sin(TIME * 1.6), cos(TIME * 1.1) * 0.5) * 0.035 * AMT;
	c = (src(uv + d) + src(uv - d) + haze(uv + d.yx, 0.012)) / 3.0;`)],
		"beat-zoom": ["Beat Zoom", "pulse music punch", camera(`q /= 1.0 + 0.22 * AMT * hit(t, 2.0);`), 0.08],
		"heartbeat": ["Heartbeat", "pulse love thump", camera(`float b = cycle(t, 0.95), k = exp(-b * 9.0) + 0.7 * exp(-abs(b - 0.27) * 16.0);
	q /= 1.0 + 0.13 * AMT * k;`), 0.1],
		"zoom-in": ["Slow Zoom In", "push camera ken burns", camera(`q /= 1.0 + 0.1 * AMT * t;`)],
		"zoom-out": ["Slow Zoom Out", "pull camera ken burns", camera(`q /= 1.0 + 0.5 * AMT / (1.0 + t * 0.6);`)],
		"zoom-steps": ["Triple Punch-in", "three step push beat", camera(`float n = mod(floor(t * 2.5), 4.0), e = easeOut(fract(t * 2.5));
	q /= 1.0 + 0.24 * AMT * (n == 0.0 ? 3.0 * (1.0 - e) : n - 1.0 + e);`, { shutter: 0.04 }), 1.0],
		"zoom-repeat": ["Repeat Zoom", "loop push fast", camera(`q /= 1.0 + 0.6 * AMT * easeInOut(fract(t * 1.2));`, { shutter: 0.05 })],
		"snap-zoom": ["Snap Zoom", "crash fast comedy", camera(`float k = fract(t * 0.7);
	q /= 1.0 + 1.1 * AMT * easeOut(ramp(0.2, 0.32, k)) * (1.0 - easeInOut(ramp(0.8, 1.0, k)));`, { shutter: 0.05 }), 0.5],
		"dolly-in-out": ["Push & Pull", "breathing in out zoom", camera(`q /= 1.0 + 0.28 * AMT * (0.5 - 0.5 * cos(t * 3.2));`)],
		"bounce-zoom": ["Bounce Zoom", "elastic spring punch", camera(`float b = cycle(t, 1.0);
	q /= 1.06 + 0.22 * AMT * exp(-b * 4.5) * cos(b * 24.0);`), 0.03],
		"swing": ["Swing", "pendulum rotate hang", camera(`q.y -= 0.55;
	q = turn(sin(t * 3.0) * 0.13 * AMT) * q / (1.0 + 0.18 * AMT);
	q.y += 0.55;`)],
		"rock": ["Rock & Roll", "tilt rotate side", camera(`q = turn(sin(t * 5.0) * 0.09 * AMT) * q / (1.0 + 0.16 * AMT);`), 1.5],
		"tick-tock": ["Tick Tock", "snap tilt beat clock", camera(`float n = floor(t * 2.0), e = easeOut(min(1.0, fract(t * 2.0) * 3.5)), s = mod(n, 2.0) * 2.0 - 1.0;
	q = turn(mix(-s, s, e) * 0.1 * AMT) * q / (1.0 + 0.2 * AMT);`, { shutter: 0.04 })],
		"spin-slow": ["Slow Spin", "rotate turn", camera(`q = turn(-t * 0.5) * q / (1.0 + 0.5 * AMT);`)],
		"spin-fast": ["Fast Spin", "rotate whirl turn", camera(`float k = fract(t * 0.8);
	q = turn(-easeInOut(k) * 2.0 * PI) * q / (1.0 + 0.3 * AMT * sin(k * PI));`, { shutter: 0.05, samples: 14 }), 0.5],
		"spin-steps": ["Quarter Turns", "rotate ninety beat", camera(`float n = floor(t * 1.5), e = easeOut(min(1.0, fract(t * 1.5) * 2.5));
	q = turn(-(n + e) * PI * 0.5) * q / (1.0 + 0.3 * AMT * sin(e * PI));`, { shutter: 0.04 }), 0.72],
		"roll-360": ["360 Roll", "camera orbit rotate", camera(`float k = easeInOut(cycle(t, 2.2));
	q = turn(-k * 2.0 * PI) * q / (1.0 + 0.8 * AMT * sin(k * PI));`, { shutter: 0.05 }), 0.9],
		"s-move": ["S-Curve Move", "camera path slide", camera(`q = q / (1.0 + 0.3 * AMT) + vec2(sin(t * 2.0), sin(t * 4.0) * 0.5) * 0.1 * AMT;`)],
		"circle-move": ["Circle Move", "orbit camera path", camera(`q = q / (1.0 + 0.2 * AMT) + vec2(cos(t * 3.0), sin(t * 3.0)) * 0.07 * AMT;`)],
		"slide-lr": ["Side to Side", "sway left right", camera(`q.x += sin(t * 2.6) * 0.12 * AMT;
	q /= 1.0 + 0.2 * AMT;`), 0.5],
		"slide-ud": ["Up & Down", "sway bounce vertical", camera(`q.y += sin(t * 2.6) * 0.09 * AMT;
	q /= 1.0 + 0.2 * AMT;`), 0.5],
		"hop": ["Hop", "jump bounce beat", camera(`float b = fract(t * 1.8);
	q.y -= 0.24 * AMT * b * (1.0 - b);
	q.y = (q.y + 0.5) * (1.0 + 0.1 * AMT * exp(-b * 9.0)) - 0.5;
	q /= 1.0 + 0.1 * AMT;`)],
		"scroll-up": ["Endless Scroll", "roll vertical loop film", camera(`float k = fract(t * 0.8);
	q.y = fract(q.y + 0.5 - easeInOut(k)) - 0.5;`, { shutter: 0.05, samples: 14 }), 0.75],
		"scroll-side": ["Endless Pan", "roll horizontal loop", camera(`float k = fract(t * 0.8);
	q.x = (fract(q.x / aspect() + 0.5 - easeInOut(k)) - 0.5) * aspect();`, { shutter: 0.05, samples: 14 }), 0.75],
		"whip": ["Whiplash", "whip pan fast return", camera(`float k = cycle(t, 1.1);
	q.x += (easeOut(ramp(0.0, 0.2, k)) - easeInOut(ramp(0.2, 0.7, k))) * 0.8 * AMT;`, { shutter: 0.06, samples: 16 }), 0.1],
		"stretch-x": ["Wide Stretch", "pull squeeze elastic beat", camera(`float k = hit(t, 1.6) * AMT;
	q *= vec2(1.0 / (1.0 + 0.5 * k), 1.0 + 0.12 * k);`), 0.08],
		"stretch-y": ["Tall Stretch", "pull squeeze elastic beat", camera(`float k = hit(t, 1.6) * AMT;
	q *= vec2(1.0 + 0.12 * k, 1.0 / (1.0 + 0.5 * k));`), 0.08],
		"jelly": ["Jelly", "wobble elastic squish", camera(`float w = sin(t * 9.0) * 0.07 * AMT;
	q *= vec2(1.0 + w, 1.0 - w) / 1.08;`)],
		"flip-turn": ["Card Spin", "3d rotate flip", camera(`vec3 k = card(uv, vec3(0.0, 0.0, 0.35 * abs(sin(t * 1.8))), rotY(sin(t * 1.8) * 0.9 * AMT));
	if (k.z < 0.0 || !inside(k.xy)) return vec3(0.02);
	return src(k.xy);`), 0.5],
		"sway-3d": ["3D Sway", "perspective float camera", camera(`vec3 k = card(uv, vec3(0.0, 0.0, -0.18), rotY(sin(t * 1.5) * 0.28 * AMT) * rotX(cos(t * 1.1) * 0.16 * AMT));
	return src(k.xy);`)],
		"tilt-3d": ["3D Nod", "perspective forward back", camera(`vec3 k = card(uv, vec3(0.0, 0.0, -0.25), rotX(sin(t * 2.2) * 0.38 * AMT));
	return src(k.xy);`), 0.7],
		"floating": ["Floating", "ghost drift slow", camera(`q = turn(sin(t * 0.8) * 0.03 * AMT) * q / (1.0 + 0.1 * AMT) + vec2(sin(t * 0.9) * 0.03, sin(t * 1.3) * 0.035) * AMT;`)],
		"blur-shake": ["Blurred Shake", "motion jitter soft", fx(`vec2 d = jolt(TIME, 10.0) * hit(TIME, 2.5) * 0.3 * AMT;
	c = streak(uv + d * 0.2, d);`), 0.42],
		"impact": ["Impact", "hit punch shock zoom", camera(`float b = cycle(t, 1.2), k = exp(-b * 6.0) * AMT;
	q = q / (1.0 + 0.3 * k) + jolt(t, 30.0) * 0.1 * k;`, { after: `float k = exp(-cycle(TIME, 1.2) * 6.0) * AMT;
	c = mix(c, zoomed(uv, vec2(0.5), 0.4 * k), 0.6) * (1.0 + 0.5 * k);` }), 0.1],
		"earthquake": ["Earthquake", "rumble ground disaster", camera(`q = turn(jolt(t, 12.0).y * 0.05 * AMT) * (q / (1.0 + 0.14 * AMT)) + vec2(jolt(t, 25.0).x * 0.04, jolt(t, 18.0).y * 0.12) * AMT;`, { after: `c = mix(c, vec3(0.62, 0.52, 0.4), cloudy(q * 2.0 + vec2(TIME, 0.0)) * 0.3 * (1.0 - uv.y));` })],
	},
});
