import type {
	Adjustments,
	ColorRecipe,
	CurvePoint,
	FilterRecipe,
	HslRange,
	HslShift,
	Tone,
	ToneTint,
} from "./types";

export type Rgb = [number, number, number];
/** Changes a colour in place: this runs tens of thousands of times per table. */
type Step = (color: Rgb) => void;

const HSL_CENTERS: [HslRange, number][] = [
	["red", 0],
	["orange", 30],
	["yellow", 60],
	["green", 120],
	["cyan", 180],
	["blue", 225],
	["purple", 270],
	["magenta", 315],
];

const clamp01 = (value: number) => Math.max(0, Math.min(1, value));
const luma = ([red, green, blue]: Rgb) =>
	red * 0.2126 + green * 0.7152 + blue * 0.0722;

/** From "#rrggbb" to three numbers from 0 to 1. */
export function parseHexColor({ color }: { color: string }): Rgb {
	const value = Number.parseInt(color.slice(1), 16);
	return [(value >> 16) / 255, ((value >> 8) & 255) / 255, (value & 255) / 255];
}

function rgbToHsl([red, green, blue]: Rgb): Rgb {
	const max = Math.max(red, green, blue);
	const min = Math.min(red, green, blue);
	const lightness = (max + min) / 2;
	const range = max - min;
	if (range < 1e-6) return [0, 0, lightness];
	const saturation = range / Math.max(1e-6, 1 - Math.abs(2 * lightness - 1));
	const sector =
		max === red
			? ((green - blue) / range + 6) % 6
			: max === green
				? (blue - red) / range + 2
				: (red - green) / range + 4;
	return [sector * 60, clamp01(saturation), lightness];
}

export function hslToRgb([hue, saturation, lightness]: Rgb): Rgb {
	const reach = saturation * Math.min(lightness, 1 - lightness);
	const channel = (offset: number) => {
		const position = (offset + hue / 30) % 12;
		return (
			lightness - reach * Math.max(-1, Math.min(position - 3, 9 - position, 1))
		);
	};
	return [channel(0), channel(8), channel(4)];
}

/** Draws a smooth line through the points that never overshoots them. */
export function buildCurve({
	points,
}: {
	points: CurvePoint[];
}): (value: number) => number {
	const count = points.length;
	if (count === 0) return (value) => value;
	if (count === 1) return () => points[0][1];
	const slopes = points
		.slice(1)
		.map(
			([x, y], index) =>
				(y - points[index][1]) / Math.max(1e-6, x - points[index][0]),
		);
	const tangents = points.map((_, index) => {
		if (index === 0) return slopes[0];
		if (index === count - 1) return slopes[count - 2];
		const [before, after] = [slopes[index - 1], slopes[index]];
		return before * after <= 0 ? 0 : (2 * before * after) / (before + after);
	});
	return (value) => {
		if (value <= points[0][0]) return points[0][1];
		if (value >= points[count - 1][0]) return points[count - 1][1];
		const index = points.findIndex(([x]) => x > value) - 1;
		const [[startX, startY], [endX, endY]] = [points[index], points[index + 1]];
		const width = endX - startX;
		const t = (value - startX) / width;
		const t2 = t * t;
		const t3 = t2 * t;
		return (
			(2 * t3 - 3 * t2 + 1) * startY +
			(t3 - 2 * t2 + t) * width * tangents[index] +
			(3 * t2 - 2 * t3) * endY +
			(t3 - t2) * width * tangents[index + 1]
		);
	};
}

function buildAdjustmentSteps({ adjust }: { adjust: Adjustments }): Step[] {
	const steps: Step[] = [];
	const read = (key: keyof Adjustments) => (adjust[key] ?? 0) / 100;

	const exposure = read("exposure");
	const temperature = read("temperature");
	const tint = read("tint");
	if (exposure || temperature || tint) {
		// Light adds up in linear values, so this is what a camera would do.
		const gains: Rgb = [
			(1 + temperature * 0.5) * (1 + tint * 0.2),
			1 + temperature * 0.03 - tint * 0.28,
			(1 - temperature * 0.6) * (1 + tint * 0.22),
		];
		const scale = 2 ** (exposure * 1.6) / luma(gains);
		const factors = gains.map((gain) => (gain * scale) ** (1 / 2.2));
		steps.push((color) => {
			for (let index = 0; index < 3; index++) color[index] *= factors[index];
		});
	}

	const brightness = read("brightness");
	if (brightness) {
		const power = 2 ** (-brightness * 0.9);
		steps.push((color) => {
			for (let index = 0; index < 3; index++)
				color[index] = Math.max(0, color[index]) ** power;
		});
	}

	const contrast = read("contrast");
	if (contrast) {
		const power = 1 + contrast * 0.9;
		const bend = (value: number) => {
			if (contrast < 0) return 0.5 + (value - 0.5) * (1 + contrast * 0.6);
			const inside = clamp01(value);
			return inside < 0.5
				? 0.5 * (2 * inside) ** power
				: 1 - 0.5 * (2 - 2 * inside) ** power;
		};
		steps.push((color) => {
			for (let index = 0; index < 3; index++) color[index] = bend(color[index]);
		});
	}

	const highlights = read("highlights");
	const shadows = read("shadows");
	const whites = read("whites");
	const blacks = read("blacks");
	if (highlights || shadows || whites || blacks) {
		steps.push((color) => {
			const light = clamp01(luma(color));
			const dark = 1 - light;
			const change =
				0.2 * shadows * 6.75 * light * dark * dark +
				0.2 * highlights * 6.75 * light * light * dark +
				0.2 * whites * light ** 4 +
				0.2 * blacks * dark ** 4;
			for (let index = 0; index < 3; index++) color[index] += change;
		});
	}

	const saturation = read("saturation");
	const vibrance = read("vibrance");
	if (saturation || vibrance) {
		steps.push((color) => {
			const light = luma(color);
			const range = Math.max(...color) - Math.min(...color);
			// Vibrance leaves alone what is already vivid, and most skin.
			const factor = Math.max(
				0,
				(1 + saturation * (saturation > 0 ? 1.2 : 1)) *
					(1 + vibrance * (1 - clamp01(range * 1.4))),
			);
			for (let index = 0; index < 3; index++)
				color[index] = light + (color[index] - light) * factor;
		});
	}
	return steps;
}

