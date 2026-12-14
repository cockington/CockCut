import { stretchAlong } from "@/retime/follow-curve";
import { applyFilters, type FilterSpec } from "./filters";
import type { Pacer } from "./pacer";
import { processSpectrum } from "./spectrum";

/** The pieces voice effects are made of. */
export type Block =
	/** Higher or lower. `size` is how big the speaker sounds; left out, it follows. */
	| { type: "pitch"; semitones: number; size?: number }
	/** The sound together with copies at other pitches. */
	| { type: "harmony"; semitones: number[]; mix: number }
	/** A fixed note in place of the melody of the voice. */
	| { type: "robot"; hz: number }
	| { type: "whisper" }
	| { type: "filter"; filters: FilterSpec[] }
	/** Multiplies by a tone: metallic and inhuman. */
	| { type: "ring"; hz: number; mix: number }
	| { type: "drive"; gain: number }
	/** Fewer steps and fewer samples, like an old game. */
	| { type: "crush"; bits: number; hz: number }
	| { type: "echo"; seconds: number; feedback: number; mix: number }
	| { type: "reverb"; seconds: number; mix: number; damp?: number }
	| { type: "chorus"; rate: number; depth: number; mix: number }
	| { type: "flanger"; rate: number; depth: number; feedback: number }
	/** The pitch swings, `depth` in milliseconds. */
	| { type: "wobble"; rate: number; depth: number }
	/** The volume swings. */
	| { type: "tremolo"; rate: number; depth: number; isSquare?: boolean }
	/** Goes around the head. */
	| { type: "orbit"; rate: number }
	| { type: "noise"; kind: "hiss" | "crackle" | "hum"; level: number };

interface BlockArgs {
	channels: Float32Array[];
	sampleRate: number;
	/** 0 to 1. */
	amount: number;
	pacer: Pacer;
}

type Channel = Float32Array;

/** The same "random" sound every time, so the preview and the export match. */
export function makeRandom(seed: number): () => number {
	let state = seed >>> 0 || 1;
	return () => {
		state ^= state << 13;
		state ^= state >>> 17;
		state ^= state << 5;
		state >>>= 0;
		return state / 0xffffffff;
	};
}

function readAt(data: Channel, at: number): number {
	const lower = Math.floor(at);
	if (lower < 0 || lower + 1 >= data.length) return 0;
	return data[lower] + (data[lower + 1] - data[lower]) * (at - lower);
}

const mixIn = ({
	dry,
	wet,
	mix,
}: {
	dry: Channel;
	wet: Channel;
	mix: number;
}) => dry.map((sample, i) => sample * (1 - mix) + wet[i] * mix);

/** Moves the pitch, and with `size` the shape of the mouth separately. */
export async function shiftPitch({
	channels,
	sampleRate,
	semitones,
	size,
	pacer,
}: Omit<BlockArgs, "amount"> & {
	semitones: number;
	size?: number;
}): Promise<Float32Array[]> {
	const ratio = 2 ** (semitones / 12);
	const { length } = channels[0];
	let output = channels;
	if (Math.abs(semitones) > 0.01) {
		const stretched = await stretchAlong({
			channels,
			sampleRate,
			length: Math.ceil(length * ratio) + 2,
			targetRate: sampleRate,
			getSourceTime: (time) => time / ratio,
		});
		if (ratio > 1) {
			// What would end up above the range folds back as noise.
			for (const data of stretched) {
				const hz = (sampleRate * 0.46) / ratio;
				applyFilters({
					data,
					sampleRate,
					filters: [
						{ type: "lowpass", hz, q: 0.54 },
						{ type: "lowpass", hz, q: 1.31 },
					],
				});
			}
		}
		output = stretched.map((data) => {
			const moved = new Float32Array(length);
			for (let i = 0; i < length; i++) moved[i] = readAt(data, i * ratio);
			return moved;
		});
	}
	if (size === undefined) return output;
	// The shape moved along with the pitch; this is how far it has to go back.
	const correction = ratio / size;
	if (Math.abs(correction - 1) < 0.01) return output;
	return moveFormants({ channels: output, sampleRate, correction, pacer });
}

