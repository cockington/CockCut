export type FilterType =
	"lowpass" | "highpass" | "bandpass" | "peak" | "lowshelf" | "highshelf";

export interface FilterSpec {
	type: FilterType;
	hz: number;
	/** Decibels, for the last three. */
	gain?: number;
	q?: number;
}

interface Coefficients {
	b0: number;
	b1: number;
	b2: number;
	a1: number;
	a2: number;
}

/** The well-known formulas of Robert Bristow-Johnson. */
export function getCoefficients({
	type,
	hz,
	gain = 0,
	q = Math.SQRT1_2,
	sampleRate,
}: FilterSpec & { sampleRate: number }): Coefficients {
	const turn = (2 * Math.PI * Math.min(hz, sampleRate * 0.49)) / sampleRate;
	const cos = Math.cos(turn);
	const alpha = Math.sin(turn) / (2 * q);
	const a = 10 ** (gain / 40);
	const slope = 2 * Math.sqrt(a) * alpha;
	const build = (b: number[], d: number[]): Coefficients => ({
		b0: b[0] / d[0],
		b1: b[1] / d[0],
		b2: b[2] / d[0],
		a1: d[1] / d[0],
		a2: d[2] / d[0],
	});
	const plain = [1 + alpha, -2 * cos, 1 - alpha];
	switch (type) {
		case "lowpass":
			return build([(1 - cos) / 2, 1 - cos, (1 - cos) / 2], plain);
		case "highpass":
			return build([(1 + cos) / 2, -1 - cos, (1 + cos) / 2], plain);
		case "bandpass":
			return build([alpha, 0, -alpha], plain);
		case "peak":
			return build(
				[1 + alpha * a, -2 * cos, 1 - alpha * a],
				[1 + alpha / a, -2 * cos, 1 - alpha / a],
			);
		case "lowshelf":
			return build(
				[
					a * (a + 1 - (a - 1) * cos + slope),
					2 * a * (a - 1 - (a + 1) * cos),
					a * (a + 1 - (a - 1) * cos - slope),
				],
				[
					a + 1 + (a - 1) * cos + slope,
					-2 * (a - 1 + (a + 1) * cos),
					a + 1 + (a - 1) * cos - slope,
				],
			);
		case "highshelf":
			return build(
				[
					a * (a + 1 + (a - 1) * cos + slope),
					-2 * a * (a - 1 + (a + 1) * cos),
					a * (a + 1 + (a - 1) * cos - slope),
				],
				[
					a + 1 - (a - 1) * cos + slope,
					2 * (a - 1 - (a + 1) * cos),
					a + 1 - (a - 1) * cos - slope,
				],
			);
	}
}

/** Runs filters over a channel, one after the other, in place. */
export function applyFilters({
	data,
	filters,
	sampleRate,
}: {
	data: Float32Array;
	filters: FilterSpec[];
	sampleRate: number;
}): void {
	for (const filter of filters) {
		const { b0, b1, b2, a1, a2 } = getCoefficients({ ...filter, sampleRate });
		let z1 = 0;
		let z2 = 0;
		for (let i = 0; i < data.length; i++) {
			const x = data[i];
			const y = b0 * x + z1;
			z1 = b1 * x - a1 * y + z2;
			z2 = b2 * x - a2 * y;
			data[i] = y;
		}
	}
}
