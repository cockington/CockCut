import type { SceneTracks, TextElement, TextTrack } from "@/timeline/types";
import { TICKS_PER_SECOND } from "@/wasm/media-time";
import {
	alignWords,
	joinWords,
	normalizeWord,
	spreadWords,
	splitWords,
	type TimedWord,
	type WordTime,
} from "./words";

/** What a text has when it is a caption. */
export interface CaptionData {
	/** In ticks from where the text started before it was trimmed. */
	words?: WordTime[];
	/** The words that stand out, counted from 0. */
	marks?: number[];
	/** Goes with the captions of this track, in another language. */
	translationOf?: string;
}

export type CaptionTrack = Pick<TextTrack, "id" | "name"> & {
	captions: TextElement[];
};

export type CaptionPatch = Pick<TextElement, "params" | "caption">;

/** Sounds without a meaning, however long they are written. */
const FILLER =
	/^(u+h+m*|u+m{2,}|e+r+m+|a+h+[mn]*|h+m+|m+h*m+|e+h+|h+ã+|ã+h+|h+u+m+|ä+h+m*|ö+h+m*|e+u+h+|えー+と?|あのー+|嗯+|呃+|э+м*)$/u;
/** These are real words elsewhere, like the Portuguese "um". */
const ENGLISH_FILLER = /^(um|er)$/;
const COMMON_ENGLISH = /^(the|and|is|you|to|of|it|that|this|i'm|it's|don't)$/;
const ENGLISH_SHARE = 0.06;

const LEGACY_NAME = /^Caption \d+$/;
const MAX_MARKED_SHARE = 0.34;
const MIN_KEYWORD_LENGTH = 5;

/** Older projects only have the name to tell. */
export function isCaption({ element }: { element: TextElement }): boolean {
	return element.caption !== undefined || LEGACY_NAME.test(element.name);
}

export function getCaptionText({ element }: { element: TextElement }): string {
	return joinWords({
		words: splitWords({ text: String(element.params.content ?? "") }),
	});
}

/** Tracks with captions, and those captions in order. */
export function getCaptionTracks({
	tracks,
}: {
	tracks: SceneTracks;
}): CaptionTrack[] {
	return tracks.overlay.flatMap((track) => {
		if (track.type !== "text") return [];
		const captions = track.elements
			.filter(
				(element) =>
					isCaption({ element }) && getCaptionText({ element }) !== "",
			)
			.sort((a, b) => a.startTime - b.startTime);
		return captions.length > 0
			? [{ id: track.id, name: track.name, captions }]
			: [];
	});
}

/** The words with their times, in ticks from the untrimmed start. */
export function getTimedWords({
	element: { params, caption, trimStart, duration },
}: {
	element: Pick<TextElement, "params" | "caption" | "trimStart" | "duration">;
}): TimedWord[] {
	const words = splitWords({ text: String(params.content ?? "") });
	const times = caption?.words;
	// Edited in a way that lost them: share the time out again.
	if (!times || times.length !== words.length) {
		return spreadWords({
			words,
			start: trimStart,
			end: trimStart + duration,
		});
	}
	return words.map((text, index) => ({ text, ...times[index] }));
}

const toTimes = ({ words }: { words: TimedWord[] }): WordTime[] =>
	words.map(({ start, end }) => ({
		start: Math.round(start),
		end: Math.round(end),
	}));

/** Changes the words; `wrap` breaks the new text into lines. */
export function setCaptionText({
	element,
	text,
	wrap,
}: {
	element: TextElement;
	text: string;
	wrap: (text: string) => string;
}): CaptionPatch {
	const before = getTimedWords({ element });
	const words = splitWords({ text });
	const aligned = alignWords({
		from: before,
		to: words,
		start: element.trimStart,
		end: element.trimStart + element.duration,
	});
	const marked = new Set(
		(element.caption?.marks ?? []).map((index) =>
			normalizeWord({ word: before[index]?.text ?? "" }),
		),
	);
	const marks = words.flatMap((word, index) =>
		marked.has(normalizeWord({ word })) ? [index] : [],
	);
	return {
		params: {
			...element.params,
			content: wrap(joinWords({ words })),
		},
		caption: {
			...element.caption,
			words: toTimes({ words: aligned }),
			marks: marks.length > 0 ? marks : undefined,
		},
	};
}

function keepWords({
	element,
	from,
	to,
	wrap,
}: {
	element: TextElement;
	from: number;
	to: number;
	wrap: (text: string) => string;
}): CaptionPatch {
	const words = getTimedWords({ element }).slice(from, to);
	const marks = (element.caption?.marks ?? []).flatMap((index) =>
		index >= from && index < to ? [index - from] : [],
	);
	return {
		params: {
			...element.params,
			content: wrap(joinWords({ words: words.map(({ text }) => text) })),
		},
		caption: {
			...element.caption,
			words: toTimes({ words }),
			marks: marks.length > 0 ? marks : undefined,
		},
	};
}

/** Both halves of a caption that is cut before one of its words. */
export function splitCaptionAtWord({
	element,
	index,
	wrap,
}: {
	element: TextElement;
	index: number;
	wrap: (text: string) => string;
}): { left: CaptionPatch; right: CaptionPatch; at: number } | null {
	const words = getTimedWords({ element });
	if (index <= 0 || index >= words.length) return null;
	const least = element.duration * 0.05;
	const at = Math.round(
		Math.max(
			least,
			Math.min(
				element.duration - least,
				words[index].start - element.trimStart,
			),
		),
	);
	return {
		left: keepWords({ element, from: 0, to: index, wrap }),
		right: keepWords({ element, from: index, to: words.length, wrap }),
		/** From the start of the caption. */
		at,
	};
}

/** The same for a cut at a moment. Null if one side would have no words. */
export function splitCaptionAtTime({
	element,
	time,
}: {
	element: TextElement;
	/** From the start of the caption. */
	time: number;
}): { left: CaptionPatch; right: CaptionPatch } | null {
	if (!isCaption({ element })) return null;
	const index = getTimedWords({ element }).findIndex(
		({ start, end }) => (start + end) / 2 >= time + element.trimStart,
	);
	const wrap = (text: string) => text;
	return splitCaptionAtWord({ element, index, wrap });
}

export function mergeCaptions({
	first,
	second,
	wrap,
}: {
	first: TextElement;
	second: TextElement;
	wrap: (text: string) => string;
}): CaptionPatch & Pick<TextElement, "duration" | "trimEnd"> {
	const words = getTimedWords({ element: first });
	const shift =
		second.startTime - second.trimStart - (first.startTime - first.trimStart);
	const added = getTimedWords({ element: second }).map(
		({ text, start, end }) => ({
			text,
			start: start + shift,
			end: end + shift,
		}),
	);
	const marks = [
		...(first.caption?.marks ?? []),
		...(second.caption?.marks ?? []).map((index) => index + words.length),
	];
	const all = [...words, ...added];
	return {
		duration: (second.startTime +
			second.duration -
			first.startTime) as TextElement["duration"],
		trimEnd: second.trimEnd,
		params: {
			...first.params,
			content: wrap(joinWords({ words: all.map(({ text }) => text) })),
		},
		caption: {
			...first.caption,
			words: toTimes({ words: all }),
			marks: marks.length > 0 ? marks : undefined,
		},
	};
}

/** The texts without "uh" and the like; some may end up empty. */
export function removeFillers({ texts }: { texts: string[] }): string[] {
	const getBare = (word: string) =>
		word
			.toLowerCase()
			.replace(/’/g, "'")
			.replace(/^[^\p{L}]+|[^\p{L}\p{M}ー]+$/gu, "");
	const captions = texts.map((text) => splitWords({ text }));
	const all = captions.flat();
	const common = all.filter((word) => COMMON_ENGLISH.test(getBare(word)));
	const isEnglish = common.length > all.length * ENGLISH_SHARE;
	return captions.map((words) =>
		joinWords({
			words: words.filter((word) => {
				const bare = getBare(word);
				return !(FILLER.test(bare) || (isEnglish && ENGLISH_FILLER.test(bare)));
			}),
		}),
	);
}

export function removePunctuation({ text }: { text: string }): string {
	// Not inside of words and numbers, as in "don't" and "1.5".
	return joinWords({
		words: splitWords({ text }).flatMap((word) => {
			const bare = word.replace(
				/^[^\p{L}\p{N}$€£#@%]+|[^\p{L}\p{M}\p{N}$€£%°+]+$/gu,
				"",
			);
			return bare ? [bare] : [];
		}),
	});
}

/** The rarest long words, and numbers: at most about one in three. */
export function findKeywords({ texts }: { texts: string[] }): number[][] {
	const captions = texts.map((text) =>
		splitWords({ text }).map((word) => normalizeWord({ word })),
	);
	const counts = new Map<string, number>();
	for (const word of captions.flat())
		counts.set(word, (counts.get(word) ?? 0) + 1);
	return captions.map((words) =>
		words
			.map((word, index) => ({
				index,
				score: /\d/.test(word)
					? 20
					: word.length < MIN_KEYWORD_LENGTH
						? 0
						: word.length / (counts.get(word) ?? 1),
			}))
			.filter(({ score }) => score >= 2)
			.sort((a, b) => b.score - a.score)
			.slice(0, Math.max(1, Math.floor(words.length * MAX_MARKED_SHARE)))
			.map(({ index }) => index)
			.sort((a, b) => a - b),
	);
}

/**
 * When each word is said, as shares of the time the text is on screen. One
 * lasts until the next, so that something is always being said.
 */
export function getWordShares({
	element,
}: {
	element: Pick<TextElement, "params" | "caption" | "trimStart" | "duration">;
}): WordTime[] | undefined {
	if (!element.caption?.words) return undefined;
	const words = getTimedWords({ element });
	const toShare = (ticks: number) =>
		(ticks - element.trimStart) / Math.max(1, element.duration);
	return words.map(({ start, end }, index) => ({
		start: toShare(start),
		end: toShare(
			words[index + 1]?.start ??
				Math.max(end, element.trimStart + element.duration),
		),
	}));
}

/** Pulling the start of a caption further out must not delay its words. */
export function keepWordsInPlace({
	before,
	after,
}: {
	before: TextElement;
	after: TextElement;
}): TextElement {
	const drift =
		before.startTime - before.trimStart - (after.startTime - after.trimStart);
	const isResized = before.duration !== after.duration;
	if (!after.caption?.words || !isResized || drift === 0) return after;
	return {
		...after,
		caption: {
			...after.caption,
			words: after.caption.words.map(({ start, end }) => ({
				start: start + drift,
				end: end + drift,
			})),
		},
	};
}

export const toSeconds = (ticks: number): number => ticks / TICKS_PER_SECOND;