async function moveFormants({
	channels,
	sampleRate,
	correction,
	pacer,
}: Omit<BlockArgs, "amount"> & { correction: number }) {
	const size = 2048;
	const half = size / 2;
	const reach = Math.round((260 * size) / sampleRate);
	const sums = new Float64Array(half + 2);
	const shape = new Float32Array(half + 1);
	return processSpectrum({
		channels,
		size,
		pacer,
		onFrame: ({ re, im }) => {
			for (let bin = 0; bin <= half; bin++) {
				const mirror = (size - bin) % size;
				sums[bin + 1] =
					sums[bin] +
					re[bin] ** 2 +
					im[bin] ** 2 +
					re[mirror] ** 2 +
					im[mirror] ** 2;
			}
			for (let bin = 0; bin <= half; bin++) {
				const from = Math.max(0, bin - reach);
				const to = Math.min(half, bin + reach);
				shape[bin] = Math.sqrt((sums[to + 1] - sums[from]) / (to - from + 1));
			}
			for (let bin = 0; bin <= half; bin++) {
				const wanted = readAt(shape, Math.min(half - 1, bin * correction));
				const gain = Math.min(
					12,
					Math.max(0.03, (wanted + 1e-7) / (shape[bin] + 1e-7)),
				);
				re[bin] *= gain;
				im[bin] *= gain;
				const mirror = (size - bin) % size;
				if (mirror !== bin) {
					re[mirror] *= gain;
					im[mirror] *= gain;
				}
			}
		},
	});
}

/** Keeps how strong every frequency is, and replaces where its waves are. */
async function replacePhase({
	channels,
	size,
	hop,
	getPhase,
	pacer,
}: {
	channels: Float32Array[];
	size: number;
	hop: number;
	getPhase: (bin: number) => number;
	pacer: Pacer;
}): Promise<Float32Array[]> {
	const output: Float32Array[] = [];
	for (const channel of channels) {
		const [done] = await processSpectrum({
			channels: [channel],
			size,
			hop,
			pacer,
			onFrame: ({ re, im }) => {
				for (let bin = 0; bin <= size / 2; bin++) {
					const strength = Math.hypot(re[bin], im[bin]);
					const isEdge = bin === 0 || bin === size / 2;
					const phase = getPhase(bin);
					re[bin] = strength * Math.cos(phase);
					im[bin] = isEdge ? 0 : strength * Math.sin(phase);
					if (!isEdge) {
						re[size - bin] = re[bin];
						im[size - bin] = -im[bin];
					}
				}
			},
		});
		output.push(done);
	}
	return output;
}

/** Reads a little behind, by a distance that keeps changing. */
function delayBy({
	data,
	getDelay,
}: {
	data: Channel;
	/** In samples. */
	getDelay: (index: number) => number;
}): Channel {
	const output = new Float32Array(data.length);
	for (let i = 0; i < data.length; i++) {
		output[i] = readAt(data, i - getDelay(i));
	}
	return output;
}

const COMBS = [1116, 1188, 1277, 1356, 1422, 1491, 1557, 1617];
const ALLPASSES = [556, 441, 341, 225];

/** Schroeder's room: combs for the tail, all-passes to blur it. */
export function addReverb({
	data,
	sampleRate,
	seconds,
	damp,
	spread,
}: {
	data: Channel;
	sampleRate: number;
	seconds: number;
	damp: number;
	/** Makes the two sides differ. */
	spread: number;
}): Channel {
	const scale = sampleRate / 44100;
	const wet = new Float32Array(data.length);
	for (const comb of COMBS) {
		const size = Math.round((comb + spread) * scale);
		const feedback = 10 ** ((-3 * size) / sampleRate / seconds);
		const line = new Float32Array(size);
		let at = 0;
		let soft = 0;
		for (let i = 0; i < data.length; i++) {
			const out = line[at];
			soft = out * (1 - damp) + soft * damp;
			line[at] = data[i] + soft * feedback;
			wet[i] += out;
			if (++at === size) at = 0;
		}
	}
	for (const pass of ALLPASSES) {
		const size = Math.round((pass + spread) * scale);
		const line = new Float32Array(size);
		let at = 0;
		for (let i = 0; i < data.length; i++) {
			const held = line[at];
			const input = wet[i];
			line[at] = input + held * 0.5;
			wet[i] = held - input;
			if (++at === size) at = 0;
		}
	}
	for (let i = 0; i < wet.length; i++) wet[i] *= 0.12;
	return wet;
}

