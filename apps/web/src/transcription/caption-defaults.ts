export const CAPTION_LENGTHS = [
	{ id: "word", name: "One word", maxWords: 1, maxSize: 64 },
	{ id: "short", name: "Short (2 to 4 words)", maxWords: 4, maxSize: 20 },
	{ id: "line", name: "One line", maxWords: 12, maxSize: 34 },
	{ id: "two-lines", name: "Two lines", maxWords: 24, maxSize: 68 },
] as const;

export type CaptionLength = (typeof CAPTION_LENGTHS)[number]["id"];
