/** The same numbers give the same result, so exports match the preview. */
export function random(...seeds: number[]): number {
	let value = 0x9e3779b9;
	for (const seed of seeds) {
		value = Math.imul(value ^ (Math.round(seed * 1000) | 0), 0x85ebca6b);
		value ^= value >>> 13;
		value = Math.imul(value, 0xc2b2ae35);
		value ^= value >>> 16;
	}
	return (value >>> 0) / 4294967296;
}

/** Between -1 and 1. */
export const randomSigned = (...seeds: number[]): number =>
	random(...seeds) * 2 - 1;
