import { makeRandom } from "@/audio/blocks";
import { applyFilters } from "@/audio/filters";
import type { Pacer } from "@/audio/pacer";
import { addRoom, fillUp, getWave, LIBRARY_RATE, type Shape } from "./synth";

export const MUSIC_MOODS = [
	"Chill",
	"Happy",
	"Energetic",
	"Cinematic",
	"Dark",
	"Retro",
] as const;
export type MusicMood = (typeof MUSIC_MOODS)[number];

type ChordPlay = "pad" | "keys" | "pluck" | "stab" | "arp" | "strum";

interface Style {
	/** Beats a minute. */
	bpm: number;
	/** The lowest note of the first chord, as a piano key number (60 is middle C). */
	root: number;
	/** Steps above the root, with m for minor and 7 for the seventh. */
	chords: string[];
	bars: number;
	/** Sixteen steps a bar: x is a hit, o a soft one. */
	kick?: string;
	snare?: string;
	hat?: string;
	clap?: boolean;
	bass?: { steps: string; shape: Shape; octave?: boolean };
	chord: { play: ChordPlay; shape: Shape; cutoff: number };
	lead?: { shape: Shape; density: number; seed: number };
	/** Moves every other step later, 0 to 0.4. */
	swing?: number;
	/** The rest goes down with every kick. */
	pump?: number;
	room?: number;
	crackle?: boolean;
}

export interface LibraryTrack {
	key: string;
	name: string;
	mood: MusicMood;
	style: Style;
}

const FOUR = "x...x...x...x...";
const TRAP_HAT = "x.x.x.xxx.x.xoxo";

