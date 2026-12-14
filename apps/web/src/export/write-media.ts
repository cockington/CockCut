import {
	type AudioCodec,
	AudioBufferSource,
	canEncodeAudio,
	getFirstEncodableAudioCodec,
	Mp4OutputFormat,
	MovOutputFormat,
	Mp3OutputFormat,
	OggOutputFormat,
	Output,
	type OutputFormat,
	VideoSample,
	VideoSampleSource,
	WavOutputFormat,
	WebMOutputFormat,
} from "mediabunny";
import { frameRateToFloat } from "@/fps/utils";
import { createBlobTarget } from "./blob-target";
import {
	ExportCancelled,
	type ExportFrames,
	type ExportJob,
	renderFrames,
} from "./frames";
import type { AudioFormat, ExportCodec, VideoFormat } from "./index";
import { EXPORT_MIME_TYPES } from "./mime-types";

/** Above this the index goes at the end, or the file would be held in memory. */
const MAX_FAST_START_BYTES = 400_000_000;

const PREFERRED_AUDIO_CODECS: Record<VideoFormat | AudioFormat, AudioCodec[]> =
	{
		mp4: ["aac", "opus"],
		mov: ["aac", "pcm-s16"],
		webm: ["opus"],
		mp3: ["mp3"],
		m4a: ["aac"],
		wav: ["pcm-s16"],
		ogg: ["opus"],
	};

function createFormat({
	format,
	expectedBytes = 0,
}: {
	format: VideoFormat | AudioFormat;
	expectedBytes?: number;
}): OutputFormat {
	const fastStart =
		expectedBytes < MAX_FAST_START_BYTES ? ("in-memory" as const) : false;
	switch (format) {
		case "mp4":
		case "m4a":
			return new Mp4OutputFormat({ fastStart });
		case "mov":
			// The default for MOV is a place where no player looks for a cover.
			return new MovOutputFormat({ fastStart, metadataFormat: "mdir" });
		case "webm":
			return new WebMOutputFormat();
		case "mp3":
			return new Mp3OutputFormat();
		case "wav":
			return new WavOutputFormat();
		case "ogg":
			return new OggOutputFormat();
	}
}

/** Browsers can't write MP3, so LAME does it. It is only loaded when needed. */
async function prepareMp3(): Promise<void> {
	if (await canEncodeAudio("mp3")) return;
	const { registerMp3Encoder } = await import("@mediabunny/mp3-encoder");
	registerMp3Encoder();
}

async function createAudioSource({
	format,
	audio,
	bitrate,
}: {
	format: VideoFormat | AudioFormat;
	audio: AudioBuffer;
	bitrate: number;
}): Promise<AudioBufferSource> {
	if (format === "mp3") await prepareMp3();
	const codec = await getFirstEncodableAudioCodec(
		PREFERRED_AUDIO_CODECS[format],
		{
			numberOfChannels: audio.numberOfChannels,
			sampleRate: audio.sampleRate,
			bitrate,
		},
	);
	if (!codec) {
		throw new Error(
			`This browser can't write sound to ${format.toUpperCase()} files. Try another format.`,
		);
	}
	return new AudioBufferSource(
		codec.startsWith("pcm") ? { codec } : { codec, bitrate },
	);
}

export async function writeVideo({
	frames,
	job,
	format,
	codec,
	bitrate,
	hasAlpha,
	audio,
	audioBitrate,
	coverArt,
	expectedBytes,
}: {
	frames: ExportFrames;
	job: ExportJob;
	format: VideoFormat;
	codec: ExportCodec;
	bitrate: number;
	hasAlpha: boolean;
	audio: AudioBuffer | null;
	audioBitrate: number;
	/** A JPEG that players and file managers show for the file. */
	coverArt: Blob | null;
	expectedBytes: number;
}): Promise<Blob> {
	const { target, collector } = createBlobTarget();
	const output = new Output({
		format: createFormat({ format, expectedBytes }),
		target,
	});
	const video = new VideoSampleSource({
		codec,
		bitrate,
		alpha: hasAlpha ? "keep" : "discard",
	});
	output.addVideoTrack(video, {
		frameRate: frameRateToFloat(frames.renderer.fps),
	});
	const sound =
		audio &&
		(await createAudioSource({ format, audio, bitrate: audioBitrate }));
	if (sound) output.addAudioTrack(sound);
	if (coverArt && format !== "webm") {
		output.setMetadataTags({
			images: [
				{
					data: new Uint8Array(await coverArt.arrayBuffer()),
					mimeType: "image/jpeg",
					kind: "coverFront",
				},
			],
		});
	}

	try {
		await output.start();
		if (sound && audio) {
			await sound.add(audio);
			sound.close();
		}
		await renderFrames({
			frames,
			job,
			onFrame: async ({ picture, index, time, duration }) => {
				const sample = new VideoSample(picture, { timestamp: time, duration });
				try {
					// What follows the cover has nothing in common with it.
					const keyFrame = index === 1 && frames.cover !== null;
					await video.add(sample, keyFrame ? { keyFrame } : undefined);
				} finally {
					sample.close();
				}
			},
		});
		video.close();
		await output.finalize();
	} catch (error) {
		if (output.state !== "finalized") await output.cancel();
		throw error;
	}
	return collector.toBlob({ type: EXPORT_MIME_TYPES[format] });
}

export async function writeAudio({
	job,
	format,
	audio,
	bitrate,
}: {
	job: ExportJob;
	format: AudioFormat;
	audio: AudioBuffer;
	bitrate: number;
}): Promise<Blob> {
	const { target, collector } = createBlobTarget();
	const output = new Output({ format: createFormat({ format }), target });
	const sound = await createAudioSource({ format, audio, bitrate });
	output.addAudioTrack(sound);
	try {
		await output.start();
		const step = audio.sampleRate * 5;
		for (let start = 0; start < audio.length; start += step) {
			if (job.isCancelled()) throw new ExportCancelled();
			const end = Math.min(audio.length, start + step);
			await sound.add(sliceAudio({ audio, start, end }));
			job.onProgress(end / audio.length);
		}
		sound.close();
		await output.finalize();
	} catch (error) {
		if (output.state !== "finalized") await output.cancel();
		throw error;
	}
	return collector.toBlob({ type: EXPORT_MIME_TYPES[format] });
}

/** `start` and `end` are samples; past the end of the sound it is silent. */
export function sliceAudio({
	audio,
	start,
	end,
}: {
	audio: AudioBuffer;
	start: number;
	end: number;
}): AudioBuffer {
	if (start === 0 && end === audio.length) return audio;
	const slice = new AudioBuffer({
		numberOfChannels: audio.numberOfChannels,
		sampleRate: audio.sampleRate,
		length: Math.max(1, end - start),
	});
	for (let channel = 0; channel < audio.numberOfChannels; channel++) {
		slice.copyToChannel(
			audio.getChannelData(channel).subarray(start, end),
			channel,
		);
	}
	return slice;
}
