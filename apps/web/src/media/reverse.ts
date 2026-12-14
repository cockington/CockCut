import {
	ALL_FORMATS,
	AudioBufferSink,
	AudioBufferSource,
	BlobSource,
	BufferTarget,
	CanvasSink,
	CanvasSource,
	EncodedPacketSink,
	getFirstEncodableAudioCodec,
	getFirstEncodableVideoCodec,
	Input,
	type InputAudioTrack,
	type InputVideoTrack,
	Mp4OutputFormat,
	Output,
	QUALITY_VERY_HIGH,
	WavOutputFormat,
	WebMOutputFormat,
} from "mediabunny";

/** How much memory the decoded pictures waiting for their turn may take. */
const PICTURE_MEMORY = 320 * 1024 * 1024;
const MIN_BATCH = 4;
const MAX_BATCH = 60;

interface ReverseRequest {
	file: File;
	/** The part to turn around, in seconds. */
	start: number;
	duration: number;
	signal: AbortSignal;
	/** From 0 to 1. */
	onProgress?: (progress: number) => void;
}

/** Writes a part of a video or sound to a new file, last moment first. */
export async function reverseMedia({
	type,
	...request
}: ReverseRequest & { type: "video" | "audio" }): Promise<Blob> {
	const { file, signal } = request;
	const input = new Input({
		source: new BlobSource(file),
		formats: ALL_FORMATS,
	});
	let output: Output | null = null;
	try {
		const video = type === "video" ? await input.getPrimaryVideoTrack() : null;
		const audio = await input.getPrimaryAudioTrack();
		if (type === "video" && !video) throw new Error("This file has no video");
		if (type === "audio" && !audio) throw new Error("This file has no sound");
		const isTransparent = (await video?.canBeTransparent()) ?? false;

		const target = new BufferTarget();
		const format = !video
			? new WavOutputFormat()
			: isTransparent
				? new WebMOutputFormat()
				: new Mp4OutputFormat();
		output = new Output({ format, target });

		const writeVideo = video
			? await prepareVideo({ ...request, output, track: video, isTransparent })
			: null;
		const writeAudio = audio
			? await prepareAudio({
					...request,
					output,
					track: audio,
					codecs: !video
						? ["pcm-s16"]
						: isTransparent
							? ["opus"]
							: ["aac", "opus"],
				})
			: null;
		await output.start();
		await writeAudio?.();
		signal.throwIfAborted();
		await writeVideo?.();
		signal.throwIfAborted();
		await output.finalize();
		if (!target.buffer) throw new Error("Nothing was written");
		return new Blob([target.buffer], { type: format.mimeType });
	} catch (error) {
		if (output && output.state !== "finalized") await output.cancel();
		throw error;
	} finally {
		input.dispose();
	}
}