const ROWS: [key: string, name: string, mood: MusicMood, style: Style][] = [
	[
		"peel-and-chill",
		"Peel & chill",
		"Chill",
		{
			bpm: 78,
			root: 53,
			bars: 20,
			chords: ["0M7", "9m7", "2m7", "7M"],
			kick: "x.....x.x.......",
			snare: "....x.......x...",
			hat: "x.x.x.x.x.x.x.x.",
			bass: { steps: "x.....x.x...x...", shape: "sine" },
			chord: { play: "keys", shape: "triangle", cutoff: 1700 },
			lead: { shape: "sine", density: 0.28, seed: 4 },
			swing: 0.28,
			crackle: true,
			room: 0.3,
		},
	],
	[
		"sunday-fruit",
		"Sunday fruit",
		"Chill",
		{
			bpm: 72,
			root: 50,
			bars: 18,
			chords: ["0m7", "5m7", "10M7", "3M7"],
			kick: "x.........x.....",
			snare: "....x.......x..o",
			hat: "..x...x...x...x.",
			bass: { steps: "x.......x.x.....", shape: "sine" },
			chord: { play: "keys", shape: "sine", cutoff: 2200 },
			lead: { shape: "triangle", density: 0.22, seed: 9 },
			swing: 0.3,
			crackle: true,
			room: 0.4,
		},
	],
	[
		"hammock",
		"Hammock",
		"Chill",
		{
			bpm: 92,
			root: 55,
			bars: 24,
			chords: ["0M", "5M", "0M", "7M"],
			kick: "x.......x.......",
			hat: "..o...o...o...o.",
			bass: { steps: "x.......x.......", shape: "triangle" },
			chord: { play: "strum", shape: "triangle", cutoff: 3000 },
			lead: { shape: "sine", density: 0.3, seed: 21 },
			room: 0.3,
		},
	],
	[
		"soft-focus",
		"Soft focus",
		"Chill",
		{
			bpm: 64,
			root: 48,
			bars: 16,
			chords: ["0M7", "5M7", "9m7", "7M"],
			chord: { play: "pad", shape: "saw", cutoff: 900 },
			lead: { shape: "sine", density: 0.25, seed: 14 },
			room: 0.8,
		},
	],
	[
		"night-bus",
		"Night bus",
		"Chill",
		{
			bpm: 84,
			root: 49,
			bars: 20,
			chords: ["0m7", "8M7", "3M7", "10M"],
			kick: "x......x..x.....",
			snare: "....x.......x...",
			hat: "x.xxx.x.x.xxx.x.",
			bass: { steps: "x......x..x.....", shape: "sine" },
			chord: { play: "pluck", shape: "saw", cutoff: 1300 },
			swing: 0.18,
			room: 0.45,
			crackle: true,
		},
	],

	[
		"banana-beach",
		"Banana beach",
		"Happy",
		{
			bpm: 104,
			root: 55,
			bars: 26,
			chords: ["0M", "7M", "9m", "5M"],
			kick: FOUR,
			snare: "...x..x....x..x.",
			hat: "..x...x...x...x.",
			bass: { steps: "x..x..x.x..x..x.", shape: "triangle" },
			chord: { play: "stab", shape: "square", cutoff: 2400 },
			lead: { shape: "triangle", density: 0.5, seed: 7 },
			pump: 0.25,
			room: 0.25,
		},
	],
	[
		"whistle-walk",
		"Whistle walk",
		"Happy",
		{
			bpm: 116,
			root: 60,
			bars: 28,
			chords: ["0M", "5M", "7M", "0M"],
			kick: "x.......x.......",
			snare: "....x.......x...",
			hat: "x.x.x.x.x.x.x.x.",
			clap: true,
			bass: { steps: "x...x...x...x...", shape: "triangle" },
			chord: { play: "strum", shape: "triangle", cutoff: 3600 },
			lead: { shape: "sine", density: 0.55, seed: 3 },
			swing: 0.12,
			room: 0.2,
		},
	],
	[
		"sunny-vlog",
		"Sunny vlog",
		"Happy",
		{
			bpm: 110,
			root: 57,
			bars: 26,
			chords: ["0M", "9m", "5M", "7M"],
			kick: "x..x..x.x.......",
			snare: "....x.......x...",
			hat: "x.x.x.x.x.x.x.xo",
			clap: true,
			bass: { steps: "x..x..x.x...x...", shape: "saw" },
			chord: { play: "pluck", shape: "triangle", cutoff: 3800 },
			lead: { shape: "triangle", density: 0.4, seed: 12 },
			pump: 0.2,
			room: 0.25,
		},
	],
	[
		"good-news",
		"Good news",
		"Happy",
		{
			bpm: 124,
			root: 53,
			bars: 30,
			chords: ["0M", "7M", "9m", "5M"],
			kick: FOUR,
			snare: "....x.......x...",
			hat: "..x...x...x...x.",
			clap: true,
			bass: { steps: "x.x.x.x.x.x.x.x.", shape: "saw" },
			chord: { play: "arp", shape: "triangle", cutoff: 4200 },
			pump: 0.35,
			room: 0.3,
		},
	],
	[
		"monkey-business",
		"Monkey business",
		"Happy",
		{
			bpm: 132,
			root: 52,
			bars: 30,
			chords: ["0M", "0M", "5M", "7M"],
			kick: "x...x...x...x...",
			snare: "..x...x...x...x.",
			hat: "x.x.x.x.x.x.x.x.",
			bass: { steps: "x...x...x...x...", shape: "triangle", octave: true },
			chord: { play: "stab", shape: "triangle", cutoff: 2600 },
			lead: { shape: "square", density: 0.5, seed: 33 },
			swing: 0.2,
			room: 0.15,
		},
	],

	[
		"main-room",
		"Main room",
		"Energetic",
		{
			bpm: 128,
			root: 53,
			bars: 32,
			chords: ["0m", "8M", "3M", "10M"],
			kick: FOUR,
			snare: "....x.......x...",
			hat: "..x...x...x...x.",
			clap: true,
			bass: { steps: "..x...x...x...x.", shape: "saw" },
			chord: { play: "stab", shape: "saw", cutoff: 4500 },
			lead: { shape: "saw", density: 0.45, seed: 18 },
			pump: 0.6,
			room: 0.35,
		},
	],
	[
		"deep-peel",
		"Deep peel",
		"Energetic",
		{
			bpm: 122,
			root: 50,
			bars: 30,
			chords: ["0m7", "0m7", "5m7", "3M7"],
			kick: FOUR,
			snare: "....x.......x...",
			hat: "..x...x...x...xo",
			clap: true,
			bass: { steps: "x..x..x...x..x..", shape: "sine" },
			chord: { play: "keys", shape: "saw", cutoff: 1200 },
			pump: 0.5,
			room: 0.35,
		},
	],
	[
		"trap-fruit",
		"Trap fruit",
		"Energetic",
		{
			bpm: 140,
			root: 49,
			bars: 32,
			chords: ["0m", "0m", "8M", "7m"],
			kick: "x.....x...x.....",
			snare: "........x.......",
			hat: TRAP_HAT,
			clap: true,
			bass: { steps: "x.....x...x.....", shape: "sine" },
			chord: { play: "pluck", shape: "square", cutoff: 1900 },
			lead: { shape: "triangle", density: 0.35, seed: 27 },
			room: 0.4,
		},
	],
	[
		"drum-and-banana",
		"Drum & banana",
		"Energetic",
		{
			bpm: 172,
			root: 52,
			bars: 40,
			chords: ["0m", "8M", "10M", "5m"],
			kick: "x.........x.....",
			snare: "....x.......x...",
			hat: "x.x.x.x.x.x.x.x.",
			bass: { steps: "x.....x...x...x.", shape: "saw" },
			chord: { play: "pad", shape: "saw", cutoff: 2200 },
			lead: { shape: "square", density: 0.3, seed: 41 },
			pump: 0.3,
			room: 0.4,
		},
	],
	[
		"workout",
		"Workout",
		"Energetic",
		{
			bpm: 136,
			root: 55,
			bars: 32,
			chords: ["0m", "0m", "10M", "8M"],
			kick: FOUR,
			snare: "....x.......x..x",
			hat: "x.xxx.xxx.xxx.xx",
			clap: true,
			bass: { steps: "..xx..xx..xx..xx", shape: "saw" },
			chord: { play: "arp", shape: "saw", cutoff: 3600 },
			pump: 0.55,
			room: 0.25,
		},
	],

	[
		"big-reveal",
		"Big reveal",
		"Cinematic",
		{
			bpm: 80,
			root: 50,
			bars: 20,
			chords: ["0m", "8M", "3M", "10M"],
			kick: "x.......x.......",
			snare: "............x...",
			bass: { steps: "x...............", shape: "saw" },
			chord: { play: "pad", shape: "saw", cutoff: 1600 },
			lead: { shape: "triangle", density: 0.35, seed: 8 },
			room: 0.9,
		},
	],
	[
		"golden-hour",
		"Golden hour",
		"Cinematic",
		{
			bpm: 70,
			root: 55,
			bars: 18,
			chords: ["0M", "4m", "5M", "7M"],
			chord: { play: "arp", shape: "triangle", cutoff: 2600 },
			bass: { steps: "x...............", shape: "sine" },
			lead: { shape: "sine", density: 0.3, seed: 16 },
			room: 0.8,
		},
	],
	[
		"hero-shot",
		"Hero shot",
		"Cinematic",
		{
			bpm: 100,
			root: 48,
			bars: 24,
			chords: ["0m", "3M", "10M", "5M"],
			kick: "x..x..x.x..x..x.",
			snare: "........x.......",
			bass: { steps: "x.x.x.x.x.x.x.x.", shape: "saw" },
			chord: { play: "stab", shape: "saw", cutoff: 2000 },
			lead: { shape: "saw", density: 0.3, seed: 31 },
			room: 0.8,
		},
	],
	[
		"piano-letter",
		"Piano letter",
		"Cinematic",
		{
			bpm: 66,
			root: 57,
			bars: 16,
			chords: ["0m", "8M", "3M", "10M"],
			chord: { play: "keys", shape: "triangle", cutoff: 3200 },
			lead: { shape: "triangle", density: 0.45, seed: 22 },
			room: 0.65,
		},
	],

	[
		"after-midnight",
		"After midnight",
		"Dark",
		{
			bpm: 90,
			root: 49,
			bars: 22,
			chords: ["0m", "1M", "0m", "10m"],
			kick: "x.....x...x.....",
			snare: "....x.......x...",
			hat: "x..x..x.x..x..x.",
			bass: { steps: "x.....x...x.....", shape: "saw" },
			chord: { play: "pad", shape: "saw", cutoff: 700 },
			lead: { shape: "sine", density: 0.2, seed: 13 },
			room: 0.7,
		},
	],
	[
		"phonk-peel",
		"Phonk peel",
		"Dark",
		{
			bpm: 130,
			root: 50,
			bars: 32,
			chords: ["0m", "0m", "1M", "0m"],
			kick: "x..x..x...x..x..",
			snare: "....x.......x...",
			hat: "x.x.x.x.x.x.x.x.",
			clap: true,
			bass: { steps: "x..x..x...x..x..", shape: "square" },
			chord: { play: "pad", shape: "saw", cutoff: 600 },
			lead: { shape: "square", density: 0.55, seed: 2 },
			pump: 0.4,
			room: 0.3,
		},
	],
	[
		"something-behind",
		"Something behind you",
		"Dark",
		{
			bpm: 60,
			root: 45,
			bars: 14,
			chords: ["0m", "1M", "0m", "6m"],
			kick: "x.x.............",
			bass: { steps: "x...............", shape: "saw" },
			chord: { play: "pad", shape: "saw", cutoff: 500 },
			lead: { shape: "sine", density: 0.15, seed: 6 },
			room: 1,
		},
	],

	[
		"neon-peel",
		"Neon peel",
		"Retro",
		{
			bpm: 108,
			root: 53,
			bars: 26,
			chords: ["0m", "8M", "10M", "3M"],
			kick: FOUR,
			snare: "....x.......x...",
			hat: "x.x.x.x.x.x.x.x.",
			bass: { steps: "x.x.x.x.x.x.x.x.", shape: "saw", octave: true },
			chord: { play: "pad", shape: "saw", cutoff: 2000 },
			lead: { shape: "saw", density: 0.35, seed: 19 },
			pump: 0.25,
			room: 0.5,
		},
	],
	[
		"level-one",
		"Level one",
		"Retro",
		{
			bpm: 150,
			root: 60,
			bars: 34,
			chords: ["0M", "9m", "5M", "7M"],
			kick: "x...x...x...x...",
			snare: "....x.......x...",
			hat: "x.x.x.x.x.x.x.x.",
			bass: { steps: "x.x.x.x.x.x.x.x.", shape: "triangle" },
			chord: { play: "arp", shape: "square", cutoff: 5000 },
			lead: { shape: "square", density: 0.6, seed: 5 },
		},
	],
	[
		"boss-fight",
		"Boss fight",
		"Retro",
		{
			bpm: 165,
			root: 52,
			bars: 38,
			chords: ["0m", "10M", "8M", "7M"],
			kick: "x.x...x.x.x...x.",
			snare: "....x.......x...",
			hat: "xxx.xxx.xxx.xxx.",
			bass: { steps: "x.xxx.xxx.xxx.xx", shape: "square" },
			chord: { play: "arp", shape: "square", cutoff: 4200 },
			lead: { shape: "square", density: 0.5, seed: 29 },
		},
	],
	[
		"disco-skin",
		"Disco skin",
		"Retro",
		{
			bpm: 118,
			root: 57,
			bars: 28,
			chords: ["0m7", "5M", "10M7", "3M7"],
			kick: FOUR,
			snare: "....x.......x...",
			hat: "x.xxx.xxx.xxx.xx",
			clap: true,
			bass: { steps: "x.x.x.x.x.x.x.x.", shape: "saw", octave: true },
			chord: { play: "strum", shape: "saw", cutoff: 2800 },
			pump: 0.2,
			room: 0.25,
		},
	],
];

