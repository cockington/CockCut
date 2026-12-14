import { applyFilters } from "./filters";

/** What streaming sites play at, in LUFS. */
export const TARGET_LOUDNESS = -14;
const BLOCK_SECONDS = 0.4;
const STEP_SECONDS = 0.1;
const SILENCE = -70;
const MAX_LEVEL = 30;
/** How far over full the peaks may go: the limiter at the end catches them. */
const PEAK_ROOM = 4;

export const toDb = (power: number) => 10 * Math.log10(power + 1e-12);

/**
 * How loud a sound is to people, in LUFS (ITU-R BS.1770): silence and the
 * quiet parts don't count. Null when there's nothing to hear.
 */
export function measureLoudness({
	channels,
	sampleRate,
}: {
	channels: Float32Array[];
	sampleRate: number;
}): number | null {
	const step = Math.max(1, Math.round(STEP_SECONDS * sampleRate));
	const steps = Math.max(1, Math.floor(channels[0].length / step));
	const power = new Float64Array(steps);
	for (const channel of channels) {
		const data = channel.slice();
		applyFilters({
			data,
			sampleRate,
			filters: [
				{ type: "highshelf", hz: 1500, gain: 4 },
				{ type: "highpass", hz: 38, q: 0.5 },
			],
		});
		for (let i = 0; i < steps; i++) {
			let sum = 0;
			const end = Math.min(data.length, (i + 1) * step);
			for (let at = i * step; at < end; at++) sum += data[at] * data[at];
			power[i] += sum / step;
		}
	}
	// One channel is heard from both sides.
	const sides = channels.length === 1 ? 2 : 1;
	const perBlock = Math.min(steps, Math.round(BLOCK_SECONDS / STEP_SECONDS));
	const blocks: number[] = [];
	for (let i = 0; i + perBlock <= steps; i++) {
		let sum = 0;
		for (let j = 0; j < perBlock; j++) sum += power[i + j];
		blocks.push((sum / perBlock) * sides);
	}
	const getMean = (floor: number) => {
		const heard = blocks.filter((block) => toDb(block) - 0.691 > floor);
		return heard.length === 0
			? null
			: toDb(heard.reduce((sum, block) => sum + block, 0) / heard.length) -
					0.691;
	};
	const rough = getMean(SILENCE);
	return rough === null ? null : getMean(rough - 10);
}

export function getPeak({ channels }: { channels: Float32Array[] }): number {
	let peak = 0;
	for (const data of channels) {
		for (let i = 0; i < data.length; i++) {
			const size = Math.abs(data[i]);
			if (size > peak) peak = size;
		}
	}
	return peak;
}

/** The decibels that bring a sound to the common loudness. */
export function getLevel({
	channels,
	sampleRate,
}: {
	channels: Float32Array[];
	sampleRate: number;
}): number {
	const loudness = measureLoudness({ channels, sampleRate });
	if (loudness === null) return 0;
	const room = PEAK_ROOM - 2 * toDb(getPeak({ channels }));
	const level = Math.min(TARGET_LOUDNESS - loudness, room);
	return Number(Math.max(-MAX_LEVEL, Math.min(MAX_LEVEL, level)).toFixed(2));
}
