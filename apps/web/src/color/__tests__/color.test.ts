import { describe, expect, test } from "bun:test";
import {
	FILTER_CATEGORIES,
	FILTERS,
	getFilter,
	searchFilters,
} from "../filters";
import { getGradeDetails, hasGrade } from "../grade";
import { bakeLut, buildGradeTransform, parseCubeFile } from "../lut";
import { buildCurve, type Rgb } from "../transform";
import type { Grade } from "../types";

const SAMPLES: Rgb[] = [
	[0, 0, 0],
	[1, 1, 1],
	[0.5, 0.5, 0.5],
	[0.8, 0.3, 0.1],
	[0.1, 0.6, 0.9],
];

function expectSameColors({ grade }: { grade: Grade }) {
	const transform = buildGradeTransform({ grade });
	for (const color of SAMPLES) {
		transform(color).forEach((value, channel) => {
			expect(value).toBeCloseTo(color[channel], 2);
		});
	}
}

function buildCube({ size, invert }: { size: number; invert: boolean }) {
	const lines = ['TITLE "Test"', `LUT_3D_SIZE ${size}`, "# a comment"];
	const read = (step: number) => {
		const value = step / (size - 1);
		return invert ? 1 - value : value;
	};
	for (let blue = 0; blue < size; blue++)
		for (let green = 0; green < size; green++)
			for (let red = 0; red < size; red++)
				lines.push([red, green, blue].map(read).join(" "));
	return lines.join("\r\n");
}

describe("grades", () => {
	test("an empty one leaves colors alone", () => {
		expectSameColors({ grade: {} });
		expectSameColors({ grade: { adjust: { contrast: 0, fade: 0 } } });
	});

	test("a filter at zero strength leaves colors alone", () => {
		expectSameColors({ grade: { filter: { type: "sepia", amount: 0 } } });
	});

	test("sliders move colors the way their name says", () => {
		const grey: Rgb = [0.5, 0.5, 0.5];
		const apply = (adjust: Grade["adjust"], color = grey) =>
			buildGradeTransform({ grade: { adjust } })(color);
		expect(apply({ exposure: 50 })[1]).toBeGreaterThan(0.5);
		expect(apply({ brightness: -50 })[1]).toBeLessThan(0.5);
		const [red, , blue] = apply({ temperature: 60 });
		expect(red).toBeGreaterThan(blue);
		const [first, second, third] = apply({ saturation: -100 }, [0.9, 0.2, 0.1]);
		expect(first).toBeCloseTo(second, 3);
		expect(second).toBeCloseTo(third, 3);
	});

	test("hasGrade only counts what changes the picture", () => {
		expect(hasGrade(undefined)).toBe(false);
		expect(
			hasGrade({
				adjust: { contrast: 0 },
				hsl: { red: { hue: 0, saturation: 0, lightness: 0 } },
				tones: { shadows: { hue: 200, amount: 0 } },
				curves: {
					rgb: [
						[0, 0],
						[1, 1],
					],
				},
				filter: { type: "sepia", amount: 0 },
			}),
		).toBe(false);
		expect(hasGrade({ adjust: { grain: 5 } })).toBe(true);
		expect(hasGrade({ curves: { red: [[0, 0.2]] } })).toBe(true);
	});

	test("a filter this build doesn't have changes nothing", () => {
		expectSameColors({ grade: { filter: { type: "nope", amount: 1 } } });
	});
});

describe("filters", () => {
	test("each has its own type and name, and changes the picture", () => {
		expect(new Set(FILTERS.map(({ type }) => type)).size).toBe(FILTERS.length);
		expect(new Set(FILTERS.map(({ name }) => name)).size).toBe(FILTERS.length);
		for (const { type } of FILTERS) {
			const grade: Grade = { filter: { type, amount: 1 } };
			const table = bakeLut({ grade, size: 5 });
			expect(table.every(Number.isFinite)).toBe(true);
			const original = bakeLut({ grade: {}, size: 5 });
			const moved = table.some(
				(value, index) => Math.abs(value - original[index]) > 0.01,
			);
			const { light, ...details } = getGradeDetails({ grade });
			expect(moved || Object.values(details).some(Boolean)).toBe(true);
		}
	});

	test("every category has some, and they can be searched", () => {
		for (const { id } of FILTER_CATEGORIES) {
			expect(FILTERS.some(({ category }) => category === id)).toBe(true);
		}
		expect(searchFilters({ query: "golden hour" })[0]?.type).toBe(
			"golden-hour",
		);
		expect(searchFilters({ query: "zzz" })).toHaveLength(0);
		expect(getFilter({ type: "golden-hour" })?.category).toBe("scenery");
	});
});

describe("curves", () => {
	test("pass through their points and never overshoot", () => {
		const curve = buildCurve({
			points: [
				[0, 0.1],
				[0.4, 0.8],
				[0.6, 0.8],
				[1, 1],
			],
		});
		expect(curve(0.4)).toBeCloseTo(0.8, 5);
		expect(curve(0.5)).toBeCloseTo(0.8, 5);
		for (let x = 0; x <= 1; x += 0.01) {
			expect(curve(x)).toBeGreaterThanOrEqual(0.1 - 1e-6);
			expect(curve(x)).toBeLessThanOrEqual(1 + 1e-6);
		}
	});
});

describe("LUT files", () => {
	test("one that changes nothing changes nothing", () => {
		const lut = parseCubeFile({
			text: buildCube({ size: 9, invert: false }),
			name: "Same",
		});
		expectSameColors({ grade: { lut } });
	});

	test("reads red as the fastest changing channel", () => {
		const lines = ["LUT_3D_SIZE 2"];
		for (let index = 0; index < 8; index++) lines.push(`${index & 1} 0 0`);
		const lut = parseCubeFile({ text: lines.join("\n"), name: "Red" });
		const [red, green] = buildGradeTransform({ grade: { lut } })([1, 1, 1]);
		expect(red).toBeCloseTo(1, 2);
		expect(green).toBeCloseTo(0, 2);
	});

	test("mixes by its strength", () => {
		const lut = parseCubeFile({
			text: buildCube({ size: 5, invert: true }),
			name: "Negative",
		});
		const read = (amount: number) =>
			buildGradeTransform({ grade: { lut: { ...lut, amount } } })([1, 1, 1])[0];
		expect(read(1)).toBeCloseTo(0, 2);
		expect(read(0.5)).toBeCloseTo(0.5, 2);
	});

	test("big and 1D ones are brought to a size that fits", () => {
		const big = parseCubeFile({
			text: buildCube({ size: 40, invert: false }),
			name: "Big",
		});
		expect(big.size).toBe(33);
		const flat = parseCubeFile({
			text: "LUT_1D_SIZE 2\n1 1 1\n0 0 0",
			name: "1D",
		});
		expect(buildGradeTransform({ grade: { lut: flat } })([0, 0, 0])[0]).toBe(1);
	});

	test("rejects files that are something else or cut short", () => {
		expect(() => parseCubeFile({ text: "hello", name: "x" })).toThrow();
		expect(() =>
			parseCubeFile({ text: "LUT_3D_SIZE 2\n0 0 0", name: "x" }),
		).toThrow();
	});
});
