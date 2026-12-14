import { buildTextAnimation } from "@/text-styles/animations";
import {
	type CaptionStylePreset,
	fitFontSize,
	getCaptionStyle,
} from "@/text-styles/presets";
import { buildTextFontString } from "@/text/primitives";
import { setCanvasLetterSpacing } from "@/text/layout";
import { getTextMeasurementContext } from "@/text/measure-element";
import { FONT_SIZE_SCALE_REFERENCE } from "@/text/typography";
import type { TextElement } from "@/timeline/types";
import { joinWords, splitWords } from "./words";

interface Size {
	width: number;
	height: number;
}

type CaptionText = Pick<TextElement, "params" | "look">;

/** Tall pictures are narrow already, so they get smaller margins. */
const MAX_WIDTH = { wide: 0.8, tall: 0.88 };

function buildMeasure({
	text: { params, look },
	canvasSize,
}: {
	text: CaptionText;
	canvasSize: Size;
}): (line: string) => number {
	const ctx = getTextMeasurementContext();
	const fontSize =
		Number(params.fontSize ?? 5) *
		(canvasSize.height / FONT_SIZE_SCALE_REFERENCE);
	const isBold = look?.isBold ?? params.fontWeight === "bold";
	const isItalic = look?.isItalic ?? params.fontStyle === "italic";
	const font = buildTextFontString({
		fontFamily: String(params.fontFamily ?? "Arial"),
		fontWeight: isBold ? "bold" : "normal",
		fontStyle: isItalic ? "italic" : "normal",
		scaledFontSize: fontSize,
	});
	const letterSpacingPx =
		Number(params.letterSpacing ?? 0) + (look?.spacing ?? 0) * fontSize;
	return (line) => {
		ctx.font = font;
		setCanvasLetterSpacing({ ctx, letterSpacingPx });
		return ctx.measureText(look?.isUppercase ? line.toUpperCase() : line).width;
	};
}

/** As few lines as fit, and those about equally long. */
export function breakLines({
	text,
	maxWidth,
	measure,
}: {
	text: string;
	maxWidth: number;
	measure: (line: string) => number;
}): string {
	const words = splitWords({ text });
	const fill = (limit: number): string[] => {
		const lines: string[] = [];
		for (const word of words) {
			const last = lines.length - 1;
			const longer = last >= 0 ? joinWords({ words: [lines[last], word] }) : "";
			if (longer && measure(longer) <= limit) lines[last] = longer;
			else lines.push(word);
		}
		return lines;
	};
	let best = fill(maxWidth);
	if (best.length < 2) return best.join("\n");
	let low = maxWidth / 2;
	let high = maxWidth;
	for (let round = 0; round < 7; round++) {
		const middle = (low + high) / 2;
		const lines = fill(middle);
		if (lines.length <= best.length) {
			best = lines;
			high = middle;
		} else low = middle;
	}
	return best.join("\n");
}

/** Makes the function that breaks texts into lines for this look and picture. */
export function buildWrap({
	element,
	canvasSize,
}: {
	element: CaptionText;
	canvasSize: Size;
}): (text: string) => string {
	const measure = buildMeasure({ text: element, canvasSize });
	const { width, height } = canvasSize;
	const maxWidth = width * (width >= height ? MAX_WIDTH.wide : MAX_WIDTH.tall);
	return (text) => breakLines({ text, maxWidth, measure });
}

/** Everything a style decides; the words and their place stay. */
export function styleCaption({
	element,
	style,
	size,
	canvasSize,
}: {
	element: TextElement;
	style: CaptionStylePreset;
	/** In percent. */
	size: number;
	canvasSize: Size;
}): Pick<
	TextElement,
	"params" | "look" | "animationIn" | "animationOut" | "animationLoop"
> {
	const look = { ...style.look, preset: style.type };
	const params = {
		...element.params,
		fontFamily: style.font,
		fontSize: scaleFontSize({ style, size, canvasSize }),
		fontWeight: style.isBold ? "bold" : "normal",
		fontStyle: "normal",
		textDecoration: "none",
		textAlign: style.align ?? "center",
		letterSpacing: 0,
		lineHeight: style.lineHeight ?? 1.2,
		color: style.color ?? "#ffffff",
		"background.enabled": false,
	};
	const wrap = buildWrap({ element: { params, look }, canvasSize });
	const { in: entrance, out: exit, loop } = style;
	return {
		params: { ...params, content: wrap(String(element.params.content ?? "")) },
		look,
		animationIn: entrance
			? buildTextAnimation({ side: "in", type: entrance })
			: undefined,
		animationOut: exit
			? buildTextAnimation({ side: "out", type: exit })
			: undefined,
		animationLoop: loop
			? buildTextAnimation({ side: "loop", type: loop })
			: undefined,
	};
}

export function scaleFontSize({
	style,
	size,
	canvasSize,
}: {
	style: CaptionStylePreset;
	size: number;
	canvasSize: Size;
}): number {
	return (
		Math.round(
			fitFontSize({ fontSize: style.size, canvasSize }) * (size / 100) * 10,
		) / 10
	);
}

/** The size a caption has now, in percent of that of its style. */
export function getCaptionSize({
	element,
	canvasSize,
}: {
	element: TextElement;
	canvasSize: Size;
}): number | null {
	const style = getCaptionStyle(element.look?.preset ?? "");
	if (!style) return null;
	const usual = scaleFontSize({ style, size: 100, canvasSize });
	return Math.round((Number(element.params.fontSize) / usual) * 100);
}

/** How far below the middle it is, in percent of the height. */
export function getCaptionPosition({
	element,
	canvasSize,
}: {
	element: TextElement;
	canvasSize: Size;
}): number {
	const y = Number(element.params["transform.positionY"] ?? 0);
	return Math.round((y / canvasSize.height) * 100);
}
