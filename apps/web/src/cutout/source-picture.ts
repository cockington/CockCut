import type { EditorCore } from "@/core";
import type { MediaAsset } from "@/media/types";
import { loadImageSource } from "@/services/renderer/nodes/image-node";
import { getClipSourceTicks } from "@/services/renderer/resolve";
import { createCanvasSurface } from "@/services/renderer/canvas-utils";
import { videoCache } from "@/services/video-cache/service";
import { TICKS_PER_SECOND } from "@/wasm";
import type { CuttableElement } from "./job";

const MAX_SIDE = 960;

/** A copy of what a clip shows, before anything is cut off. */
export async function getSourcePicture({
	editor,
	element,
	clipTime = editor.playback.getCurrentTime() - element.startTime,
	maxSide,
}: {
	editor: EditorCore;
	element: CuttableElement;
	/** In ticks of the clip. Left out: the playhead. */
	clipTime?: number;
	maxSide?: number;
}): Promise<OffscreenCanvas | null> {
	const asset = editor.media
		.getAssets()
		.find(({ id }) => id === element.mediaId);
	if (!asset) return null;
	return readPicture({
		asset,
		seconds:
			element.type === "video"
				? getClipSourceTicks({
						...element,
						clipTime: Math.max(0, Math.min(element.duration - 1, clipTime)),
					}) / TICKS_PER_SECOND
				: 0,
		maxSide,
	});
}

/** A copy of a photo, or of a moment of a video. */
export async function readPicture({
	asset,
	seconds,
	maxSide = MAX_SIDE,
}: {
	asset: MediaAsset;
	seconds: number;
	maxSide?: number;
}): Promise<OffscreenCanvas | null> {
	if (!asset.url) return null;
	let picture: { source: CanvasImageSource; width: number; height: number };
	if (asset.type === "image") {
		picture = await loadImageSource({ url: asset.url });
	} else {
		const frame = await videoCache.getFrameAt({
			mediaId: asset.id,
			file: asset.file,
			time: seconds,
		});
		if (!frame) return null;
		const { width, height } = frame.canvas;
		picture = { source: frame.canvas, width, height };
	}
	const scale = Math.min(1, maxSide / Math.max(picture.width, picture.height));
	const width = Math.max(1, Math.round(picture.width * scale));
	const height = Math.max(1, Math.round(picture.height * scale));
	const { canvas, context } = createCanvasSurface({ width, height });
	context.drawImage(picture.source, 0, 0, width, height);
	return canvas;
}
