import type { FrameRate } from "opencut-wasm";

export const EXPORT_QUALITY_VALUES = [
	"low",
	"medium",
	"high",
	"very_high",
] as const;
export type ExportQuality = (typeof EXPORT_QUALITY_VALUES)[number];

export const VIDEO_FORMATS = ["mp4", "mov", "webm"] as const;
export const AUDIO_FORMATS = ["mp3", "m4a", "wav", "ogg"] as const;
export type VideoFormat = (typeof VIDEO_FORMATS)[number];
export type AudioFormat = (typeof AUDIO_FORMATS)[number];
export type ExportFormat = VideoFormat | AudioFormat | "gif";

export type ExportCodec = "avc" | "hevc" | "vp9" | "av1";

/** A part of the timeline, in ticks. */
export interface ExportRange {
	start: number;
	end: number;
}

export interface ExportOptions {
	format: ExportFormat;
	quality: ExportQuality;
	/** Left out: the one that plays in the most places. */
	codec?: ExportCodec;
	/** Bits per second, instead of what the quality stands for. */
	bitrate?: number;
	/** Pixels of the shorter side. Left out: as large as the project. */
	resolution?: number;
	fps?: FrameRate;
	includeAudio?: boolean;
	audioBitrate?: number;
	/** Left out: the whole project. */
	range?: ExportRange;
	/** False puts black behind a transparent project even where it isn't needed. */
	keepTransparency?: boolean;
	/** Shows the cover in place of the first frame. */
	startWithCover?: boolean;
}

export interface ExportResult {
	success: boolean;
	blob?: Blob;
	error?: string;
	cancelled?: boolean;
}

export interface ExportState {
	isExporting: boolean;
	progress: number;
	/** null until enough has been done to tell. */
	secondsLeft: number | null;
	result: ExportResult | null;
}

export function isVideoFormat(format: ExportFormat): format is VideoFormat {
	return VIDEO_FORMATS.some((value) => value === format);
}

export function isAudioFormat(format: ExportFormat): format is AudioFormat {
	return AUDIO_FORMATS.some((value) => value === format);
}

export function getExportFilename({
	name,
	format,
}: {
	name: string;
	format: string;
}): string {
	const safeName = name.replace(/[<>:"/\\|?*]/g, "-").trim() || "video";
	return `${safeName}.${format}`;
}
