import { type Block, runBlock } from "./blocks";
import type { FilterSpec } from "./filters";
import { getPeak, measureLoudness } from "./loudness";
import type { Pacer } from "./pacer";

export const VOICE_GROUPS = [
	"Voices",
	"Characters",
	"Places",
	"Devices",
	"Effects",
] as const;
export type VoiceGroup = (typeof VOICE_GROUPS)[number];

export interface VoiceEffect {
	/** Saved in projects: never rename. */
	key: string;
	name: string;
	group: VoiceGroup;
	blocks: Block[];
}

const band = (low: number, high: number, peak?: number): Block => ({
	type: "filter",
	filters: [
		{ type: "highpass", hz: low },
		{ type: "highpass", hz: low },
		{ type: "lowpass", hz: high },
		{ type: "lowpass", hz: high },
		...(peak
			? [{ type: "peak", hz: peak, gain: 7, q: 1.2 } satisfies FilterSpec]
			: []),
	],
});
const lowpass = (hz: number): Block => ({
	type: "filter",
	filters: [
		{ type: "lowpass", hz },
		{ type: "lowpass", hz },
	],
});
const pitch = (semitones: number, size?: number): Block => ({
	type: "pitch",
	semitones,
	size,
});

/** A pitch's `size` above 1 sounds like a smaller head, below 1 like a bigger one. */
const EFFECTS: [
	key: string,
	name: string,
	group: VoiceGroup,
	blocks: Block[],
][] = [
	["high", "High", "Voices", [pitch(4, 1.1)]],
	["low", "Low", "Voices", [pitch(-4, 0.9)]],
	["woman", "Woman", "Voices", [pitch(5, 1.17)]],
	["man", "Man", "Voices", [pitch(-5, 0.84)]],
	["child", "Child", "Voices", [pitch(7, 1.32)]],
	["deep", "Deep", "Voices", [pitch(-7, 0.82)]],
	[
		"narrator",
		"Trailer narrator",
		"Voices",
		[
			pitch(-5, 0.88),
			{
				type: "filter",
				filters: [
					{ type: "lowshelf", hz: 160, gain: 7 },
					{ type: "highshelf", hz: 5000, gain: 4 },
				],
			},
			{ type: "drive", gain: 1.8 },
			{ type: "reverb", seconds: 1.4, mix: 0.18 },
		],
	],
	[
		"grandpa",
		"Grandpa",
		"Voices",
		[
			pitch(-2, 0.93),
			{ type: "wobble", rate: 5.5, depth: 0.9 },
			{ type: "tremolo", rate: 5.5, depth: 0.25 },
		],
	],
	[
		"grandma",
		"Grandma",
		"Voices",
		[
			pitch(4, 1.06),
			{ type: "wobble", rate: 6.2, depth: 0.8 },
			{ type: "tremolo", rate: 6.2, depth: 0.3 },
		],
	],
	[
		"whisper",
		"Whisper",
		"Voices",
		[
			{ type: "whisper" },
			{
				type: "filter",
				filters: [
					{ type: "highpass", hz: 300 },
					{ type: "highshelf", hz: 4000, gain: 4 },
				],
			},
		],
	],

	["chipmunk", "Chipmunk", "Characters", [pitch(9)]],
	["squirrel", "Squirrel", "Characters", [pitch(13)]],
	[
		"elf",
		"Elf",
		"Characters",
		[pitch(6, 1.34), { type: "reverb", seconds: 1, mix: 0.15 }],
	],
	["helium", "Helium", "Characters", [pitch(1, 1.55)]],
	[
		"giant",
		"Giant",
		"Characters",
		[pitch(-9), { type: "reverb", seconds: 1.8, mix: 0.2 }],
	],
	[
		"monster",
		"Monster",
		"Characters",
		[
			pitch(-10, 0.72),
			{ type: "drive", gain: 4 },
			{ type: "filter", filters: [{ type: "lowshelf", hz: 200, gain: 6 }] },
		],
	],
	[
		"demon",
		"Demon",
		"Characters",
		[
			pitch(-6, 0.76),
			{ type: "harmony", semitones: [-7, 5], mix: 0.55 },
			{ type: "drive", gain: 2.5 },
			{ type: "reverb", seconds: 2.6, mix: 0.28 },
		],
	],
	[
		"ghost",
		"Ghost",
		"Characters",
		[
			{ type: "whisper" },
			{ type: "wobble", rate: 0.7, depth: 6 },
			{ type: "reverb", seconds: 5, mix: 0.55, damp: 0.15 },
		],
	],
	[
		"santa",
		"Santa",
		"Characters",
		[
			pitch(-4, 0.8),
			{ type: "reverb", seconds: 1.2, mix: 0.2 },
			{ type: "filter", filters: [{ type: "lowshelf", hz: 220, gain: 5 }] },
		],
	],
	["robot", "Robot", "Characters", [{ type: "robot", hz: 110 }]],
	[
		"robot-low",
		"Big robot",
		"Characters",
		[
			{ type: "robot", hz: 62 },
			{ type: "drive", gain: 2 },
		],
	],
	[
		"robot-small",
		"Little robot",
		"Characters",
		[
			pitch(0, 1.3),
			{ type: "robot", hz: 230 },
			{ type: "crush", bits: 8, hz: 14000 },
		],
	],
	[
		"cyborg",
		"Cyborg",
		"Characters",
		[
			pitch(-3, 0.9),
			{ type: "ring", hz: 52, mix: 0.6 },
			{ type: "flanger", rate: 0.3, depth: 1.5, feedback: 0.6 },
		],
	],
	[
		"alien",
		"Alien",
		"Characters",
		[
			pitch(3, 0.86),
			{ type: "ring", hz: 165, mix: 0.75 },
			{ type: "wobble", rate: 4, depth: 2 },
		],
	],
	[
		"insect",
		"Insect",
		"Characters",
		[
			pitch(10, 1.5),
			{ type: "ring", hz: 310, mix: 0.5 },
			{ type: "tremolo", rate: 34, depth: 0.8 },
		],
	],

	["room", "Room", "Places", [{ type: "reverb", seconds: 0.6, mix: 0.35 }]],
	[
		"big-house",
		"Big house",
		"Places",
		[{ type: "reverb", seconds: 1.6, mix: 0.4 }],
	],
	[
		"bathroom",
		"Bathroom",
		"Places",
		[
			{ type: "reverb", seconds: 1.1, mix: 0.5, damp: 0.05 },
			{ type: "filter", filters: [{ type: "peak", hz: 2200, gain: 4, q: 1 }] },
		],
	],
	[
		"hall",
		"Concert hall",
		"Places",
		[{ type: "reverb", seconds: 2.8, mix: 0.42 }],
	],
	[
		"cathedral",
		"Cathedral",
		"Places",
		[{ type: "reverb", seconds: 6, mix: 0.52, damp: 0.2 }],
	],
	[
		"cave",
		"Cave",
		"Places",
		[
			{ type: "echo", seconds: 0.23, feedback: 0.45, mix: 0.45 },
			{ type: "reverb", seconds: 3.4, mix: 0.4, damp: 0.5 },
		],
	],
	[
		"canyon",
		"Canyon",
		"Places",
		[
			{ type: "echo", seconds: 0.62, feedback: 0.5, mix: 0.6 },
			{ type: "reverb", seconds: 2, mix: 0.15 },
		],
	],
	[
		"stadium",
		"Stadium",
		"Places",
		[
			band(180, 5200),
			{ type: "echo", seconds: 0.31, feedback: 0.42, mix: 0.5 },
			{ type: "reverb", seconds: 3, mix: 0.35 },
		],
	],
	[
		"tunnel",
		"Tunnel",
		"Places",
		[
			{ type: "flanger", rate: 0.05, depth: 2.5, feedback: 0.5 },
			{ type: "reverb", seconds: 2.4, mix: 0.45 },
		],
	],
	[
		"underwater",
		"Underwater",
		"Places",
		[
			lowpass(520),
			{ type: "wobble", rate: 1.1, depth: 5 },
			{ type: "chorus", rate: 0.6, depth: 3, mix: 0.6 },
		],
	],
	[
		"next-door",
		"Next door",
		"Places",
		[lowpass(380), { type: "reverb", seconds: 0.5, mix: 0.25 }],
	],

	[
		"telephone",
		"Telephone",
		"Devices",
		[band(380, 3200, 1600), { type: "drive", gain: 2 }],
	],
	[
		"megaphone",
		"Megaphone",
		"Devices",
		[
			band(480, 4200, 2000),
			{ type: "drive", gain: 7 },
			{ type: "echo", seconds: 0.12, feedback: 0.2, mix: 0.2 },
		],
	],
	[
		"radio",
		"Old radio",
		"Devices",
		[
			band(320, 4300, 1200),
			{ type: "drive", gain: 3 },
			{ type: "noise", kind: "hiss", level: 0.025 },
		],
	],
	[
		"walkie-talkie",
		"Walkie-talkie",
		"Devices",
		[
			band(520, 2700, 1500),
			{ type: "drive", gain: 9 },
			{ type: "crush", bits: 9, hz: 9000 },
			{ type: "noise", kind: "hiss", level: 0.035 },
		],
	],
	[
		"intercom",
		"Intercom",
		"Devices",
		[
			band(420, 2900, 900),
			{ type: "drive", gain: 4 },
			{ type: "noise", kind: "hum", level: 0.012 },
		],
	],
	[
		"lo-fi",
		"Lo-fi",
		"Devices",
		[
			lowpass(3800),
			{ type: "wobble", rate: 0.6, depth: 2.5 },
			{ type: "crush", bits: 10, hz: 22000 },
			{ type: "noise", kind: "crackle", level: 0.06 },
		],
	],
	[
		"vinyl",
		"Vinyl",
		"Devices",
		[
			band(90, 8500),
			{ type: "wobble", rate: 0.55, depth: 3 },
			{ type: "noise", kind: "crackle", level: 0.12 },
		],
	],
	[
		"cassette",
		"Cassette",
		"Devices",
		[
			lowpass(7000),
			{ type: "wobble", rate: 1.3, depth: 1.8 },
			{ type: "drive", gain: 2 },
			{ type: "noise", kind: "hiss", level: 0.02 },
		],
	],
	[
		"game-console",
		"Game console",
		"Devices",
		[{ type: "crush", bits: 5, hz: 7000 }],
	],
	[
		"broken-speaker",
		"Broken speaker",
		"Devices",
		[
			band(200, 5000),
			{ type: "drive", gain: 18 },
			{ type: "tremolo", rate: 11, depth: 0.35, isSquare: true },
		],
	],
	[
		"bad-call",
		"Bad call",
		"Devices",
		[
			band(350, 3000),
			{ type: "robot", hz: 90 },
			{ type: "tremolo", rate: 3.3, depth: 0.85, isSquare: true },
		],
	],

	[
		"echo",
		"Echo",
		"Effects",
		[{ type: "echo", seconds: 0.38, feedback: 0.45, mix: 0.6 }],
	],
	[
		"slapback",
		"Slapback",
		"Effects",
		[{ type: "echo", seconds: 0.11, feedback: 0.05, mix: 0.7 }],
	],
	[
		"double",
		"Double",
		"Effects",
		[{ type: "chorus", rate: 0.35, depth: 2, mix: 0.7 }],
	],
	[
		"chorus",
		"Chorus",
		"Effects",
		[{ type: "chorus", rate: 0.9, depth: 4, mix: 1 }],
	],
	[
		"choir",
		"Choir",
		"Effects",
		[
			{ type: "harmony", semitones: [-12, 7, 12], mix: 0.5 },
			{ type: "chorus", rate: 0.6, depth: 5, mix: 0.8 },
			{ type: "reverb", seconds: 3.5, mix: 0.4 },
		],
	],
	[
		"harmony",
		"Harmony",
		"Effects",
		[{ type: "harmony", semitones: [4, 7], mix: 0.6 }],
	],
	[
		"octaves",
		"Octaves",
		"Effects",
		[{ type: "harmony", semitones: [-12, 12], mix: 0.55 }],
	],
	[
		"orbit",
		"8D",
		"Effects",
		[
			{ type: "orbit", rate: 0.13 },
			{ type: "reverb", seconds: 1.8, mix: 0.2 },
		],
	],
	[
		"flanger",
		"Jet",
		"Effects",
		[{ type: "flanger", rate: 0.22, depth: 2.4, feedback: 0.7 }],
	],
	[
		"tremble",
		"Tremble",
		"Effects",
		[{ type: "tremolo", rate: 8, depth: 0.85 }],
	],
	[
		"vibrato",
		"Vibrato",
		"Effects",
		[{ type: "wobble", rate: 5.8, depth: 2.2 }],
	],
	[
		"chopped",
		"Chopped",
		"Effects",
		[{ type: "tremolo", rate: 6, depth: 1, isSquare: true }],
	],
	[
		"distorted",
		"Distorted",
		"Effects",
		[{ type: "drive", gain: 14 }, lowpass(6500)],
	],
	[
		"drunk",
		"Dizzy",
		"Effects",
		[
			{ type: "wobble", rate: 0.8, depth: 14 },
			{ type: "echo", seconds: 0.2, feedback: 0.35, mix: 0.4 },
		],
	],
	[
		"dream",
		"Dream",
		"Effects",
		[
			lowpass(5200),
			{ type: "chorus", rate: 0.4, depth: 5, mix: 0.6 },
			{ type: "echo", seconds: 0.45, feedback: 0.5, mix: 0.4 },
			{ type: "reverb", seconds: 4, mix: 0.5 },
		],
	],
];

