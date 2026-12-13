import type { TextElement } from "@/timeline";
import { getMainColor } from "./paint";
import type { LineLook, Paint, TextLook } from "./types";

/** The shape of each line stays; its colours come from the new look. */
function keepLineShapes({ lines }: { lines?: LineLook[] }): LineLook[] {
	return (lines ?? []).map(
		({ fill: _fill, outlines: _outlines, ...shape }) => shape,
	);
}

/** Puts a ready-made effect on a text without touching its size or font. */
export function applyEffect({
	look,
	effect,
}: {
	look?: TextLook;
	effect: TextLook;
}): TextLook {
	const lines = keepLineShapes({ lines: look?.lines });
	return {
		spacing: look?.spacing,
		isUppercase: look?.isUppercase,
		...effect,
		...(lines.length > 0 && { lines }),
	};
}

/** Leaves a plain text, except for the sizes and fonts of its lines. */
export function removeEffect({
	look,
}: {
	look?: TextLook;
}): TextLook | undefined {
	const lines = keepLineShapes({ lines: look?.lines });
	return lines.length > 0
		? { lines, spacing: look?.spacing, isUppercase: look?.isUppercase }
		: undefined;
}

/** Colours the letters, whatever the look had in mind for them. */
export function setFill({
	look,
	fill,
}: {
	look: TextLook;
	fill: Paint | undefined;
}): TextLook {
	return {
		...look,
		fill,
		lines: look.lines?.map(({ fill: _fill, ...line }) => line),
	};
}

/** A colour picked for the text wins over the fill of its look. */
export function setTextColor({
	element,
	color,
}: {
	element: TextElement;
	color: string;
}): TextElement {
	const { look } = element;
	return {
		...element,
		params: { ...element.params, color },
		...(look && { look: setFill({ look, fill: undefined }) }),
	};
}

/** What the color picker understands: hex, with two more digits if see-through. */
export function toHexColor({ paint }: { paint: Paint }): string {
	const color = getMainColor({ paint });
	if (color.startsWith("#")) {
		const digits = color.slice(1);
		return `#${digits.length === 3 ? digits.replace(/./g, "$&$&") : digits}`;
	}
	const [red = 0, green = 0, blue = 0, alpha = 1] = (
		color.match(/[\d.]+/g) ?? []
	).map(Number);
	const toDigits = (value: number) =>
		Math.round(value).toString(16).padStart(2, "0");
	const opaque = `#${[red, green, blue].map(toDigits).join("")}`;
	return alpha < 1 ? `${opaque}${toDigits(alpha * 255)}` : opaque;
}
