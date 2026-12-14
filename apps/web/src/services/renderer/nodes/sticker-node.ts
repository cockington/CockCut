import { resolveStickerId } from "@/stickers";
import { getStickerFrame, isAnimatedSticker } from "@/stickers/animated";
import {
	VisualNode,
	type ResolvedVisualSourceNodeState,
	type VisualNodeParams,
} from "./visual-node";

export interface StickerNodeParams extends VisualNodeParams {
	stickerId: string;
	intrinsicWidth?: number;
	intrinsicHeight?: number;
}

interface StickerSource {
	source: HTMLImageElement | OffscreenCanvas;
	width: number;
	height: number;
}

const stickerSourceCache = new Map<string, Promise<StickerSource>>();

/** The picture to show: animated stickers have a different one every moment. */
export async function loadStickerSource({
	stickerId,
	seconds,
	height,
}: {
	stickerId: string;
	/** Since the sticker's first round began. */
	seconds: number;
	/** How tall it's shown, in pixels. */
	height: number;
}): Promise<StickerSource> {
	if (!isAnimatedSticker(stickerId)) return loadStill({ stickerId });
	const source = await getStickerFrame({ stickerId, seconds, height });
	return { source, width: source.width, height: source.height };
}

function loadStill({
	stickerId,
}: {
	stickerId: string;
}): Promise<StickerSource> {
	const cached = stickerSourceCache.get(stickerId);
	if (cached) return cached;

	const promise = (async (): Promise<StickerSource> => {
		const url = resolveStickerId({
			stickerId,
			options: { width: 200, height: 200 },
		});

		const image = new Image();

		await new Promise<void>((resolve, reject) => {
			image.onload = () => resolve();
			image.onerror = () =>
				reject(new Error(`Failed to load sticker: ${stickerId}`));
			image.src = url;
		});

		return {
			source: image,
			width: image.naturalWidth,
			height: image.naturalHeight,
		};
	})();

	stickerSourceCache.set(stickerId, promise);
	return promise;
}

export class StickerNode extends VisualNode<
	StickerNodeParams,
	ResolvedVisualSourceNodeState
> {}
