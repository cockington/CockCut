import type { Pacer } from "./pacer";

/** The fast Fourier transform of complex numbers, in place. */
export class Fft {
	private readonly cos: Float32Array;
	private readonly sin: Float32Array;
	private readonly reversed: Uint32Array;

	constructor(readonly size: number) {
		this.cos = Float32Array.from({ length: size / 2 }, (_, i) =>
			Math.cos((2 * Math.PI * i) / size),
		);
		this.sin = Float32Array.from({ length: size / 2 }, (_, i) =>
			Math.sin((2 * Math.PI * i) / size),
		);
		const bits = Math.log2(size);
		this.reversed = new Uint32Array(size);
		for (let i = 0; i < size; i++) {
			this.reversed[i] = (this.reversed[i >> 1] >> 1) | ((i & 1) << (bits - 1));
		}
	}

	forward(re: Float32Array, im: Float32Array): void {
		const { size, cos, sin, reversed } = this;
		for (let i = 0; i < size; i++) {
			const j = reversed[i];
			if (j <= i) continue;
			const r = re[i];
			const m = im[i];
			re[i] = re[j];
			im[i] = im[j];
			re[j] = r;
			im[j] = m;
		}
		for (let half = 1; half < size; half *= 2) {
			const step = size / (half * 2);
			for (let start = 0; start < size; start += half * 2) {
				for (let k = 0, turn = 0; k < half; k++, turn += step) {
					const a = start + k;
					const b = a + half;
					const c = cos[turn];
					const s = sin[turn];
					const r = re[b] * c + im[b] * s;
					const m = im[b] * c - re[b] * s;
					re[b] = re[a] - r;
					im[b] = im[a] - m;
					re[a] += r;
					im[a] += m;
				}
			}
		}
	}

	inverse(re: Float32Array, im: Float32Array): void {
		// Swapping the two parts before and after turns it around.
		this.forward(im, re);
		const scale = 1 / this.size;
		for (let i = 0; i < this.size; i++) {
			re[i] *= scale;
			im[i] *= scale;
		}
	}
}

export type SpectrumFrame = (args: {
	re: Float32Array;
	im: Float32Array;
	index: number;
}) => void;

/**
 * Takes a sound apart into overlapping frames of frequencies, lets `onFrame`
 * change them, and puts it back together. Two channels travel as the real and
 * the imaginary part of one signal, so a real and symmetric gain works on both.
 */
export async function processSpectrum({
	channels,
	size,
	hop = size / 4,
	onFrame,
	isReadOnly = false,
	pacer,
}: {
	channels: Float32Array[];
	size: number;
	hop?: number;
	onFrame: SpectrumFrame;
	/** Only looks, and returns nothing. */
	isReadOnly?: boolean;
	pacer: Pacer;
}): Promise<Float32Array<ArrayBuffer>[]> {
	const fft = new Fft(size);
	const [left, right] = channels;
	const { length } = left;
	const window = Float32Array.from({ length: size }, (_, i) =>
		Math.sin((Math.PI * (i + 0.5)) / size),
	);
	const output = isReadOnly ? [] : channels.map(() => new Float32Array(length));
	const weight = new Float32Array(isReadOnly ? 0 : length);
	const re = new Float32Array(size);
	const im = new Float32Array(size);
	let index = 0;
	for (let start = hop - size; start < length; start += hop, index++) {
		if (pacer.isDue()) await pacer.rest();
		for (let i = 0; i < size; i++) {
			const at = start + i;
			const isInside = at >= 0 && at < length;
			re[i] = isInside ? left[at] * window[i] : 0;
			im[i] = isInside && right ? right[at] * window[i] : 0;
		}
		fft.forward(re, im);
		onFrame({ re, im, index });
		if (isReadOnly) continue;
		fft.inverse(re, im);
		const end = Math.min(size, length - start);
		for (let i = Math.max(0, -start); i < end; i++) {
			const at = start + i;
			output[0][at] += re[i] * window[i];
			if (right) output[1][at] += im[i] * window[i];
			weight[at] += window[i] * window[i];
		}
	}
	for (const channel of output) {
		for (let i = 0; i < length; i++) {
			if (weight[i] > 1e-6) channel[i] /= weight[i];
		}
	}
	return output;
}
