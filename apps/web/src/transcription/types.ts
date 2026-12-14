import type { TimedWord, WordTime } from "@/subtitles/words";
import type { LanguageCode } from "./languages";

export type TranscriptionLanguage = LanguageCode | "auto";

export interface TranscriptionSegment {
	text: string;
	start: number;
	end: number;
	/** When each word is said, if the model knows. */
	words?: TimedWord[];
}

export interface TranscriptionResult {
	segments: TranscriptionSegment[];
	/** What was heard, if the model told. */
	language: string | null;
}

export interface TranscriptionProgress {
	status: "loading-model" | "transcribing";
	/** In percent. */
	progress: number;
}

export type TranscriptionModelId =
	| "whisper-base"
	| "whisper-small"
	| "whisper-large-v3-turbo";

export interface TranscriptionModel {
	id: TranscriptionModelId;
	name: string;
	huggingFaceId: string;
	/** What has to be downloaded the first time. */
	megabytes: number;
	description: string;
}

export interface CaptionChunk {
	text: string;
	startTime: number;
	duration: number;
	/** In seconds from the start of the caption, one for each word. */
	words?: WordTime[];
}
