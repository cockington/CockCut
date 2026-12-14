import { getClipTimeAtSourceTime, getSourceSpanAtClipTime } from "@/retime";
import type { AudioElement, VideoElement } from "@/timeline";
import { type MediaTime, roundMediaTime } from "@/wasm";
import type { Pacer } from "./pacer";
import { processSpectrum } from "./spectrum";

const FRAME = 1024;
const HOP = 256;
/** Detail above this says nothing more about the beat. */
const WORK_RATE = 22050;
const MIN_BPM = 60;
const MAX_BPM = 200;
/** How strictly the beats keep their distance. */
const STEADINESS = 100;
const BAR = 4;

export interface FoundBeats {
	/** In seconds. */
	beats: number[];
	/** The first of every bar. */
	strong: number[];
	bpm: number;
}

/** How suddenly the sound gets louder, and how hard the bass hits. */
async function getOnsets({
	samples,
	sampleRate,
	pacer,
}: {
	samples: Float32Array;
	sampleRate: number;
	pacer: Pacer;
}): Promise<{ all: Float32Array; low: Float32Array; punch: number[] }> {
	const all: number[] = [];
	const bass: number[] = [];
	const punch: number[] = [];
	let bassBefore = 0;
	const before = new Float32Array(FRAME / 2);
	const bassEnd = Math.ceil((160 * FRAME) / sampleRate);
	await processSpectrum({
		channels: [samples],
		size: FRAME,
		hop: HOP,
		isReadOnly: true,
		pacer,
		onFrame: ({ re, im }) => {
			let rise = 0;
			let bassRise = 0;
			let bassNow = 0;
			for (let bin = 1; bin < FRAME / 2; bin++) {
				const strength = Math.hypot(re[bin], im[bin]);
				const now = Math.log1p(60 * strength);
				const change = Math.max(0, now - before[bin]);
				before[bin] = now;
				rise += change;
				if (bin <= bassEnd) {
					bassRise += change;
					bassNow += strength;
				}
			}
			all.push(rise);
			bass.push(bassRise);
			punch.push(Math.max(0, bassNow - bassBefore));
			bassBefore = bassNow;
		},
	});
	const low = flatten(bass);
	// Hats are over every frequency, but people tap along to the kick.
	const flat = flatten(all).map((value, i) => value + low[i] * 1.2);
	return { all: flat, low, punch };
}

/** Takes away the local average, so a loud chorus counts like a quiet verse. */
function flatten(values: number[]): Float32Array {
	const reach = 43;
	const sums = new Float64Array(values.length + 1);
	for (let i = 0; i < values.length; i++) sums[i + 1] = sums[i] + values[i];
	const flat = Float32Array.from(values, (value, i) => {
		const from = Math.max(0, i - reach);
		const to = Math.min(values.length, i + reach + 1);
		return Math.max(0, value - (sums[to] - sums[from]) / (to - from));
	});
	let power = 0;
	for (const value of flat) power += value * value;
	const size = Math.sqrt(power / Math.max(1, flat.length)) + 1e-9;
	return flat.map((value) => value / size);
}

/** The distance between beats, in frames, that repeats the best. */
function findPeriod({
	onsets,
	frameRate,
}: {
	onsets: Float32Array;
	frameRate: number;
}): number {
	const match = (lag: number) => {
		let sum = 0;
		for (let i = lag; i < onsets.length; i++)
			sum += onsets[i] * onsets[i - lag];
		return sum / (onsets.length - lag);
	};
	const shortest = Math.floor((60 * frameRate) / MAX_BPM);
	const longest = Math.min(
		Math.ceil((60 * frameRate) / MIN_BPM),
		Math.floor(onsets.length / 3),
	);
	const matches = new Map<number, number>();
	const at = (lag: number) => {
		const known = matches.get(lag);
		if (known !== undefined) return known;
		const value = lag < onsets.length ? match(lag) : 0;
		matches.set(lag, value);
		return value;
	};
	let best = shortest;
	let bestScore = -1;
	for (let lag = shortest; lag <= longest; lag++) {
		const bpm = (60 * frameRate) / lag;
		// People tap along at around 120.
		const taste = Math.exp(-0.5 * (Math.log2(bpm / 120) / 0.8) ** 2);
		// A beat also repeats after half, two and a bar; what only fits a catchy
		// rhythm of three doesn't.
		const near = (middle: number, reach: number) => {
			let most = 0;
			for (let i = -reach; i <= reach; i++)
				most = Math.max(most, at(middle + i));
			return most;
		};
		const score =
			(near(Math.round(lag / 2), 1) +
				at(lag) +
				0.6 * near(2 * lag, 1) +
				1.2 * near(BAR * lag, 2)) *
			taste;
		if (score > bestScore) {
			bestScore = score;
			best = lag;
		}
	}
	// Between two frames, from how the neighbours compare.
	const [left, middle, right] = [at(best - 1), at(best), at(best + 1)];
	const curve = left - 2 * middle + right;
	const offset = curve < 0 ? (0.5 * (left - right)) / curve : 0;
	return best + Math.max(-0.5, Math.min(0.5, offset));
}