export const LIBRARY_TRACKS: LibraryTrack[] = ROWS.map(
	([key, name, mood, style]) => ({ key, name, mood, style }),
);

const TAIL_SECONDS = 2;
const toHz = (note: number) => 440 * 2 ** ((note - 69) / 12);

export const getTrackSeconds = ({ style: { bpm, bars } }: LibraryTrack) =>
	(bars * 4 * 60) / bpm + TAIL_SECONDS;

function readChord(text: string): { root: number; notes: number[] } {
	const [, step, kind] = text.match(/^(\d+)(.*)$/) ?? ["", "0", "M"];
	const root = Number(step);
	const isMinor = kind.startsWith("m");
	const notes = [0, isMinor ? 3 : 4, 7];
	if (kind.endsWith("7")) notes.push(isMinor ? 10 : 11);
	return { root, notes: notes.map((note) => note + root) };
}

/** A held or struck note, through a filter that closes while it fades. */
function addNote({
	to: [left, right],
	at,
	length,
	hz,
	shape,
	gain,
	attack,
	ring,
	cutoff,
	pan = 0,
	detune = 0,
}: {
	to: Float32Array[];
	/** In seconds. */
	at: number;
	length: number;
	hz: number;
	shape: Shape;
	gain: number;
	attack: number;
	/** Seconds until it has mostly died away; 0 holds it. */
	ring: number;
	cutoff: number;
	pan?: number;
	detune?: number;
}): void {
	const release = Math.min(0.25, length * 0.3) + 0.02;
	const start = Math.round(at * LIBRARY_RATE);
	const count = Math.round((length + release) * LIBRARY_RATE);
	const steps = [hz * (1 + detune), hz * (1 - detune)].map(
		(pitch) => pitch / LIBRARY_RATE,
	);
	const phases = [0.1, 0.6];
	const voices = detune > 0 ? 2 : 1;
	const leftGain = gain * Math.cos(((pan + 1) * Math.PI) / 4);
	const rightGain = gain * Math.sin(((pan + 1) * Math.PI) / 4);
	let soft = 0;
	let softer = 0;
	for (let i = 0; i < count && start + i < left.length; i++) {
		const time = i / LIBRARY_RATE;
		let sample = 0;
		for (let voice = 0; voice < voices; voice++) {
			phases[voice] = (phases[voice] + steps[voice]) % 1;
			sample += getWave(shape, phases[voice], steps[voice]);
		}
		const fade = ring > 0 ? Math.exp((-4 * time) / ring) : 1;
		const open = Math.min(
			0.9,
			(6.28 * cutoff * (0.35 + 0.65 * fade)) / LIBRARY_RATE,
		);
		soft += (sample - soft) * open;
		softer += (soft - softer) * open;
		const volume =
			Math.min(1, time / attack) *
			fade *
			Math.min(1, Math.max(0, (length + release - time) / release));
		left[start + i] += softer * volume * leftGain;
		right[start + i] += softer * volume * rightGain;
	}
}

