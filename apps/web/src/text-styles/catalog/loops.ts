import type { TextAnimationCatalog } from "../animations";
import { EASE, mix, smooth } from "../motion";
import {
	RAINBOW,
	cycle,
	from,
	particles,
	repeated,
	shine,
	spoken,
} from "../moves";
import { random, randomSigned } from "../random";

/**
 * What a text does while it is there. `spoken` ones follow its words.
 */
export const TEXT_LOOPS: TextAnimationCatalog = {
	captions: {
		"word-highlight": [
			"Word Highlight",
			1,
			spoken(({ isActive, accent }) => (isActive ? { color: accent } : {})),
		],
		"word-box": [
			"Word Box",
			1,
			spoken(({ focus, isActive, accent }) =>
				isActive
					? { box: { color: accent, alpha: focus }, color: "#111111" }
					: {},
			),
		],
		"word-pop": [
			"Word Pop",
			1,
			spoken(({ focus, isActive, accent }) => ({
				scaleX: 1 + focus * 0.18,
				scaleY: 1 + focus * 0.18,
				color: isActive ? accent : undefined,
			})),
		],
		"word-by-word": [
			"Word by Word",
			1,
			spoken(({ said, focus }) => ({
				alpha: said > 0 ? 1 : 0,
				scaleX: 1 + focus * 0.06,
				scaleY: 1 + focus * 0.06,
			})),
		],
		"one-word-at-a-time": [
			"One Word at a Time",
			1,
			spoken(({ isActive, focus, piece }) => ({
				...piece.toMiddle,
				alpha: isActive ? 1 : 0,
				scaleX: 0.8 + focus * 0.25,
				scaleY: 0.8 + focus * 0.25,
			})),
		],
		"karaoke-fill": [
			"Karaoke Fill",
			1,
			spoken(({ said, accent }) => (said > 0 ? { color: accent } : {}), "char"),
		],
		"word-underline": [
			"Word Underline",
			1,
			spoken(({ isActive, focus, accent }) =>
				isActive
					? { box: { color: accent, shape: "underline", alpha: focus } }
					: {},
			),
		],
		"word-glow": [
			"Word Glow",
			1,
			spoken(({ isActive, focus, accent }) =>
				isActive
					? { color: accent, glow: { size: 0.5 * focus, color: accent } }
					: {},
			),
		],
		"dim-the-rest": [
			"Dim the Rest",
			1,
			spoken(({ focus }) => ({ alpha: 0.4 + focus * 0.6 })),
		],
		"word-jump": [
			"Word Jump",
			1,
			spoken(({ focus, isActive, accent }) => ({
				y: -focus * 0.22,
				rotate: -focus * 3,
				color: isActive ? accent : undefined,
			})),
		],
		"word-pill": [
			"Word Pill",
			1,
			spoken(({ focus, isActive, accent }) =>
				isActive
					? { box: { color: accent, shape: "pill", alpha: focus } }
					: {},
			),
		],
		"word-brush": [
			"Word Brush",
			1,
			spoken(({ isActive, accent }) =>
				isActive ? { box: { color: accent, shape: "brush" } } : {},
			),
		],
		"word-slant": [
			"Slanted Box",
			1,
			spoken(({ focus, isActive, accent }) =>
				isActive
					? {
							box: { color: accent, shape: "slant" },
							scaleX: 1 + focus * 0.08,
							scaleY: 1 + focus * 0.08,
						}
					: {},
			),
		],
		"word-marker": [
			"Marker",
			1,
			spoken(({ said, accent }) =>
				said > 0
					? {
							box: {
								color: accent,
								shape: "underline",
								alpha: smooth(said * 4),
							},
						}
					: {},
			),
		],
		"word-strike-in": [
			"Stamp Words",
			1,
			spoken(({ said }) => {
				const landed = smooth(said * 5);
				return {
					alpha: said > 0 ? landed : 0,
					scaleX: 1.9 - landed * 0.9,
					scaleY: 1.9 - landed * 0.9,
				};
			}),
		],
		"word-rise": [
			"Rising Words",
			1,
			spoken(({ said }) => {
				const risen = smooth(said * 4);
				return { alpha: risen, y: (1 - risen) * 0.5 };
			}),
		],
		"word-drop": [
			"Dropping Words",
			1,
			spoken(({ said }) => {
				const fallen = EASE.bounce(Math.min(1, said * 2));
				return {
					alpha: said > 0 ? smooth(said * 8) : 0,
					y: (fallen - 1) * 0.7,
				};
			}),
		],
		"word-focus-in": [
			"Focusing Words",
			1,
			spoken(({ said }) => {
				const clear = smooth(said * 4);
				return { alpha: clear, blur: (1 - clear) * 0.25 };
			}),
		],
		"word-swing": [
			"Swinging Words",
			1,
			spoken(({ said, isActive, accent }) => ({
				alpha: said > 0 ? 1 : 0,
				rotate: Math.sin(said * 12) * 14 * (1 - smooth(said * 1.5)),
				color: isActive ? accent : undefined,
			})),
		],
		"word-fill-in": [
			"Fill In",
			1,
			spoken(({ said }) => ({ fill: smooth(said * 2) }), "char"),
		],
		"word-shake": [
			"Shaking Word",
			1,
			spoken(({ said, focus, isActive, accent }) => ({
				x: Math.sin(said * 46) * 0.05 * focus,
				rotate: Math.cos(said * 38) * 4 * focus,
				scaleX: 1 + focus * 0.12,
				scaleY: 1 + focus * 0.12,
				color: isActive ? accent : undefined,
			})),
		],
		"word-type": [
			"Typed Along",
			1,
			spoken(({ said }) => ({ alpha: said > 0 ? 1 : 0 }), "char"),
		],
		"word-stretch": [
			"Stretching Word",
			1,
			spoken(({ focus, isActive, accent }) => ({
				scaleY: 1 + focus * 0.4,
				color: isActive ? accent : undefined,
			})),
		],
		"one-word-slam": [
			"One Word Slam",
			1,
			spoken(({ said, isActive, piece }) => {
				const landed = smooth(said * 6);
				return {
					...piece.toMiddle,
					alpha: isActive ? landed : 0,
					scaleX: 2.2 - landed * 1.2,
					scaleY: 2.2 - landed * 1.2,
				};
			}),
		],
	},
	basic: {
		sway: [
			"Sway",
			1.5,
			cycle(({ wave }) => ({ rotate: wave * 6 }), { by: "text" }),
		],
		float: [
			"Float",
			3,
			cycle(({ wave }) => ({ y: wave * 0.16 }), { by: "text" }),
		],
		"letters-zoom": [
			"Letters Zoom",
			2,
			cycle(
				({ phase }) => {
					const bump = Math.exp(-((phase - 0.5) ** 2) / 0.006);
					return { scaleX: 1 + bump * 0.5, scaleY: 1 + bump * 0.5 };
				},
				{ lag: 0.07 },
			),
		],
		heartbeat: [
			"Heartbeat",
			1.2,
			cycle(
				({ phase }) => {
					const beat =
						Math.exp(-((phase - 0.15) ** 2) / 0.004) +
						0.6 * Math.exp(-((phase - 0.42) ** 2) / 0.004);
					return { scaleX: 1 + beat * 0.16, scaleY: 1 + beat * 0.16 };
				},
				{ by: "text" },
			),
		],
		"swing-i": [
			"Swing I",
			1.4,
			cycle(({ wave }) => ({ rotate: wave * 14, y: Math.abs(wave) * 0.05 }), {
				lag: 0.1,
			}),
		],
		rocking: [
			"Rocking",
			2,
			cycle(
				({ wave, phase }) => ({
					x: wave * 0.35,
					rotate: Math.cos(phase * Math.PI * 2) * 4,
				}),
				{ by: "text" },
			),
		],
		"zoom-in-and-out": [
			"Zoom In and Out",
			1.6,
			cycle(
				({ wave }) => ({ scaleX: 1 + wave * 0.12, scaleY: 1 + wave * 0.12 }),
				{ by: "text" },
			),
		],
		blink: [
			"Blink",
			1,
			cycle(({ phase }) => ({ alpha: phase < 0.55 ? 1 : 0.05 }), {
				by: "text",
			}),
		],
	},
	typing: {
		"queue-up": [
			"Queue Up",
			2.5,
			repeated(from({ x: 4 }, { each: 0.4, ease: "back" }), 0.45),
		],
	},
	move: {
		"rolling-credits": [
			"Rolling Credits",
			4,
			cycle(
				({ phase }) => ({
					y: mix(1.6, -1.6, phase),
					alpha: smooth(Math.min(phase, 1 - phase) * 6),
				}),
				{ by: "text" },
			),
		],
		"drift-up": [
			"Drift Up",
			3,
			cycle(
				({ phase }) => ({
					y: 0.5 - phase,
					alpha: smooth(Math.min(phase, 1 - phase) * 5),
				}),
				{ lag: 0.06 },
			),
		],
	},
	bounce: {
		"call-out": [
			"Call Out",
			1.2,
			cycle(
				({ wave }) => ({
					scaleX: 1 + Math.max(0, wave) * 0.25,
					scaleY: 1 + Math.max(0, wave) * 0.25,
					rotate: wave * 3,
				}),
				{ by: "word", lag: 0.2 },
			),
		],
		naughty: [
			"Naughty",
			1.2,
			cycle(
				({ wave, index }) => ({
					y: -Math.abs(wave) * 0.28,
					rotate: (index % 2 === 0 ? 1 : -1) * wave * 14,
				}),
				{ lag: 0.13 },
			),
		],
		"random-bounce": [
			"Random Bounce",
			1.4,
			cycle(
				({ phase, random: pick }) => ({
					y:
						-Math.abs(Math.sin((phase + pick()) * Math.PI * 2)) *
						0.45 *
						(0.4 + pick(2)),
				}),
				{ lag: 0 },
			),
		],
		shout: [
			"Shout",
			0.7,
			cycle(
				({ wave, step }) => ({
					scaleX: 1.06 + wave * 0.08,
					scaleY: 1.06 + wave * 0.08,
					x: randomSigned(step(9), 1) * 0.07,
					y: randomSigned(step(9), 2) * 0.07,
				}),
				{ by: "text" },
			),
		],
		"bouncy-stretch": [
			"Bouncy Stretch",
			1.1,
			cycle(
				({ phase }) => {
					const jump = Math.abs(Math.sin(phase * Math.PI));
					return {
						y: -jump * 0.5,
						scaleY: 0.85 + jump * 0.3,
						scaleX: 1.12 - jump * 0.2,
					};
				},
				{ lag: 0.09 },
			),
		],
		wiggle: [
			"Wiggle",
			0.8,
			cycle(({ wave }) => ({ rotate: wave * 12, scaleX: 1 + wave * 0.07 }), {
				lag: 0.15,
			}),
		],
		"trailing-hop": [
			"Trailing Hop",
			1.4,
			cycle(
				({ wave }) => {
					const jump = Math.max(0, wave);
					return {
						y: -jump * 0.6,
						ghosts: [3, 2, 1].map((copy) => ({
							x: 0,
							y: copy * 0.18 * jump,
							alpha: 0.45 - copy * 0.1,
						})),
					};
				},
				{ lag: 0.09 },
			),
		],
		"colorful-bounce": [
			"Colorful Bounce",
			1.3,
			cycle(
				({ wave, index }) => ({
					y: -Math.abs(wave) * 0.42,
					color: RAINBOW[index % 6],
				}),
				{ lag: 0.1 },
			),
		],
		"light-hop": [
			"Light Hop",
			1.2,
			cycle(({ wave }) => ({ y: -Math.max(0, wave) * 0.16 }), {
				by: "word",
				lag: 0.18,
			}),
		],
	},
	spin: {
		donut: [
			"Donut",
			3,
			cycle(
				({ phase }) => ({
					x: Math.sin(phase * Math.PI * 2) * 0.35,
					y: -Math.cos(phase * Math.PI * 2) * 0.35,
				}),
				{ lag: 0.1 },
			),
		],
		orbit: [
			"Orbit",
			4,
			cycle(
				({ phase, index }) => {
					const angle = phase * Math.PI * 2 + index * 0.02;
					return {
						x: Math.cos(angle) * 0.5,
						scaleX: 0.8 + Math.sin(angle) * 0.2,
						scaleY: 0.8 + Math.sin(angle) * 0.2,
						alpha: 0.7 + Math.sin(angle) * 0.3,
					};
				},
				{ lag: 0.04 },
			),
		],
		"3d-rotation": [
			"3D Rotation",
			3,
			cycle(
				({ phase }) => ({
					scaleX: Math.cos(phase * Math.PI * 2),
					skew: Math.sin(phase * Math.PI * 2) * 8,
				}),
				{ by: "text" },
			),
		],
		"page-flip": [
			"Page Flip",
			2.4,
			cycle(
				({ phase }) => ({
					scaleX: phase < 0.4 ? Math.cos(phase * Math.PI * 5) : 1,
				}),
				{ lag: 0.05 },
			),
		],
		"fisheye-float": [
			"Fisheye Float",
			3,
			cycle(
				({ phase }) => {
					const near = 1 - Math.abs(phase - 0.5) * 2;
					return { scaleX: 0.75 + near * 0.5, scaleY: 0.75 + near * 0.5 };
				},
				{ lag: 0.06 },
			),
		],
	},
	light: {
		"heartbeat-strobe": [
			"Heartbeat Strobe",
			1,
			cycle(
				({ phase }) => {
					const beat =
						Math.exp(-((phase - 0.15) ** 2) / 0.003) +
						0.7 * Math.exp(-((phase - 0.4) ** 2) / 0.003);
					return {
						scaleX: 1 + beat * 0.12,
						scaleY: 1 + beat * 0.12,
						glow: { size: beat * 0.7 },
						alpha: 0.75 + beat * 0.25,
					};
				},
				{ by: "text" },
			),
		],
		"glowing-float": [
			"Glowing Float",
			3,
			cycle(
				({ wave }) => ({ y: wave * 0.14, glow: { size: 0.45 + wave * 0.3 } }),
				{ by: "text" },
			),
		],
		"flash-pulse": [
			"Flash Pulse",
			1,
			cycle(
				({ phase }) => ({
					scaleX: 1 + (1 - phase) ** 3 * 0.14,
					scaleY: 1 + (1 - phase) ** 3 * 0.14,
					glow: { size: (1 - phase) ** 2 * 0.8, color: "#ffffff" },
				}),
				{ by: "text" },
			),
		],
		"strobe-fade": [
			"Strobe Fade",
			2,
			cycle(({ wave }) => ({ alpha: 0.5 + wave * 0.5 }), { by: "text" }),
		],
		"vertical-glow-flow": [
			"Vertical Glow Flow",
			2.5,
			cycle(({ wave }) => ({ glow: { size: 0.35 + wave * 0.35 } }), {
				by: "line",
				lag: 0.2,
			}),
			shine({ width: 0.35, angle: 80 }),
		],
		"blinking-letters": [
			"Blinking Letters",
			1.4,
			cycle(
				({ step, index }) => ({
					alpha: random(step(7), index) > 0.3 ? 1 : 0.15,
				}),
				{ lag: 0 },
			),
		],
		"bloom-i": [
			"Bloom I",
			2,
			cycle(({ wave }) => ({ glow: { size: 0.5 + wave * 0.4 } }), {
				by: "text",
			}),
		],
		"flowing-light": [
			"Flowing Light",
			2,
			cycle(() => ({}), { by: "text" }),
			shine({ width: 0.22 }),
		],
		strobe: [
			"Strobe",
			0.5,
			cycle(
				({ step }) => ({
					alpha: step(4) % 2 === 0 ? 1 : 0.1,
					glow: { size: step(4) % 2 === 0 ? 0.7 : 0, color: "#ffffff" },
				}),
				{ by: "text" },
			),
		],
		"pulse-flash": [
			"Pulse Flash",
			0.9,
			cycle(
				({ phase }) => ({
					scaleX: 1 + (1 - phase) ** 2 * 0.1,
					scaleY: 1 + (1 - phase) ** 2 * 0.1,
					alpha: 0.55 + (1 - phase) * 0.45,
				}),
				{ by: "word", lag: 0.2 },
			),
		],
	},
	blur: {
		"glowing-blur": [
			"Glowing Blur",
			2,
			cycle(
				({ wave }) => ({
					blur: 0.05 + wave * 0.05,
					glow: { size: 0.5 + wave * 0.3 },
				}),
				{ by: "text" },
			),
		],
		"floating-ink": [
			"Floating Ink",
			3,
			cycle(
				({ wave, phase, random: pick }) => ({
					y: wave * 0.14,
					x: Math.cos(phase * Math.PI * 2) * 0.06,
					blur:
						0.02 + (0.5 + Math.sin((phase + pick()) * Math.PI * 2) / 2) * 0.07,
				}),
				{ lag: 0.11 },
			),
		],
	},
	glitch: {
		"pixel-hop": [
			"Pixel Hop",
			1,
			cycle(({ step }) => ({ y: [0, -0.15, -0.3, -0.15][step(4)] }), {
				lag: 0.25,
			}),
		],
		"trembling-shadow": [
			"Trembling Shadow",
			0.6,
			cycle(
				({ step, index }) => ({
					ghosts: [
						{
							x: 0.1 + randomSigned(step(8), index) * 0.08,
							y: 0.12 + randomSigned(step(8), index, 2) * 0.08,
							color: "#000000",
							alpha: 0.6,
						},
					],
				}),
				{ by: "text" },
			),
		],
		"glitch-flicker": [
			"Glitch Flicker",
			1.2,
			cycle(
				({ step }) => {
					const jump = step(10);
					const isOn = random(jump, 2) > 0.55;
					return isOn
						? {
								x: randomSigned(jump, 1) * 0.12,
								ghosts: [
									{ x: -0.08, y: 0, color: "#ff0044" },
									{ x: 0.08, y: 0, color: "#00e5ff" },
								],
							}
						: {};
				},
				{ by: "text" },
			),
		],
		"chromatic-glitch": [
			"Chromatic Glitch",
			1,
			cycle(
				({ wave }) => ({
					ghosts: [
						{ x: -0.1 * wave, y: 0, color: "#ff0044" },
						{ x: 0.1 * wave, y: 0, color: "#00e5ff" },
					],
				}),
				{ by: "text" },
			),
		],
		"tremble-ii": [
			"Tremble II",
			0.5,
			cycle(
				({ step, index }) => ({
					x: randomSigned(step(7), index, 1) * 0.07,
					y: randomSigned(step(7), index, 2) * 0.07,
					rotate: randomSigned(step(7), index, 3) * 5,
				}),
				{ lag: 0 },
			),
		],
		"tremble-iii": [
			"Tremble III",
			0.5,
			cycle(
				({ step, index }) => {
					const scale = 1 + randomSigned(step(6), index, 4) * 0.14;
					return {
						scaleX: scale,
						scaleY: scale,
						rotate: randomSigned(step(6), index, 3) * 9,
					};
				},
				{ lag: 0 },
			),
		],
		"choppy-frames": [
			"Choppy Frames",
			0.8,
			cycle(
				({ step }) => ({
					x: randomSigned(step(4), 1) * 0.12,
					y: randomSigned(step(4), 2) * 0.08,
					rotate: randomSigned(step(4), 3) * 3,
				}),
				{ by: "text" },
			),
		],
		"flashing-ghosts": [
			"Flashing Ghosts",
			1.2,
			cycle(
				({ phase }) => ({
					ghosts: [3, 2, 1].map((copy) => ({
						x: copy * 0.16,
						y: copy * 0.12,
						alpha: Math.floor(phase * 6) % 3 === copy - 1 ? 0.75 : 0.15,
					})),
				}),
				{ by: "text" },
			),
		],
		"image-overlay": [
			"Image Overlay",
			2,
			cycle(
				({ wave, phase }) => ({
					ghosts: [
						{ x: wave * 0.3, y: 0, alpha: 0.35 },
						{ x: -wave * 0.3, y: 0, alpha: 0.35 },
						{ x: 0, y: Math.cos(phase * Math.PI * 2) * 0.22, alpha: 0.3 },
					],
				}),
				{ by: "text" },
			),
		],
		"glitch-sweep": [
			"Glitch Sweep",
			1.6,
			cycle(
				({ phase }) => {
					const near = Math.exp(-((phase - 0.5) ** 2) / 0.004);
					return {
						x: near * 0.3,
						ghosts:
							near > 0.05
								? [
										{ x: -near * 0.25, y: 0, color: "#ff0044" },
										{ x: near * 0.25, y: 0, color: "#00e5ff" },
									]
								: [],
					};
				},
				{ lag: 0.05 },
			),
		],
		"glitch-shake": [
			"Glitch Shake",
			0.6,
			cycle(
				({ step }) => ({
					x: randomSigned(step(8), 1) * 0.12,
					skew: randomSigned(step(8), 2) * 12,
					ghosts: [
						{ x: randomSigned(step(8), 3) * 0.16, y: 0, color: "#ff2bd6" },
						{ x: randomSigned(step(8), 4) * 0.16, y: 0, color: "#27e8ff" },
					],
				}),
				{ by: "line", lag: 0 },
			),
		],
		"flowing-glitch": [
			"Flowing Glitch",
			1.6,
			cycle(
				({ step }) => {
					const jump = random(step(8), 5) > 0.7 ? 1 : 0;
					return {
						ghosts: jump
							? [
									{ x: -0.12, y: 0, color: "#ff2bd6" },
									{ x: 0.12, y: 0, color: "#27e8ff" },
								]
							: [],
					};
				},
				{ by: "text" },
			),
			shine({ color: "#8ff5ff", width: 0.25 }),
		],
		"blue-and-white-vhs": [
			"Blue and White VHS",
			1.2,
			cycle(
				({ step, index }) => ({
					x:
						randomSigned(step(10), index) *
						(random(step(10), 3) > 0.8 ? 0.25 : 0.02),
					ghosts: [
						{ x: -0.07, y: 0.02, color: "#2a5cff", alpha: 0.8 },
						{ x: 0.05, y: 0, color: "#bfe0ff", alpha: 0.6 },
					],
				}),
				{ by: "line", lag: 0 },
			),
		],
		"eerie-text": [
			"Eerie Text",
			1.6,
			cycle(
				({ step, random: pick, phase }) => ({
					scaleY: 1 + Math.sin((phase + pick()) * Math.PI * 2) * 0.3,
					skew: Math.sin((phase + pick(2)) * Math.PI * 2) * 14,
					alpha: random(step(9), 7) > 0.12 ? 1 : 0.4,
				}),
				{ lag: 0 },
			),
		],
		"psychedelic-glitch": [
			"Psychedelic Glitch",
			1.5,
			cycle(
				({ phase, step }) => ({
					skew: randomSigned(step(6), 1) * 8,
					ghosts: [0, 1, 2, 3].map((copy) => ({
						x: Math.cos((phase + copy / 4) * Math.PI * 2) * 0.16,
						y: Math.sin((phase + copy / 4) * Math.PI * 2) * 0.16,
						color: ["#ff2bd6", "#27e8ff", "#ffe14d", "#7a4bff"][copy],
						alpha: 0.7,
					})),
				}),
				{ by: "text" },
			),
		],
		tremble: [
			"Tremble",
			0.5,
			cycle(
				({ step }) => ({
					x: randomSigned(step(8), 1) * 0.06,
					y: randomSigned(step(8), 2) * 0.06,
				}),
				{ by: "text" },
			),
		],
	},
	wave: {
		"upper-arc": [
			"Upper Arc",
			2,
			cycle(
				({ wave }) => ({ y: -Math.max(0, wave) * 0.45, rotate: wave * 5 }),
				{ lag: 0.05 },
			),
		],
		wave: ["Wave", 1.6, cycle(({ wave }) => ({ y: wave * 0.22 }))],
		"wave-ii": [
			"Wave II",
			1.6,
			cycle(({ wave, phase }) => ({
				y: wave * 0.22,
				rotate: Math.cos(phase * Math.PI * 2) * 12,
			})),
		],
		"wave-iii": [
			"Wave III",
			1.4,
			cycle(({ wave }) => ({ scaleY: 1 + wave * 0.35, y: -wave * 0.12 }), {
				lag: 0.07,
			}),
		],
		"super-wave-ii": [
			"Super Wave II",
			1.6,
			cycle(({ wave, phase }) => ({
				y: wave * 0.65,
				rotate: Math.cos(phase * Math.PI * 2) * 28,
			})),
		],
		"sound-wave": [
			"Sound Wave",
			1.2,
			cycle(
				({ phase, random: pick }) => ({
					scaleY:
						1 +
						Math.abs(Math.sin((phase * 2 + pick()) * Math.PI * 2)) *
							0.6 *
							pick(2),
				}),
				{ lag: 0 },
			),
		],
		"retro-twist": [
			"Retro Twist",
			1.6,
			cycle(({ wave }) => ({ skew: wave * 16 }), { by: "word", lag: 0.2 }),
		],
		"looping-wave": [
			"Looping Wave",
			2,
			cycle(
				({ phase }) => ({
					y: phase < 0.5 ? -Math.sin(phase * Math.PI * 2) * 0.5 : 0,
				}),
				{ lag: 0.05 },
			),
		],
		"super-wave": [
			"Super Wave",
			1.4,
			cycle(({ wave }) => ({ y: wave * 0.6 }), { lag: 0.1 }),
		],
		windblown: [
			"Windblown",
			2,
			cycle(({ wave }) => ({ skew: 10 + wave * 14, x: wave * 0.1 }), {
				lag: 0.04,
			}),
		],
	},
	effects: {
		"screen-flood": [
			"Screen Flood",
			2,
			cycle(
				({ phase }) => ({
					ghosts: [3, 2, 1, -1, -2, -3].map((copy) => ({
						x: 0,
						y: copy * 1.15,
						alpha: Math.max(
							0,
							0.55 - Math.abs(Math.abs(copy) / 3 - phase) * 0.7,
						),
					})),
				}),
				{ by: "text" },
			),
		],
		"spray-paint": [
			"Spray Paint",
			2,
			cycle(({ wave }) => ({ glow: { size: 0.3 + wave * 0.12 } }), {
				by: "text",
			}),
			particles(
				"dust",
				["#ffffff", "#ff5c8a", "#5cd6ff", "#ffe14d"],
				"float",
				50,
			),
		],
		"bandw-doodle": [
			"B&W Doodle",
			0.8,
			cycle(
				({ step, index }) => ({
					color: (step(2) + index) % 2 === 0 ? "#111111" : "#ffffff",
					box: { color: (step(2) + index) % 2 === 0 ? "#ffffff" : "#111111" },
					rotate: randomSigned(step(4), index) * 5,
				}),
				{ by: "word", lag: 0 },
			),
		],
		"multi-stretch-loop": [
			"Multi Stretch Loop",
			2,
			cycle(
				({ wave }) => ({
					ghosts: [4, 3, 2, 1].map((copy) => ({
						x: 0,
						y: copy * 0.28 * Math.max(0, wave),
						alpha: 0.7 - copy * 0.14,
					})),
				}),
				{ by: "text" },
			),
		],
		"shape-shift": [
			"Shape Shift",
			1.2,
			cycle(
				({ step, index }) => {
					const look = Math.floor(random(step(4), index) * 4);
					return {
						skew: look === 1 ? 18 : 0,
						scaleX: look === 2 ? 0.75 : 1,
						scaleY: look === 2 ? 1.2 : 1,
						fill: look === 3 ? 0 : 1,
					};
				},
				{ lag: 0 },
			),
		],
		"color-switch": [
			"Color Switch",
			1.5,
			cycle(({ step }) => ({ color: RAINBOW[step(6)] }), { by: "text" }),
		],
		"color-flames": [
			"Color Flames",
			1,
			cycle(
				({ step, index }) => ({
					ghosts: [4, 3, 2, 1].map((copy) => ({
						x: randomSigned(step(8), index, copy) * 0.06,
						y: -copy * 0.1,
						color: RAINBOW[(copy + index) % 6],
						alpha: 0.6 - copy * 0.1,
					})),
				}),
				{ lag: 0 },
			),
		],
		"color-twinkle": [
			"Color Twinkle",
			1.2,
			cycle(
				({ step, index }) => ({
					color: RAINBOW[Math.floor(random(step(6), index) * 6)],
				}),
				{ lag: 0 },
			),
		],
		"collage-stickers": [
			"Collage Stickers",
			1.2,
			cycle(
				({ step, index }) => ({
					rotate: randomSigned(step(3), index) * 9,
					box: { color: RAINBOW[(index + step(3)) % 6], shape: "torn" },
					color: "#111111",
				}),
				{ by: "word", lag: 0 },
			),
		],
		"chalk-outline": [
			"Chalk Outline",
			1,
			cycle(
				({ step, index }) => ({
					fill: 0,
					x: randomSigned(step(4), index, 1) * 0.02,
					y: randomSigned(step(4), index, 2) * 0.02,
					ghosts: [
						{ x: randomSigned(step(4), index, 3) * 0.04, y: 0.02, alpha: 0.25 },
					],
				}),
				{ lag: 0 },
			),
		],
		"lively-stage": [
			"Lively Stage",
			1.2,
			cycle(
				({ wave, step, index }) => ({
					y: -Math.abs(wave) * 0.25,
					color: RAINBOW[(index + step(3)) % 6],
					glow: { size: 0.4 },
				}),
				{ lag: 0.1 },
			),
		],
		"hand-drawn-doodle": [
			"Hand-Drawn Doodle",
			0.9,
			cycle(
				({ step, index }) => ({
					rotate: randomSigned(step(3), index, 1) * 4,
					scaleX: 1 + randomSigned(step(3), index, 2) * 0.05,
					y: randomSigned(step(3), index, 3) * 0.04,
				}),
				{ lag: 0 },
			),
		],
		"hand-drawn-doodle-ii": [
			"Hand-Drawn Doodle II",
			0.9,
			cycle(
				({ step, index }) => ({
					fill: 0,
					rotate: randomSigned(step(3), index, 1) * 5,
					ghosts: [
						{
							x: randomSigned(step(3), index, 2) * 0.05,
							y: randomSigned(step(3), index, 3) * 0.05,
							color: RAINBOW[(index + step(3)) % 6],
							alpha: 0.8,
						},
					],
				}),
				{ lag: 0 },
			),
		],
		"gradient-trail": [
			"Gradient Trail",
			1.6,
			cycle(
				({ phase }) => ({
					ghosts: [5, 4, 3, 2, 1].map((copy) => ({
						x: -copy * 0.14 * Math.sin(phase * Math.PI * 2),
						y: copy * 0.05,
						color: RAINBOW[copy % 6],
						alpha: 0.6 - copy * 0.08,
					})),
				}),
				{ by: "text" },
			),
		],
		flames: [
			"Flames",
			0.9,
			cycle(
				({ step, index }) => ({
					glow: { size: 0.35, color: "#ff7a1a" },
					ghosts: [4, 3, 2, 1].map((copy) => ({
						x: randomSigned(step(8), index, copy) * 0.07,
						y: -copy * 0.11,
						color: ["#ffe14d", "#ffb02e", "#ff6a1a", "#e0301e"][copy - 1],
						alpha: 0.75 - copy * 0.14,
					})),
				}),
				{ lag: 0 },
			),
		],
		"deepening-loop": [
			"Deepening Loop",
			2,
			cycle(
				({ wave }) => ({
					ghosts: Array.from({ length: 8 }, (_, index) => ({
						x: 0,
						y: (8 - index) * 0.06 * (0.5 + wave * 0.5),
						color: "#000000",
						alpha: 0.25,
					})),
				}),
				{ by: "text" },
			),
		],
		"blue-and-yellow-hollow": [
			"Blue and Yellow Hollow",
			1.2,
			cycle(
				({ step }) => ({
					fill: 0,
					color: step(2) === 0 ? "#ffe14d" : "#2aa8ff",
					ghosts: [
						{
							x: 0.06,
							y: 0.06,
							color: step(2) === 0 ? "#2aa8ff" : "#ffe14d",
							alpha: 0.35,
						},
					],
				}),
				{ by: "text" },
			),
		],
		"magic-sway": [
			"Magic Sway",
			2,
			cycle(
				({ wave, phase }) => ({
					rotate: wave * 7,
					y: Math.cos(phase * Math.PI * 2) * 0.1,
					glow: { size: 0.35 + wave * 0.2, color: "#b58bff" },
				}),
				{ lag: 0.06 },
			),
			particles("spark", ["#ffe9a8", "#c8b6ff", "#ffffff"], "float", 22),
		],
	},
};
