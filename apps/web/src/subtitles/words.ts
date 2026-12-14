/** Seconds or ticks: whoever makes them decides. */
export interface WordTime {
	start: number;
	end: number;
}

export interface TimedWord extends WordTime {
	text: string;
}

/** Scripts written without spaces, where every character counts as a word. */
const WIDE = "\\p{Script=Han}\\p{Script=Hiragana}\\p{Script=Katakana}ー";
const WORDS = new RegExp(
	`[${WIDE}][^\\s${WIDE}\\p{L}\\p{N}]*|[^\\s${WIDE}]+`,
	"gu",
);
const STARTS_WIDE = new RegExp(`^[${WIDE}]`, "u");
const ENDS_WIDE = new RegExp(`[${WIDE}][^\\p{L}\\p{N}]*$`, "u");
/** Above this many comparisons, only words at about the same place are matched. */
const MAX_COMPARISONS = 25_000_000;

export function splitWords({ text }: { text: string }): string[] {
	return text.match(WORDS) ?? [];
}

/** Where each word of a line begins. */
export function getWordStarts({ text }: { text: string }): Set<number> {
	return new Set(Array.from(text.matchAll(WORDS), ({ index }) => index));
}

export function isWideText({ text }: { text: string }): boolean {
	return STARTS_WIDE.test(text);
}

export function joinWords({ words }: { words: string[] }): string {
	return words.reduce((text, word) => {
		if (text === "") return word;
		const isTight = ENDS_WIDE.test(text) && STARTS_WIDE.test(word);
		return `${text}${isTight ? "" : " "}${word}`;
	}, "");
}

/** Only what is heard: no capitals, accents or punctuation. */
export function normalizeWord({ word }: { word: string }): string {
	return word
		.toLowerCase()
		.normalize("NFKD")
		.replace(/[^\p{L}\p{N}]/gu, "");
}

/** Shares a stretch of time out between words, more to the longer ones. */
export function spreadWords({
	words,
	start,
	end,
}: {
	words: string[];
	start: number;
	end: number;
}): TimedWord[] {
	const weights = words.map((word) => normalizeWord({ word }).length + 1);
	const total = weights.reduce((sum, weight) => sum + weight, 0);
	let before = 0;
	return words.map((text, index) => {
		const from = start + ((end - start) * before) / total;
		before += weights[index];
		return { text, start: from, end: start + ((end - start) * before) / total };
	});
}

/** Pairs of equal words, in order, as many as possible. */
function matchWords({
	from,
	to,
}: {
	from: string[];
	to: string[];
}): Map<number, number> {
	const a = from.map((word) => normalizeWord({ word }));
	const b = to.map((word) => normalizeWord({ word }));
	const matches = new Map<number, number>();
	if (a.length === 0 || b.length === 0) return matches;

	const reach = Math.min(
		a.length,
		Math.max(50, Math.ceil(MAX_COMPARISONS / b.length / 2)),
	);
	const span = reach * 2 + 1;
	const centerOf = (row: number) => Math.round((row * a.length) / b.length);
	// How many words match from here on; one row per word of `to`, then backwards.
	const steps = new Uint8Array(b.length * span);
	let below = new Uint32Array(a.length + 2);
	for (let row = b.length - 1; row >= 0; row--) {
		const current = new Uint32Array(a.length + 2);
		const first = Math.max(0, centerOf(row) - reach);
		const last = Math.min(a.length - 1, centerOf(row) + reach);
		for (let column = last; column >= first; column--) {
			const isEqual = b[row] !== "" && a[column] === b[row];
			const taken = isEqual ? below[column + 1] + 1 : 0;
			const best = Math.max(taken, below[column], current[column + 1]);
			current[column] = best;
			steps[row * span + column - centerOf(row) + reach] =
				isEqual && taken === best ? 1 : below[column] === best ? 2 : 3;
		}
		below = current;
	}

	let row = 0;
	let column = 0;
	while (row < b.length && column < a.length) {
		const offset = column - centerOf(row) + reach;
		const step = offset >= 0 && offset < span ? steps[row * span + offset] : 0;
		if (step === 1) {
			matches.set(row, column);
			row += 1;
			column += 1;
		} else if (step === 3 || offset < 0) column += 1;
		else row += 1;
	}
	return matches;
}

/**
 * Gives new words the times of the old ones: equal words keep theirs, and the
 * ones in between share the time that is left there.
 */
export function alignWords({
	from,
	to,
	start,
	end,
}: {
	from: TimedWord[];
	to: string[];
	/** Where the first and the last one may reach. */
	start: number;
	end: number;
}): TimedWord[] {
	const matches = matchWords({ from: from.map(({ text }) => text), to });
	if (matches.size === 0) {
		return spreadWords({
			words: to,
			start: from[0]?.start ?? start,
			end: from.at(-1)?.end ?? end,
		});
	}
	const aligned: TimedWord[] = [];
	let index = 0;
	while (index < to.length) {
		const match = matches.get(index);
		if (match !== undefined) {
			aligned.push({ ...from[match], text: to[index] });
			index += 1;
			continue;
		}
		let next = index;
		while (next < to.length && !matches.has(next)) next += 1;
		const before = matches.get(index - 1);
		const after = matches.get(next);
		const replaced = from.slice((before ?? -1) + 1, after ?? from.length);
		const missing = to.slice(index, next);
		if (replaced.length > 0) {
			aligned.push(
				...spreadWords({
					words: missing,
					start: replaced[0].start,
					end: replaced[replaced.length - 1].end,
				}),
			);
		} else if (before !== undefined) {
			// Nothing was said there, so they share the time of the word before.
			const previous = aligned.pop();
			if (previous) {
				aligned.push(
					...spreadWords({
						words: [previous.text, ...missing],
						start: previous.start,
						end: after === undefined ? previous.end : from[after].start,
					}),
				);
			}
		} else {
			const first = from[after ?? 0];
			const shared = spreadWords({
				words: [...missing, to[next]],
				start: Math.min(start, first.start),
				end: first.end,
			});
			aligned.push(...shared);
			next += 1;
		}
		index = next;
	}
	return aligned;
}