export const VOICE_EFFECTS: VoiceEffect[] = EFFECTS.map(
	([key, name, group, blocks]) => ({ key, name, group, blocks }),
);

const byKey = new Map(VOICE_EFFECTS.map((effect) => [effect.key, effect]));

export const getVoiceEffect = (key: string) => byKey.get(key);

/** How far the volume may be moved to make up for what an effect took. */
const MAX_MAKEUP_DB = 24;

export async function applyVoice({
	channels,
	sampleRate,
	voice: { key, amount },
	pacer,
}: {
	channels: Float32Array[];
	sampleRate: number;
	voice: { key: string; amount: number };
	pacer: Pacer;
}): Promise<Float32Array[]> {
	const effect = getVoiceEffect(key);
	if (!effect || amount <= 0) return channels;
	const before = measureLoudness({ channels, sampleRate });
	let output = channels;
	for (const block of effect.blocks) {
		output = await runBlock({
			block,
			channels: output,
			sampleRate,
			amount,
			pacer,
		});
		await pacer.rest();
	}
	// As loud as it was: a telephone isn't a quiet voice.
	const after = measureLoudness({ channels: output, sampleRate });
	if (before === null || after === null) return output;
	const change = Math.max(
		-MAX_MAKEUP_DB,
		Math.min(MAX_MAKEUP_DB, before - after),
	);
	const peak = getPeak({ channels: output });
	const gain = Math.min(
		10 ** (change / 20),
		Math.max(1, getPeak({ channels })) / (peak + 1e-9),
	);
	return output.map((data) => data.map((sample) => sample * gain));
}
