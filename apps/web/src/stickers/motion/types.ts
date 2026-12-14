import type { Ctx, StickerFont } from "./draw";

export const MOTION_GROUPS = {
	social: "Social",
	labels: "Labels",
	arrows: "Arrows",
	comic: "Comic",
	love: "Love",
	party: "Party",
	sparkle: "Sparkle",
	banana: "Banana",
} as const;

export type MotionGroup = keyof typeof MOTION_GROUPS;

/** A sticker drawn by code, which repeats without a seam. */
export interface MotionSticker {
	/** Stored in projects: never rename one. */
	key: string;
	name: string;
	group: MotionGroup;
	/** Words to find it by, in English and Portuguese, without accents. */
	tags: string;
	/** How long one round takes. */
	seconds: number;
	/** Width by height. Missing: square. */
	ratio?: number;
	/** The moment of the round that shows it best while it isn't moving. */
	still?: number;
	fonts?: StickerFont[];
	/** The middle is 0,0 and the height is 100. `t` goes from 0 to 1. */
	draw: (ctx: Ctx, t: number) => void;
}