/** Ellis's way: the chain of beats that are both strong and evenly spaced. */
function followBeats({
	onsets,
	period,
}: {
	onsets: Float32Array;
	period: number;
}): number[] {
	const count = onsets.length;
	const score = new Float32Array(count);
	const previous = new Int32Array(count).fill(-1);
	for (let i = 0; i < count; i++) {
		const from = Math.max(0, Math.round(i - period * 2));
		const to = Math.round(i - period / 2);
		let best = 0;
		for (let j = from; j <= to; j++) {
			const value = score[j] - STEADINESS * Math.log((i - j) / period) ** 2;
			if (value > best) {
				best = value;
				previous[i] = j;
			}
		}
		score[i] = onsets[i] + best;
	}
	let last = count - 1;
	for (let i = Math.max(0, count - Math.ceil(period)); i < count; i++) {
		if (score[i] > score[last]) last = i;
	}
	const beats: number[] = [];
	for (let i = last; i >= 0; i = previous[i]) beats.push(i);
	return beats.reverse();
}

/**
 * Puts the beats on an even grid when at least half of them already are. A
 * quiet intro can have a catchy off-beat, and only the rest of the song tells.
 */
function straighten({
	beats,
	period,
}: {
	beats: number[];
	period: number;
}): number[] {
	const reach = 3;
	const first = beats[0];
	const last = beats[beats.length - 1];
	const step = 1 / Math.max(1, (last - first) / period);
	let best = { count: 0, length: period, phase: 0 };
	for (let length = period * 0.98; length <= period * 1.02; length += step) {
		const size = Math.ceil(length);
		const found = new Uint16Array(size);
		for (const beat of beats)
			found[Math.min(size - 1, Math.floor((beat - first) % length))]++;
		for (let phase = 0; phase < size; phase++) {
			let count = 0;
			for (let i = -reach; i <= reach; i++)
				count += found[(phase + i + size) % size];
			if (count > best.count) best = { count, length, phase };
		}
	}
	if (best.count < beats.length * 0.5) return beats;

	// The straight line closest to those that fit.
	let { length } = best;
	let start = first + best.phase;
	for (let round = 0; round < 3; round++) {
		const fitting = beats
			.map((beat) => ({ beat, k: Math.round((beat - start) / length) }))
			.filter(
				({ beat, k }) => Math.abs(beat - start - k * length) <= reach + 1,
			);
		if (fitting.length < 3) return beats;
		const middleK = fitting.reduce((sum, { k }) => sum + k, 0) / fitting.length;
		const middle =
			fitting.reduce((sum, { beat }) => sum + beat, 0) / fitting.length;
		let above = 0;
		let below = 0;
		for (const { beat, k } of fitting) {
			above += (k - middleK) * (beat - middle);
			below += (k - middleK) ** 2;
		}
		if (below === 0) return beats;
		length = above / below;
		start = middle - middleK * length;
	}
	const from = Math.ceil((Math.max(0, first - length / 2) - start) / length);
	const to = Math.floor((last + length / 2 - start) / length);
	return Array.from(
		{ length: to - from + 1 },
		(_, i) => start + (from + i) * length,
	);
}

