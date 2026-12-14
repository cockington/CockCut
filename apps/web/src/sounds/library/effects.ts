import type { Layer, SoundRecipe } from "./synth";

export const SOUND_GROUPS = [
	"Transitions",
	"Pops & clicks",
	"Alerts",
	"Impacts",
	"Build-ups",
	"Glitch & sci-fi",
	"Funny",
	"Everyday",
	"Nature",
] as const;
export type SoundGroup = (typeof SOUND_GROUPS)[number];

export interface LibrarySound {
	key: string;
	name: string;
	group: SoundGroup;
	recipe: SoundRecipe;
}

type Row = [
	key: string,
	name: string,
	seconds: number,
	layers: Layer[],
	extra?: Omit<SoundRecipe, "seconds" | "layers">,
];

const hall = { room: { seconds: 2.2, mix: 0.5 } };
const room = { room: { seconds: 0.7, mix: 0.35 } };

const noise = (
	from: number,
	to: number,
	duration: number,
	more: Partial<Layer> = {},
): Layer => ({ shape: "noise", from, to, for: duration, ...more });
const tone = (
	from: number,
	to: number,
	duration: number,
	more: Partial<Layer> = {},
): Layer => ({ shape: "sine", from, to, for: duration, ...more });
/** A struck bell: partials that aren't quite in tune, the high ones shorter. */
const bell = (hz: number, duration: number, at = 0, gain = 0.4): Layer[] =>
	[1, 2.01, 2.99, 4.2, 5.43].map((ratio, n) =>
		tone(hz * ratio, hz * ratio, duration / (1 + n * 0.6), {
			at,
			gain: gain / (1 + n * 1.3),
		}),
	);
const notes = (
	hz: number[],
	every: number,
	duration: number,
	more: Partial<Layer> = {},
): Layer[] =>
	hz.map((pitch, n) =>
		tone(pitch, pitch, duration, { at: n * every, ...more }),
	);
/** Comes closer, then goes away. */
const pass = (
	low: number,
	high: number,
	duration: number,
	q = 1.4,
): Layer[] => [
	noise(low, high, duration / 2, { end: "grow", q, pan: [-0.8, 0] }),
	noise(high, low, duration / 2, {
		at: duration / 2,
		q,
		end: "line",
		pan: [0, 0.8],
	}),
];

