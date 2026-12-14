import type { Ctx } from "@/stickers/motion/draw";

/** A sticker that moves, whatever it is made with. */
export interface AnimatedSticker {
	/** Width by height. */
	ratio: number;
	/** How long one round takes, in seconds. */
	seconds: number;
	fps: number;
	/** Fills an empty canvas with the picture at a moment of the round. */
	draw: (args: {
		ctx: Ctx;
		width: number;
		height: number;
		/** In seconds, from 0 up to `seconds`. */
		time: number;
	}) => void;
}