/** Trap and the like have more going on between the beats than on them. */
const OFF_BEAT_LIMIT = 0.9;

/**
 * Moves the beats by half a step when they are between the real ones: the
 * first beat of a bar has the hardest bass of all.
 */
function landOnBeat({
	beats,
	low,
}: {
	beats: number[];
	low: Float32Array;
}): number[] {
	const half = (beats[beats.length - 1] - beats[0]) / (beats.length - 1) / 2;
	const getHardest = (offset: number) => {
		// Two bars, as the tempo may be counted double.
		const sums = new Float32Array(BAR * 2);
		const counts = new Float32Array(BAR * 2);
		for (const [i, beat] of beats.entries()) {
			const middle = Math.round(beat + offset);
			let peak = 0;
			for (let at = middle - 3; at <= middle + 3; at++)
				peak = Math.max(peak, low[at] ?? 0);
			sums[i % sums.length] += peak;
			counts[i % sums.length]++;
		}
		return Math.max(...sums.map((sum, i) => sum / Math.max(1, counts[i])));
	};
	if (getHardest(0) >= getHardest(half) * OFF_BEAT_LIMIT) return beats;
	const moved = beats.map((beat) => beat + half);
	if (beats[0] - half >= 0) moved.unshift(beats[0] - half);
	return moved.filter((beat) => beat < low.length);
}

/** Finds the beat of music. Null when there isn't one to speak of. */
export async function findBeats({
	channels,
	sampleRate,
	pacer,
}: {
	channels: Float32Array[];
	sampleRate: number;
	pacer: Pacer;
}): Promise<FoundBeats | null> {
	const shrink = Math.max(1, Math.round(sampleRate / WORK_RATE));
	const rate = sampleRate / shrink;
	const samples = new Float32Array(Math.floor(channels[0].length / shrink));
	for (let i = 0; i < samples.length; i++) {
		let sum = 0;
		for (const data of channels) {
			for (let j = 0; j < shrink; j++) sum += data[i * shrink + j];
		}
		samples[i] = sum / shrink / channels.length;
	}
	const frameRate = rate / HOP;
	if (samples.length < rate * 2) return null;
	const { all, low, punch } = await getOnsets({
		samples,
		sampleRate: rate,
		pacer,
	});
	if (!all.some((value) => value > 0)) return null;
	const period = findPeriod({ onsets: all, frameRate });
	const followed = followBeats({ onsets: all, period });
	if (followed.length < 3) return null;
	const frames = landOnBeat({
		beats: straighten({ beats: followed, period }),
		low,
	});

	const strength = (frame: number) =>
		[-3, -2, -1, 0, 1, 2, 3].reduce(
			(sum, step) => sum + (punch[Math.round(frame) + step] ?? 0),
			0,
		);
	const phases = Array.from({ length: BAR }, (_, phase) => {
		const picked = frames.filter((_, i) => i % BAR === phase);
		return (
			picked.reduce((sum, frame) => sum + strength(frame), 0) /
			Math.max(1, picked.length)
		);
	});
	const first = phases.indexOf(Math.max(...phases));
	// A frame lights up when the sound is about to reach its middle.
	const toSeconds = (frame: number) =>
		Math.max(0, (frame * HOP + HOP - FRAME / 2 + HOP) / rate);
	return {
		beats: frames.map(toSeconds),
		strong: frames.filter((_, i) => i % BAR === first).map(toSeconds),
		bpm: (60 * frameRate) / period,
	};
}

/** Where a clip's beats are on the timeline, without those trimmed off. */
export function getBeatTimes({
	beats,
	startTime,
	duration,
	trimStart,
	retime,
}: Pick<
	AudioElement | VideoElement,
	"beats" | "startTime" | "duration" | "trimStart" | "retime"
>): MediaTime[] {
	if (!beats) return [];
	const span = getSourceSpanAtClipTime({ clipTime: duration, retime });
	return beats
		.filter((beat) => beat >= trimStart && beat <= trimStart + span)
		.map((beat) =>
			roundMediaTime({
				time:
					startTime +
					getClipTimeAtSourceTime({ sourceTime: beat - trimStart, retime }),
			}),
		);
}