function addDrum({
	to: [left, right],
	at,
	kind,
	gain,
	random,
}: {
	to: Float32Array[];
	at: number;
	kind: "kick" | "snare" | "clap" | "hat";
	gain: number;
	random: () => number;
}): void {
	const start = Math.round(at * LIBRARY_RATE);
	const seconds = { kick: 0.32, snare: 0.2, clap: 0.24, hat: 0.06 }[kind];
	const count = Math.round(seconds * LIBRARY_RATE);
	let phase = 0;
	let last = 0;
	let low = 0;
	for (let i = 0; i < count && start + i < left.length; i++) {
		const time = i / LIBRARY_RATE;
		const hiss = random() * 2 - 1;
		let sample = 0;
		if (kind === "kick") {
			phase += (46 + 130 * Math.exp(-time * 38)) / LIBRARY_RATE;
			sample =
				Math.sin(2 * Math.PI * phase) * Math.exp(-time * 11) * 1.1 +
				hiss * 0.25 * Math.exp(-time * 400);
		} else if (kind === "snare") {
			phase += (185 + 60 * Math.exp(-time * 60)) / LIBRARY_RATE;
			low += (hiss - low) * 0.55;
			sample =
				low * 0.75 * Math.exp(-time * 20) +
				Math.sin(2 * Math.PI * phase) * 0.5 * Math.exp(-time * 28);
		} else if (kind === "clap") {
			low += (hiss - low) * 0.35;
			const bursts = time < 0.03 ? Math.exp(-((time * 100) % 1) * 4) : 1;
			sample = (hiss - low) * 0.5 * bursts * Math.exp(-time * 22);
		} else {
			// Only what changes fast is left: the top.
			sample = (hiss - last) * 0.3 * Math.exp(-time * 70);
			last = hiss;
		}
		const side = kind === "hat" ? 0.25 : 0;
		left[start + i] += sample * gain * (1 - side);
		right[start + i] += sample * gain * (1 + side);
	}
}

