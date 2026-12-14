import { describe, expect, test } from "bun:test";
import fontAtlas from "../../../public/fonts/font-atlas.json";
import { getClipAnimationDefinition } from "@/clip-animations";
import type { TextCanvasContext } from "@/text/layout";
import {
	buildTextAnimation,
	searchTextAnimations,
	TEXT_ANIMATIONS,
} from "@/text-styles/animations";
import { applyEffect, removeEffect, toHexColor } from "@/text-styles/edit";
import { layoutStyledText } from "@/text-styles/layout";
import { buildPiece, getPieceState, REST } from "@/text-styles/motion";
import {
	buildTemplateDraft,
	findBrokenTemplateAnimations,
	getTemplateFonts,
	TEXT_EFFECT_PRESETS,
	TEXT_TEMPLATE_PRESETS,
} from "@/text-styles/presets";
import { getActiveTextAnimations, isStyledText } from "@/text-styles/timing";
import { mediaTimeFromSeconds } from "@/wasm";

const ticks = (seconds: number) => mediaTimeFromSeconds({ seconds });

/** Every letter is ten pixels wide. */
const ctx = {
	save() {},
	restore() {},
	measureText: (text: string) => ({ width: text.length * 10 }),
} as unknown as TextCanvasContext;

const layout = (content: string, look = {}) =>
	layoutStyledText({
		text: {
			content,
			look,
			fontSize: 15,
			fontFamily: "Arial",
			fontWeight: "normal",
			fontStyle: "normal",
			textAlign: "center",
		} as Parameters<typeof layoutStyledText>[0]["text"],
		look,
		canvasHeight: 90,
		ctx,
	});

describe("text animation catalog", () => {
	test("has every animation once per side", () => {
		expect(TEXT_ANIMATIONS.in).toHaveLength(182);
		expect(TEXT_ANIMATIONS.out).toHaveLength(100);
		expect(TEXT_ANIMATIONS.loop).toHaveLength(105);
		for (const list of Object.values(TEXT_ANIMATIONS)) {
			expect(new Set(list.map(({ type }) => type)).size).toBe(list.length);
			expect(new Set(list.map(({ name }) => name)).size).toBe(list.length);
		}
	});

	test("always ends an entrance, and starts an exit, with the text at rest", () => {
		const count = 7;
		const restless: string[] = [];
		for (const side of ["in", "out"] as const) {
			for (const { type, motions } of TEXT_ANIMATIONS[side]) {
				for (const motion of motions) {
					for (let index = 0; index < count; index++) {
						const piece = buildPiece({
							index,
							count,
							start: index / count,
							end: (index + 1) / count,
							text: "a",
						});
						const clock = {
							progress: 1,
							seconds: 1,
							elapsed: 0.5,
							accent: "#ffe135",
						};
						const state = {
							...REST,
							...getPieceState({ motion, piece, clock, side }),
						};
						const isAtRest =
							state.color === undefined &&
							state.text === undefined &&
							(Object.keys(REST) as (keyof typeof REST)[]).every(
								(key) =>
									Math.abs(Number(state[key]) - Number(REST[key])) < 0.001,
							);
						if (!isAtRest) restless.push(`${side}:${type}`);
					}
				}
			}
		}
		expect([...new Set(restless)]).toEqual([]);
	});

	test("only borrows clip animations that exist", () => {
		for (const list of Object.values(TEXT_ANIMATIONS)) {
			for (const { overlay } of list) {
				if (overlay) expect(getClipAnimationDefinition(overlay)).toBeDefined();
			}
		}
	});

	test("finds animations by name and category", () => {
		const found = searchTextAnimations({ side: "loop", query: "word box" });
		expect(found.map(({ type }) => type)).toEqual(["word-box"]);
		expect(() => buildTextAnimation({ side: "in", type: "nope" })).toThrow();
	});
});

describe("text presets", () => {
	test("have unique keys across effects and templates", () => {
		const types = [...TEXT_EFFECT_PRESETS, ...TEXT_TEMPLATE_PRESETS].map(
			({ type }) => type,
		);
		expect(new Set(types).size).toBe(types.length);
	});

	test("use animations and fonts that exist", () => {
		expect(findBrokenTemplateAnimations()).toEqual([]);
		const fonts = TEXT_TEMPLATE_PRESETS.flatMap(getTemplateFonts);
		expect(fonts.filter((font) => !(font in fontAtlas.fonts))).toEqual([]);
	});

	test("shrink templates on tall canvases", () => {
		const [template] = TEXT_TEMPLATE_PRESETS;
		const size = (width: number, height: number) =>
			Number(
				buildTemplateDraft({ template, canvasSize: { width, height } }).params
					?.fontSize,
			);
		expect(size(1920, 1080)).toBe(template.size);
		expect(size(1080, 1920)).toBeLessThan(template.size / 2);
	});
});

describe("editing a look", () => {
	test("keeps the sizes of the lines when an effect changes", () => {
		const look = { lines: [{ size: 2, fill: "#ff0000" }, { font: "Anton" }] };
		const next = applyEffect({ look, effect: { fill: "#00ff00" } });
		expect(next.fill).toBe("#00ff00");
		expect(next.lines).toEqual([{ size: 2 }, { font: "Anton" }]);
		expect(removeEffect({ look })?.lines).toEqual(next.lines);
		expect(removeEffect({ look: { fill: "#ff0000" } })).toBeUndefined();
	});

	test("turns any colour into hex", () => {
		expect(toHexColor({ paint: "#abc" })).toBe("#aabbcc");
		expect(toHexColor({ paint: "rgba(255,0,16,0.5)" })).toBe("#ff001080");
	});
});

describe("layout and timing", () => {
	test("takes a text apart into letters and words", () => {
		const { glyphs, wordCount, rect } = layout("go big\nnow");
		expect(glyphs.map(({ text }) => text).join("")).toBe("gobignow");
		expect(wordCount).toBe(3);
		expect(rect).toMatchObject({ left: -30, width: 60 });
		expect(glyphs[2]).toMatchObject({ left: 0, word: 1, line: 0 });
		expect(layout("").glyphs).toEqual([]);
	});

	test("plays the entrance, the loop and the exit in their time", () => {
		const text = {
			duration: ticks(4),
			animationIn: buildTextAnimation({ side: "in", type: "fade-in" }),
			animationOut: buildTextAnimation({ side: "out", type: "fade-out" }),
			animationLoop: { type: "sway", duration: ticks(1) },
		};
		const at = (seconds: number) =>
			getActiveTextAnimations({ text, time: ticks(seconds) }).map(
				({ side, clock }) => [side, Number(clock.progress.toFixed(2))],
			);
		expect(at(0)).toEqual([
			["in", 0],
			["loop", 0],
		]);
		expect(at(2.25)).toEqual([["loop", 0.25]]);
		expect(at(3.999)[0]).toEqual(["out", 0]);
		expect(isStyledText({ duration: 1 })).toBe(false);
		expect(isStyledText(text)).toBe(true);
	});
});
