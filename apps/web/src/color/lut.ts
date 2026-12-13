import { getFilter } from "./filters";
import { buildColorTransform, type Rgb } from "./transform";
import type { CustomLut, Grade } from "./types";

/** Colours between the entries of the table are blended by the GPU. */
export const LUT_SIZE = 33;
/** Bigger files are reduced to this, which keeps projects small. */
const MAX_CUSTOM_LUT_SIZE = 33;
const MAX_CUBE_SIZE = 129;

type Lookup = (color: Rgb) => Rgb;

/** Blends the eight entries around a colour. Red changes fastest. */
function buildLookup({
	size,
	table,
}: {
	size: number;
	table: ArrayLike<number>;
}): Lookup {
	const last = size - 1;
	return (color) => {
		const position = color.map(
			(value) => Math.max(0, Math.min(1, value)) * last,
		);
		const low = position.map((value) => Math.min(last - 1, Math.floor(value)));
		const share = position.map((value, index) => value - low[index]);
		const result: Rgb = [0, 0, 0];
		for (let corner = 0; corner < 8; corner++) {
			const [r, g, b] = [corner & 1, (corner >> 1) & 1, corner >> 2];
			const weight =
				(r ? share[0] : 1 - share[0]) *
				(g ? share[1] : 1 - share[1]) *
				(b ? share[2] : 1 - share[2]);
			if (weight === 0) continue;
			const entry =
				(low[0] + r + (low[1] + g) * size + (low[2] + b) * size * size) * 3;
			for (let channel = 0; channel < 3; channel++)
				result[channel] += weight * table[entry + channel];
		}
		return result;
	};
}

function buildCustomLookup({ lut }: { lut: CustomLut }): Lookup {
	const bytes = Uint8Array.from(atob(lut.data), (char) => char.charCodeAt(0));
	const table = Float32Array.from(bytes, (byte) => byte / 255);
	return buildLookup({ size: lut.size, table });
}

function blend({ lookup, amount }: { lookup: Lookup; amount: number }): Lookup {
	return (color) => {
		const target = lookup(color);
		return [
			color[0] + (target[0] - color[0]) * amount,
			color[1] + (target[1] - color[1]) * amount,
			color[2] + (target[2] - color[2]) * amount,
		];
	};
}

/** All the colour work of a grade as one function: sliders, LUT, then filter. */
export function buildGradeTransform({ grade }: { grade: Grade }): Lookup {
	const steps: Lookup[] = [buildColorTransform({ recipe: grade })];
	const { lut, filter } = grade;
	if (lut) {
		steps.push(
			blend({ lookup: buildCustomLookup({ lut }), amount: lut.amount }),
		);
	}
	const recipe = filter && getFilter({ type: filter.type })?.recipe;
	if (recipe) {
		steps.push(
			blend({
				lookup: buildColorTransform({ recipe }),
				amount: filter.amount,
			}),
		);
	}
	return (color) => steps.reduce((current, step) => step(current), color);
}

/** The table the GPU reads, as RGBA. */
export function bakeLut({
	grade,
	size = LUT_SIZE,
}: {
	grade: Grade;
	size?: number;
}): Float32Array {
	const transform = buildGradeTransform({ grade });
	const table = new Float32Array(size ** 3 * 4);
	const last = size - 1;
	let offset = 0;
	for (let blue = 0; blue < size; blue++) {
		for (let green = 0; green < size; green++) {
			for (let red = 0; red < size; red++) {
				const color = transform([red / last, green / last, blue / last]);
				table[offset] = color[0];
				table[offset + 1] = color[1];
				table[offset + 2] = color[2];
				table[offset + 3] = 1;
				offset += 4;
			}
		}
	}
	return table;
}

/** Reads a .cube file. Throws an error made for the user to read if it can't. */
export function parseCubeFile({
	text,
	name,
}: {
	text: string;
	name: string;
}): CustomLut {
	let cubeSize = 0;
	let is1d = false;
	let min = [0, 0, 0];
	let max = [1, 1, 1];
	const values: number[] = [];
	for (const rawLine of text.split(/\r?\n/)) {
		const line = rawLine.trim();
		if (!line || line.startsWith("#")) continue;
		const parts = line.split(/\s+/);
		const numbers = parts.slice(1).map(Number);
		if (parts[0] === "LUT_3D_SIZE") {
			cubeSize = numbers[0];
		} else if (parts[0] === "LUT_1D_SIZE") {
			cubeSize = numbers[0];
			is1d = true;
		} else if (parts[0] === "DOMAIN_MIN") {
			min = numbers;
		} else if (parts[0] === "DOMAIN_MAX") {
			max = numbers;
		} else if (/^[-+.\d]/.test(line)) {
			values.push(...parts.slice(0, 3).map(Number));
		}
	}
	const isSizeValid =
		Number.isInteger(cubeSize) &&
		cubeSize >= 2 &&
		cubeSize <= (is1d ? 65536 : MAX_CUBE_SIZE);
	if (!isSizeValid) throw new Error("This isn't a .cube LUT file.");
	if (
		values.length !== (is1d ? cubeSize : cubeSize ** 3) * 3 ||
		values.some((value) => !Number.isFinite(value))
	) {
		throw new Error("This LUT file is incomplete or damaged.");
	}

	const lookup: Lookup = is1d
		? (color) =>
				color.map((value, channel) => {
					const position = value * (cubeSize - 1);
					const low = Math.min(cubeSize - 2, Math.floor(position));
					const start = values[low * 3 + channel];
					const end = values[(low + 1) * 3 + channel];
					return start + (end - start) * (position - low);
				}) as Rgb
		: buildLookup({ size: cubeSize, table: values });
	const size = is1d
		? MAX_CUSTOM_LUT_SIZE
		: Math.min(MAX_CUSTOM_LUT_SIZE, cubeSize);
	const last = size - 1;
	let data = "";
	for (let index = 0; index < size ** 3; index++) {
		const input = [
			index % size,
			Math.floor(index / size) % size,
			Math.floor(index / size ** 2),
		].map((step, channel) =>
			Math.max(
				0,
				Math.min(
					1,
					(step / last - min[channel]) / (max[channel] - min[channel]),
				),
			),
		) as Rgb;
		for (const value of lookup(input)) {
			data += String.fromCharCode(
				Math.round(Math.max(0, Math.min(1, value)) * 255),
			);
		}
	}
	return { name, size, data: btoa(data), amount: 1 };
}