const GROUPS: Record<SoundGroup, Row[]> = {
	Transitions: [
		["whoosh", "Whoosh", 0.9, pass(250, 2600, 0.8), room],
		["whoosh-fast", "Fast whoosh", 0.45, pass(500, 5200, 0.36)],
		[
			"whoosh-deep",
			"Deep whoosh",
			1.5,
			[
				...pass(90, 900, 1.3, 1),
				tone(60, 110, 0.65, { end: "grow", gain: 0.3 }),
			],
			hall,
		],
		["whoosh-long", "Long whoosh", 2.4, pass(180, 1900, 2.1), hall],
		[
			"swish",
			"Swish",
			0.35,
			[noise(2500, 7500, 0.28, { q: 2, attack: 0.08, end: "line" })],
		],
		[
			"swipe",
			"Swipe",
			0.3,
			[
				noise(1200, 6000, 0.22, {
					q: 1.2,
					attack: 0.1,
					end: "line",
					pan: [-1, 1],
				}),
			],
		],
		[
			"page-turn",
			"Page turn",
			0.6,
			[
				noise(3000, 5500, 0.35, { attack: 0.16, end: "line", gain: 0.5 }),
				noise(1500, 3500, 0.16, { at: 0.32, gain: 0.7 }),
			],
		],
		[
			"air-cut",
			"Air cut",
			0.4,
			[noise(7000, 900, 0.3, { q: 2.4, attack: 0.02 })],
		],
		[
			"spin",
			"Spin",
			1.1,
			[
				noise(700, 1500, 0.2, {
					attack: 0.08,
					end: "line",
					repeat: { times: 6, every: 0.15, pitch: 1.13 },
				}),
			],
		],
		[
			"zoom-in",
			"Zoom in",
			0.8,
			[
				tone(180, 1100, 0.6, { shape: "saw", end: "grow", gain: 0.2 }),
				noise(400, 4500, 0.65, { end: "grow" }),
			],
			room,
		],
		[
			"zoom-out",
			"Zoom out",
			0.8,
			[
				tone(1100, 150, 0.7, { shape: "saw", gain: 0.2 }),
				noise(4500, 300, 0.7, {}),
			],
			room,
		],
		[
			"tape-stop",
			"Tape stop",
			1,
			[
				tone(420, 30, 0.95, { shape: "saw", end: "line", gain: 0.4 }),
				tone(630, 45, 0.95, { shape: "triangle", end: "line", gain: 0.4 }),
			],
		],
	],
	"Pops & clicks": [
		["pop", "Pop", 0.2, [tone(380, 1100, 0.07, { gain: 0.8 })]],
		[
			"pop-soft",
			"Soft pop",
			0.25,
			[tone(260, 620, 0.1, { gain: 0.8, attack: 0.01 })],
		],
		[
			"pop-cork",
			"Cork",
			0.4,
			[
				tone(500, 1500, 0.06, { gain: 0.8 }),
				noise(1500, 700, 0.12, { at: 0.03, gain: 0.5 }),
			],
			room,
		],
		[
			"pops",
			"Many pops",
			1,
			[
				tone(420, 1150, 0.06, {
					gain: 0.8,
					repeat: { times: 9, every: 0.09, jitter: 0.03, pitch: 1.04 },
				}),
			],
		],
		[
			"bubble",
			"Bubble",
			0.35,
			[
				tone(300, 900, 0.14, { gain: 0.7, attack: 0.03 }),
				tone(500, 1400, 0.1, { at: 0.13, gain: 0.4, attack: 0.02 }),
			],
		],
		[
			"bubbles",
			"Bubbles",
			2.2,
			[
				tone(350, 900, 0.12, {
					attack: 0.03,
					repeat: { times: 16, every: 0.12, jitter: 0.07, pitch: 1.01 },
				}),
			],
			room,
		],
		[
			"click",
			"Click",
			0.1,
			[
				noise(3500, 2500, 0.012, { attack: 0.0005, gain: 0.9 }),
				tone(1900, 1500, 0.02, { attack: 0.0005 }),
			],
		],
		[
			"mouse-click",
			"Mouse click",
			0.2,
			[
				noise(4500, 3800, 0.01, { attack: 0.0005 }),
				noise(5500, 4800, 0.008, { at: 0.09, attack: 0.0005, gain: 0.35 }),
			],
		],
		[
			"double-click",
			"Double click",
			0.35,
			[
				noise(4500, 3800, 0.01, {
					attack: 0.0005,
					repeat: { times: 2, every: 0.13 },
				}),
				noise(5500, 4800, 0.008, {
					at: 0.06,
					attack: 0.0005,
					gain: 0.35,
					repeat: { times: 2, every: 0.13 },
				}),
			],
		],
		[
			"button",
			"Button",
			0.2,
			[
				tone(880, 880, 0.05, { gain: 0.6 }),
				tone(1320, 1320, 0.07, { at: 0.04, gain: 0.5 }),
			],
		],
		[
			"switch",
			"Switch",
			0.25,
			[
				noise(2200, 1700, 0.018, { attack: 0.0005 }),
				tone(340, 260, 0.04, { attack: 0.001, gain: 0.5 }),
			],
		],
		[
			"snap",
			"Finger snap",
			0.4,
			[
				noise(2300, 1700, 0.05, { attack: 0.001, q: 2.5 }),
				noise(1100, 900, 0.03, { attack: 0.001, gain: 0.6 }),
			],
			room,
		],
		[
			"clap",
			"Clap",
			0.5,
			[
				noise(1400, 1200, 0.02, {
					attack: 0.001,
					repeat: { times: 3, every: 0.012 },
				}),
				noise(1300, 1000, 0.16, { at: 0.036, attack: 0.001 }),
			],
			room,
		],
		["tick", "Tick", 0.1, [tone(2600, 2300, 0.025, { attack: 0.0005 })]],
		[
			"typing",
			"Typing",
			2.4,
			[
				noise(3200, 2500, 0.016, {
					attack: 0.0005,
					repeat: { times: 19, every: 0.12, jitter: 0.045 },
				}),
				tone(420, 320, 0.03, {
					attack: 0.001,
					gain: 0.3,
					repeat: { times: 19, every: 0.12, jitter: 0.045 },
				}),
			],
		],
		[
			"typewriter",
			"Typewriter",
			2.2,
			[
				noise(2600, 2000, 0.03, {
					attack: 0.0005,
					repeat: { times: 11, every: 0.14, jitter: 0.03 },
				}),
				tone(900, 700, 0.02, {
					attack: 0.0005,
					repeat: { times: 11, every: 0.14, jitter: 0.03 },
				}),
				...bell(2100, 0.6, 1.6, 0.3),
			],
		],
	],
	Alerts: [
		["ding", "Ding", 1.6, bell(1320, 1.4)],
		[
			"ding-dong",
			"Doorbell",
			2.2,
			[...bell(830, 1.4, 0), ...bell(659, 1.6, 0.5)],
		],
		[
			"notification",
			"Notification",
			0.9,
			notes([988, 1319], 0.11, 0.6, { gain: 0.5, bend: [2, 0.08] }),
		],
		[
			"message",
			"Message",
			0.5,
			[
				tone(700, 1250, 0.09, { gain: 0.6 }),
				tone(1250, 1250, 0.25, { at: 0.1, gain: 0.5 }),
			],
		],
		[
			"message-sent",
			"Message sent",
			0.5,
			[
				noise(900, 5000, 0.3, { end: "grow", gain: 0.4 }),
				tone(600, 1600, 0.25, { end: "grow", gain: 0.35 }),
			],
		],
		[
			"correct",
			"Correct",
			1,
			notes([784, 1175], 0.13, 0.7, { shape: "triangle" }),
		],
		[
			"wrong",
			"Wrong",
			0.8,
			[
				tone(155, 150, 0.6, { shape: "square", end: "stay", gain: 0.4 }),
				tone(164, 158, 0.6, { shape: "square", end: "stay", gain: 0.3 }),
			],
		],
		[
			"error",
			"Error",
			0.6,
			notes([330, 247], 0.16, 0.22, {
				shape: "square",
				end: "line",
				gain: 0.3,
			}),
		],
		[
			"success",
			"Success",
			1.8,
			notes([523, 659, 784, 1047], 0.1, 1.1, { shape: "triangle", gain: 0.4 }),
			hall,
		],
		[
			"level-up",
			"Level up",
			1.2,
			notes([392, 523, 659, 784, 1047, 1319], 0.07, 0.35, {
				shape: "square",
				gain: 0.25,
			}),
		],
		[
			"coin",
			"Coin",
			0.7,
			[
				tone(988, 988, 0.08, { shape: "square", end: "stay", gain: 0.3 }),
				tone(1319, 1319, 0.5, { at: 0.08, shape: "square", gain: 0.3 }),
			],
		],
		[
			"cash",
			"Cash register",
			1.5,
			[
				noise(3000, 2200, 0.05, { attack: 0.001 }),
				noise(2400, 1800, 0.06, { at: 0.12, attack: 0.001 }),
				...bell(2350, 1.1, 0.22, 0.5),
				...bell(3140, 0.8, 0.24, 0.3),
			],
		],
		[
			"game-over",
			"Game over",
			1.8,
			notes([523, 494, 466, 440, 415, 392], 0.2, 0.32, {
				shape: "square",
				end: "line",
				gain: 0.3,
			}),
		],
		[
			"countdown",
			"3, 2, 1, go",
			3.9,
			[
				tone(660, 660, 0.18, {
					shape: "square",
					end: "line",
					gain: 0.3,
					repeat: { times: 3, every: 1 },
				}),
				tone(1320, 1320, 0.7, {
					at: 3,
					shape: "square",
					end: "line",
					gain: 0.35,
				}),
			],
		],
		[
			"beep",
			"Censor beep",
			0.8,
			[tone(1000, 1000, 0.8, { end: "stay", gain: 0.5 })],
		],
		[
			"alarm",
			"Alarm",
			2.4,
			[
				tone(900, 900, 0.25, {
					shape: "square",
					end: "stay",
					gain: 0.3,
					repeat: { times: 4, every: 0.6 },
				}),
				tone(700, 700, 0.25, {
					at: 0.3,
					shape: "square",
					end: "stay",
					gain: 0.3,
					repeat: { times: 4, every: 0.6 },
				}),
			],
		],
		[
			"siren",
			"Siren",
			4,
			[
				tone(760, 760, 4, {
					shape: "triangle",
					end: "stay",
					vibrato: [0.5, 0.36],
					gain: 0.5,
				}),
			],
			room,
		],
		[
			"sparkle",
			"Sparkle",
			1.8,
			[
				tone(1800, 1800, 0.5, {
					gain: 0.35,
					repeat: {
						times: 11,
						every: 0.07,
						jitter: 0.02,
						pitch: 1.09,
						gain: 0.95,
					},
					pan: [-0.6, 0.6],
				}),
			],
			hall,
		],
		[
			"magic",
			"Magic",
			2.6,
			[
				...notes([1047, 1319, 1568, 1976, 2349, 2794], 0.09, 1.2, {
					gain: 0.25,
					bend: [3.01, 0.06],
				}),
				noise(4000, 11000, 1.2, { gain: 0.12, attack: 0.2, end: "line" }),
			],
			hall,
		],
	],
	Impacts: [
		[
			"boom",
			"Boom",
			3,
			[tone(110, 32, 2.4, { gain: 1 }), noise(400, 70, 1.2, { gain: 0.7 })],
			{ ...hall, drive: 1.6 },
		],
		[
			"boom-cinematic",
			"Movie boom",
			4.5,
			[
				tone(82, 27, 4, { gain: 1 }),
				tone(55, 27, 3.5, { shape: "saw", gain: 0.25 }),
				noise(900, 60, 2.2, { gain: 0.8 }),
			],
			{ room: { seconds: 4.5, mix: 0.6 }, drive: 2 },
		],
		[
			"bass-hit",
			"Bass hit",
			1.4,
			[tone(170, 42, 1.2, { gain: 1 })],
			{ drive: 2.4 },
		],
		[
			"punch",
			"Punch",
			0.45,
			[
				tone(220, 55, 0.2, { gain: 1 }),
				noise(1300, 300, 0.09, { attack: 0.001, gain: 0.9 }),
			],
			{ drive: 2 },
		],
		[
			"slap",
			"Slap",
			0.4,
			[
				noise(2100, 1100, 0.08, { attack: 0.0008, gain: 1 }),
				tone(320, 150, 0.06, { gain: 0.5 }),
			],
			room,
		],
		[
			"thud",
			"Thud",
			0.6,
			[tone(120, 48, 0.4, { gain: 1 }), noise(240, 90, 0.16, { gain: 0.7 })],
		],
		[
			"slam",
			"Door slam",
			1.4,
			[
				tone(140, 50, 0.4, { gain: 1 }),
				noise(700, 160, 0.3, { attack: 0.001, gain: 0.9 }),
				noise(2500, 1500, 0.04, { at: 0.02, attack: 0.001, gain: 0.5 }),
			],
			hall,
		],
		[
			"gunshot",
			"Shot",
			1.6,
			[
				noise(2600, 200, 0.5, { attack: 0.0005, q: 0.6, gain: 1 }),
				tone(180, 45, 0.2, { gain: 0.8 }),
			],
			{ ...hall, drive: 3 },
		],
		[
			"explosion",
			"Explosion",
			3.8,
			[
				noise(1300, 60, 3.2, { attack: 0.002, q: 0.6, gain: 1 }),
				tone(90, 25, 1.8, { gain: 1 }),
				noise(300, 80, 0.8, { at: 0.25, gain: 0.7 }),
			],
			{ ...hall, drive: 2.5 },
		],
		[
			"glass",
			"Glass breaking",
			1.6,
			[
				noise(5200, 3600, 0.14, { attack: 0.0005, gain: 0.8 }),
				tone(3400, 3300, 0.3, {
					gain: 0.28,
					repeat: { times: 16, every: 0.045, jitter: 0.035, gain: 0.9 },
					pan: [-0.5, 0.5],
				}),
				tone(5100, 5000, 0.2, {
					gain: 0.2,
					repeat: { times: 14, every: 0.05, jitter: 0.04, gain: 0.9 },
				}),
			],
			room,
		],
		[
			"metal",
			"Metal clang",
			2.2,
			[211, 347, 523, 811, 1291].map((hz, n) =>
				tone(hz, hz, 1.8 / (1 + n * 0.3), {
					shape: "triangle",
					gain: 0.4,
					attack: 0.001,
					bend: [1.41, 0.12],
				}),
			),
			hall,
		],
		[
			"gong",
			"Gong",
			6,
			[98, 147, 196.7, 262, 331, 415].map((hz, n) =>
				tone(hz, hz * 0.99, 5.5 / (1 + n * 0.2), {
					gain: 0.4 / (1 + n * 0.3),
					attack: 0.03,
					vibrato: [3 + n, 0.003],
				}),
			),
			hall,
		],
		[
			"drum-hit",
			"Drum hit",
			0.9,
			[
				tone(190, 70, 0.5, { gain: 1 }),
				noise(1800, 900, 0.06, { attack: 0.001, gain: 0.4 }),
			],
			room,
		],
		[
			"sub-drop",
			"Sub drop",
			2.6,
			[tone(95, 24, 2.5, { end: "line", gain: 1 })],
			{ drive: 1.5 },
		],
	],
	"Build-ups": [
		[
			"riser",
			"Riser",
			3,
			[
				noise(300, 9000, 2.95, { end: "grow", q: 1.4 }),
				tone(160, 1280, 2.95, { shape: "saw", end: "grow", gain: 0.2 }),
			],
			room,
		],
		[
			"riser-short",
			"Short riser",
			1.3,
			[
				noise(500, 8500, 1.25, { end: "grow" }),
				tone(220, 1320, 1.25, { shape: "saw", end: "grow", gain: 0.2 }),
			],
		],
		[
			"riser-dark",
			"Dark riser",
			4,
			[
				tone(55, 110, 3.95, {
					shape: "saw",
					end: "grow",
					gain: 0.4,
					vibrato: [6, 0.02],
				}),
				tone(58.5, 117, 3.95, { shape: "saw", end: "grow", gain: 0.4 }),
				noise(120, 2500, 3.95, { end: "grow", gain: 0.6 }),
			],
			hall,
		],
		[
			"reverse-cymbal",
			"Reverse cymbal",
			1.8,
			[noise(7500, 8500, 1.75, { end: "grow", q: 0.7 })],
		],
		[
			"cymbal",
			"Cymbal",
			2.8,
			[
				noise(8200, 6800, 2.6, { attack: 0.002, q: 0.6 }),
				noise(4200, 4000, 0.6, { attack: 0.002, gain: 0.3 }),
			],
		],
		[
			"drum-roll",
			"Drum roll",
			3,
			[
				noise(1700, 1600, 0.07, {
					attack: 0.001,
					gain: 0.35,
					repeat: { times: 62, every: 0.045, jitter: 0.004, gain: 1.015 },
				}),
				tone(185, 170, 0.06, {
					gain: 0.3,
					repeat: { times: 62, every: 0.045, jitter: 0.004, gain: 1.015 },
				}),
			],
			room,
		],
		[
			"tension",
			"Tension",
			5,
			[
				tone(110, 110, 4.9, { shape: "saw", end: "grow", gain: 0.25 }),
				tone(116.5, 116.5, 4.9, { shape: "saw", end: "grow", gain: 0.25 }),
				tone(1760, 1865, 4.9, { end: "grow", gain: 0.12, vibrato: [7, 0.01] }),
			],
			hall,
		],
		[
			"heartbeat",
			"Heartbeat",
			3.2,
			[
				tone(75, 42, 0.16, { gain: 1, repeat: { times: 4, every: 0.8 } }),
				tone(65, 38, 0.2, {
					at: 0.22,
					gain: 0.75,
					repeat: { times: 4, every: 0.8 },
				}),
			],
		],
		[
			"clock",
			"Clock ticking",
			4,
			[
				tone(2400, 2100, 0.02, {
					attack: 0.0005,
					repeat: { times: 4, every: 1 },
				}),
				tone(1900, 1600, 0.025, {
					at: 0.5,
					attack: 0.0005,
					repeat: { times: 4, every: 1 },
				}),
			],
			room,
		],
		[
			"suspense",
			"Suspense hit",
			3.5,
			[
				tone(55, 54, 3.2, { shape: "saw", gain: 0.5 }),
				tone(77.8, 77, 3.2, { shape: "saw", gain: 0.4 }),
				tone(1245, 1230, 2.4, { gain: 0.15, vibrato: [6, 0.015] }),
			],
			hall,
		],
	],
	"Glitch & sci-fi": [
		[
			"glitch",
			"Glitch",
			0.6,
			[
				tone(1800, 300, 0.035, {
					shape: "square",
					end: "stay",
					gain: 0.4,
					repeat: { times: 10, every: 0.05, jitter: 0.02, pitch: 0.94 },
				}),
				noise(5000, 2500, 0.03, {
					end: "stay",
					gain: 0.4,
					repeat: { times: 7, every: 0.075, jitter: 0.03 },
				}),
			],
		],
		[
			"glitch-long",
			"Long glitch",
			1.8,
			[
				tone(900, 120, 0.05, {
					shape: "square",
					end: "stay",
					gain: 0.4,
					repeat: { times: 26, every: 0.065, jitter: 0.03 },
				}),
				tone(3100, 3000, 0.02, {
					shape: "square",
					end: "stay",
					gain: 0.25,
					repeat: { times: 20, every: 0.085, jitter: 0.04 },
				}),
				noise(4000, 4000, 0.04, {
					end: "stay",
					gain: 0.4,
					repeat: { times: 12, every: 0.14, jitter: 0.06 },
				}),
			],
		],
		[
			"static",
			"TV static",
			1.5,
			[noise(4500, 4500, 1.5, { end: "stay", q: 0.4 })],
		],
		[
			"tv-off",
			"TV turning off",
			0.7,
			[
				tone(9000, 120, 0.35, { gain: 0.4 }),
				noise(3000, 200, 0.25, { gain: 0.5 }),
			],
		],
		[
			"laser",
			"Laser",
			0.5,
			[tone(2600, 180, 0.35, { shape: "saw", gain: 0.5 })],
		],
		[
			"lasers",
			"Lasers",
			1.6,
			[
				tone(2400, 220, 0.2, {
					shape: "square",
					gain: 0.35,
					repeat: { times: 7, every: 0.2, jitter: 0.02 },
				}),
			],
			room,
		],
		[
			"power-up",
			"Power up",
			1.4,
			[
				tone(90, 900, 1.2, {
					shape: "saw",
					end: "grow",
					gain: 0.4,
					vibrato: [14, 0.05],
				}),
			],
			room,
		],
		[
			"power-down",
			"Power down",
			1.5,
			[tone(700, 45, 1.4, { shape: "saw", end: "line", gain: 0.4 })],
			room,
		],
		[
			"scan",
			"Scanner",
			1.6,
			[tone(1200, 1200, 1.5, { end: "stay", gain: 0.3, vibrato: [9, 0.25] })],
			room,
		],
		[
			"robot-talk",
			"Robot talk",
			1.5,
			[620, 910, 480, 1150, 760, 1340, 560, 1010].map((hz, n) =>
				tone(hz, hz * 1.15, 0.12, {
					at: n * 0.17,
					shape: "square",
					end: "stay",
					gain: 0.25,
				}),
			),
		],
		[
			"teleport",
			"Teleport",
			1.5,
			[
				tone(300, 3600, 1.1, { gain: 0.4, vibrato: [32, 0.2] }),
				noise(800, 8000, 1.1, { gain: 0.3, end: "grow" }),
			],
			hall,
		],
		[
			"computer",
			"Old computer",
			1.8,
			[1480, 1975, 1245, 2217, 1661, 1480, 2489, 1760, 1319].map((hz, n) =>
				tone(hz, hz, 0.07, {
					at: n * 0.19,
					shape: "square",
					end: "stay",
					gain: 0.2,
				}),
			),
		],
	],
	Funny: [
		[
			"boing",
			"Boing",
			1,
			[
				tone(170, 330, 0.9, {
					shape: "triangle",
					vibrato: [11, 0.22],
					gain: 0.7,
				}),
			],
		],
		[
			"spring",
			"Spring",
			0.9,
			[tone(260, 900, 0.8, { shape: "saw", vibrato: [24, 0.2], gain: 0.4 })],
		],
		[
			"banana-slip",
			"Banana slip",
			1.5,
			[
				tone(500, 2100, 0.45, { gain: 0.6, end: "line" }),
				tone(120, 45, 0.3, { at: 0.62, gain: 1 }),
				noise(900, 250, 0.2, { at: 0.62, attack: 0.001, gain: 0.8 }),
				tone(700, 900, 0.08, {
					at: 0.95,
					gain: 0.3,
					repeat: { times: 4, every: 0.11, pitch: 1.12 },
				}),
			],
		],
		[
			"slide-up",
			"Slide whistle up",
			0.9,
			[tone(500, 1900, 0.8, { end: "line", vibrato: [7, 0.012], gain: 0.6 })],
		],
		[
			"slide-down",
			"Slide whistle down",
			1,
			[tone(1900, 420, 0.9, { end: "line", vibrato: [7, 0.012], gain: 0.6 })],
		],
		[
			"sad-trombone",
			"Sad trombone",
			2.9,
			[
				...[294, 277, 262].map((hz, n) =>
					tone(hz, hz * 0.985, 0.42, {
						at: n * 0.46,
						shape: "saw",
						end: "line",
						attack: 0.04,
						gain: 0.4,
					}),
				),
				tone(247, 220, 1.4, {
					at: 1.4,
					shape: "saw",
					end: "line",
					attack: 0.04,
					vibrato: [5.5, 0.035],
					gain: 0.45,
				}),
			],
			room,
		],
		[
			"ba-dum-tss",
			"Ba dum tss",
			1.9,
			[
				tone(210, 110, 0.18, { gain: 0.9 }),
				tone(160, 80, 0.2, { at: 0.17, gain: 0.9 }),
				noise(8200, 7000, 1.3, { at: 0.42, attack: 0.001, q: 0.6, gain: 0.6 }),
				tone(95, 45, 0.2, { at: 0.42, gain: 0.8 }),
			],
			room,
		],
		[
			"record-scratch",
			"Record scratch",
			0.8,
			[
				noise(900, 3600, 0.13, { q: 4, end: "stay" }),
				noise(3400, 700, 0.16, { at: 0.14, q: 4, end: "stay" }),
				noise(700, 2600, 0.12, { at: 0.34, q: 4, end: "line" }),
			],
		],
		[
			"quack",
			"Quack",
			0.5,
			[
				tone(480, 330, 0.2, {
					shape: "saw",
					bend: [0.5, 0.2],
					attack: 0.015,
					end: "line",
					gain: 0.5,
				}),
			],
		],
		[
			"fart",
			"Raspberry",
			0.9,
			[
				tone(95, 62, 0.75, {
					shape: "saw",
					end: "line",
					vibrato: [17, 0.18],
					bend: [0.51, 0.3],
					gain: 0.7,
				}),
				noise(300, 220, 0.7, { gain: 0.3, end: "line" }),
			],
			{ drive: 2 },
		],
		[
			"squeak",
			"Squeaky toy",
			0.5,
			[
				tone(900, 1500, 0.14, { shape: "triangle", attack: 0.02, end: "line" }),
				tone(1400, 800, 0.18, {
					at: 0.17,
					shape: "triangle",
					attack: 0.02,
					end: "line",
					gain: 0.4,
				}),
			],
		],
		[
			"horn",
			"Party horn",
			1.1,
			[
				tone(380, 420, 0.95, {
					shape: "saw",
					attack: 0.03,
					end: "stay",
					gain: 0.3,
					vibrato: [6, 0.01],
				}),
				tone(570, 630, 0.95, {
					shape: "saw",
					attack: 0.03,
					end: "stay",
					gain: 0.2,
				}),
			],
		],
		[
			"air-horn",
			"Air horn",
			1.7,
			[
				...[0, 0.17, 0.34, 0.51].flatMap((at, n) =>
					[466, 587, 698].map((hz) =>
						tone(hz, hz * 0.985, n === 3 ? 1 : 0.13, {
							at,
							shape: "saw",
							end: n === 3 ? "line" : "stay",
							gain: 0.25,
						}),
					),
				),
			],
			{ ...room, drive: 2 },
		],
		[
			"car-horn",
			"Car horn",
			0.9,
			[
				tone(415, 415, 0.2, {
					shape: "square",
					end: "stay",
					gain: 0.3,
					repeat: { times: 2, every: 0.32 },
				}),
				tone(523, 523, 0.2, {
					shape: "square",
					end: "stay",
					gain: 0.3,
					repeat: { times: 2, every: 0.32 },
				}),
			],
			room,
		],
		[
			"cartoon-run",
			"Cartoon run",
			1.6,
			[
				tone(650, 900, 0.05, {
					shape: "triangle",
					repeat: { times: 18, every: 0.08, pitch: 1.015 },
				}),
				noise(700, 500, 0.04, {
					gain: 0.4,
					repeat: { times: 18, every: 0.08 },
				}),
			],
		],
		[
			"blink",
			"Blink",
			0.3,
			[
				tone(1900, 2600, 0.04, {
					gain: 0.5,
					repeat: { times: 2, every: 0.09 },
				}),
			],
		],
		[
			"tiptoe",
			"Tiptoe",
			1.6,
			notes([262, 311, 294, 349, 330, 392], 0.24, 0.16, {
				shape: "triangle",
				gain: 0.6,
			}),
			room,
		],
	],
	Everyday: [
		[
			"camera",
			"Camera shutter",
			0.4,
			[
				noise(4200, 3000, 0.025, { attack: 0.0005 }),
				noise(2500, 1800, 0.05, { at: 0.05, gain: 0.4 }),
				noise(3600, 2600, 0.03, { at: 0.13, attack: 0.0005, gain: 0.8 }),
			],
		],
		[
			"camera-burst",
			"Camera burst",
			1.1,
			[
				noise(4200, 3000, 0.022, {
					attack: 0.0005,
					repeat: { times: 7, every: 0.13 },
				}),
				noise(3300, 2400, 0.025, {
					at: 0.06,
					attack: 0.0005,
					gain: 0.7,
					repeat: { times: 7, every: 0.13 },
				}),
			],
		],
		[
			"knock",
			"Knock",
			0.9,
			[
				tone(230, 150, 0.09, {
					attack: 0.001,
					gain: 0.9,
					repeat: { times: 3, every: 0.2 },
				}),
				noise(900, 600, 0.03, {
					attack: 0.001,
					gain: 0.5,
					repeat: { times: 3, every: 0.2 },
				}),
			],
			room,
		],
		[
			"footsteps",
			"Footsteps",
			2.6,
			[
				tone(130, 70, 0.08, {
					attack: 0.002,
					gain: 0.8,
					repeat: { times: 5, every: 0.5, jitter: 0.015 },
				}),
				noise(1300, 700, 0.07, {
					gain: 0.35,
					repeat: { times: 5, every: 0.5, jitter: 0.015 },
				}),
			],
			room,
		],
		[
			"phone-ring",
			"Old phone",
			2.2,
			[
				...[1100, 1400].map((hz) =>
					tone(hz, hz, 1.6, {
						shape: "triangle",
						end: "stay",
						vibrato: [22, 0.12],
						gain: 0.4,
					}),
				),
			],
			room,
		],
		[
			"phone-vibrate",
			"Phone vibrating",
			1.4,
			[
				tone(155, 155, 0.45, {
					shape: "square",
					end: "stay",
					gain: 0.4,
					bend: [0.5, 0.2],
					repeat: { times: 2, every: 0.65 },
				}),
			],
		],
		[
			"busy-tone",
			"Busy line",
			2,
			[
				tone(480, 480, 0.25, {
					end: "stay",
					gain: 0.4,
					repeat: { times: 4, every: 0.5 },
				}),
				tone(620, 620, 0.25, {
					end: "stay",
					gain: 0.4,
					repeat: { times: 4, every: 0.5 },
				}),
			],
		],
		[
			"zipper",
			"Zipper",
			0.8,
			[
				noise(2200, 5200, 0.016, {
					attack: 0.001,
					gain: 0.5,
					repeat: { times: 42, every: 0.015, pitch: 1.016 },
				}),
			],
		],
		[
			"paper",
			"Paper crumple",
			1.2,
			[
				noise(4300, 3000, 0.04, {
					attack: 0.002,
					gain: 0.5,
					repeat: { times: 32, every: 0.033, jitter: 0.03 },
				}),
			],
		],
		[
			"drink",
			"Pouring",
			2.4,
			[
				noise(900, 2300, 2.3, { end: "stay", attack: 0.1, q: 2.5, gain: 0.4 }),
				tone(500, 1300, 0.07, {
					gain: 0.25,
					attack: 0.02,
					repeat: { times: 30, every: 0.075, jitter: 0.04, pitch: 1.012 },
				}),
			],
		],
		[
			"engine",
			"Engine",
			3,
			[
				tone(55, 130, 2.9, {
					shape: "saw",
					end: "line",
					attack: 0.2,
					vibrato: [13, 0.05],
					bend: [0.5, 0.25],
					gain: 0.6,
				}),
				noise(250, 500, 2.9, { end: "line", gain: 0.5 }),
			],
			{ drive: 1.8 },
		],
		[
			"crowd",
			"Applause",
			4,
			[
				noise(1700, 1400, 0.018, {
					attack: 0.001,
					gain: 0.45,
					pan: [-0.5, 0.5],
					repeat: { times: 420, every: 0.0088, jitter: 0.03 },
				}),
				noise(1100, 900, 0.02, {
					attack: 0.001,
					gain: 0.4,
					pan: [0.6, -0.6],
					repeat: { times: 340, every: 0.0108, jitter: 0.03 },
				}),
			],
			room,
		],
	],
	Nature: [
		[
			"rain",
			"Rain",
			8,
			[
				noise(5200, 5200, 8, { end: "stay", q: 0.35, attack: 0.3, gain: 0.35 }),
				tone(1500, 900, 0.015, {
					attack: 0.001,
					gain: 0.16,
					pan: [-0.8, 0.8],
					repeat: { times: 320, every: 0.0245, jitter: 0.04 },
				}),
			],
		],
		[
			"thunder",
			"Thunder",
			6,
			[
				noise(260, 55, 5.5, { attack: 0.03, q: 0.6, gain: 1 }),
				noise(900, 120, 1.3, { attack: 0.002, gain: 0.7 }),
				noise(180, 60, 2.5, { at: 1.4, attack: 0.3, gain: 0.7 }),
			],
			{ room: { seconds: 5, mix: 0.7 }, drive: 1.6 },
		],
		[
			"wind",
			"Wind",
			8,
			[
				noise(420, 420, 8, {
					end: "stay",
					q: 2.2,
					attack: 0.8,
					vibrato: [0.28, 0.45],
				}),
				noise(900, 700, 8, {
					end: "stay",
					q: 3,
					attack: 1,
					gain: 0.25,
					vibrato: [0.17, 0.5],
				}),
			],
		],
		[
			"waves",
			"Sea waves",
			9,
			[0, 4.2].flatMap((at) => [
				noise(350, 1500, 2.2, { at, end: "grow", q: 0.6, gain: 0.5 }),
				noise(2200, 450, 2.6, {
					at: at + 2.15,
					end: "line",
					q: 0.5,
					gain: 0.55,
				}),
			]),
		],
		[
			"fire",
			"Fire",
			6,
			[
				noise(380, 380, 6, { end: "stay", q: 0.6, attack: 0.3, gain: 0.25 }),
				noise(2600, 1500, 0.012, {
					attack: 0.0005,
					gain: 0.7,
					pan: [-0.4, 0.4],
					repeat: { times: 75, every: 0.078, jitter: 0.07 },
				}),
			],
		],
		[
			"birds",
			"Birds",
			5,
			[0.2, 0.9, 1.2, 2.3, 2.9, 3.2, 4.1].flatMap((at, n) => [
				tone(2600 + (n % 3) * 550, 3900 + (n % 2) * 500, 0.09, {
					at,
					attack: 0.015,
					end: "line",
					gain: 0.3,
					pan: [n % 2 ? 0.6 : -0.6, 0],
					repeat: { times: 3 + (n % 3), every: 0.11, pitch: 1.04 },
				}),
			]),
			room,
		],
		[
			"crickets",
			"Crickets",
			6,
			[
				tone(4300, 4300, 0.028, {
					shape: "triangle",
					end: "line",
					attack: 0.006,
					gain: 0.3,
					repeat: { times: 3, every: 0.045 },
				}),
				...[0.7, 1.4, 2.1, 2.8, 3.5, 4.2, 4.9, 5.6].map((at) =>
					tone(4300, 4300, 0.028, {
						at,
						shape: "triangle",
						end: "line",
						attack: 0.006,
						gain: 0.3,
						repeat: { times: 3, every: 0.045 },
					}),
				),
			],
		],
		[
			"drip",
			"Water drip",
			2.4,
			[
				tone(900, 1900, 0.06, {
					gain: 0.6,
					attack: 0.006,
					repeat: { times: 3, every: 0.75, pitch: 0.93 },
				}),
			],
			hall,
		],
	],
};

export const LIBRARY_SOUNDS: LibrarySound[] = SOUND_GROUPS.flatMap((group) =>
	GROUPS[group].map(([key, name, seconds, layers, extra]) => ({
		key,
		name,
		group,
		recipe: { seconds, layers, ...extra },
	})),
);