const toStereo = (channels: Channel[]): Channel[] =>
	channels.length === 1 ? [channels[0], channels[0].slice()] : channels;

export async function runBlock({
	block,
	channels,
	sampleRate,
	amount,
	pacer,
}: BlockArgs & { block: Block }): Promise<Float32Array[]> {
	const turn = (2 * Math.PI) / sampleRate;
	switch (block.type) {
		case "pitch":
			return shiftPitch({
				channels,
				sampleRate,
				semitones: block.semitones * amount,
				size: block.size === undefined ? undefined : block.size ** amount,
				pacer,
			});
		case "harmony": {
			const mixed = channels.map((data) => data.slice());
			for (const semitones of block.semitones) {
				const copy = await shiftPitch({
					channels,
					sampleRate,
					semitones,
					size: 1,
					pacer,
				});
				for (const [channel, data] of copy.entries()) {
					for (let i = 0; i < data.length; i++) {
						mixed[channel][i] += data[i] * block.mix * amount;
					}
				}
			}
			return mixed;
		}
		case "robot": {
			const wet = await replacePhase({
				channels,
				size: 1024,
				hop: Math.round(sampleRate / block.hz),
				// All waves meet in the middle of the frame: one click per frame.
				getPhase: (bin) => (bin % 2 === 0 ? 0 : Math.PI),
				pacer,
			});
			return channels.map((dry, i) => mixIn({ dry, wet: wet[i], mix: amount }));
		}
		case "whisper": {
			const random = makeRandom(7);
			const wet = await replacePhase({
				channels,
				size: 1024,
				hop: 256,
				getPhase: () => random() * 2 * Math.PI,
				pacer,
			});
			return channels.map((dry, i) => mixIn({ dry, wet: wet[i], mix: amount }));
		}
		case "filter":
			return channels.map((dry) => {
				const wet = dry.slice();
				applyFilters({ data: wet, filters: block.filters, sampleRate });
				return mixIn({ dry, wet, mix: amount });
			});
		case "ring": {
			const mix = block.mix * amount;
			return channels.map((dry) =>
				dry.map(
					(sample, i) =>
						sample * (1 - mix) +
						sample * mix * 1.4 * Math.sin(i * turn * block.hz),
				),
			);
		}
		case "drive": {
			// Relative to the sound itself, so a quiet recording breaks up too.
			const peak = channels.reduce(
				(top, data) => data.reduce((max, x) => Math.max(max, Math.abs(x)), top),
				1e-4,
			);
			const gain = 1 + (block.gain - 1) * amount;
			const scale = peak / Math.tanh(gain);
			return channels.map((dry) =>
				dry.map((sample) => Math.tanh((sample / peak) * gain) * scale),
			);
		}
		case "crush": {
			const steps = 2 ** (block.bits + (14 - block.bits) * (1 - amount));
			const hz = block.hz + (sampleRate - block.hz) * (1 - amount) ** 2;
			const advance = hz / sampleRate;
			return channels.map((dry) => {
				let phase = 1;
				let held = 0;
				return dry.map((sample) => {
					phase += advance;
					if (phase >= 1) {
						phase -= 1;
						held = Math.round(sample * steps) / steps;
					}
					return held;
				});
			});
		}
		case "echo": {
			const gap = Math.max(1, Math.round(block.seconds * sampleRate));
			const mix = block.mix * amount;
			return channels.map((dry) => {
				const line = new Float32Array(dry.length);
				const output = new Float32Array(dry.length);
				for (let i = 0; i < dry.length; i++) {
					const back = i >= gap ? line[i - gap] : 0;
					line[i] = dry[i] + back * block.feedback;
					output[i] = dry[i] + back * mix;
				}
				return output;
			});
		}
		case "reverb": {
			const mix = block.mix * amount;
			return toStereo(channels).map((dry, side) => {
				const wet = addReverb({
					data: dry,
					sampleRate,
					seconds: block.seconds,
					damp: block.damp ?? 0.3,
					spread: side * 23,
				});
				return dry.map((sample, i) => sample * (1 - mix * 0.6) + wet[i] * mix);
			});
		}
		case "chorus":
			return toStereo(channels).map((dry, side) => {
				const mix = block.mix * amount;
				const voices = [0, 1, 2].map((voice) =>
					delayBy({
						data: dry,
						getDelay: (i) =>
							(sampleRate / 1000) *
							(14 +
								voice * 7 +
								block.depth *
									(1 +
										Math.sin(
											i * turn * block.rate * (1 + voice * 0.17) +
												voice * 2.1 +
												side * 1.5,
										))),
					}),
				);
				return dry.map(
					(sample, i) =>
						sample + (voices[0][i] + voices[1][i] + voices[2][i]) * mix * 0.6,
				);
			});
		case "flanger":
			return channels.map((dry) => {
				const line = new Float32Array(dry.length);
				const output = new Float32Array(dry.length);
				for (let i = 0; i < dry.length; i++) {
					const delay =
						(sampleRate / 1000) *
						(0.6 + block.depth * (1 + Math.sin(i * turn * block.rate)));
					const back = readAt(line, i - Math.max(2, delay));
					line[i] = dry[i] + back * block.feedback * amount;
					output[i] = dry[i] + back * amount;
				}
				return output;
			});
		case "wobble": {
			const depth = (sampleRate / 1000) * block.depth * amount;
			return channels.map((data) =>
				delayBy({
					data,
					getDelay: (i) =>
						depth * (1 - Math.cos(i * turn * block.rate)) * 0.5 +
						depth * 0.2 * (1 - Math.cos(i * turn * block.rate * 2.7)),
				}),
			);
		}
		case "tremolo": {
			const depth = block.depth * amount;
			return channels.map((dry) => {
				let soft = 1;
				return dry.map((sample, i) => {
					const wave = Math.sin(i * turn * block.rate);
					const now = block.isSquare ? (wave > 0 ? 1 : 0) : (wave + 1) / 2;
					// Softened, or every step would click.
					soft += (now - soft) * Math.min(1, 400 / sampleRate);
					return sample * (1 - depth + depth * soft);
				});
			});
		}
		case "orbit": {
			const [left, right] = toStereo(channels);
			const outLeft = new Float32Array(left.length);
			const outRight = new Float32Array(left.length);
			for (let i = 0; i < left.length; i++) {
				const middle = (left[i] + right[i]) / 2;
				const pan = Math.sin(i * turn * block.rate) * amount;
				outLeft[i] = middle * Math.cos(((pan + 1) * Math.PI) / 4) * 1.3;
				outRight[i] = middle * Math.sin(((pan + 1) * Math.PI) / 4) * 1.3;
			}
			return [outLeft, outRight];
		}
		case "noise":
			return addNoise({ block, channels, sampleRate, amount });
	}
}

