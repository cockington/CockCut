import { stickersRegistry } from "../registry";
import type { StickerProvider } from "@/stickers/types";
import { animatedEmojiProvider, emojiProvider } from "./emoji";
import { flagsProvider } from "./flags";
import { logosProvider } from "./logos";
import { motionProvider } from "./motion";
import { shapesProvider } from "./shapes";

const defaultProviders: StickerProvider[] = [
	logosProvider,
	motionProvider,
	animatedEmojiProvider,
	emojiProvider,
	flagsProvider,
	shapesProvider,
];

export function registerDefaultStickerProviders({
	providersToRegister = defaultProviders,
}: {
	providersToRegister?: StickerProvider[];
} = {}): void {
	for (const provider of providersToRegister) {
		if (stickersRegistry.has(provider.id)) {
			continue;
		}
		stickersRegistry.register({ key: provider.id, definition: provider });
	}
}
