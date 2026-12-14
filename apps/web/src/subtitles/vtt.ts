import type { ParseSubtitleResult } from "./types";
import { parseSrt } from "./srt";

const TIME = /(?:(\d+):)?(\d{1,2}):(\d{2})[.,](\d{1,3})/g;

/** The same as SRT but for a header, notes, short times and tags. */
export function parseVtt({ input }: { input: string }): ParseSubtitleResult {
	const blocks = input
		.replace(/^﻿/, "")
		.replace(/\r\n?/g, "\n")
		.split(/\n{2,}/)
		.filter((block) => block.includes("-->"))
		.map((block) =>
			block
				.split("\n")
				.map((line) =>
					line.includes("-->")
						? line
								.replace(
									TIME,
									(
										_,
										hours = "0",
										minutes: string,
										seconds: string,
										rest: string,
									) =>
										`${hours.padStart(2, "0")}:${minutes.padStart(2, "0")}:${seconds},${rest.padEnd(3, "0")}`,
								)
								// Where it goes on the screen comes after the times.
								.replace(/(-->\s*\S+).*$/, "$1")
						: line.replace(/<[^>]*>/g, ""),
				)
				.join("\n"),
		);
	return parseSrt({ input: blocks.join("\n\n") });
}
