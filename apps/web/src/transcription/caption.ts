import {
	CAPTION_LENGTHS,
	type CaptionLength,
} from "@/transcription/caption-defaults";
import type { CaptionChunk, TranscriptionSegment } from "@/transcription/types";
import {
	isWideText,
	joinWords,
	spreadWords,
	splitWords,
	type TimedWord,
} from "@/subtitles/words";

/** A silence this long always starts a new caption. */
const PAUSE_SECONDS = 0.7;
/** Shorter silences keep the caption on screen until the next one. */
const BRIDGE_SECONDS = 0.6;
const LINGER_SECONDS = 0.35;
const MIN_WORD_SECONDS = 0.04;
const MAX_CAPTION_SECONDS = 7;
const SENTENCE_END = /[.?!…。？！]["'”’»)\]]*$/u;
const CLAUSE_END = /[,;:،、，；：—–-]["'”’»)\]]*$/u;

export interface SpokenWord extends TimedWord {
	/** A caption has to end here, like a line of a script. */
	isLast?: boolean;
}

/** Segments with no word times get theirs shared out. */
export function getSpokenWords({
	segments,
}: {
	segments: TranscriptionSegment[];
}): SpokenWord[] {
	let time = 0;
	return segments
		.flatMap(
			({ text, start, end, words }) =>
				words ?? spreadWords({ words: splitWords({ text }), start, end }),
		)
		.map(({ text, start, end }) => {
			const from = Math.max(time, start);
			time = Math.max(from + MIN_WORD_SECONDS, end);
			return { text, start: from, end: time };
		});
}

/** About how wide it is, in letters. */
function getSize({ text }: { text: string }): number {
	return isWideText({ text }) ? text.length * 2 : text.length;
}

function getBreakCost({ word }: { word: string }): number {
	if (CLAUSE_END.test(word)) return 0;
	// Leaving an article or a preposition behind reads badly.
	return !isWideText({ text: word }) && word.length <= 3 ? 0.5 : 0.25;
}

/** Cuts a phrase into captions of about the same length, at good places. */
function cutPhrase({
	words,
	maxWords,
	maxSize,
}: {
	words: SpokenWord[];
	maxWords: number;
	maxSize: number;
}): SpokenWord[][] {
	const costs = [0];
	const starts = [0];
	for (let end = 1; end <= words.length; end++) {
		costs[end] = Number.POSITIVE_INFINITY;
		let size = 0;
		for (let start = end - 1; start >= 0 && end - start <= maxWords; start--) {
			const { text } = words[start];
			size += getSize({ text }) + (isWideText({ text }) ? 0 : 1);
			const isOneWord = end - start === 1;
			const seconds = words[end - 1].end - words[start].start;
			const isTooLong = size - 1 > maxSize || seconds > MAX_CAPTION_SECONDS;
			if (isTooLong && !isOneWord) break;
			const room =
				maxWords === 1 ? 0 : Math.max(0, 1 - Math.min(size, maxSize) / maxSize);
			const cost =
				costs[start] +
				room ** 2 +
				0.2 +
				(end === words.length
					? 0
					: getBreakCost({ word: words[end - 1].text }));
			if (cost < costs[end]) {
				costs[end] = cost;
				starts[end] = start;
			}
		}
	}
	const pieces: SpokenWord[][] = [];
	for (let end = words.length; end > 0; end = starts[end])
		pieces.unshift(words.slice(starts[end], end));
	return pieces;
}

export function buildCaptionChunks({
	words,
	length,
}: {
	words: SpokenWord[];
	length: CaptionLength;
}): CaptionChunk[] {
	const limits =
		CAPTION_LENGTHS.find(({ id }) => id === length) ?? CAPTION_LENGTHS[1];
	const phrases: SpokenWord[][] = [[]];
	words.forEach((word, index) => {
		phrases[phrases.length - 1].push(word);
		const next = words[index + 1];
		if (
			next &&
			(word.isLast ||
				SENTENCE_END.test(word.text) ||
				next.start - word.end > PAUSE_SECONDS)
		)
			phrases.push([]);
	});

	const captions = phrases.flatMap((phrase) =>
		cutPhrase({ words: phrase, ...limits }),
	);
	return captions.map((caption, index) => {
		const { start } = caption[0];
		const { end } = caption[caption.length - 1];
		const next = captions[index + 1]?.[0].start ?? Number.POSITIVE_INFINITY;
		const until =
			next - end < BRIDGE_SECONDS ? next : Math.min(next, end + LINGER_SECONDS);
		return {
			text: joinWords({ words: caption.map(({ text }) => text) }),
			startTime: start,
			duration: until - start,
			words: caption.map((word) => ({
				start: word.start - start,
				end: word.end - start,
			})),
		};
	});
}
