import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { SkinTone } from "./emoji-index";

interface SkinToneStore {
	tone: SkinTone;
	setTone: (tone: SkinTone) => void;
}

/** The skin tone that emojis of people are offered in. */
export const useSkinToneStore = create<SkinToneStore>()(
	persist(
		(set) => ({
			tone: 0,
			setTone: (tone) => set({ tone }),
		}),
		{ name: "sticker-skin-tone", version: 1 },
	),
);

export const getSkinTone = (): SkinTone => useSkinToneStore.getState().tone;