/** Which parts play in a bar, so it starts small, has a break and builds up. */
function getParts({ bar, bars }: { bar: number; bars: number }) {
	const intro = Math.max(2, Math.round(bars / 8 / 2) * 2);
	const middle = Math.round(bars / 2 / 2) * 2;
	const isIntro = bar < intro;
	const isBreak = bar >= middle && bar < middle + 2;
	return {
		drums: !isIntro && !isBreak,
		hats: bar >= intro / 2 && !isBreak,
		bass: !isIntro,
		lead: bar >= intro && bar < bars - 1,
	};
}

export async function makeTrack({
	track,
	pacer,
}: {
	track: LibraryTrack;
	pacer: Pacer;
}): Promise<Float32Array[]> {
	const { style } = track;
	const { bpm, bars, root, swing = 0, chord } = style;
	const step = 60 / bpm / 4;
	const length = Math.round(getTrackSeconds(track) * LIBRARY_RATE);
	const makeBus = () => [new Float32Array(length), new Float32Array(length)];
	const drums = makeBus();
	const music = makeBus();
	const low = makeBus();
	const random = makeRandom(99);
	const chords = style.chords.map(readChord);
	const timeOf = (bar: number, at: number) =>
		(bar * 16 + at + (at % 2 === 1 ? swing : 0)) * step;
	const kicks: number[] = [];

	const tune = style.lead ? writeTune({ style, chords }) : [];
	for (let bar = 0; bar < bars; bar++) {
		await pacer.rest();
		const parts = getParts({ bar, bars });
		const { root: chordRoot, notes } = chords[bar % chords.length];
		const isLast = bar === bars - 1;
		for (let at = 0; at < 16; at++) {
			const time = timeOf(bar, at);
			const hit = (steps: string | undefined) =>
				({ x: 1, o: 0.45 })[steps?.[at] ?? ""] ?? 0;
			if (isLast && at > 0) continue;
			if (parts.drums || isLast) {
				const kick = hit(style.kick);
				if (kick) {
					addDrum({
						to: drums,
						at: time,
						kind: "kick",
						gain: 0.95 * kick,
						random,
					});
					kicks.push(time);
				}
				const snare = hit(style.snare);
				if (snare) {
					addDrum({
						to: drums,
						at: time,
						kind: style.clap ? "clap" : "snare",
						gain: 0.6 * snare,
						random,
					});
				}
			}
			if (parts.hats && hit(style.hat)) {
				addDrum({
					to: drums,
					at: time,
					kind: "hat",
					gain: hit(style.hat) * (at % 4 === 2 ? 0.55 : 0.36),
					random,
				});
			}
			if (style.bass && (parts.bass || isLast) && hit(style.bass.steps)) {
				const next = style.bass.steps.slice(at + 1).search(/[xo]/);
				const gap = (next < 0 ? 16 - at : next + 1) * step;
				// Between 37 and 48: low, but small speakers still play some of it.
				const note = 36 + ((root + chordRoot) % 12);
				addNote({
					to: low,
					at: time,
					length: Math.min(gap * 0.9, 1.6),
					hz: toHz(note + (style.bass.octave && at % 4 === 2 ? 12 : 0)),
					shape: style.bass.shape,
					gain: style.bass.shape === "sine" ? 0.8 : 0.42,
					attack: 0.008,
					ring: 1.4,
					cutoff: style.bass.shape === "sine" ? 900 : 520,
				});
			}
		}
		playChord({ to: music, chord, notes, root, bar, timeOf, step, isLast });
		if (!parts.lead || !style.lead) continue;
		for (const { at, steps, note } of tune[bar % tune.length]) {
			addNote({
				to: music,
				at: timeOf(bar, at),
				length: steps * step * 0.85,
				hz: toHz(note),
				shape: style.lead.shape,
				gain:
					style.lead.shape === "sine" || style.lead.shape === "triangle"
						? 0.3
						: 0.15,
				attack: 0.012,
				ring: 1.1,
				cutoff: 3600,
				pan: 0.12,
				detune: style.lead.shape === "saw" ? 0.004 : 0,
			});
		}
	}

	if (style.pump)
		pumpDown({ channels: [...music, ...low], kicks, depth: style.pump });
	if (style.room) {
		await pacer.rest();
		addRoom({
			channels: music,
			seconds: 1 + style.room * 2.4,
			mix: style.room,
		});
	}
	if (style.crackle) {
		let click = 0;
		for (let i = 0; i < length; i++) {
			if (random() < 7 / LIBRARY_RATE) click = 0.05 + random() * 0.1;
			const sample = (random() * 2 - 1) * (0.004 + click);
			click *= 0.98;
			music[0][i] += sample;
			music[1][i] += sample;
		}
	}
	for (const data of music) {
		// Leaves the bottom to the bass and the kick.
		applyFilters({
			data,
			sampleRate: LIBRARY_RATE,
			filters: [{ type: "highpass", hz: 130 }],
		});
	}
	const output = music.map((data, side) =>
		data.map((sample, i) =>
			Math.tanh(
				(sample * 0.9 + low[side][i] * 0.7 + drums[side][i] * 0.75) * 1.15,
			),
		),
	);
	const fade = Math.round(TAIL_SECONDS * LIBRARY_RATE);
	for (const data of output) {
		for (let i = 0; i < fade; i++) data[length - 1 - i] *= (i / fade) ** 0.5;
	}
	fillUp({ channels: output });
	return output;
}

