import type { TCanvasSize } from "@/project/types";
import type {
	AudioFormat,
	ExportCodec,
	ExportQuality,
	ExportRange,
	VideoFormat,
} from "./index";

/** The first one is used unless another is chosen. */
export const FORMAT_CODECS: Record<VideoFormat, ExportCodec[]> = {
	mp4: ["avc", "hevc", "av1"],
	mov: ["avc", "hevc"],
	webm: ["vp9", "av1"],
};

export const CODEC_LABELS: Record<ExportCodec, string> = {
	avc: "H.264",
	hevc: "H.265 (HEVC)",
	vp9: "VP9",
	av1: "AV1",
};

/** Pixels of the shorter side. */
export const VIDEO_RESOLUTIONS = [
	{ value: 480, label: "480p" },
	{ value: 720, label: "720p" },
	{ value: 1080, label: "1080p" },
	{ value: 1440, label: "2K" },
	{ value: 2160, label: "4K" },
];
export const GIF_RESOLUTIONS = [
	{ value: 240, label: "240p" },
	{ value: 320, label: "320p" },
	{ value: 480, label: "480p" },
	{ value: 720, label: "720p" },
];
export const VIDEO_FRAME_RATES = [24, 25, 30, 50, 60];
export const GIF_FRAME_RATES = [10, 15, 20, 25];

/** AAC encoders don't take more than this everywhere. */
const AUDIO_BITRATES = [96_000, 128_000, 192_000];
const HIGH_AUDIO_BITRATE = 320_000;
export const DEFAULT_AUDIO_BITRATE = 192_000;
export const AUDIO_SAMPLE_RATE = 44_100;

export const MIN_BITRATE = 1_000_000;
export const MAX_BITRATE = 100_000_000;

export function getAudioBitrates({
	format,
}: {
	format: AudioFormat;
}): number[] {
	return format === "mp3" || format === "ogg"
		? [...AUDIO_BITRATES, HIGH_AUDIO_BITRATE]
		: AUDIO_BITRATES;
}

/** Encoders and graphics cards stop around here. */
const MAX_SIDE = 7680;

const QUALITY_FACTORS: Record<ExportQuality, number> = {
	low: 0.6,
	medium: 1,
	high: 2,
	very_high: 4,
};
/** How much of H.264's bitrate the same picture needs. */
const CODEC_FACTORS: Record<ExportCodec, number> = {
	avc: 1,
	hevc: 0.6,
	vp9: 0.6,
	av1: 0.4,
};

/** Video encoders only take even sizes. */
export function getExportSize({
	canvasSize: { width, height },
	resolution,
}: {
	canvasSize: TCanvasSize;
	resolution?: number | null;
}): TCanvasSize {
	const scale = Math.min(
		resolution ? resolution / Math.min(width, height) : 1,
		MAX_SIDE / Math.max(width, height),
	);
	const toEven = (side: number) =>
		Math.max(2, Math.round((side * scale) / 2) * 2);
	return { width: toEven(width), height: toEven(height) };
}

export function getVideoBitrate({
	size,
	fps,
	codec,
	quality,
}: {
	size: TCanvasSize;
	fps: number;
	codec: ExportCodec;
	quality: ExportQuality;
}): number {
	const pixels = (size.width * size.height) / (1920 * 1080);
	// Frames that are closer in time are also more alike.
	const motion = Math.max(1, fps / 30) ** 0.6;
	const bitrate =
		3_000_000 *
		pixels ** 0.95 *
		motion *
		CODEC_FACTORS[codec] *
		QUALITY_FACTORS[quality];
	return Math.round(bitrate / 1000) * 1000;
}

/** Bytes. Encoders spend less than they may on a still picture. */
export function estimateVideoBytes({
	seconds,
	bitrate,
	audioBitrate,
}: {
	seconds: number;
	bitrate: number;
	audioBitrate: number;
}): number {
	return ((bitrate + audioBitrate) * seconds) / 8;
}

export function estimateAudioBytes({
	seconds,
	format,
	bitrate,
}: {
	seconds: number;
	format: AudioFormat;
	bitrate: number;
}): number {
	return format === "wav"
		? seconds * AUDIO_SAMPLE_RATE * 2 * 2
		: (seconds * bitrate) / 8;
}

/** Very rough: moving pictures take several times what drawings do. */
export function estimateGifBytes({
	seconds,
	size,
	fps,
}: {
	seconds: number;
	size: TCanvasSize;
	fps: number;
}): number {
	return size.width * size.height * Math.max(1, seconds * fps) * 0.5;
}

/** Keeps a range inside the project and at least one frame long. */
export function clampRange({
	range,
	duration,
	ticksPerFrame,
}: {
	range: ExportRange | undefined;
	duration: number;
	ticksPerFrame: number;
}): ExportRange {
	if (!range) return { start: 0, end: duration };
	const start = Math.min(
		Math.max(0, range.start),
		Math.max(0, duration - ticksPerFrame),
	);
	return {
		start,
		end: Math.min(duration, Math.max(range.end, start + ticksPerFrame)),
	};
}

export function formatBytes(bytes: number): string {
	if (bytes < 1_000_000) return `${Math.max(1, Math.round(bytes / 1000))} KB`;
	if (bytes < 10_000_000) return `${(bytes / 1_000_000).toFixed(1)} MB`;
	if (bytes < 1_000_000_000) return `${Math.round(bytes / 1_000_000)} MB`;
	return `${(bytes / 1_000_000_000).toFixed(1)} GB`;
}

export function formatTimeLeft(seconds: number): string {
	if (seconds < 60) return `${Math.max(1, Math.ceil(seconds))} s left`;
	const minutes = Math.ceil(seconds / 60);
	if (minutes < 60) return `${minutes} min left`;
	return `${Math.floor(minutes / 60)} h ${minutes % 60} min left`;
}
