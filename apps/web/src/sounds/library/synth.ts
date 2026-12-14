import { addReverb, makeRandom } from "@/audio/blocks";
import { getPeak } from "@/audio/loudness";

export const LIBRARY_RATE = 44100;

export type Shape = "sine" | "triangle" | "saw" | "square" | "noise";

/** One part of a sound. Times are in seconds, pitches in hertz. */
export interface Layer {
	at?: number;
	for: number;
	shape: Shape;
	/** The pitch, or for noise the middle of what is heard. It slides to `to`. */
	from: number;
	to?: number;
	/** How narrow the noise is. */
	q?: number;
	gain?: number;
	attack?: number;
	/** How it ends: dies away, goes down evenly, grows until the end, or stays. */
	end?: "ring" | "line" | "grow" | "stay";
	/** Swings of the pitch: times a second, and how far as a share. */
	vibrato?: [rate: number, depth: number];
	/** A second wave that bends this one: its pitch as a multiple, and how much. */
	bend?: [ratio: number, amount: number];
	/** -1 is left, 1 is right. */
	pan?: [from: number, to: number];
	repeat?: {
		times: number;
		every: number;
		/** How irregular, in seconds. */
		jitter?: number;
		/** What each one changes compared to the one before. */
		pitch?: number;
		gain?: number;
	};
}

export interface SoundRecipe {
	seconds: number;
	layers: Layer[];
	room?: { seconds: number; mix: number };
	drive?: number;
}

/** Takes the corner off a jump in a wave, which would be heard as a whistle. */
function smoothJump(phase: number, step: number): number {
	if (phase < step) {
		const t = phase / step;
		return t + t - t * t - 1;
	}
	if (phase > 1 - step) {
		const t = (phase - 1) / step;
		return t * t + t + t + 1;
	}
	return 0;
}

export function getWave(shape: Shape, phase: number, step: number): number {
	switch (shape) {
		case "sine":
			return Math.sin(2 * Math.PI * phase);
		case "triangle":
			return 1 - 4 * Math.abs(phase - 0.5);
		case "saw":
			return 2 * phase - 1 - smoothJump(phase, step);
		default:
			return (
				(phase < 0.5 ? 1 : -1) +
				smoothJump(phase, step) -
				smoothJump((phase + 0.5) % 1, step)
			);
	}
}

function addLayer({
	layer,
	at,
	pitch,
	gain,
	output: [left, right],
	random,
}: {
	layer: Layer;
	at: number;
	pitch: number;
	gain: number;
	output: Float32Array[];
	random: () => number;
}): void {
	const { shape, attack = 0.004, end = "ring", q = 1, vibrato, bend } = layer;
	const start = Math.round(at * LIBRARY_RATE);
	const length = Math.round(layer.for * LIBRARY_RATE);
	const from = layer.from * pitch;
	const slide = (layer.to ?? layer.from) / layer.from;
	const [panFrom, panTo] = layer.pan ?? [0, 0];
	let phase = 0;
	let bendPhase = 0;
	let low = 0;
	let band = 0;
	for (let i = 0; i < length && start + i < left.length; i++) {
		const time = i / LIBRARY_RATE;
		const share = i / length;
		let hz = from * slide ** share;
		if (vibrato) {
			hz *= 1 + vibrato[1] * Math.sin(2 * Math.PI * vibrato[0] * time);
		}
		const step = Math.min(0.49, hz / LIBRARY_RATE);
		let sample: number;
		if (shape === "noise") {
			// A filter that stays steady while its pitch moves.
			const g = Math.tan(Math.PI * Math.min(0.45, step));
			const damping = 1 / q;
			const input = random() * 2 - 1;
			const high =
				(input - low - (damping + g) * band) / (1 + g * (g + damping));
			const middle = g * high + band;
			band = g * high + middle;
			const bottom = g * middle + low;
			low = g * middle + bottom;
			sample = middle * damping * 2;
		} else {
			phase = (phase + step) % 1;
			let shown = phase;
			if (bend) {
				bendPhase = (bendPhase + step * bend[0]) % 1;
				shown += bend[1] * Math.sin(2 * Math.PI * bendPhase);
				shown -= Math.floor(shown);
			}
			sample = getWave(shape, shown, step);
		}
		const rise = Math.min(1, time / attack);
		const left0 = length - i;
		const close = Math.min(1, left0 / (0.004 * LIBRARY_RATE));
		const fall =
			end === "ring"
				? Math.exp(-5.5 * share)
				: end === "line"
					? 1 - share
					: end === "grow"
						? share ** 2.2
						: 1;
		sample *= rise * fall * close * gain;
		const pan = ((panFrom + (panTo - panFrom) * share + 1) * Math.PI) / 4;
		left[start + i] += sample * Math.cos(pan) * Math.SQRT2;
		right[start + i] += sample * Math.sin(pan) * Math.SQRT2;
	}
}

/** Brings the loudest moment to just below full. */
export function fillUp({
	channels,
	peak = 0.89,
}: {
	channels: Float32Array[];
	peak?: number;
}): void {
	const gain = peak / Math.max(1e-6, getPeak({ channels }));
	for (const data of channels) {
		for (let i = 0; i < data.length; i++) data[i] *= gain;
	}
}

export function addRoom({
	channels,
	seconds,
	mix,
}: {
	channels: Float32Array[];
	seconds: number;
	mix: number;
}): void {
	for (const [side, data] of channels.entries()) {
		const wet = addReverb({
			data,
			sampleRate: LIBRARY_RATE,
			seconds,
			damp: 0.35,
			spread: side * 23,
		});
		for (let i = 0; i < data.length; i++) data[i] += wet[i] * mix;
	}
}

export function makeSound({
	seconds,
	layers,
	room,
	drive,
}: SoundRecipe): Float32Array[] {
	const length = Math.round(seconds * LIBRARY_RATE);
	const output = [new Float32Array(length), new Float32Array(length)];
	const random = makeRandom(1234);
	for (const layer of layers) {
		const {
			times = 1,
			every = 0,
			jitter = 0,
			pitch = 1,
			gain = 1,
		} = layer.repeat ?? {};
		for (let n = 0; n < times; n++) {
			addLayer({
				layer,
				at: Math.max(
					0,
					(layer.at ?? 0) + n * every + (random() - 0.5) * 2 * jitter,
				),
				pitch: pitch ** n * (jitter > 0 ? 0.92 + random() * 0.16 : 1),
				gain: (layer.gain ?? 0.5) * gain ** n,
				output,
				random,
			});
		}
	}
	if (drive) {
		for (const data of output) {
			for (let i = 0; i < data.length; i++)
				data[i] = Math.tanh(data[i] * drive);
		}
	}
	if (room) addRoom({ channels: output, ...room });
	fillUp({ channels: output });
	// The room may still sound at the end.
	const tail = Math.min(length, Math.round(0.05 * LIBRARY_RATE));
	for (const data of output) {
		for (let i = 0; i < tail; i++) data[length - 1 - i] *= i / tail;
	}
	return output;
}
