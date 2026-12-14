import { MOTION_PROVIDER_ID } from "@/stickers/animated";
import { rateMatch, toPlainText } from "@/stickers/emoji-index";
import {
	getMotionSticker,
	getMotionStill,
	loadStickerFonts,
	motionStickers,
} from "@/stickers/motion";
import {
	MOTION_GROUPS,
	type MotionGroup,
	type MotionSticker,
} from "@/stickers/motion/types";
import { buildStickerId, parseStickerId } from "../sticker-id";
import type { StickerItem, StickerProvider } from "../types";

const toItem = (sticker: MotionSticker): StickerItem => ({
	id: buildStickerId({
		providerId: MOTION_PROVIDER_ID,
		providerValue: sticker.key,
	}),
	provider: MOTION_PROVIDER_ID,
	name: sticker.name,
	previewUrl: getMotionStill(sticker),
	metadata: {},
});

/** A few of each kind, for the overview. */
function pickMixed(limit: number): MotionSticker[] {
	const groups = Object.keys(MOTION_GROUPS).map((group) =>
		motionStickers.filter((sticker) => sticker.group === group),
	);
	const longest = Math.max(...groups.map(({ length }) => length));
	return Array.from({ length: longest }, (_, i) =>
		groups.flatMap((stickers) => stickers.slice(i, i + 1)),
	)
		.flat()
		.slice(0, limit);
}

export const motionProvider: StickerProvider = {
	id: MOTION_PROVIDER_ID,
	async search({ query, options }) {
		const plain = toPlainText(query);
		const found = motionStickers
			.map((sticker) => ({
				sticker,
				score: rateMatch({
					query: plain,
					name: sticker.name,
					tags: `${sticker.tags} ${sticker.group}`,
				}),
			}))
			.filter(({ score }) => score > 0)
			.sort((a, b) => b.score - a.score)
			.map(({ sticker }) => sticker);
		const limit = options?.limit ?? found.length;
		await loadStickerFonts(found);
		return {
			items: found.slice(0, limit).map(toItem),
			total: found.length,
			hasMore: found.length > limit,
		};
	},
	async browse({ options }) {
		await loadStickerFonts(motionStickers);
		if (options?.limit !== undefined) {
			const items = pickMixed(options.limit).map(toItem);
			return { sections: [{ id: "all", items, hasMore: true }] };
		}
		return {
			sections: Object.entries(MOTION_GROUPS).map(([group, title]) => ({
				id: group,
				title,
				items: motionStickers
					.filter((sticker) => sticker.group === (group as MotionGroup))
					.map(toItem),
				layout: "grid" as const,
			})),
		};
	},
	resolveUrl({ stickerId }) {
		const { providerValue } = parseStickerId({ stickerId });
		const sticker = getMotionSticker(providerValue);
		return sticker ? getMotionStill(sticker) : "";
	},
};
