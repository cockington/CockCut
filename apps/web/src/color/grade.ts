import { getFilter } from "./filters";
import { parseHexColor, type Rgb } from "./transform";
import { DETAIL_ADJUSTMENTS, type DetailAdjustment, type Grade } from "./types";

/** The `effectType` of adjustment layers, which work on all that is below. */
export const GRADE_LAYER_TYPE = "grade";

/** What the shader does besides the colour table, mostly from 0 to 1. */
export type GradeDetails = Record<
	DetailAdjustment | "shift" | "lines" | "edgeBlur",
	number
> & {
	light: { color: Rgb; x: number; y: number; size: number };
};

/** The sliders and the filter add up. */
export function getGradeDetails({ grade }: { grade: Grade }): GradeDetails {
	const amount = grade.filter?.amount ?? 0;
	const recipe = grade.filter && getFilter({ type: grade.filter.type })?.recipe;
	const sums = DETAIL_ADJUSTMENTS.map((key) => {
		const sum =
			(grade.adjust?.[key] ?? 0) + (recipe?.adjust?.[key] ?? 0) * amount;
		return [key, Math.max(-1, Math.min(1, sum / 100))];
	});
	const { color, ...place } = recipe?.light ?? {
		color: "#000000",
		x: 0,
		y: 0,
		size: 1,
	};
	const [red, green, blue] = parseHexColor({ color });
	return {
		...(Object.fromEntries(sums) as Record<DetailAdjustment, number>),
		shift: ((recipe?.shift ?? 0) / 100) * amount,
		lines: ((recipe?.lines ?? 0) / 100) * amount,
		edgeBlur: ((recipe?.edgeBlur ?? 0) / 100) * amount,
		light: {
			...place,
			color: [red * amount, green * amount, blue * amount],
		},
	};
}

/** False if the picture would stay as it is. */
export function hasGrade(grade: Grade | undefined): grade is Grade {
	if (!grade) return false;
	const { adjust, hsl, tones, curves, filter, lut } = grade;
	return (
		Object.values(adjust ?? {}).some((value) => value !== 0) ||
		Object.values(hsl ?? {}).some(
			({ hue, saturation, lightness }) =>
				hue !== 0 || saturation !== 0 || lightness !== 0,
		) ||
		Object.values(tones ?? {}).some(
			({ amount, light }) => amount !== 0 || (light ?? 0) !== 0,
		) ||
		Object.values(curves ?? {}).some((points) =>
			points.some(([x, y]) => x !== y),
		) ||
		(filter !== undefined && filter.amount > 0) ||
		(lut !== undefined && lut.amount > 0)
	);
}
