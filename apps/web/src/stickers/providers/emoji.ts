import {
	ANIMATED_EMOJI_PROVIDER_ID,
	EMOJI_PROVIDER_ID,
} from "@/stickers/animated";
import {
	EMOJI_GROUPS,
	type EmojiEntry,
	loadEmojis,
	pickTone,
	searchEmojis,
} from "@/stickers/emoji-index";
import { getSkinTone } from "@/stickers/skin-tone";
import { buildStickerId, parseStickerId } from "../sticker-id";
import type { StickerItem, StickerProvider } from "../types";

function buildEmojiProvider({
	id,
	folder,
	pick,
}: {
	id: string;
	folder: string;
	/** The files for this kind of picture, if the emoji has it. */
	pick: (emoji: EmojiEntry) => { file?: string; inTones?: string[] };
}): StickerProvider {
	const toUrl = (file: string) =>
		`/stickers/${folder}/${encodeURIComponent(file)}.webp`;

	const toItem = (emoji: EmojiEntry): StickerItem[] => {
		const { file, inTones } = pick(emoji);
		if (!file) return [];
		const toned = pickTone({ file, inTones, tone: getSkinTone() });
		return [
			{
				id: buildStickerId({ providerId: id, providerValue: toned }),
				provider: id,
				name: emoji.n.charAt(0).toUpperCase() + emoji.n.slice(1),
				previewUrl: toUrl(toned),
				metadata: {},
			},
		];
	};

	return {
		id,
		async search({ query, options }) {
			const items = searchEmojis({ emojis: await loadEmojis(), query }).flatMap(
				toItem,
			);
			const limit = options?.limit ?? items.length;
			return {
				items: items.slice(0, limit),
				total: items.length,
				hasMore: items.length > limit,
			};
		},
		async browse({ options }) {
			const emojis = await loadEmojis();
			if (options?.limit !== undefined) {
				const items = emojis
					.filter(({ g }) => g === 0)
					.flatMap(toItem)
					.slice(0, options.limit);
				return { sections: [{ id: "all", items, hasMore: true }] };
			}
			return {
				sections: Object.entries(EMOJI_GROUPS)
					.map(([group, title]) => ({
						id: group,
						title,
						items: emojis
							.filter(({ g }) => g === Number(group))
							.flatMap(toItem),
						layout: "grid" as const,
					}))
					.filter(({ items }) => items.length > 0),
			};
		},
		resolveUrl: ({ stickerId }) =>
			toUrl(parseStickerId({ stickerId }).providerValue),
	};
}

export const emojiProvider = buildEmojiProvider({
	id: EMOJI_PROVIDER_ID,
	folder: "emoji",
	pick: ({ i, s }) => ({ file: i, inTones: s }),
});

export const animatedEmojiProvider = buildEmojiProvider({
	id: ANIMATED_EMOJI_PROVIDER_ID,
	folder: "animated",
	pick: ({ a, b }) => ({ file: a, inTones: b }),
});
