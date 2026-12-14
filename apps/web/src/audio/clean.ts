import { applyFilters } from "./filters";
import { measureLoudness } from "./loudness";
import type { Pacer } from "./pacer";
import { processSpectrum } from "./spectrum";
import type { ChannelMode, KeptPart } from "./types";

const FRAME = 2048;
const MAX_NOISE_CUT_DB = 32;
/** Frames below this are digital silence, which says nothing about the noise. */
const SILENT_POWER = 1e-9;

export function pickChannels({
	channels,
	mode,
}: {
	channels: Float32Array[];
	mode: ChannelMode;
}): Float32Array[] {
	const [left, right] = channels;
	if (!right) return channels;
	switch (mode) {
		case "left":
			return [left];
		case "right":
			return [right];
		case "swap":
			return [right, left];
		case "mono":
			return [left.map((sample, i) => (sample + right[i]) / 2)];
	}
}

/** Two channels with the same sound are one, and half the work. */
export function joinEqualChannels(channels: Float32Array[]): Float32Array[] {
	const [left, right] = channels;
	if (!right) return channels;
	for (let i = 0; i < left.length; i++) {
		if (Math.abs(left[i] - right[i]) > 1e-4) return channels;
	}
	return [left];
}

/**
 * Turns down what sounds like the quietest moments, frequency by frequency:
 * hiss, hum, fans and wind that go on all the time.
 */
export async function reduceNoise({
	channels,
	amount,
	pacer,
}: {
	channels: Float32Array[];
	amount: number;
	pacer: Pacer;
}): Promise<Float32Array[]> {
	const bins = FRAME / 2 + 1;
	// The power of both channels together, for a bin of the packed pair.
	const getPower = (re: Float32Array, im: Float32Array, bin: number) => {
		const mirror = (FRAME - bin) % FRAME;
		return (
			(re[bin] ** 2 + im[bin] ** 2 + re[mirror] ** 2 + im[mirror] ** 2) / 2
		);
	};

	const totals: number[] = [];
	await processSpectrum({
		channels,
		size: FRAME,
		isReadOnly: true,
		pacer,
		onFrame: ({ re, im }) => {
			let total = 0;
			for (let bin = 1; bin < bins; bin++) total += getPower(re, im, bin);
			totals.push(total / FRAME);
		},
	});
	const heard = totals
		.filter((total) => total > SILENT_POWER)
		.sort((a, b) => a - b);
	if (heard.length === 0) return channels;
	const limit = heard[Math.floor(heard.length * 0.1)];

	const noise = new Float64Array(bins);
	const mean = new Float64Array(bins);
	let quietFrames = 0;
	await processSpectrum({
		channels,
		size: FRAME,
		isReadOnly: true,
		pacer,
		onFrame: ({ re, im, index }) => {
			const total = totals[index];
			if (total <= SILENT_POWER) return;
			const isQuiet = total <= limit;
			if (isQuiet) quietFrames++;
			for (let bin = 0; bin < bins; bin++) {
				const power = getPower(re, im, bin);
				mean[bin] += power;
				if (isQuiet) noise[bin] += power;
			}
		},
	});
	for (let bin = 0; bin < bins; bin++) {
		// Without a pause, the quietest moments hold some of the voice too.
		noise[bin] =
			Math.min(
				noise[bin] / Math.max(1, quietFrames),
				mean[bin] / heard.length / 1.5,
			) *
				1.6 +
			1e-12;
	}

	const floor = 10 ** ((-MAX_NOISE_CUT_DB * amount) / 20);
	const before = new Float32Array(bins);
	return processSpectrum({
		channels,
		size: FRAME,
		pacer,
		onFrame: ({ re, im }) => {
			for (let bin = 0; bin < bins; bin++) {
				const ratio = getPower(re, im, bin) / noise[bin];
				// Leaning on the last frame keeps single bins from twinkling.
				const clean = 0.97 * before[bin] + 0.03 * Math.max(0, ratio - 1);
				const gain = clean / (1 + clean);
				before[bin] = gain * gain * ratio;
				const kept = Math.max(floor, gain);
				re[bin] *= kept;
				im[bin] *= kept;
				const mirror = (FRAME - bin) % FRAME;
				if (mirror !== bin) {
					re[mirror] *= kept;
					im[mirror] *= kept;
				}
			}
		},
	});
}

/**
 * Songs usually have the voice in the middle, the same on both sides, and the
 * instruments spread out. This takes the middle of the voice's range, or
 * everything but that.
 */