function addNoise({
	block: { kind, level },
	channels,
	sampleRate,
	amount,
}: Omit<BlockArgs, "pacer"> & { block: Extract<Block, { type: "noise" }> }) {
	const random = makeRandom(19);
	const { length } = channels[0];
	const noise = new Float32Array(length);
	const turn = (2 * Math.PI) / sampleRate;
	if (kind === "hum") {
		for (let i = 0; i < length; i++) {
			noise[i] =
				0.6 * Math.sin(i * turn * 50) +
				0.3 * Math.sin(i * turn * 150) +
				0.15 * Math.sin(i * turn * 250);
		}
	} else {
		let click = 0;
		for (let i = 0; i < length; i++) {
			const hiss = random() * 2 - 1;
			if (kind === "hiss") {
				noise[i] = hiss * 0.5;
			} else {
				if (random() < 9 / sampleRate) click = 0.5 + random() * 1.5;
				noise[i] = hiss * 0.07 + hiss * click;
				click *= 0.985;
			}
		}
		applyFilters({
			data: noise,
			sampleRate,
			filters: [
				{ type: "highpass", hz: kind === "hiss" ? 600 : 250 },
				{ type: "lowpass", hz: 7500 },
			],
		});
	}
	return channels.map((data) =>
		data.map((sample, i) => sample + noise[i] * level * amount),
	);
}
