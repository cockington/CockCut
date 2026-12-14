import {
	ALL_FORMATS,
	BlobSource,
	BufferTarget,
	CanvasSink,
	CanvasSource,
	getFirstEncodableVideoCodec,
	Input,
	Mp4OutputFormat,
	Output,
	QUALITY_HIGH,
} from "mediabunny";
import { cutoutService } from "@/services/cutout/service";
import { createCanvasSurface } from "@/services/renderer/canvas-utils";
import { getModelSize } from "./models";
import { findSubject, steadyMatte } from "./steady";
import type { CutoutModelId } from "./types";

type Matte = Uint8ClampedArray<ArrayBuffer>;
interface Size {
	width: number;
	height: number;
}

/** A matte as a black and white picture. */
function paintMatte({ matte, width, height }: Size & { matte: Matte }) {
	const pixels = new ImageData(width, height);
	for (let i = 0; i < matte.length; i++) {
		pixels.data.fill(matte[i], i * 4, i * 4 + 3);
		pixels.data[i * 4 + 3] = 255;
	}
	return pixels;
}

/**
 * Cuts a photo out. When what is in front is small, it gets a second look from
 * closer by.
 */
export async function makePhotoMatte({
	file,
	model,
	signal,
	onProgress,
}: {
	file: File;
	model: CutoutModelId;
	signal: AbortSignal;
	onProgress: (progress: number) => void;
}): Promise<Blob> {
	const photo = await createImageBitmap(file);
	try {
		const look = async ({
			x,
			y,
			width,
			height,
		}: Size & { x: number; y: number }) => {
			const size = getModelSize({ model, width, height });
			const picture = await createImageBitmap(photo, x, y, width, height, {
				resizeWidth: size.width,
				resizeHeight: size.height,
				resizeQuality: "high",
			});
			return { ...size, matte: await cutoutService.cut({ picture, signal }) };
		};
		const whole = { x: 0, y: 0, width: photo.width, height: photo.height };
		const first = await look(whole);
		onProgress(0.5);
		const subject = findSubject(first);
		if (!subject) throw new Error("Nothing was found to cut out");

		const area = {
			x: Math.round(subject.x * photo.width),
			y: Math.round(subject.y * photo.height),
			width: Math.max(16, Math.round(subject.width * photo.width)),
			height: Math.max(16, Math.round(subject.height * photo.height)),
		};
		const zoom = Math.min(
			2.5,
			Math.max(1, 1 / Math.max(subject.width, subject.height)),
		);
		const { canvas, context } = createCanvasSurface({
			width: Math.round(first.width * zoom),
			height: Math.round(first.height * zoom),
		});
		const toCanvas = ({
			x,
			y,
			width,
			height,
			look: { matte, ...size },
		}: typeof area & { look: Size & { matte: Matte } }) => {
			const painted = createCanvasSurface(size);
			painted.context.putImageData(paintMatte({ matte, ...size }), 0, 0);
			context.drawImage(
				painted.canvas,
				(x / photo.width) * canvas.width,
				(y / photo.height) * canvas.height,
				(width / photo.width) * canvas.width,
				(height / photo.height) * canvas.height,
			);
		};
		if (zoom > 1.15) {
			context.fillRect(0, 0, canvas.width, canvas.height);
			const closer = await look(area);
			// What was clear from afar can be too much of a close-up.
			if (findSubject(closer)) toCanvas({ ...area, look: closer });
			else toCanvas({ ...whole, look: first });
		} else {
			toCanvas({ ...whole, look: first });
		}
		onProgress(1);
		return await toPng(canvas);
	} finally {
		photo.close();
	}
}

function toPng(canvas: HTMLCanvasElement | OffscreenCanvas): Promise<Blob> {
	if (canvas instanceof OffscreenCanvas) {
		return canvas.convertToBlob({ type: "image/png" });
	}
	return new Promise((resolve, reject) =>
		canvas.toBlob((blob) => {
			if (blob) resolve(blob);
			else reject(new Error("The cutout couldn't be saved"));
		}, "image/png"),
	);
}

/** Cuts every picture of a part of a video out, as a black and white video. */
export async function makeVideoMatte({
	file,
	model,
	start,
	end,
	signal,
	onProgress,
}: {
	file: File;
	model: CutoutModelId;
	/** In seconds. */
	start: number;
	end: number;
	signal: AbortSignal;
	onProgress: (progress: number) => void;
}): Promise<Blob> {
	const input = new Input({
		source: new BlobSource(file),
		formats: ALL_FORMATS,
	});
	let output: Output | null = null;
	try {
		const track = await input.getPrimaryVideoTrack();
		if (!track || !(await track.canDecode())) {
			throw new Error("This browser can't play this kind of video");
		}
		const size = getModelSize({
			model,
			width: track.displayWidth,
			height: track.displayHeight,
		});
		const codec = await getFirstEncodableVideoCodec(["avc", "vp9", "av1"], {
			...size,
			bitrate: QUALITY_HIGH,
		});
		if (!codec) throw new Error("This browser can't write videos");
		const canvas = new OffscreenCanvas(size.width, size.height);
		const context = canvas.getContext("2d");
		if (!context) throw new Error("Could not create a canvas");
		const target = new BufferTarget();
		output = new Output({ format: new Mp4OutputFormat(), target });
		const source = new CanvasSource(canvas, {
			codec,
			bitrate: QUALITY_HIGH,
			keyFrameInterval: 1,
		});
		output.addVideoTrack(source);
		await output.start();

		interface Cut {
			matte: Matte;
			from: number;
			to: number;
		}
		const write = async ({ matte, from, to }: Cut) => {
			context.putImageData(paintMatte({ matte, ...size }), 0, 0);
			await source.add(from, Math.max(0.001, to - from));
		};
		const sink = new CanvasSink(track, {
			...size,
			fit: "fill",
			poolSize: 2,
		});
		// One behind, as a picture is compared to the next one.
		let before: Matte | null = null;
		let waiting: Cut | null = null;
		for await (const frame of sink.canvases(start, end)) {
			signal.throwIfAborted();
			const from = Math.max(start, frame.timestamp) - start;
			const to = Math.min(end, frame.timestamp + frame.duration) - start;
			if (to <= from) continue;
			const matte = await cutoutService.cut({
				picture: await createImageBitmap(frame.canvas),
				signal,
			});
			if (waiting) {
				const steady: Matte = before
					? steadyMatte({ before, matte: waiting.matte, after: matte })
					: waiting.matte;
				await write({ ...waiting, matte: steady });
				before = steady;
			}
			waiting = { matte, from, to };
			onProgress(Math.min(1, to / (end - start)));
		}
		if (!waiting) throw new Error("There is no picture in this clip");
		await write(waiting);
		source.close();
		await output.finalize();
		if (!target.buffer) throw new Error("Nothing was written");
		return new Blob([target.buffer], { type: "video/mp4" });
	} catch (error) {
		if (output && output.state !== "finalized") await output.cancel();
		throw error;
	} finally {
		input.dispose();
	}
}
