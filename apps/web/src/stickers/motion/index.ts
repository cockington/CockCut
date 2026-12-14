import { loadFullFont } from "@/fonts/google-fonts";
import { arrowStickers } from "./catalog/arrows";
import { comicStickers } from "./catalog/comic";
import { festiveStickers } from "./catalog/festive";
import { labelStickers } from "./catalog/labels";
import { socialStickers } from "./catalog/social";
import type { Ctx } from "./draw";
import type { MotionSticker } from "./types";

export const motionStickers: readonly MotionSticker[] = [
	...socialStickers,
	...labelStickers,
	...arrowStickers,
	...comicStickers,
	...festiveStickers,
];

const byKey = new Map(motionStickers.map((sticker) => [sticker.key, sticker]));

export const getMotionSticker = (key: string): MotionSticker | null =>
	byKey.get(key) ?? null;

/** Fills a whole canvas with the sticker at a moment of its round. */
export function drawMotionSticker({
	sticker,
	ctx,
	width,
	height,
	t,
}: {
	sticker: MotionSticker;
	ctx: Ctx;
	width: number;
	height: number;
	t: number;
}): void {
	ctx.save();
	ctx.translate(width / 2, height / 2);
	ctx.scale(height / 100, height / 100);
	sticker.draw(ctx, t);
	ctx.restore();
}

const readyFonts = new Set<string>();

/** Letters are drawn right only after this. */
export async function loadStickerFonts(
	stickers: readonly MotionSticker[],
): Promise<void> {
	const fonts = stickers
		.flatMap((sticker) => sticker.fonts ?? [])
		.filter(({ family }) => !readyFonts.has(family));
	await Promise.all(
		[...new Set(fonts)].map(async ({ family, weight }) => {
			// Normal and bold together, as texts with the font expect; some only
			// come in one weight.
			await loadFullFont({
				family,
				weights: weight === 700 ? undefined : [weight],
			});
			readyFonts.add(family);
		}),
	);
}

const STILL_WIDTH = 160;

const stills = new Map<string, string>();

/** A picture of the sticker, for lists. */
export function getMotionStill(sticker: MotionSticker): string {
	const known = stills.get(sticker.key);
	if (known) return known;
	if (typeof document === "undefined") return "";
	const canvas = document.createElement("canvas");
	canvas.width = STILL_WIDTH;
	canvas.height = Math.round(STILL_WIDTH / (sticker.ratio ?? 1));
	const ctx = canvas.getContext("2d");
	if (!ctx) return "";
	drawMotionSticker({
		sticker,
		ctx,
		width: canvas.width,
		height: canvas.height,
		t: sticker.still ?? 0.25,
	});
	const url = canvas.toDataURL("image/png");
	// Until its font is in, the letters are only a stand-in.
	const isFinal = sticker.fonts?.every(({ family }) => readyFonts.has(family));
	if (isFinal ?? true) stills.set(sticker.key, url);
	return url;
}
