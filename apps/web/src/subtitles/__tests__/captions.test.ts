import { describe, expect, test } from "bun:test";
import { TEXT_ANIMATIONS } from "@/text-styles/animations";
import { CAPTION_STYLE_CATEGORIES } from "@/text-styles/catalog/captions";
import { CAPTION_STYLE_PRESETS } from "@/text-styles/presets";
import { buildCaptionChunks, getSpokenWords } from "@/transcription/caption";
import { findKeywords, removeFillers, removePunctuation } from "../captions";
import { timeScript } from "../generate";
import { parseSubtitleFile } from "../parse";
import { alignWords, joinWords, splitWords, spreadWords } from "../words";
import { writeSubtitles } from "../write";

const speak = (text: string, start = 0, each = 0.4) =>
	splitWords({ text }).map((word, index) => ({
		text: word,
		start: start + index * each,
		end: start + (index + 1) * each,
	}));

describe("words", () => {
	test("are split at spaces, and between characters where there are none", () => {
		expect(splitWords({ text: "Oi,  pessoal!\nTudo bem?" })).toEqual([
			"Oi,",
			"pessoal!",
			"Tudo",
			"bem?",
		]);
		const japanese = splitWords({ text: "今日は、AI です。" });
		expect(japanese).toEqual(["今", "日", "は、", "AI", "で", "す。"]);
		expect(joinWords({ words: ["今", "日", "は、", "AI"] })).toBe(
			"今日は、 AI",
		);
	});

	test("share out a stretch of time without gaps", () => {
		const words = spreadWords({
			words: ["a", "banana", "cake"],
			start: 1,
			end: 3,
		});
		expect(words[0].start).toBe(1);
		expect(words[2].end).toBeCloseTo(3);
		expect(words[1].start).toBe(words[0].end);
		expect(words[1].end - words[1].start).toBeGreaterThan(
			words[0].end - words[0].start,
		);
	});

	test("keep their time when others around them change", () => {
		const from = speak("hoje eu vou mostrar");
		const to = alignWords({
			from,
			to: ["Hoje", "eu", "quero", "te", "mostrar"],
			start: 0,
			end: 1.6,
		});
		expect(to[0]).toEqual({ text: "Hoje", start: 0, end: 0.4 });
		expect(to[4].start).toBe(from[3].start);
		expect(to[2].start).toBeCloseTo(0.8);
		expect(to[3].end).toBeCloseTo(1.2);
	});
});

describe("making captions", () => {
	const words = [
		...speak("First you need three ripe bananas and two eggs."),
		...speak("Then mix everything.", 5),
	];

	test("keeps to the length and never loses a word", () => {
		for (const length of ["word", "short", "line", "two-lines"] as const) {
			const captions = buildCaptionChunks({ words, length });
			expect(captions.map(({ text }) => text).join(" ")).toBe(
				words.map(({ text }) => text).join(" "),
			);
			for (const { text, words: times } of captions) {
				expect(times).toHaveLength(splitWords({ text }).length);
			}
			const most = Math.max(
				...captions.map(({ words: times }) => times?.length ?? 0),
			);
			expect(most).toBeLessThanOrEqual(
				{ word: 1, short: 4, line: 12, "two-lines": 24 }[length],
			);
		}
	});

	test("starts a new one after a sentence and leaves during a pause", () => {
		const captions = buildCaptionChunks({ words, length: "two-lines" });
		expect(captions).toHaveLength(2);
		expect(captions[0].startTime + captions[0].duration).toBeLessThan(5);
		expect(captions[1].startTime).toBe(5);
	});

	test("works without the time of each word", () => {
		const spoken = getSpokenWords({
			segments: [{ text: "hello there", start: 2, end: 3 }],
		});
		expect(spoken).toHaveLength(2);
		expect(spoken[0].start).toBe(2);
		expect(spoken[1].end).toBeCloseTo(3);
	});

	test("takes the words and lines of a script", () => {
		const timed = timeScript({
			script: "First, you need\n3 ripe bananas and two eggs!\n",
			heard: words.slice(0, 9),
		});
		expect(
			timed.filter(({ isLast }) => isLast).map(({ text }) => text),
		).toEqual(["need", "eggs!"]);
		expect(timed[3]).toMatchObject({ text: "3", start: words[3].start });
		expect(() =>
			timeScript({ script: "nada disso foi falado aqui", heard: words }),
		).toThrow("doesn't match");
	});
});

describe("cleaning captions", () => {
	test("removes fillers, but not words of other languages", () => {
		const english = removeFillers({
			texts: ["Um, so this is the, uh, best one", "and that is it"],
		});
		expect(english.join(" ").toLowerCase()).not.toMatch(/\b(um|uh)\b/);
		expect(english[0]).toContain("best one");
		expect(
			removeFillers({ texts: ["isso é um teste", "você não viu"] }),
		).toEqual(["isso é um teste", "você não viu"]);
	});

	test("removes punctuation, but not inside words", () => {
		expect(removePunctuation({ text: "Don't stop, it's 3.5 now!" })).toBe(
			"Don't stop it's 3.5 now",
		);
	});

	test("finds words that exist", () => {
		const texts = ["we love bananas", "bananas are the best"];
		findKeywords({ texts }).forEach((marks, index) => {
			for (const mark of marks)
				expect(splitWords({ text: texts[index] })[mark]).toBeDefined();
		});
	});
});

describe("subtitle files", () => {
	const cues = [
		{ text: "Hello there", start: 0.5, end: 2.25 },
		{ text: "two\nlines", start: 3661.04, end: 3663 },
	];

	for (const format of ["srt", "vtt"] as const) {
		test(`${format} can be read back`, () => {
			const { captions, skippedCueCount } = parseSubtitleFile({
				fileName: `a.${format}`,
				input: writeSubtitles({ cues, format }),
			});
			expect(skippedCueCount).toBe(0);
			expect(captions).toHaveLength(2);
			captions.forEach(({ text, startTime, duration }, index) => {
				expect(text).toBe(cues[index].text);
				expect(startTime).toBeCloseTo(cues[index].start);
				expect(startTime + duration).toBeCloseTo(cues[index].end);
			});
		});
	}

	test("lrc lines last until the next one", () => {
		const { captions } = parseSubtitleFile({
			fileName: "song.lrc",
			input: "[ti:Banana]\n[00:01.50]First line\n[00:04.00]Second line",
		});
		expect(captions).toHaveLength(2);
		expect(captions[0]).toMatchObject({
			text: "First line",
			startTime: 1.5,
			duration: 2.5,
		});
	});
});

describe("caption styles", () => {
	test("are all different and use animations that exist", () => {
		const types = CAPTION_STYLE_PRESETS.map(({ type }) => type);
		expect(new Set(types).size).toBe(types.length);
		const categories = new Set<string>(
			CAPTION_STYLE_CATEGORIES.map(({ id }) => id),
		);
		const names = (side: "in" | "out" | "loop") =>
			new Set(TEXT_ANIMATIONS[side].map(({ type }) => type));
		const known = { in: names("in"), out: names("out"), loop: names("loop") };
		for (const style of CAPTION_STYLE_PRESETS) {
			expect(categories.has(style.category)).toBe(true);
			for (const side of ["in", "out", "loop"] as const) {
				const type = style[side];
				if (type) expect(known[side].has(type)).toBe(true);
			}
		}
	});
});