export async function keepPart({
	channels,
	part,
	sampleRate,
	pacer,
}: {
	channels: Float32Array[];
	part: KeptPart;
	sampleRate: number;
	pacer: Pacer;
}): Promise<Float32Array[]> {
	if (joinEqualChannels(channels).length === 1) return channels;
	const size = FRAME * 2;
	const last = new Float32Array(size / 2 + 1);
	const getHz = (bin: number) => (bin * sampleRate) / size;
	const range = Float32Array.from({ length: size / 2 + 1 }, (_, bin) => {
		const hz = getHz(bin);
		return (
			Math.min(1, Math.max(0, (hz - 90) / 60)) *
			Math.min(1, Math.max(0, (14000 - hz) / 3000))
		);
	});
	return processSpectrum({
		channels,
		size,
		pacer,
		onFrame: ({ re, im }) => {
			for (let bin = 1; bin < size / 2; bin++) {
				const mirror = size - bin;
				const leftRe = (re[bin] + re[mirror]) / 2;
				const leftIm = (im[bin] - im[mirror]) / 2;
				const rightRe = (im[bin] + im[mirror]) / 2;
				const rightIm = (re[mirror] - re[bin]) / 2;
				const power =
					leftRe ** 2 + leftIm ** 2 + rightRe ** 2 + rightIm ** 2 + 1e-12;
				const alike = (2 * (leftRe * rightRe + leftIm * rightIm)) / power;
				const edge = Math.min(1, Math.max(0, (alike - 0.7) / 0.27));
				const now = edge * edge * (3 - 2 * edge) * range[bin];
				const share = now > last[bin] ? now : last[bin] * 0.5 + now * 0.5;
				last[bin] = share;
				const middleRe = ((leftRe + rightRe) / 2) * share;
				const middleIm = ((leftIm + rightIm) / 2) * share;
				const isVoice = part === "voice";
				const outLeftRe = isVoice ? middleRe : leftRe - middleRe;
				const outLeftIm = isVoice ? middleIm : leftIm - middleIm;
				const outRightRe = isVoice ? middleRe : rightRe - middleRe;
				const outRightIm = isVoice ? middleIm : rightIm - middleIm;
				re[bin] = outLeftRe - outRightIm;
				im[bin] = outLeftIm + outRightRe;
				re[mirror] = outLeftRe + outRightIm;
				im[mirror] = outRightRe - outLeftIm;
			}
			if (part === "voice") {
				re[0] = im[0] = re[size / 2] = im[size / 2] = 0;
			}
		},
	});
}

/** Brings quiet and loud words closer together, from where the sound sits. */
export function evenOut({
	channels,
	sampleRate,
	ratio,
}: {
	channels: Float32Array[];
	sampleRate: number;
	ratio: number;
}): void {
	const loudness = measureLoudness({ channels, sampleRate });
	if (loudness === null) return;
	const threshold = loudness - 4;
	const attack = Math.exp(-1 / (0.006 * sampleRate));
	const release = Math.exp(-1 / (0.14 * sampleRate));
	const smoothing = Math.exp(-1 / (0.01 * sampleRate));
	let power = 0;
	let reduction = 0;
	for (let i = 0; i < channels[0].length; i++) {
		let now = 0;
		for (const channel of channels) now = Math.max(now, channel[i] ** 2);
		power = power * smoothing + now * (1 - smoothing);
		const over = Math.max(0, 10 * Math.log10(power + 1e-12) - threshold);
		const wanted = over * (1 - 1 / ratio);
		const pace = wanted > reduction ? attack : release;
		reduction = reduction * pace + wanted * (1 - pace);
		const gain = 10 ** ((2 - reduction) / 20);
		for (const channel of channels) channel[i] *= gain;
	}
}

/** Makes speech clear: less rumble and boxiness, more presence, even words. */
export function enhanceVoice({
	channels,
	sampleRate,
	amount,
}: {
	channels: Float32Array[];
	sampleRate: number;
	amount: number;
}): Float32Array[] {
	const output = channels.map((channel) => channel.slice());
	for (const data of output) {
		applyFilters({
			data,
			sampleRate,
			filters: [
				{ type: "highpass", hz: 40 + 45 * amount },
				{ type: "peak", hz: 320, gain: -4 * amount, q: 0.9 },
				{ type: "peak", hz: 3600, gain: 5 * amount, q: 0.8 },
				{ type: "highshelf", hz: 9500, gain: 3.5 * amount },
			],
		});
	}
	evenOut({ channels: output, sampleRate, ratio: 1 + 2.5 * amount });
	return output;
}