function playChord({
	to,
	chord: { play, shape, cutoff },
	notes,
	root,
	bar,
	timeOf,
	step,
	isLast,
}: {
	to: Float32Array[];
	chord: Style["chord"];
	notes: number[];
	root: number;
	bar: number;
	timeOf: (bar: number, at: number) => number;
	step: number;
	isLast: boolean;
}): void {
	// Folded into one octave, so the hand hardly moves between chords.
	const played = notes
		.map((note) => 55 + ((((root + note - 55) % 12) + 12) % 12))
		.sort((a, b) => a - b);
	const softness = shape === "sine" || shape === "triangle" ? 1 : 0.5;
	const add = (
		at: number,
		steps: number,
		note: number,
		gain: number,
		attack: number,
		ring: number,
		n: number,
	) =>
		addNote({
			to,
			at: timeOf(bar, at) + (play === "strum" ? n * 0.012 : 0),
			length: steps * step,
			hz: toHz(note),
			shape,
			gain: gain * softness,
			attack,
			ring,
			cutoff,
			pan: (n - 1) * 0.35,
			detune: shape === "saw" ? 0.005 : 0,
		});
	const all = (
		at: number,
		steps: number,
		gain: number,
		attack: number,
		ring: number,
	) => {
		for (const [n, note] of played.entries()) {
			add(at, steps, note, gain, attack, ring, n);
		}
	};
	if (isLast) {
		all(0, 14, 0.3, play === "pad" ? 0.2 : 0.01, play === "pad" ? 0 : 2.5);
		return;
	}
	switch (play) {
		case "pad":
			all(0, 15, 0.24, 0.35, 0);
			break;
		case "keys":
			all(0, 9, 0.3, 0.008, 1.8);
			all(bar % 2 ? 10 : 11, 4, 0.2, 0.008, 1.2);
			break;
		case "stab":
			for (const at of bar % 2 ? [0, 3, 6, 10] : [0, 3, 6, 10, 12]) {
				all(at, 1.6, 0.28, 0.005, 0.35);
			}
			break;
		case "strum":
			for (const at of [0, 4, 6, 10, 12, 14]) {
				all(at, 2.5, at === 0 ? 0.26 : 0.17, 0.004, 0.6);
			}
			break;
		case "pluck":
			for (const [n, at] of [0, 3, 6, 8, 11, 14].entries()) {
				add(
					at,
					2,
					played[n % played.length] + (n > 2 ? 12 : 0),
					0.42,
					0.004,
					0.7,
					n % 3,
				);
			}
			break;
		case "arp":
			for (let at = 0; at < 16; at += 2) {
				const n = (at / 2) % (played.length * 2);
				add(
					at,
					2,
					played[n % played.length] + (n >= played.length ? 12 : 0),
					0.36,
					0.004,
					0.5,
					n % 3,
				);
			}
			break;
	}
}

