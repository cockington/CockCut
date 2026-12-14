import {
	getTextVisualRect,
	setCanvasLetterSpacing,
	type TextBlockMeasurement,
	type TextCanvasContext,
} from "@/text/layout";
import {
	buildTextFontString,
	type MeasuredTextLayout,
	resolveTextLayout,
	type TextLayoutParams,
} from "@/text/primitives";
import { getWordStarts } from "@/subtitles/words";
import type { LineLook, TextLook } from "./types";

export interface Rect {
	left: number;
	top: number;
	width: number;
	height: number;
}

export interface StyledGlyph {
	text: string;
	left: number;
	width: number;
	line: number;
	word: number;
}

export interface StyledLine {
	text: string;
	font: string;
	fontSize: number;
	spacing: number;
	left: number;
	width: number;
	/** The middle of the line. */
	y: number;
	height: number;
	look: LineLook;
}

export interface StyledLayout {
	lines: StyledLine[];
	glyphs: StyledGlyph[];
	wordCount: number;
	fontSize: number;
	rect: Rect;
}

const graphemes =
	typeof Intl !== "undefined" && "Segmenter" in Intl
		? new Intl.Segmenter(undefined, { granularity: "grapheme" })
		: null;

/** Scripts whose letters change shape next to each other can't be taken apart. */
const JOINED_SCRIPT =
	/[\p{Script=Arabic}\p{Script=Syriac}\p{Script=Devanagari}\p{Script=Bengali}\p{Script=Tamil}\p{Script=Thai}]/u;

function splitGraphemes({ text }: { text: string }): string[] {
	return graphemes
		? Array.from(graphemes.segment(text), ({ segment }) => segment)
		: Array.from(text);
}

function getLineLook({
	look,
	index,
}: {
	look: TextLook;
	index: number;
}): LineLook {
	const own = look.lines?.[Math.min(index, look.lines.length - 1)];
	return {
		isBold: look.isBold,
		isItalic: look.isItalic,
		spacing: look.spacing,
		fill: look.fill,
		outlines: look.outlines,
		...own,
	};
}

/** Takes a text apart into lines and letters, each with its own place. */
export function layoutStyledText({
	text,
	look,
	canvasHeight,
	ctx,
}: {
	text: TextLayoutParams;
	look: TextLook;
	canvasHeight: number;
	ctx: TextCanvasContext;
}): StyledLayout {
	const base = resolveTextLayout({ text, canvasHeight });
	const content = look.isUppercase ? text.content.toUpperCase() : text.content;
	const lineHeight = base.lineHeightPx / base.scaledFontSize;

	ctx.save();
	ctx.textBaseline = "middle";
	ctx.textAlign = "left";
	const glyphs: StyledGlyph[] = [];
	let wordCount = 0;
	const lines = content.split("\n").map((lineText, index): StyledLine => {
		const lineLook = getLineLook({ look, index });
		const fontSize = base.scaledFontSize * (lineLook.size ?? 1);
		const font = buildTextFontString({
			fontFamily: lineLook.font ?? text.fontFamily,
			fontWeight:
				(lineLook.isBold ?? text.fontWeight === "bold") ? "bold" : "normal",
			fontStyle:
				(lineLook.isItalic ?? text.fontStyle === "italic")
					? "italic"
					: "normal",
			scaledFontSize: fontSize,
		});
		const spacing = base.letterSpacing + (lineLook.spacing ?? 0) * fontSize;
		ctx.font = font;
		setCanvasLetterSpacing({ ctx, letterSpacingPx: spacing });
		const width = ctx.measureText(lineText).width;
		const left =
			text.textAlign === "left"
				? 0
				: text.textAlign === "right"
					? -width
					: -width / 2;

		const parts = JOINED_SCRIPT.test(lineText)
			? lineText.split(/(\s+)/)
			: splitGraphemes({ text: lineText });
		let before = "";
		let x = 0;
		const wordStarts = getWordStarts({ text: lineText });
		for (const part of parts) {
			const startsWord = wordStarts.has(before.length);
			before += part;
			// Measured from the start of the line, which keeps the kerning.
			const end = ctx.measureText(before).width;
			const isSpace = part.trim() === "";
			if (!isSpace && part !== "") {
				if (startsWord) wordCount += 1;
				glyphs.push({
					text: part,
					left: left + x,
					width: end - x,
					line: index,
					word: wordCount - 1,
				});
			}
			x = end;
		}
		return {
			text: lineText,
			font,
			fontSize,
			spacing,
			left,
			width,
			y: 0,
			height: fontSize * lineHeight,
			look: lineLook,
		};
	});
	ctx.restore();

	const width = Math.max(0, ...lines.map((line) => line.width));
	const height = lines.reduce((total, line) => total + line.height, 0);
	let top = -height / 2;
	for (const line of lines) {
		line.y = top + line.height / 2;
		top += line.height;
	}
	const { left } = getTextVisualRect({
		textAlign: text.textAlign,
		block: { maxWidth: width, height, visualCenterOffset: 0 },
		background: { enabled: false, color: "transparent" },
	});

	return {
		lines,
		glyphs,
		wordCount,
		fontSize: base.scaledFontSize,
		rect: { left, top: -height / 2, width, height },
	};
}

/** The part of a plain layout that the text's own background depends on. */
export function getStyledBlock({
	layout,
	plain,
}: {
	layout: StyledLayout;
	plain: MeasuredTextLayout;
}): TextBlockMeasurement {
	return {
		maxWidth: layout.rect.width,
		height: layout.rect.height,
		visualCenterOffset: plain.block.visualCenterOffset,
	};
}

export function unionRects({ rects }: { rects: Rect[] }): Rect {
	const left = Math.min(...rects.map((rect) => rect.left));
	const top = Math.min(...rects.map((rect) => rect.top));
	const right = Math.max(...rects.map((rect) => rect.left + rect.width));
	const bottom = Math.max(...rects.map((rect) => rect.top + rect.height));
	return { left, top, width: right - left, height: bottom - top };
}
