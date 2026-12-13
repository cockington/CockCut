import type { TextAnimationCatalog } from "../animations";
import { mix, smooth } from "../motion";
import {
	RAINBOW,
	emerge,
	flicker,
	from,
	ink,
	instead,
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
 * How a text appears.
 */
export const TEXT_ENTRANCES: TextAnimationCatalog = {
	basic: {
		"curtain-rise": ["Curtain Rise", 0.9, wipe("open")],
		"zoom-in": ["Zoom In", 0.6, from({ scale: 0.3 }, { by: "text" })],
		"fade-in": ["Fade In", 0.6, from({}, { by: "text", ease: "linear" })],
		"wiping-in": ["Wiping In", 0.9, wipe("right", { by: "line", each: 0.6 })],
		"wipe-up": ["Wipe Up", 0.9, wipe("up")],
		"wipe-right": ["Wipe Right", 0.9, wipe("right")],
		"wipe-left": ["Wipe Left", 0.9, wipe("left")],
		"zoom-out-ii": [
			"Zoom Out II",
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
		karaoke: [
			"Karaoke",
			0.9,
			timed({ each: 0.06, ease: "linear" }, ({ progress }) =>
				progress >= 1 ? {} : { alpha: 0.35 },
			),
		],
		typewriter: ["Typewriter", 2, type({ cursor: "|" })],
		"typewriter-i": ["Typewriter I", 0.9, type()],
		"typewriter-ii": [
			"Typewriter II",
			0.9,
			type(),
			from({ scale: 1.6 }, { each: 0.12 }),
		],
		"glitch-typewriter": [
			"Glitch Typewriter",
			0.9,
			type(),
			scramble({ each: 0.3 }),
			split({ distance: 0.15, isJumpy: true }),
		],
		"letter-by-letter": ["Letter by Letter", 0.9, from({}, { each: 0.2 })],
		"random-typewriter": ["Random Typewriter", 0.9, type({ order: "random" })],
		"retro-typewriter": [
			"Retro Typewriter",
			0.8,
			type({ cursor: "_" }),
			tremble({ amount: 0.05, steps: 24 }),
		],
		"color-shift-typing": [
			"Color-Shift Typing",
			0.8,
			type(),
			tint({ colors: RAINBOW, each: 0.35 }),
		],
		"typing-cursor": ["Typing Cursor", 2, type({ cursor: "▌" })],
		"typewriter-iii": [
			"Typewriter III",
			0.9,
			type({ cursor: "|" }),
			from({ y: 0.4 }, { each: 0.12 }),
		],
		"letters-pop-out": [
			"Letters Pop Out",
			0.9,
			from({ scale: 0, y: 0.4 }, { ease: "back", each: 0.25 }),
		],
		"letters-spin-in": [
			"Letters Spin In",
			1.5,
			from({ rotate: 180, scale: 0 }, { each: 0.3 }),
		],
		"letters-develop": [
			"Letters Develop",
			0.9,
			from({ blur: 0.3 }, { each: 0.25 }),
		],
		"letters-flip": ["Letters Flip", 0.9, from({ scaleX: 0 }, { each: 0.25 })],
		"preview-typing": [
			"Preview Typing",
			0.8,
			timed({ each: 0.05, ease: "linear" }, ({ progress }) =>
				progress > 0 ? {} : { alpha: 0.25 },
			),
		],
	},
	move: {
		"screen-rush": [
			"Screen Rush",
			0.6,
			from({ scale: 6, blur: 0.15 }, { by: "text", ease: "expo" }),
		],
		"slide-up": ["Slide Up", 0.6, from({ y: 1.2 }, { by: "text" })],
		"reveal-up": ["Reveal Up", 0.9, emerge({ y: 1.2 })],
		"slide-right": ["Slide Right", 0.6, from({ x: -2 }, { by: "text" })],
		"slide-left": ["Slide Left", 0.6, from({ x: 2 }, { by: "text" })],
		"gliding-rise": [
			"Gliding Rise",
			1.5,
			emerge({ y: 1.3 }, { by: "char", each: 0.4 }),
		],
		"fling-in": [
			"Fling In",
			0.9,
			from({ x: 5, rotate: 40 }, { ease: "back", each: 0.5 }),
		],
		"slanted-expand": [
			"Slanted Expand",
			0.6,
			from({ skew: 50, scaleX: 0.2 }, { by: "text", ease: "back" }),
		],
		"layered-drop": [
			"Layered Drop",
			0.9,
			from({ y: -1.6 }, { by: "line", order: "reverse" }),
			trail({ y: -1.2, count: 4 }),
		],
		"slide-down": ["Slide Down", 0.6, from({ y: -1.2 }, { by: "text" })],
		"reveal-down": ["Reveal Down", 0.9, emerge({ y: -1.2 })],
		"fly-in-down": [
			"Fly In Down",
			0.6,
			from({ screenY: -0.7 }, { by: "text", ease: "expo" }),
		],
		"ease-in-right": [
			"Ease In Right",
			0.9,
			from({ x: -0.8 }, { each: 0.7, ease: "inOut" }),
		],
		"reveal-right": ["Reveal Right", 0.9, emerge({ x: -5 })],
		"reveal-left": ["Reveal Left", 0.9, emerge({ x: 5 })],
		"suck-in": [
			"Suck In",
			0.3,
			from(
				{ screenX: 0.4, screenY: 0.4, scale: 0.05 },
				{ order: "reverse", ease: "in" },
			),
		],
		"closing-in-upward": [
			"Closing In Upward",
			0.6,
			from({ y: 1.4, scale: 1.8 }, { by: "text" }),
		],
		"quick-drop": [
			"Quick Drop",
			0.9,
			from({ y: -3 }, { each: 0.3, ease: "in" }),
		],
		trailing: [
			"Trailing",
			0.6,
			from({ x: -3 }, { by: "text" }),
			trail({ x: -3, count: 8 }),
		],
		converge: [
			"Converge",
			0.9,
			from({ scatter: 4 }, { each: 0.8, order: "edges" }),
		],
		"slide-and-rise": [
			"Slide and Rise",
			0.9,
			from({ x: -1.2, y: 1.2 }, { by: "word" }),
		],
		"diving-float": [
			"Diving Float",
			0.6,
			timed({ by: "text", ease: "linear" }, ({ progress }) => ({
				y: Math.cos(progress * Math.PI * 1.5) * (1 - progress) * 1.2,
				blur: 0.2 * (1 - progress),
				alpha: smooth(progress * 1.6),
			})),
		],
		"backdrop-slide-in": [
			"Backdrop Slide In",
			1.5,
			timed({ by: "line", each: 0.8, ease: "linear" }, ({ progress }) =>
				progress >= 1
					? {}
					: {
							alpha: smooth(progress * 12),
							x: -2 * (1 - smooth(progress * 2)),
							box: { color: "#ffffff", alpha: smooth((1 - progress) * 2) },
						},
			),
		],
		"staggered-drop": [
			"Staggered Drop",
			0.9,
			from({ y: -1.6 }, { order: "random", each: 0.5 }),
		],
		"random-rise": ["Random Rise", 1.5, from({ y: 1.6 }, { order: "random" })],
		"random-fall": [
			"Random Fall",
			1.2,
			from({ y: -2.4, tumble: 50 }, { order: "random", each: 0.5 }),
		],
		"push-out": [
			"Push Out",
			1.1,
			emerge({ y: 1.2 }, { by: "word", ease: "back", each: 0.5 }),
		],
		"sequential-slide-up": [
			"Sequential Slide Up",
			0.9,
			from({ y: 1 }, { by: "word", each: 0.4 }),
		],
	},
	bounce: {
		"symphony-bounce": [
			"Symphony Bounce",
			0.9,
			from(
				{ y: 1.2, scaleY: 1.8 },
				{ ease: "elastic", order: "center", each: 0.6 },
			),
		],
		"cute-hop": [
			"Cute Hop",
			0.9,
			from(
				{ y: -0.8, scaleX: 1.3, scaleY: 0.5 },
				{ ease: "elastic", each: 0.6 },
			),
		],
		"bounce-up": [
			"Bounce Up",
			0.6,
			from({ y: 1.5 }, { by: "text", ease: "back" }),
		],
		"voiceprint-bounce": [
			"Voiceprint Bounce",
			0.9,
			timed({ ease: "linear", each: 0.8 }, ({ progress, piece }) => ({
				scaleY:
					1 +
					Math.abs(Math.sin(progress * 9 + piece.random() * 6)) *
						1.3 *
						(1 - progress),
				alpha: smooth(progress * 4),
			})),
		],
		"springy-left-shift": [
			"Springy Left Shift",
			1,
			from({ x: 2.5, skew: 25 }, { ease: "elastic", by: "word", each: 0.7 }),
		],
		"pop-up": [
			"Pop Up",
			0.6,
			from({ scale: 0.2 }, { by: "text", ease: "back" }),
		],
		"elastic-stretch-ii": [
			"Elastic Stretch II",
			0.6,
			from({ scaleX: 2.4, scaleY: 0.4 }, { by: "text", ease: "elastic" }),
		],
		"bumper-car": [
			"Bumper Car",
			0.6,
			from({ x: -6 }, { ease: "bounce", order: "reverse", each: 0.5 }),
			tremble({ amount: 0.12 }),
		],
		click: [
			"Click",
			1.65,
			from({ scale: 1.7 }, { by: "word", ease: "bounce", each: 0.3 }),
		],
		"rise-and-drop": [
			"Rise and Drop",
			1.1,
			timed({ ease: "linear", each: 0.6 }, ({ progress }) => ({
				y: (1 - progress) * 1.5 - Math.sin(progress * Math.PI) * 1.4,
				alpha: smooth(progress * 3),
			})),
		],
		"rebound-drop": [
			"Rebound Drop",
			0.9,
			from({ y: -2.5 }, { ease: "bounce", each: 0.6 }),
		],
		"pop-from-top-right": [
			"Pop From Top Right",
			0.9,
			from({ x: 1.5, y: -1.5 }, { ease: "back" }),
		],
		"pop-from-top-left": [
			"Pop From Top Left",
			0.9,
			from({ x: -1.5, y: -1.5 }, { ease: "back" }),
		],
		"bounce-in": [
			"Bounce In",
			0.6,
			from({ scale: 0.1 }, { by: "text", ease: "elastic" }),
		],
		"bouncy-jump-in": [
			"Bouncy Jump In",
			0.9,
			from({ y: 1.6, scaleY: 0.4 }, { ease: "elastic", by: "word", each: 0.7 }),
		],
		spring: [
			"Spring",
			0.6,
			from({ scaleX: 0.1 }, { by: "text", ease: "elastic" }),
		],
		"colorful-bounce": [
			"Colorful Bounce",
			0.9,
			from({ y: -1.6 }, { ease: "bounce", each: 0.5 }),
			tint({ colors: RAINBOW, each: 0.6 }),
		],
		"leap-in": [
			"Leap In",
			1.2,
			timed({ by: "word", ease: "linear", each: 0.5 }, ({ progress }) => ({
				x: -3 * (1 - progress),
				y: -Math.sin(progress * Math.PI) * 1.2,
				rotate: -20 * (1 - progress),
				alpha: smooth(progress * 4),
			})),
		],
		"popping-candy": [
			"Popping Candy",
			1.267,
			from({ scale: 0 }, { ease: "elastic", order: "random", each: 0.5 }),
			tint({ colors: RAINBOW, order: "random", each: 0.5 }),
		],
		"random-bounce-ii": [
			"Random Bounce II",
			0.9,
			from({ y: -1.4, tumble: 40 }, { order: "random", ease: "bounce" }),
		],
	},
	spin: {
		"side-flip": [
			"Side Flip",
			0.9,
			from({ scaleX: -1, alpha: 0.2 }, { ease: "inOut", each: 0.5 }),
		],
		"playful-spin-in": [
			"Playful Spin In",
			0.9,
			from({ rotate: -200, scale: 0.2, y: -0.6 }, { ease: "back" }),
		],
		"spin-in": [
			"Spin In",
			0.6,
			from({ rotate: -180, scale: 0.2 }, { by: "text" }),
		],
		"floating-page-turn": [
			"Floating Page Turn",
			0.9,
			from({ scaleY: 0, y: -0.7, skew: 20 }, { by: "line", each: 0.7 }),
		],
		somersault: [
			"Somersault",
			0.9,
			from({ y: -1.5, rotate: 360 }, { ease: "bounce", each: 0.6 }),
		],
		"flip-entrance": [
			"Flip Entrance",
			0.6,
			from({ scaleY: -1 }, { by: "text", ease: "back" }),
		],
		"page-turn": [
			"Page Turn",
			0.9,
			from({ scaleX: 0, skew: 30, x: -0.5 }, { by: "word" }),
		],
		"page-fade": ["Page Fade", 0.9, from({ scaleY: 0.1 }, { by: "line" })],
		spiral: [
			"Spiral",
			0.9,
			swirl({ turns: 1.5, radius: 2.4, isSpinning: true, each: 0.6 }),
		],
		"reverse-whirl": [
			"Reverse Whirl",
			0.9,
			swirl({
				turns: -1,
				radius: 1.8,
				isSpinning: true,
				each: 0.5,
				order: "reverse",
			}),
		],
		"x-axis-flip-up": [
			"X-Axis Flip Up",
			0.9,
			from({ scaleY: 0, y: 0.5 }, { by: "line", ease: "back" }),
		],
		"silky-ring-in": [
			"Silky Ring In",
			0.9,
			swirl({ turns: 0.5, radius: 3, each: 0.7 }),
		],
		"flip-up": ["Flip Up", 0.9, from({ scaleY: 0, y: 0.8 }, { each: 0.4 })],
		"twist-zoom": [
			"Twist Zoom",
			0.6,
			from({ scale: 2.6, rotate: 35, blur: 0.1 }, { by: "text" }),
		],
		"lift-up": [
			"Lift Up",
			0.9,
			from({ rotate: 60, y: 0.8, x: -0.6 }, { each: 0.5 }),
		],
		"zoom-spin": [
			"Zoom Spin",
			0.6,
			from({ scale: 0.1, rotate: 360 }, { by: "text" }),
		],
		"line-orbit": [
			"Line Orbit",
			0.9,
			swirl({ turns: 0.6, radius: 2.2, by: "line" }),
		],
		"spinning-pull-up": [
			"Spinning Pull-Up",
			0.9,
			from({ y: 2, rotate: 180 }, { each: 0.5, ease: "back" }),
		],
		"spinning-sway": [
			"Spinning Sway",
			0.6,
			timed({ by: "text", ease: "linear" }, ({ progress }) => ({
				rotate: Math.sin(progress * Math.PI * 4) * 35 * (1 - progress),
				alpha: smooth(progress * 4),
			})),
		],
		"spinning-gather": [
			"Spinning Gather",
			0.9,
			from({ scatter: 2.5, tumble: 360 }, { each: 0.7, order: "random" }),
		],
		"spinning-fly-in": [
			"Spinning Fly In",
			0.9,
			from({ screenX: -0.6, rotate: -540 }, { by: "word" }),
		],
		"time-vortex-in": [
			"Time Vortex In",
			0.9,
			swirl({
				turns: 2,
				radius: 4,
				isSpinning: true,
				each: 0.75,
				order: "edges",
			}),
		],
		"orbiting-slide-in": [
			"Orbiting Slide In",
			1,
			swirl({ turns: -0.4, radius: 4, each: 0.4 }),
		],
		"flip-over": [
			"Flip Over",
			1,
			from({ scaleX: -1, scaleY: 1.2 }, { by: "word", ease: "inOut" }),
		],
		"overlapping-spin": [
			"Overlapping Spin",
			0.9,
			timed({ each: 0.8 }, ({ progress, piece }) => ({
				x: (0.5 - piece.start) * piece.count * 0.5 * (1 - progress),
				rotate: 360 * (1 - progress),
				alpha: smooth(progress * 2),
			})),
		],
	},
	light: {
		"god-rays": [
			"God Rays",
			0.6,
			light({ size: 1.6, color: "#fff3c4", by: "text" }),
			from({ blur: 0.2 }, { by: "text" }),
			shine({ color: "#fff6cf", width: 0.5 }),
		],
		"rainbow-flare": [
			"Rainbow Flare",
			0.6,
			split({ distance: 1.2, colors: RAINBOW }),
			from({ blur: 0.25 }, { by: "text" }),
		],
		halo: ["Halo", 0.6, light({ size: 1.1, by: "text" })],
		"light-scan": [
			"Light Scan",
			0.9,
			wipe("right"),
			shine({ width: 0.12, angle: 0 }),
		],
		"glimmer-pop": [
			"Glimmer Pop",
			0.9,
			from({ scale: 0.5, y: 0.5 }, { ease: "back" }),
			light({ size: 0.5 }),
		],
		"glimmer-pop-ii": [
			"Glimmer Pop II",
			0.9,
			from({ scale: 0.5, y: -0.5 }, { ease: "back", order: "center" }),
			light({ size: 0.5, order: "center" }),
		],
		"sheen-entrance": [
			"Sheen Entrance",
			0.6,
			from({ x: -0.4 }, { by: "text" }),
			shine({ width: 0.25, isLate: true }),
		],
		"neon-gather": [
			"Neon Gather",
			0.9,
			from({ scatter: 2.5 }, { each: 0.7, order: "random" }),
			light({ size: 0.7, each: 0.7, order: "random" }),
		],
		"neon-gather-ii": [
			"Neon Gather II",
			0.9,
			from({ x: 2.5, blur: 0.1 }, { each: 0.5, order: "center" }),
			light({ size: 0.7, each: 0.5, order: "center" }),
		],
		"neon-gather-iii": [
			"Neon Gather III",
			0.9,
			from({ scale: 2.6 }, { each: 0.6, order: "random" }),
			light({ size: 0.9, each: 0.6, order: "random" }),
		],
		"radiance-entrance": [
			"Radiance Entrance",
			0.9,
			light({ size: 0.9, each: 0.5 }),
		],
		"radiance-descent": [
			"Radiance Descent",
			0.9,
			from({ y: -1.4 }, { by: "line" }),
			light({ size: 1, by: "line" }),
		],
		"radiance-fly-in": [
			"Radiance Fly In",
			0.9,
			from({ x: -3, blur: 0.1 }, { each: 0.5, order: "reverse" }),
			light({ size: 0.8, each: 0.5, order: "reverse" }),
		],
		"glowing-pop": [
			"Glowing Pop",
			0.6,
			from({ scale: 0.2 }, { by: "text", ease: "back" }),
			light({ size: 1, by: "text" }),
		],
		"glowing-flash-in": [
			"Glowing Flash In",
			1.8,
			flicker({ steps: 8 }),
			light({ size: 1.2, by: "text" }),
		],
		"twisted-glow": [
			"Twisted Glow",
			0.6,
			from({ skew: -50, scaleX: 1.8 }, { by: "text" }),
			light({ size: 1, by: "text" }),
		],
		"electric-light": [
			"Electric Light",
			1.5,
			flicker({ steps: 12, by: "char", order: "random" }),
			light({ size: 0.9, color: "#58c7ff", by: "text" }),
		],
		"electric-light-ii": [
			"Electric Light II",
			1,
			flicker({ steps: 10 }),
			light({ size: 1.2, color: "#a678ff", by: "text" }),
			tremble({ amount: 0.08 }),
		],
		spotlight: [
			"Spotlight",
			0.6,
			wipe("open", { ease: "out" }),
			light({ size: 1.4, color: "#ffffff", by: "text" }),
		],
		radiance: ["Radiance", 1, light({ size: 1.3, by: "line" })],
		"radiance-entrance-iii": [
			"Radiance Entrance III",
			0.9,
			from({ scale: 1.3, blur: 0.15 }, { order: "center" }),
			light({ size: 1, order: "center" }),
		],
		"radiance-scan": [
			"Radiance Scan",
			1.8,
			from({}, { each: 0.2 }),
			light({ size: 1.1, each: 0.25 }),
		],
		"golden-burst": [
			"Golden Burst",
			2,
			from({ scale: 0.4 }, { by: "text", ease: "back" }),
			light({ size: 1.4, color: "#ffc83d", by: "text" }),
			particles("spark", ["#ffd76a", "#fff3c4"], "burst", 70),
		],
		"golden-pop": [
			"Golden Pop",
			0.9,
			from({ scale: 0.1 }, { ease: "back", each: 0.5 }),
			light({ size: 0.9, color: "#ffc83d", each: 0.5 }),
		],
		"flash-strike": [
			"Flash Strike",
			0.6,
			from({ x: -4, skew: -35 }, { by: "text", ease: "expo" }),
			light({ size: 1.6, color: "#ffffff", by: "text" }),
		],
		"flowing-neon": [
			"Flowing Neon",
			0.9,
			ink({ each: 0.6 }),
			light({ size: 0.9, each: 0.6 }),
			tint({ colors: ["#ff2bd6", "#27e8ff", "#a259ff"], each: 0.5 }),
		],
		"flickering-neon-sign": [
			"Flickering Neon Sign",
			2,
			flicker({ by: "char", steps: 16, order: "random", each: 0.8 }),
			light({ size: 0.7, by: "text" }),
		],
	},
	blur: {
		"dissolve-down": [
			"Dissolve Down",
			0.9,
			from({ y: -0.5, blur: 0.18 }, { by: "line" }),
		],
		"blur-left": ["Blur Left", 0.9, from({ x: 0.9, blur: 0.3 }, { each: 0.5 })],
		"twisted-blur": [
			"Twisted Blur",
			0.6,
			from({ skew: 45, blur: 0.35, scaleX: 1.6 }, { by: "text" }),
		],
		blur: ["Blur", 0.6, from({ blur: 0.4 }, { by: "text" })],
		"blurred-patchwork": [
			"Blurred Patchwork",
			0.9,
			from({ scatter: 1.6, blur: 0.35 }, { each: 0.7, order: "random" }),
		],
		"blur-right": [
			"Blur Right",
			0.9,
			from({ x: -0.9, blur: 0.3 }, { each: 0.5 }),
		],
		"blur-right-ii": [
			"Blur Right II",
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
			from({ y: 1.6, blur: 0.35 }, { each: 0.5 }),
		],
		"blur-shrink": [
			"Blur Shrink",
			1.5,
			from({ scale: 2.2, blur: 0.4 }, { by: "text" }),
		],
		"snowy-blur": [
			"Snowy Blur",
			1.2,
			from({ blur: 0.4 }, { order: "random", each: 0.6 }),
			light({ size: 0.8, color: "#e6f6ff", order: "random", each: 0.6 }),
			particles("snow", ["#ffffff"], "float", 40),
		],
	},
	glitch: {
		glitch: [
			"Glitch",
			1.6,
			split({ distance: 0.5, isJumpy: true }),
			tremble({ amount: 0.35 }),
			flicker(),
		],
		"glitch-bounce": [
			"Glitch Bounce",
			0.9,
			from({ y: 1, scale: 0.6 }, { ease: "back" }),
			split({ distance: 0.4, isJumpy: true }),
		],
		"rgb-prism": [
			"RGB Prism",
			0.6,
			split({
				distance: 0.6,
				colors: ["#ff0000", "#00ff66", "#0066ff"],
				angle: 25,
			}),
			from({}, { by: "text" }),
		],
		"garbled-glitch": [
			"Garbled Glitch",
			1,
			scramble({ each: 0.8, order: "random" }),
			split({ distance: 0.25, isJumpy: true }),
		],
		"pixel-jitter": [
			"Pixel Jitter",
			0.9,
			overlay("mosaic"),
			tremble({ amount: 0.25, steps: 10 }),
		],
		"ghosts-merge": [
			"Ghosts Merge",
			1,
			trail({ x: 2, count: 4 }),
			from({}, { by: "text" }),
			trail({ x: -2, count: 4 }),
		],
		"shaky-patchwork": [
			"Shaky Patchwork",
			0.9,
			from({ scatter: 1.4, tumble: 90 }, { order: "random", each: 0.6 }),
			tremble({ amount: 0.2, by: "char" }),
		],
		"shaky-fling": [
			"Shaky Fling",
			0.6,
			from({ x: 5, skew: 40 }, { by: "text", ease: "expo" }),
			tremble({ amount: 0.35 }),
		],
		"zoom-shake": [
			"Zoom Shake",
			0.6,
			from({ scale: 2.4 }, { by: "text", ease: "expo" }),
			tremble({ amount: 0.3, angle: 6 }),
		],
		"glitch-flip": [
			"Glitch Flip",
			0.9,
			from({ scaleX: -1 }, { by: "word", ease: "inOut" }),
			split({ distance: 0.45, isJumpy: true }),
		],
		"chromatic-glitch-ii": [
			"Chromatic Glitch II",
			0.6,
			split({ distance: 0.9, angle: 15 }),
			tremble({ amount: 0.12 }),
			from({}, { by: "text" }),
		],
		"glitch-flicker": [
			"Glitch Flicker",
			2,
			flicker({ steps: 14, by: "char", order: "random" }),
			split({ distance: 0.3, isJumpy: true }),
		],
		"spatial-ghosting": [
			"Spatial Ghosting",
			0.6,
			timed({ by: "text" }, ({ progress }) => ({
				scaleX: mix(1.8, 1, progress),
				scaleY: mix(1.8, 1, progress),
				alpha: smooth(progress * 1.5),
				ghosts:
					progress < 1
						? [3, 2, 1].map((copy) => ({
								x: copy * 0.5 * (1 - progress),
								y: copy * 0.35 * (1 - progress),
								alpha: 0.35,
							}))
						: [],
			})),
		],
		"chromatic-trail": [
			"Chromatic Trail",
			0.6,
			from({ x: -2.5 }, { by: "text" }),
			split({ distance: 1.4 }),
		],
		"dispersion-trail": [
			"Dispersion Trail",
			1.1,
			trail({ y: 1.6, count: 6, color: "#00e5ff" }),
			trail({ y: -1.6, count: 6, color: "#ff3b8d" }),
			from({}, { by: "text" }),
		],
	},
	wave: {
		"wave-pop": [
			"Wave Pop",
			0.9,
			from({ y: 1, scale: 0.4 }, { ease: "back", each: 0.35 }),
		],
		"wave-rhythm": ["Wave Rhythm", 0.9, ripple({ amount: 0.6, each: 0.6 })],
		"wave-flip": [
			"Wave Flip",
			0.9,
			from({ scaleY: -1, y: 0.5 }, { ease: "inOut", each: 0.35 }),
		],
		"s-curve-rise": [
			"S-Curve Rise",
			0.9,
			timed({ each: 0.6 }, ({ progress }) => ({
				x: Math.sin(progress * Math.PI * 2) * 0.8 * (1 - progress),
				y: 2 * (1 - progress),
				alpha: smooth(progress * 2),
			})),
		],
		"shout-wave": [
			"Shout Wave",
			0.6,
			timed({ by: "text" }, ({ progress }) => ({
				scaleX: mix(0.4, 1, progress),
				scaleY: mix(0.4, 1, progress),
				alpha: smooth(progress * 2),
				ghosts: [3, 2, 1].map((ring) => ({
					x: 0,
					y: -ring * 0.35 * Math.sin(progress * Math.PI),
					alpha: 0.4 / ring,
				})),
			})),
		],
		"wave-bounce": [
			"Wave Bounce",
			1,
			ripple({ amount: 1, turns: 1.5, each: 0.7 }),
		],
		"wave-zoom": ["Wave Zoom", 0.9, from({ scale: 2.4 }, { each: 0.35 })],
		"flowing-wave-in": [
			"Flowing Wave In",
			0.9,
			timed({ ease: "linear", each: 0.7 }, ({ progress, piece }) => ({
				x: -1.5 * (1 - progress),
				y: Math.sin(progress * 7 + piece.index * 0.6) * 0.5 * (1 - progress),
				alpha: smooth(progress * 2.5),
			})),
		],
		"jittery-notes": [
			"Jittery Notes",
			0.9,
			ripple({ amount: 0.5, turns: 2, each: 0.7 }),
			particles("note", ["#ffffff", "#ffd1f0", "#b8e6ff"], "float", 16),
		],
	},
	effects: {
		dissolve: ["Dissolve", 0.9, overlay("noise-fade")],
		"color-pop": [
			"Color Pop",
			0.9,
			from({ scale: 0.3, y: 0.6 }, { ease: "back" }),
			tint({ colors: RAINBOW, each: 0.6 }),
		],
		"color-page-turn": [
			"Color Page Turn",
			0.9,
			from({ scaleX: 0 }, { each: 0.4 }),
			tint({ colors: RAINBOW, each: 0.6 }),
		],
		flash: ["Flash", 0.9, flicker({ steps: 6 })],
		"magic-fade": [
			"Magic Fade",
			0.9,
			from({ y: 0.4, blur: 0.15 }, { order: "random" }),
			particles("spark", ["#ffe9a8", "#c8b6ff", "#ffffff"], "float", 30),
		],
		"golden-dust": [
			"Golden Dust",
			2,
			from({ blur: 0.12 }, { each: 0.5 }),
			particles("dust", ["#ffd76a", "#fff1b8", "#e8a92f"], "gather", 110),
		],
		countdown: ["Countdown", 1.8, instead(["3", "2", "1"])],
		"drifting-snow": [
			"Drifting Snow",
			1.5,
			from({ y: -0.5, blur: 0.1 }, { order: "random" }),
			particles("snow", ["#ffffff", "#cfeaff"], "fall", 70),
		],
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
		"heart-flutter": [
			"Heart Flutter",
			1.65,
			timed({ by: "text", ease: "linear" }, ({ progress }) => {
				const beat =
					1 +
					Math.abs(Math.sin(progress * Math.PI * 3)) * 0.35 * (1 - progress);
				return {
					scaleX: beat,
					scaleY: beat,
					alpha: smooth(progress * 4),
					color: progress < 0.9 ? "#ff5c8a" : undefined,
				};
			}),
		],
		"outline-to-fill": ["Outline to Fill", 0.9, ink({ each: 0.5 })],
		"twinkling-stars": [
			"Twinkling Stars",
			1.5,
			from({}, { order: "random" }),
			particles("star", ["#ffffff", "#fff1a8"], "float", 34),
		],
		"twinkling-stars-ii": [
			"Twinkling Stars II",
			1,
			from({ scale: 0.4 }, { order: "center", ease: "back" }),
			particles("star", ["#ffd1f0", "#b8e6ff", "#ffffff"], "burst", 40),
		],
		"star-particles": [
			"Star Particles",
			3,
			from({ blur: 0.1 }, { each: 0.4 }),
			particles("star", ["#ffe14d", "#ffffff", "#ffb84d"], "gather", 80),
		],
		"laser-engraving": [
			"Laser Engraving",
			3,
			ink({ each: 0.15 }),
			light({ size: 0.6, color: "#ff3b3b", each: 0.15 }),
			particles("spark", ["#ff7a3b", "#ffd76a"], "burst", 50),
		],
		"playing-in-snow": [
			"Playing in Snow",
			3,
			from(
				{ y: -1.5, tumble: 60 },
				{ order: "random", ease: "bounce", each: 0.6 },
			),
			particles("snow", ["#ffffff"], "fall", 90),
		],
		"colorful-rush": [
			"Colorful Rush",
			2,
			from({ scale: 5 }, { by: "word", ease: "expo", each: 0.5 }),
			tint({ colors: RAINBOW, by: "word", each: 0.7 }),
		],
		"color-vortex-in": [
			"Color Vortex In",
			0.9,
			swirl({ turns: 1.2, radius: 3, each: 0.6 }),
			tint({ colors: RAINBOW, each: 0.7 }),
		],
		"hollow-jump-in": [
			"Hollow Jump In",
			1.2,
			from({ y: 1.2 }, { ease: "back", each: 0.5 }),
			ink({ each: 0.8 }),
		],
		"blink-ii": [
			"Blink II",
			0.6,
			timed({ by: "text", ease: "linear" }, ({ progress }) => ({
				alpha: progress >= 0.9 || Math.floor(progress * 8) % 2 === 1 ? 1 : 0,
			})),
		],
		"sparkling-assembly": [
			"Sparkling Assembly",
			1.5,
			flicker({ by: "char", order: "random", steps: 8 }),
			from({ scatter: 1 }, { order: "random", each: 0.6 }),
			particles("spark", ["#ffffff", "#9fe3ff"], "gather", 40),
		],
	},
};