/** Four bars of melody that repeat: chord notes on the beat, steps between. */
function writeTune({
	style: { root, lead },
	chords,
}: {
	style: Style;
	chords: ReturnType<typeof readChord>[];
}): { at: number; steps: number; note: number }[][] {
	if (!lead) return [];
	const random = makeRandom(lead.seed * 7919);
	const home = chords[0].notes;
	const isMinor = home[1] - home[0] === 3;
	const scale = isMinor ? [0, 3, 5, 7, 10] : [0, 2, 4, 7, 9];
	let place = 72;
	const write = (notes: number[]) => {
		const bar: { at: number; steps: number; note: number }[] = [];
		for (let at = 0; at < 16; at += 2) {
			const isStrong = at % 4 === 0;
			if (random() > lead.density * (isStrong ? 1.5 : 0.8)) continue;
			const allowed = isStrong ? notes : scale;
			const target = place + (random() - 0.5) * 9;
			let best = target;
			let distance = Infinity;
			for (let note = 66; note <= 86; note++) {
				const pitch = (((note - root) % 12) + 12) % 12;
				if (!allowed.some((step) => step % 12 === pitch)) continue;
				if (Math.abs(note - target) < distance) {
					distance = Math.abs(note - target);
					best = note;
				}
			}
			place = best;
			bar.push({ at, steps: 2, note: best });
		}
		// Held until the next one, but not over half a bar.
		for (const [n, played] of bar.entries()) {
			played.steps = Math.min(8, (bar[n + 1]?.at ?? 16) - played.at);
		}
		return bar;
	};
	const theme = chords.map(({ notes }) => write(notes));
	const answer = [
		...theme.slice(0, -1),
		write(chords[chords.length - 1].notes),
	];
	return [...theme, ...answer];
}

/** Ducks everything else under the kick, like dance music does. */
function pumpDown({
	channels,
	kicks,
	depth,
}: {
	channels: Float32Array[];
	kicks: number[];
	depth: number;
}): void {
	const length = Math.round(0.28 * LIBRARY_RATE);
	for (const kick of kicks) {
		const start = Math.round(kick * LIBRARY_RATE);
		for (let i = 0; i < length; i++) {
			const gain = 1 - depth * (1 - i / length) ** 1.5 * Math.min(1, i / 200);
			for (const data of channels) {
				if (start + i < data.length) data[start + i] *= gain;
			}
		}
	}
}
