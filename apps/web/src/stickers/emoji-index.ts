/** An emoji and the pictures there are of it. The list is in `public/stickers`. */
export interface EmojiEntry {
	/** The character itself. */
	e: string;
	/** Its name in English, and in Portuguese. */
	n: string;
	p?: string;
	/** Other words for it in both languages, without accents. */
	t: string;
	/** Its place in `EMOJI_GROUPS`. */
	g: number;
	/** File names: the still picture and the moving one. */
	i?: string;
	a?: string;
	/** The same in the five skin tones, from light to dark. */
	s?: string[];
	b?: string[];
}

/** By Unicode's numbers. 2 is for parts of emojis, which aren't listed. */
export const EMOJI_GROUPS: Record<number, string> = {
	0: "Smileys",
	1: "People",
	3: "Animals",
	4: "Food",
	5: "Travel",
	6: "Activities",
	7: "Objects",
	8: "Symbols",
	9: "Flags",
};

let entries: Promise<EmojiEntry[]> | null = null;

export function loadEmojis(): Promise<EmojiEntry[]> {
	entries ??= fetch("/stickers/emoji.json").then((response) => {
		if (!response.ok) throw new Error(`No emoji list (${response.status})`);
		return response.json() as Promise<EmojiEntry[]>;
	});
	entries.catch(() => {
		entries = null;
	});
	return entries;
}

/** Lower case and without accents, so that "coração" finds "coracao". */
export const toPlainText = (text: string): string =>
	text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();

/**
 * How well something fits a search, or 0 if it doesn't. Every word has to begin
 * one of its words; the ones in its name count most.
 */
export function rateMatch({
	query,
	name,
	tags,
}: {
	/** Already as plain text. */
	query: string;
	name: string;
	tags: string;
}): number {
	const plainName = toPlainText(name);
	if (plainName === query) return 4;
	const starts = (text: string, word: string) =>
		text.startsWith(word) || text.includes(` ${word}`);
	const words = query.split(/\s+/);
	if (words.every((word) => starts(plainName, word))) return 3;
	if (words.every((word) => ` ${tags} `.includes(` ${word} `))) return 2;
	return words.every((word) => starts(plainName, word) || starts(tags, word))
		? 1
		: 0;
}

export function searchEmojis({
	emojis,
	query,
}: {
	emojis: readonly EmojiEntry[];
	query: string;
}): EmojiEntry[] {
	const plain = toPlainText(query);
	if (!plain) return [...emojis];
	// Typed or pasted as a character, maybe without its variation mark.
	const bare = (text: string) => text.replaceAll("\uFE0F", "");
	const typed = emojis.filter(({ e }) => bare(query).includes(bare(e)));
	if (typed.length > 0 && !/[\p{L}]/u.test(query)) return typed;
	return emojis
		.map((emoji) => ({
			emoji,
			score: Math.max(
				rateMatch({ query: plain, name: emoji.n, tags: emoji.t }),
				emoji.p ? rateMatch({ query: plain, name: emoji.p, tags: emoji.t }) : 0,
			),
		}))
		.filter(({ score }) => score > 0)
		.sort((a, b) => b.score - a.score)
		.map(({ emoji }) => emoji);
}

/** 0 is the yellow one; 1 to 5 go from light to dark. */
export type SkinTone = 0 | 1 | 2 | 3 | 4 | 5;

/** The emoji's file in a skin tone, if it comes in them. */
export const pickTone = ({
	file,
	inTones,
	tone,
}: {
	file: string;
	inTones?: string[];
	tone: SkinTone;
}): string => (tone > 0 ? (inTones?.[tone - 1] ?? file) : file);
