import { toDb } from "./loudness";

const FRAME_SECONDS = 0.05;
/** Quieter than the loud moments by this much isn't someone talking. */
const BELOW_LOUD_DB = 22;
const QUIETEST_DB = -48;
/** Shorter pauses don't bring the music back. */
const MIN_PAUSE_SECONDS = 0.8;
const MIN_SOUND_SECONDS = 0.12;

/** In seconds. */
export interface Stretch {
	start: number;
	end: number;
}

/** When there is something to hear in a sound. */
export function findActivity({
	channels,
	sampleRate,
}: {
	channels: Float32Array[];
	sampleRate: number;
}): Stretch[] {
	const frame = Math.max(1, Math.round(FRAME_SECONDS * sampleRate));
	const levels = Array.from(
		{ length: Math.ceil(channels[0].length / frame) },
		(_, index) => {
			let sum = 0;
			const start = index * frame;
			const end = Math.min(channels[0].length, start + frame);
			for (const data of channels) {
				for (let at = start; at < end; at++) sum += data[at] * data[at];
			}
			return toDb(sum / channels.length / (end - start));
		},
	);
	const loud = levels.toSorted((a, b) => a - b)[
		Math.floor(levels.length * 0.95)
	];
	const limit = Math.max(QUIETEST_DB, loud - BELOW_LOUD_DB);
	const found = levels.flatMap((level, index) =>
		level > limit
			? [{ start: index * FRAME_SECONDS, end: (index + 1) * FRAME_SECONDS }]
			: [],
	);
	return joinStretches(found).filter(
		({ start, end }) => end - start >= MIN_SOUND_SECONDS,
	);
}

/** Puts stretches in order, and those with only a short pause between as one. */
export function joinStretches(stretches: Stretch[]): Stretch[] {
	const joined: Stretch[] = [];
	for (const { start, end } of stretches.toSorted(
		(a, b) => a.start - b.start,
	)) {
		const last = joined.at(-1);
		if (last && start - last.end < MIN_PAUSE_SECONDS) {
			last.end = Math.max(last.end, end);
		} else {
			joined.push({ start, end });
		}
	}
	return joined;
}

/** The volume of music that makes room: down just before, up just after. */
export function planDucking({
	stretches,
	duration,
	volume,
	reduction,
	fade,
}: {
	/** When the others are heard, counted from the start of the music. */
	stretches: Stretch[];
	duration: number;
	/** Both in decibels. */
	volume: number;
	reduction: number;
	fade: number;
}): { time: number; volume: number }[] {
	const points: { time: number; volume: number }[] = [];
	const low = volume - reduction;
	const add = (time: number, level: number) => {
		const last = points.at(-1);
		if (last && time <= last.time) return;
		points.push({ time, volume: level });
	};
	for (const { start, end } of joinStretches(stretches)) {
		if (end <= 0 || start >= duration) continue;
		const down = start - fade;
		if (down <= 0) {
			add(0, start <= 0 ? low : volume);
		} else {
			add(down, volume);
		}
		if (start > 0) add(start, low);
		if (end < duration) {
			add(end, low);
			add(Math.min(duration, end + fade), volume);
		}
	}
	return points;
}
