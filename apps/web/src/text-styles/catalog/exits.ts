import type { TextAnimationCatalog } from "../animations";
import { mix, smooth } from "../motion";
import {
	RAINBOW,
	emerge,
	flicker,
	from,
	ink,
	light,
	overlay,
	particles,
	ripple,
	scramble,
	shine,
	split,
	swirl,
	timed,
	tint,
	trail,
	tremble,
	type,
	wipe,
} from "../moves";

/**
 * How a text leaves. They are entrances played backwards: a text leaves to where
 * its `from` points.
 */
export const TEXT_EXITS: TextAnimationCatalog = {
	basic: {
		"spread-out": [
			"Spread Out",
			0.9,
			timed({}, ({ progress, piece }) => ({
				x: (piece.start - 0.5) * piece.count * 0.8 * (1 - progress),
				alpha: smooth(progress * 1.6),
			})),
		],
		"fade-out": ["Fade Out", 1.6, from({}, { by: "text", ease: "linear" })],
		"zoom-out": ["Zoom Out", 0.6, from({ scale: 0.3 }, { by: "text" })],
		"curtain-fall": ["Curtain Fall", 0.9, wipe("open")],
		"wiping-out": ["Wiping Out", 0.9, wipe("left", { by: "line", each: 0.6 })],
		"two-step-zoom": [
			"Two-Step Zoom",
			1.5,
			timed({ by: "text", ease: "linear" }, ({ progress }) => {
				const scale =
					progress > 0.5
						? mix(1.35, 1, smooth(progress * 2 - 1))
						: mix(0, 1.35, smooth(progress * 2));
				return { scaleX: scale, scaleY: scale };
			}),
		],
		"wipe-up": ["Wipe Up", 0.9, wipe("down")],
		"wipe-down": ["Wipe Down", 0.9, wipe("up")],
		"wipe-right": ["Wipe Right", 0.9, wipe("left")],
		"wipe-left": ["Wipe Left", 0.9, wipe("right")],
		"zoom-in-ii": [
			"Zoom In II",
			1.6,
			from({ scale: 2.4 }, { by: "text", ease: "inOut" }),
		],
		"feathered-wipe-right": [
			"Feathered Wipe Right",
			0.9,
			from({}, { each: 0.35, ease: "linear" }),
		],
		"feathered-wipe-left": [
			"Feathered Wipe Left",
			0.9,
			from({}, { each: 0.35, ease: "linear", order: "reverse" }),
		],
	},
	typing: {
		typewriter: ["Typewriter", 2, type()],
		"glitch-typewriter": [
			"Glitch Typewriter",
			0.9,
			type(),
			scramble({ each: 0.3 }),
			split({ distance: 0.15, isJumpy: true }),
		],
		"random-typewriter": ["Random Typewriter", 0.9, type({ order: "random" })],
		"retro-typewriter": [
			"Retro Typewriter",
			0.8,
			type({ cursor: "_", order: "reverse" }),
			tremble({ amount: 0.05, steps: 24 }),
		],
		"typing-cursor": [
			"Typing Cursor",
			2,
			type({ cursor: "▌", order: "reverse" }),
		],
		"letters-flip": ["Letters Flip", 0.9, from({ scaleX: 0 }, { each: 0.25 })],
		"letter-ghosts": [
			"Letter Ghosts",
			0.9,
			timed({ each: 0.35 }, ({ progress }) => ({
				alpha: smooth(progress * 1.5),
				ghosts:
					progress < 1
						? [3, 2, 1].map((copy) => ({
								x: 0,
								y: -copy * 0.3 * (1 - progress),
								alpha: 0.3,
							}))
						: [],
			})),
		],
		"preview-typing": [
			"Preview Typing",
			0.8,
			timed({ each: 0.05, ease: "linear" }, ({ progress }) =>
				progress > 0 ? {} : { alpha: 0.25 },
			),
			from({ alpha: 0.25 }, { by: "text", ease: "linear" }),
		],
	},
	move: {
		"slide-down": ["Slide Down", 0.6, from({ y: 1.2 }, { by: "text" })],
		"slide-right": ["Slide Right", 0.6, from({ x: 2 }, { by: "text" })],
		"slide-left": ["Slide Left", 0.6, from({ x: -2 }, { by: "text" })],
		trailing: [
			"Trailing",
			0.6,
			from({ x: 3 }, { by: "text" }),
			trail({ x: -3, count: 8 }),
		],
		"gliding-fall": [
			"Gliding Fall",
			1.5,
			emerge({ y: 1.3 }, { by: "char", each: 0.4 }),
		],
		"howling-wind": [
			"Howling Wind",
			0.9,
			from(
				{ x: 6, y: -1, scatter: 1.2, tumble: 160, blur: 0.08 },
				{ order: "reverse", ease: "out", each: 0.6 },
			),
		],
		"fly-out": [
			"Fly Out",
			0.6,
			from({ scale: 6, blur: 0.15 }, { by: "text", ease: "expo" }),
		],
		"tilted-vanish": [
			"Tilted Vanish",
			0.6,
			from({ skew: 60, x: 1, scaleY: 0.5 }, { by: "text" }),
		],
		"slide-up": ["Slide Up", 0.6, from({ y: -1.2 }, { by: "text" })],
		"fly-out-up": [
			"Fly Out Up",
			0.6,
			from({ screenY: -0.7 }, { by: "text", ease: "expo" }),
		],
		"ease-out-right": [
			"Ease Out Right",
			0.9,
			from({ x: 0.8 }, { each: 0.7, ease: "inOut" }),
		],
		"suck-out": [
			"Suck Out",
			0.3,
			from(
				{ screenX: 0.4, screenY: 0.4, scale: 0.05 },
				{ order: "reverse", ease: "out" },
			),
		],
		"slide-and-sink": [
			"Slide and Sink",
			0.9,
			from({ x: 1.2, y: 1.2 }, { by: "word" }),
		],
		"fling-back": [
			"Fling Back",
			0.6,
			from({ x: -5, rotate: -40 }, { ease: "back", each: 0.5 }),
		],
		"random-fly-out": [
			"Random Fly Out",
			0.9,
			timed({ order: "random", each: 0.5 }, ({ progress, piece }) => ({
				screenX: piece.randomSigned(1) * 0.7 * (1 - progress),
				screenY: piece.randomSigned(2) * 0.7 * (1 - progress),
				alpha: smooth(progress * 2),
			})),
		],
		"push-out": [
			"Push Out",
			1.1,
			emerge({ y: -1.2 }, { by: "word", ease: "back", each: 0.5 }),
		],
		"sequential-slide-down": [
			"Sequential Slide Down",
			0.9,
			from({ y: 1 }, { by: "word", each: 0.4 }),
		],
	},
	bounce: {
		spring: [
			"Spring",
			0.6,
			from({ scaleX: 0.1 }, { by: "text", ease: "back" }),
		],
		"sink-and-drop": [
			"Sink and Drop",
			1.1,
			timed({ ease: "linear", each: 0.6 }, ({ progress }) => ({
				y: (1 - progress) * 2.6 - Math.sin(progress * Math.PI) * 1.2,
				alpha: smooth(progress * 3),
			})),
		],
		"pop-to-top-right": [
			"Pop to Top Right",
			0.9,
			from({ x: 1.5, y: -1.5 }, { ease: "back" }),
		],
		"pop-down": [
			"Pop Down",
			0.6,
			from({ y: 1.6 }, { by: "text", ease: "back" }),
		],
		"springy-left-shift": [
			"Springy Left Shift",
			1,
			from({ x: -2.5, skew: 25 }, { ease: "back", by: "word", each: 0.7 }),
		],
		"pop-away": [
			"Pop Away",
			1.6,
			from({ scale: 0.2 }, { by: "text", ease: "back" }),
		],
		slingshot: [
			"Slingshot",
			0.6,
			from({ x: 6, scaleX: 1.6 }, { by: "text", ease: "back" }),
		],
		"elastic-stretch-ii": [
			"Elastic Stretch II",
			0.6,
			from({ scaleX: 2.4, scaleY: 0.2 }, { by: "text", ease: "back" }),
		],
		"random-bounce-ii": [
			"Random Bounce II",
			0.9,
			from({ y: 1.6, tumble: 40 }, { order: "random", ease: "back" }),
		],
	},
	spin: {
		"spin-out": [
			"Spin Out",
			0.6,
			from({ rotate: 180, scale: 0.2 }, { by: "text" }),
		],
		"time-tunnel": [
			"Time Tunnel",
			0.9,
			from({ scale: 0.02, rotate: 120, blur: 0.1 }, { by: "line", each: 0.7 }),
			trail({ y: 0.5, count: 6 }),
		],
		"spacetime-spin": [
			"Spacetime Spin",
			0.9,
			swirl({ turns: 1, radius: 2.5, isSpinning: true, each: 0.6 }),
		],
		"roll-out": [
			"Roll Out",
			0.9,
			from({ x: 4, rotate: 360 }, { order: "reverse", each: 0.6 }),
		],
		"flip-over": [
			"Flip Over",
			1,
			from({ scaleX: -1, scaleY: 1.2 }, { by: "word", ease: "inOut" }),
		],
		"spiral-down": [
			"Spiral Down",
			0.9,
			timed({ each: 0.6 }, ({ progress }) => ({
				x: Math.sin(progress * Math.PI * 3) * (1 - progress) * 1.2,
				y: 2.5 * (1 - progress),
				rotate: 360 * (1 - progress),
				alpha: smooth(progress * 2),
			})),
		],
		"silky-ring-out": [
			"Silky Ring Out",
			0.9,
			swirl({ turns: 0.5, radius: 3, each: 0.7 }),
		],
		"flip-down": ["Flip Down", 0.9, from({ scaleY: 0, y: 0.8 }, { each: 0.4 })],
		"time-vortex": [
			"Time Vortex",
			0.9,
			swirl({
				turns: 2,
				radius: 4,
				isSpinning: true,
				each: 0.75,
				order: "edges",
			}),
		],
		"orbiting-slide-out": [
			"Orbiting Slide Out",
			1,
			swirl({ turns: -0.4, radius: 4, each: 0.4 }),
		],
	},
	light: {
		"flowing-purple": [
			"Flowing Purple",
			0.9,
			light({ size: 1.2, color: "#a14bff", each: 0.6 }),
			from({ y: -0.5 }, { each: 0.6 }),
			tint({ colors: ["#c58bff", "#8f3dff", "#e0b8ff"], each: 0.6 }),
		],
		"radiance-fade": ["Radiance Fade", 0.6, light({ size: 1.1, by: "text" })],
		"radiance-fade-ii": [
			"Radiance Fade II",
			0.9,
			light({ size: 0.9, each: 0.5 }),
			from({ y: -0.4 }, { each: 0.5 }),
		],
		"glowing-dispersal": [
			"Glowing Dispersal",
			0.9,
			light({ size: 1, order: "random", each: 0.6 }),
			from({ blur: 0.2, y: -0.6 }, { order: "random", each: 0.6 }),
			particles("dust", ["#ffffff", "#fff1b8"], "burst", 60),
		],
		"glowing-flash-out": [
			"Glowing Flash Out",
			1.8,
			flicker({ steps: 8 }),
			light({ size: 1.2, by: "text" }),
		],
		"circular-scan": [
			"Circular Scan",
			0.9,
			from({ scale: 0.6 }, { order: "center", each: 0.4 }),
			light({ size: 0.9, order: "center", each: 0.4 }),
		],
		sunset: [
			"Sunset",
			0.6,
			emerge({ y: 1.3 }, { by: "text", ease: "inOut" }),
			light({ size: 1, color: "#ff8a3d", by: "text" }),
		],
		"purple-beam": [
			"Purple Beam",
			0.6,
			wipe("left"),
			light({ size: 0.9, color: "#a14bff", by: "text" }),
			shine({ color: "#c58bff", width: 0.25, angle: 0 }),
		],
		"red-moon-fade": [
			"Red Moon Fade",
			0.6,
			light({ size: 1.6, color: "#ff2b2b", by: "text" }),
			from({ blur: 0.3 }, { by: "text" }),
			tint({ colors: ["#ff2b2b", "#b30f0f"], by: "text" }),
		],
	},
	blur: {
		"dissolve-up": [
			"Dissolve Up",
			0.9,
			from({ y: -0.6, blur: 0.18 }, { by: "line" }),
		],
		"twisted-blur": [
			"Twisted Blur",
			0.6,
			from({ skew: -45, blur: 0.35, scaleX: 1.6 }, { by: "text" }),
		],
		blur: ["Blur", 0.6, from({ blur: 0.4 }, { by: "text" })],
		"spreading-ink": [
			"Spreading Ink",
			1.2,
			from({ blur: 0.5, scale: 1.35 }, { order: "random", each: 0.7 }),
		],
		"blur-left": [
			"Blur Left",
			0.9,
			from({ x: -0.9, blur: 0.3 }, { each: 0.5 }),
		],
		"blur-left-ii": [
			"Blur Left II",
			0.6,
			from({ x: -2.5, blur: 0.5, scaleX: 1.5 }, { by: "text" }),
		],
		"blurry-glow": [
			"Blurry Glow",
			1.8,
			from({ blur: 0.45 }, { by: "text" }),
			light({ size: 1.2, by: "text" }),
		],
		"blur-roll": [
			"Blur Roll",
			0.8,
			from({ y: -1.6, blur: 0.35 }, { each: 0.5 }),
		],
	},
	glitch: {
		"signal-distortion": [
			"Signal Distortion",
			0.9,
			split({ distance: 0.7, isJumpy: true }),
			tremble({ amount: 0.5 }),
			flicker({ steps: 10 }),
		],
		glitch: [
			"Glitch",
			1.6,
			split({ distance: 0.5, isJumpy: true }),
			tremble({ amount: 0.35 }),
			flicker(),
		],
		formatting: [
			"Formatting",
			0.9,
			scramble({ letters: "01", each: 0.5 }),
			type(),
		],
		"ghosts-part": [
			"Ghosts Part",
			1,
			trail({ x: 2, count: 4 }),
			from({}, { by: "text" }),
			trail({ x: -2, count: 4 }),
		],
		"shrink-shake": [
			"Shrink Shake",
			0.6,
			from({ scale: 0.1 }, { by: "text" }),
			tremble({ amount: 0.3, angle: 8 }),
		],
		"glitch-flicker": [
			"Glitch Flicker",
			2,
			flicker({ steps: 14, by: "char", order: "random" }),
			split({ distance: 0.3, isJumpy: true }),
		],
		"chromatic-trail": [
			"Chromatic Trail",
			0.6,
			from({ x: 2.5 }, { by: "text" }),
			split({ distance: 1.4 }),
		],
	},
	wave: {
		ripples: [
			"Ripples",
			0.9,
			ripple({ amount: 0.6, turns: 1.5, each: 0.6 }),
			from({ scale: 1.3 }, { order: "center", each: 0.6 }),
		],
		"wave-pop": [
			"Wave Pop",
			0.9,
			from({ y: -1, scale: 0.4 }, { ease: "back", each: 0.35 }),
		],
		"wave-bounce": [
			"Wave Bounce",
			1,
			ripple({ amount: 1, turns: 1.5, each: 0.7 }),
		],
		"flowing-wave-out": [
			"Flowing Wave Out",
			0.9,
			timed({ ease: "linear", each: 0.7 }, ({ progress, piece }) => ({
				x: 1.5 * (1 - progress),
				y: Math.sin(progress * 7 + piece.index * 0.6) * 0.5 * (1 - progress),
				alpha: smooth(progress * 2.5),
			})),
		],
	},
	effects: {
		dissolve: ["Dissolve", 0.9, overlay("noise-fade", "out")],
		"electric-shatter": [
			"Electric Shatter",
			0.9,
			from({ scatter: 2, tumble: 120 }, { order: "random", each: 0.8 }),
			light({ size: 0.9, color: "#58c7ff", by: "text" }),
			particles("shard", ["#9fe3ff", "#ffffff"], "burst", 40),
		],
		"break-open": ["Break Open", 2, overlay("split", "out")],
		"spray-paint": [
			"Spray Paint",
			0.9,
			from({ blur: 0.5 }, { each: 0.6 }),
			particles(
				"dust",
				["#ffffff", "#ff5c8a", "#5cd6ff", "#ffe14d"],
				"burst",
				90,
			),
		],
		"stretched-letters": [
			"Stretched Letters",
			2,
			from({ scaleY: 4 }, { each: 0.6 }),
		],
		"melting-color-ink": [
			"Melting Color Ink",
			0.9,
			from({ y: 0.9, scaleY: 1.8, blur: 0.25 }, { order: "random", each: 0.7 }),
			tint({ colors: RAINBOW, each: 0.7 }),
		],
		"fill-to-outline": ["Fill to Outline", 0.9, ink({ each: 0.5 })],
		disperse: [
			"Disperse",
			0.9,
			from({ x: 1.2, y: -1, scatter: 0.9, blur: 0.12 }, { each: 0.5 }),
			particles("dust", ["#ffffff", "#d8d8d8"], "burst", 80),
		],
		"laser-erase": [
			"Laser Erase",
			1.2,
			light({ size: 0.6, color: "#ff3b3b", each: 0.15 }),
			from({}, { each: 0.15 }),
			particles("spark", ["#ff7a3b", "#ffd76a"], "burst", 50),
		],
		explode: [
			"Explode",
			1.2,
			from({ scatter: 6, tumble: 400, scale: 1.8 }, { each: 1 }),
			particles("shard", ["#ffffff", "#ffb84d", "#ff5c3b"], "burst", 60),
		],
		"dust-radiation": [
			"Dust Radiation",
			0.9,
			from({ blur: 0.2, scale: 1.2 }, { order: "center", each: 0.6 }),
			particles("dust", ["#ffffff", "#ffd1e6", "#ffc8a8"], "burst", 130),
		],
		"crumbling-particles": [
			"Crumbling Particles",
			0.9,
			from({ y: 2, tumble: 80 }, { order: "random", each: 0.6, ease: "out" }),
			particles("shard", ["#ffffff", "#c9c9c9"], "fall", 70),
		],
		"color-vortex-out": [
			"Color Vortex Out",
			0.9,
			swirl({ turns: 1.2, radius: 3, each: 0.6 }),
			tint({ colors: RAINBOW, each: 0.7 }),
		],
		"hollow-jump-out": [
			"Hollow Jump Out",
			1.2,
			from({ y: 1.2 }, { ease: "back", each: 0.5 }),
			ink({ each: 0.8 }),
		],
		"sparkling-scatter": [
			"Sparkling Scatter",
			1,
			flicker({ by: "char", order: "random", steps: 8 }),
			from({ scatter: 2 }, { order: "random", each: 0.7 }),
			particles("spark", ["#ffffff", "#9fe3ff"], "burst", 40),
		],
	},
};