async function prepareVideo({
	track,
	output,
	start,
	duration,
	isTransparent,
	signal,
	onProgress,
}: ReverseRequest & {
	track: InputVideoTrack;
	output: Output;
	isTransparent: boolean;
}): Promise<() => Promise<void>> {
	if (!(await track.canDecode())) {
		throw new Error("This browser can't play this kind of video");
	}
	// Encoders want even sides.
	const width = Math.max(2, Math.round(track.displayWidth / 2) * 2);
	const height = Math.max(2, Math.round(track.displayHeight / 2) * 2);
	const codec = await getFirstEncodableVideoCodec(
		isTransparent ? ["vp9", "vp8"] : ["avc", "vp9", "av1", "vp8"],
		{ width, height, bitrate: QUALITY_VERY_HIGH },
	);
	if (!codec) throw new Error("This browser can't write a video this size");

	const batchSize = Math.min(
		MAX_BATCH,
		Math.max(MIN_BATCH, Math.floor(PICTURE_MEMORY / (width * height * 4))),
	);
	const canvas = new OffscreenCanvas(width, height);
	const context = canvas.getContext("2d", { alpha: isTransparent });
	if (!context) throw new Error("Could not create a canvas");
	context.globalCompositeOperation = "copy";
	const source = new CanvasSource(canvas, {
		codec,
		bitrate: QUALITY_VERY_HIGH,
		keyFrameInterval: 1,
		alpha: isTransparent ? "keep" : "discard",
	});
	output.addVideoTrack(source);

	return async () => {
		const end = start + duration;
		const times = await getFrameTimes({ track, start, end });
		if (times.length === 0) throw new Error("There is no picture in this clip");
		const sink = new CanvasSink(track, {
			width,
			height,
			fit: "fill",
			alpha: isTransparent,
			// Every picture of a batch has to last until the batch is written.
			poolSize: batchSize + 1,
		});
		let written = 0;
		let shownUntil = end;
		for (let last = times.length; last > 0; last -= batchSize) {
			const first = Math.max(0, last - batchSize);
			const batch = [];
			for await (const frame of sink.canvases(
				times[first],
				last < times.length ? times[last] : Number.POSITIVE_INFINITY,
			)) {
				signal.throwIfAborted();
				if (batch.length === last - first) break;
				batch.push(frame);
			}
			for (const frame of batch.reverse()) {
				signal.throwIfAborted();
				const from = Math.max(start, frame.timestamp);
				if (shownUntil - from < 1e-4) continue;
				context.drawImage(frame.canvas, 0, 0);
				await source.add(end - shownUntil, shownUntil - from);
				shownUntil = from;
				written += 1;
				onProgress?.(Math.min(1, written / times.length));
			}
		}
		source.close();
	};
}

/** When each picture between `start` and `end` comes up, in order. */
async function getFrameTimes({
	track,
	start,
	end,
}: {
	track: InputVideoTrack;
	start: number;
	end: number;
}): Promise<number[]> {
	const sink = new EncodedPacketSink(track);
	const options = { metadataOnly: true };
	const first =
		(await sink.getKeyPacket(start, options)) ??
		(await sink.getFirstPacket(options));
	const times: number[] = [];
	if (!first) return times;
	for await (const { timestamp, type } of sink.packets(
		first,
		undefined,
		options,
	)) {
		// Pictures may be stored out of order, but never past a key picture.
		if (type === "key" && timestamp >= end) break;
		if (timestamp < end) times.push(timestamp);
	}
	times.sort((a, b) => a - b);
	// The one already showing at the start counts too.
	const showing = times.findLastIndex((time) => time <= start);
	return times.slice(Math.max(0, showing));
}

async function prepareAudio({
	track,
	output,
	start,
	duration,
	codecs,
	signal,
}: ReverseRequest & {
	track: InputAudioTrack;
	output: Output;
	codecs: ("aac" | "opus" | "pcm-s16")[];
}): Promise<(() => Promise<void>) | null> {
	if (!(await track.canDecode())) return null;
	const { sampleRate } = track;
	const numberOfChannels = Math.min(2, track.numberOfChannels);
	const codec = await getFirstEncodableAudioCodec(codecs, {
		numberOfChannels,
		sampleRate,
		bitrate: QUALITY_VERY_HIGH,
	});
	if (!codec) return null;
	const source = new AudioBufferSource({ codec, bitrate: QUALITY_VERY_HIGH });
	output.addAudioTrack(source);

	return async () => {
		const length = Math.max(1, Math.round(duration * sampleRate));
		const result = new AudioBuffer({ length, numberOfChannels, sampleRate });
		const channels = Array.from({ length: numberOfChannels }, (_, channel) =>
			result.getChannelData(channel),
		);
		const sink = new AudioBufferSink(track);
		for await (const { buffer, timestamp } of sink.buffers(
			Math.max(0, start),
			start + duration,
		)) {
			signal.throwIfAborted();
			const offset = Math.round((timestamp - start) * sampleRate);
			for (const [channel, data] of channels.entries()) {
				const samples = buffer.getChannelData(channel);
				const from = Math.max(0, -offset);
				const to = Math.min(samples.length, length - offset);
				for (let i = from; i < to; i++) {
					data[length - 1 - offset - i] = samples[i];
				}
			}
		}
		await source.add(result);
		source.close();
	};
}