function buildHslStep({
	hsl,
}: {
	hsl: Partial<Record<HslRange, HslShift>>;
}): Step {
	const shifts = HSL_CENTERS.map(
		([range]) => hsl[range] ?? { hue: 0, saturation: 0, lightness: 0 },
	);
	return (color) => {
		const [hue, saturation, lightness] = rgbToHsl([
			clamp01(color[0]),
			clamp01(color[1]),
			clamp01(color[2]),
		]);
		if (saturation < 0.01) return;
		let index = HSL_CENTERS.length - 1;
		while (HSL_CENTERS[index][1] > hue) index--;
		const next = (index + 1) % HSL_CENTERS.length;
		const start = HSL_CENTERS[index][1];
		const end = next === 0 ? 360 : HSL_CENTERS[next][1];
		const share = (hue - start) / (end - start);
		const blend = (key: keyof HslShift) =>
			((1 - share) * shifts[index][key] + share * shifts[next][key]) / 100;
		// Greys have a hue too, but it is only noise.
		const strength = clamp01(saturation * 4);
		const changed = hslToRgb([
			(hue + blend("hue") * 40 * strength + 360) % 360,
			clamp01(saturation * (1 + blend("saturation") * strength)),
			clamp01(
				lightness +
					blend("lightness") *
						strength *
						0.8 *
						Math.min(lightness, 1 - lightness),
			),
		]);
		for (let channel = 0; channel < 3; channel++)
			color[channel] = changed[channel];
	};
}

function buildToneStep({
	tones,
}: {
	tones: Partial<Record<Tone, ToneTint>>;
}): Step {
	const prepare = (tone: Tone) => {
		const { hue, amount, light = 0 } = tones[tone] ?? { hue: 0, amount: 0 };
		const pure = hslToRgb([((hue % 360) + 360) % 360, 1, 0.5]);
		const grey = (pure[0] + pure[1] + pure[2]) / 3;
		return pure.map(
			(channel) =>
				(channel - grey) * (amount / 100) * 0.62 + (light / 100) * 0.25,
		);
	};
	const shadows = prepare("shadows");
	const midtones = prepare("midtones");
	const highlights = prepare("highlights");
	return (color) => {
		const light = clamp01(luma(color));
		const dark = 1 - light;
		for (let index = 0; index < 3; index++) {
			color[index] +=
				shadows[index] * dark * dark +
				midtones[index] * 2.8 * light * dark +
				highlights[index] * light * light;
		}
	};
}

function buildCurveStep({
	curves,
}: {
	curves: NonNullable<ColorRecipe["curves"]>;
}): Step {
	const master = curves.rgb && buildCurve({ points: curves.rgb });
	const channels = (["red", "green", "blue"] as const).map((channel) => {
		const points = curves[channel];
		return points && buildCurve({ points });
	});
	return (color) => {
		for (let index = 0; index < 3; index++) {
			let value = clamp01(color[index]);
			if (master) value = clamp01(master(value));
			color[index] = channels[index]?.(value) ?? value;
		}
	};
}

/** Turns a recipe into a function, without what depends on nearby pixels. */
export function buildColorTransform({
	recipe,
}: {
	recipe: FilterRecipe;
}): (color: Rgb) => Rgb {
	const { adjust = {}, hsl, tones, curves, mono, duotone } = recipe;
	const steps = buildAdjustmentSteps({ adjust });
	if (hsl) steps.push(buildHslStep({ hsl }));
	if (mono) {
		steps.push((color) => {
			const grey = color[0] * 0.3 + color[1] * 0.59 + color[2] * 0.11;
			for (let index = 0; index < 3; index++)
				color[index] += (grey - color[index]) * (mono / 100);
		});
	}
	if (duotone) {
		const dark = parseHexColor({ color: duotone.dark });
		const light = parseHexColor({ color: duotone.light });
		steps.push((color) => {
			const share = clamp01(luma(color));
			for (let index = 0; index < 3; index++) {
				const target = dark[index] + (light[index] - dark[index]) * share;
				color[index] += (target - color[index]) * (duotone.amount / 100);
			}
		});
	}
	if (tones) steps.push(buildToneStep({ tones }));
	const fade = (adjust.fade ?? 0) / 100;
	if (fade) {
		// Below zero it does the opposite: deeper blacks.
		steps.push((color) => {
			for (let index = 0; index < 3; index++)
				color[index] = fade * 0.2 + color[index] * (1 - fade * 0.27);
		});
	}
	if (curves) steps.push(buildCurveStep({ curves }));

	return ([red, green, blue]) => {
		const color: Rgb = [red, green, blue];
		for (const step of steps) step(color);
		return [clamp01(color[0]), clamp01(color[1]), clamp01(color[2])];
	};
}
