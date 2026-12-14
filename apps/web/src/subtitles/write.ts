export const SUBTITLE_FORMATS = [
	{ id: "srt", name: "SRT", type: "application/x-subrip" },
	{ id: "vtt", name: "VTT", type: "text/vtt" },
	{ id: "txt", name: "Plain text", type: "text/plain" },
] as const;

export type SubtitleFormat = (typeof SUBTITLE_FORMATS)[number]["id"];

interface Cue {
	text: string;
	/** In seconds. */
	start: number;
	end: number;
}

function formatTime({
	seconds,
	separator,
}: {
	seconds: number;
	separator: string;
}): string {
	const total = Math.max(0, Math.round(seconds * 1000));
	const pad = (value: number, length = 2) =>
		String(Math.floor(value)).padStart(length, "0");
	return `${pad(total / 3_600_000)}:${pad((total / 60_000) % 60)}:${pad((total / 1000) % 60)}${separator}${pad(total % 1000, 3)}`;
}

export function writeSubtitles({
	cues,
	format,
}: {
	cues: Cue[];
	format: SubtitleFormat;
}): string {
	if (format === "txt") return `${cues.map(({ text }) => text).join("\n")}\n`;
	const separator = format === "srt" ? "," : ".";
	const blocks = cues.map(({ text, start, end }, index) => {
		const times = [start, end]
			.map((seconds) => formatTime({ seconds, separator }))
			.join(" --> ");
		return `${format === "srt" ? `${index + 1}\n` : ""}${times}\n${text}\n`;
	});
	return `${format === "vtt" ? "WEBVTT\n\n" : ""}${blocks.join("\n")}`;
}
