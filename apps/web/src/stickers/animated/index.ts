import { createCanvasSurface } from "@/services/renderer/canvas-utils";
import {
	drawMotionSticker,
	getMotionSticker,
	loadStickerFonts,
} from "@/stickers/motion";
import { parseStickerId } from "@/stickers/sticker-id";
import { loadLottieSticker } from "./lottie";
import type { AnimatedSticker } from "./types";

export type { AnimatedSticker } from "./types";

/** The parts of a sticker's id before the colon. Projects store them. */
export const EMOJI_PROVIDER_ID = "emoji";
export const ANIMATED_EMOJI_PROVIDER_ID = "animated-emoji";
export const MOTION_PROVIDER_ID = "motion";

const MAX_OPEN = 60;
const MAX_FRAMES = 24;

const opened = new Map<string, Promise<AnimatedSticker>>();

export function isAnimatedSticker(stickerId: string): boolean {
	return [ANIMATED_EMOJI_PROVIDER_ID, MOTION_PROVIDER_ID].some((id) =>
		stickerId.startsWith(`${id}:`),
	);
}

/** Keeps the newest `max` entries of a map. */
function forgetOldest(map: Map<string, unknown>, max: number): void {
	for (const key of map.keys()) {
		if (map.size <= max) return;
		map.delete(key);
	}
}

async function openSticker(stickerId: string): Promise<AnimatedSticker> {
	const { providerId, providerValue } = parseStickerId({ stickerId });
	if (providerId === ANIMATED_EMOJI_PROVIDER_ID) {
		return loadLottieSticker(
			`/stickers/animated/${encodeURIComponent(providerValue)}.anim`,
		);
	}
	const sticker = getMotionSticker(providerValue);
	if (!sticker) throw new Error(`There is no sticker "${stickerId}"`);
	await loadStickerFonts([sticker]);
	return {
		ratio: sticker.ratio ?? 1,
		seconds: sticker.seconds,
		fps: 60,
		draw: ({ ctx, width, height, time }) =>
			drawMotionSticker({
				sticker,
				ctx,
				width,
				height,
				t: time / sticker.seconds,
			}),
	};
}

export function loadAnimatedSticker(
	stickerId: string,
): Promise<AnimatedSticker> {
	const known = opened.get(stickerId);
	const sticker = known ?? openSticker(stickerId);
	// Put back at the end, as the last one used.
	opened.delete(stickerId);
	opened.set(stickerId, sticker);
	forgetOldest(opened, MAX_OPEN);
	if (!known) {
		// A failed download is tried again the next time.
		sticker.catch(() => opened.delete(stickerId));
	}
	return sticker;
}

const frames = new Map<string, OffscreenCanvas>();

/**
 * The picture of a sticker at a moment of its clip. A moment always gives the
 * same canvas while it's remembered, so it isn't sent to the graphics card twice.
 */
export async function getStickerFrame({
	stickerId,
	seconds,
	height,
}: {
	stickerId: string;
	/** Since the sticker's first round began. */
	seconds: number;
	/** How tall it's shown, in pixels. */
	height: number;
}): Promise<OffscreenCanvas> {
	const sticker = await loadAnimatedSticker(stickerId);
	const count = Math.max(1, Math.round(sticker.seconds * sticker.fps));
	// A little over, so that a frame's own time never rounds to the one before.
	const index = Math.floor(Math.max(0, seconds) * sticker.fps + 0.01) % count;
	const size = height > 512 ? 1024 : height > 256 ? 512 : 256;
	const key = `${stickerId}:${index}:${size}`;
	const known = frames.get(key);
	if (known) return known;
	// Wide stickers count by their width, to stay within a sensible size.
	const scale = Math.min(1, 2048 / (size * sticker.ratio));
	const { canvas, context } = createCanvasSurface({
		width: Math.round(size * sticker.ratio * scale),
		height: Math.round(size * scale),
	});
	sticker.draw({
		ctx: context,
		width: canvas.width,
		height: canvas.height,
		time: index / sticker.fps,
	});
	frames.set(key, canvas);
	forgetOldest(frames, MAX_FRAMES);
	return canvas;
}

const NORMAL_SIZE = 512;

/** What a new sticker of ours measures, and how much of the screen it takes. */
export function getStickerLayout(stickerId: string): {
	width: number;
	height: number;
	scale: number;
} | null {
	const { providerId, providerValue } = parseStickerId({ stickerId });
	const ratio =
		providerId === MOTION_PROVIDER_ID
			? (getMotionSticker(providerValue)?.ratio ?? 1)
			: 1;
	if (providerId !== EMOJI_PROVIDER_ID && !isAnimatedSticker(stickerId)) {
		return null;
	}
	return {
		width: NORMAL_SIZE * ratio,
		height: NORMAL_SIZE,
		scale: ratio > 1.75 ? 0.5 : 0.35,
	};
}
