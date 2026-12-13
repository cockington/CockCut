import type { TransitionCategory } from "@/transitions/types";
import type { MediaTime } from "@/wasm";

/** "in" opens a clip and "out" closes it. */
export type AnimationSide = "in" | "out";

/** Stored on the clip as `animationIn` or `animationOut`. */
export interface ClipAnimation {
	type: string;
	duration: MediaTime;
}

export interface ClipAnimationDefinition {
	/** Unique per side only: "fade" exists both as an intro and as an outro. */
	type: string;
	side: AnimationSide;
	name: string;
	category: TransitionCategory;
	keywords: string[];
	defaultDurationSeconds: number;
	/** A transition body, see `@/transitions/shaders/prelude`. */
	shader: string;
	/** Which side of that transition is the clip; the other one is empty. */
	clipIs: "from" | "to";
	/** The stretch of the transition to play, backwards if it goes down. */
	range: [start: number, end: number];
	/** Fades the far end, for looks that still show part of the clip there. */
	isFaded: boolean;
}
