import type { ParseSubtitleResult } from "./types";

const TAG = /\[(\d{1,3}):(\d{2})(?:[.:](\d{1,3}))?\]/g;
const LAST_LINE_SECONDS = 4;
const MAX_LINE_SECONDS = 10;

/** Lyrics, where every line starts with the time it is sung at. */
export function parseLrc({ input }: { input: string }): ParseSubtitleResult {
	const lines = input
		.split(/\r\n?|\n/)
		.flatMap((line) => {
			const text = line
				.replace(TAG, "")
				.replace(/<[\d:.]+>/g, "")
				.trim();
			return Array.from(
				line.matchAll(TAG),
				([, minutes, seconds, rest = "0"]) => ({
					text,
					startTime:
						Number(minutes) * 60 + Number(seconds) + Number(`0.${rest}`),
				}),
			);
		})
		.sort((a, b) => a.startTime - b.startTime);
	return {
		captions: lines.flatMap(({ text, startTime }, index) => {
			const next = lines[index + 1]?.startTime ?? startTime + LAST_LINE_SECONDS;
			const duration = Math.min(MAX_LINE_SECONDS, next - startTime);
			return text && duration > 0 ? [{ text, startTime, duration }] : [];
		}),
		skippedCueCount: 0,
		warnings: [],
	};
}
